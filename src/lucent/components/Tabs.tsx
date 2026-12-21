/** Lucent 标签页栏，基于 `nsh/base` `Tabs` 薄封装，带前缘先行的流动指示条与受力按压。 */

import {
    cleanup,
    computed,
    effect,
    signal,
    Text,
    View,
    type Bounds,
    type JSX,
    type StyleProp,
    type ViewRef,
    type ViewStyle,
} from "nsh";
import { Tab as BaseTab, Tabs as BaseTabs } from "nsh/base";
import { hoverStateTransition, transparentOf, useForcePress } from "../force";
import { Icon, type LucideIconNode } from "../icons";
import { useControllable } from "../internal/useControllable";
import {
    DISABLED_OPACITY,
    focusRingStyle,
    LUCENT_RADII,
    LUCENT_SIZES,
    LUCENT_SPACING,
    useLucent,
} from "../theme";

export type TabsVariant = "underline" | "pill";

export interface TabItem<T extends string = string> {
    value: T;
    label: string;
    icon?: LucideIconNode;
    count?: number;
    disabled?: boolean;
}

export interface TabsProps<T extends string = string> {
    items: readonly TabItem<T>[];
    value?: T;
    defaultValue?: T;
    onChange?: (value: T) => void;
    /** 外观变体：`"underline"`（默认，2px `track-active` 流动底线）或 `"pill"`（胶囊高亮）。 */
    variant?: TabsVariant;
    class?: string;
    style?: StyleProp<ViewStyle>;
    testID?: string;
    accessibilityLabel?: string;
}

interface TabBounds {
    left: number;
    right: number;
}

const TRAIL_DELAY_MS = 50;

/**
 * Lucent 水平标签页栏，提供流动指示条与受力按压缩放反馈。
 *
 * 基于 `nsh/base` 的 `Tabs` / `Tab` 封装，支持下划线（40px）与胶囊（28px）两种外观；
 * 开启动效时指示条前缘先走、后缘延迟约 50ms 跟上，标签触发器带 `0.97` 受力按压缩放。
 */
export function Tabs<T extends string = string>(props: TabsProps<T>): JSX.Element {
    const lucent = useLucent();
    const valueState = useControllable<T>({
        value: () => props.value,
        defaultValue: (props.defaultValue ?? props.items[0]?.value ?? "") as T,
    });
    const rects = signal<Record<string, TabBounds>>({});
    const indicatorLeft = signal(0);
    const indicatorRight = signal(0);
    const placed = signal(false);

    let trailTimer: number | undefined;
    let indicatorRef: ViewRef | undefined;
    const clearTrailTimer = () => {
        if (trailTimer !== undefined) {
            clearTimeout(trailTimer);
            trailTimer = undefined;
        }
    };
    cleanup(clearTrailTimer);

    const animateIndicator = () => {
        const t = lucent.theme();
        if (!t.reducedMotion) {
            indicatorRef?.animateLayout({
                type: "spring",
                stiffness: t.motion.springStiffness,
                damping: t.springDamping,
                mass: 1,
            });
        }
    };

    const activeValue = valueState.value;
    const variant = computed<TabsVariant>(() => props.variant ?? "underline");

    const selectTab = (val: T) => {
        const item = props.items.find((it) => it.value === val);
        if (!item || item.disabled) return;
        const prev = activeValue();
        valueState.setValue(val);
        if (val !== prev) {
            props.onChange?.(val);
        }
    };

    // 在标签之间流动指示条：前缘立即启动，后缘延迟 ~50ms 跟进
    effect(() => {
        const val = activeValue();
        const map = rects();
        const target = map[val];
        if (!target) return;

        const reduced = lucent.theme().reducedMotion;

        if (!placed()) {
            indicatorLeft.set(target.left);
            indicatorRight.set(target.right);
            placed.set(true);
            return;
        }

        const curLeft = indicatorLeft();
        const curRight = indicatorRight();
        if (Math.abs(curLeft - target.left) < 0.25 && Math.abs(curRight - target.right) < 0.25) {
            return;
        }

        clearTrailTimer();

        if (reduced) {
            indicatorLeft.set(target.left);
            indicatorRight.set(target.right);
            return;
        }

        const movingForward = target.left + target.right >= curLeft + curRight;
        if (movingForward) {
            animateIndicator();
            indicatorRight.set(target.right);
            trailTimer = setTimeout(() => {
                trailTimer = undefined;
                animateIndicator();
                indicatorLeft.set(target.left);
            }, TRAIL_DELAY_MS);
        } else {
            animateIndicator();
            indicatorLeft.set(target.left);
            trailTimer = setTimeout(() => {
                trailTimer = undefined;
                animateIndicator();
                indicatorRight.set(target.right);
            }, TRAIL_DELAY_MS);
        }
    });

    const recordTabLayout = (val: T, bounds: Bounds) => {
        const left = bounds.origin.x;
        const right = left + bounds.size.width;
        const prev = rects()[val];
        if (prev && Math.abs(prev.left - left) < 0.25 && Math.abs(prev.right - right) < 0.25) {
            return;
        }
        rects.update((map) => ({
            ...map,
            [val]: { left, right },
        }));
    };

    const indicatorStyle = computed<ViewStyle>(() => {
        const t = lucent.theme();
        const left = indicatorLeft();
        const width = Math.max(0, indicatorRight() - left);
        const isPill = variant() === "pill";

        if (isPill) {
            return {
                position: "absolute",
                left,
                width,
                top: 0,
                bottom: 0,
                borderRadius: LUCENT_RADII.sm,
                backgroundColor: t.colors.fillPressed,
                opacity: placed() && width > 0 ? 1 : 0,
                pointerEvents: "none",
            };
        }

        return {
            position: "absolute",
            left,
            width,
            bottom: 0,
            height: 2,
            borderRadius: 1,
            backgroundColor: t.colors.trackActive,
            opacity: placed() && width > 0 ? 1 : 0,
            pointerEvents: "none",
        };
    });

    return (
        <View
            testID={props.testID ? `${props.testID}-root` : undefined}
            class={props.class}
            style={[
                {
                    position: "relative",
                    height: variant() === "pill" ? 28 : 40,
                    borderBottomWidth: variant() === "underline" ? 1 : 0,
                    borderStyle: "solid",
                    borderBottomColor: lucent.theme().colors.line,
                },
                props.style,
            ]}
        >
            <View
                ref={(r) => {
                    indicatorRef = r;
                }}
                testID={props.testID ? `${props.testID}-indicator` : undefined}
                style={indicatorStyle()}
            />

            <BaseTabs
                testID={props.testID}
                orientation="horizontal"
                accessibilityLabel={props.accessibilityLabel}
                style={{
                    flexDirection: "row",
                    alignItems: "center",
                    height: "100%",
                    gap: variant() === "pill" ? LUCENT_SPACING.hair : LUCENT_SPACING[1],
                }}
            >
                <Each of={props.items} key={(it) => it.value}>
                    {(item) => {
                        const hovered = signal(false);
                        const isSelected = computed(() => activeValue() === item().value);
                        const isDisabled = computed(() => Boolean(item().disabled));

                        const force = useForcePress({
                            kind: "tab",
                            markRadius: null,
                            disabled: isDisabled,
                        });

                        const tabTextColor = computed(() => {
                            const t = lucent.theme();
                            if (isSelected() || (hovered() && !isDisabled())) return t.colors.ink;
                            return t.colors.inkSecondary;
                        });

                        const isPill = () => variant() === "pill";
                        const tabRadius = () => (isPill() ? LUCENT_RADII.sm : LUCENT_RADII.md);

                        // underline 悬停仅提亮文字不画底色；pill 未选项悬停填充 fillHover。
                        const tabFaceStyle = computed<ViewStyle>(() => {
                            const t = lucent.theme();
                            const over = hovered() && !isSelected() && !isDisabled();
                            return {
                                position: "relative",
                                flexDirection: "row",
                                alignItems: "center",
                                justifyContent: "center",
                                gap: 6,
                                height: isPill() ? 28 : 40,
                                paddingHorizontal: LUCENT_SPACING[3],
                                borderRadius: tabRadius(),
                                backgroundColor:
                                    isPill() && over
                                        ? t.colors.fillHover
                                        : transparentOf(t.colors.fillHover),
                                pointerEvents: "none",
                                ...hoverStateTransition(over, force.pressed(), "background-color"),
                            };
                        });

                        return (
                            <View
                                onLayout={(e) => {
                                    recordTabLayout(item().value, e.bounds);
                                    force.handlers.onLayout(e);
                                }}
                                onTouchStartCapture={(e) =>
                                    force.pressDown({ x: e.locationX, y: e.locationY })
                                }
                                onTouchEndCapture={() => force.release()}
                                onTouchCancelCapture={() => force.release()}
                            >
                                <BaseTab
                                    testID={
                                        props.testID
                                            ? `${props.testID}-tab-${item().value}`
                                            : undefined
                                    }
                                    selected={isSelected()}
                                    disabled={isDisabled()}
                                    accessibilityLabel={item().label}
                                    onPress={() => selectTab(item().value)}
                                    onMouseEnter={() => hovered.set(true)}
                                    onMouseMove={force.handlers.onMouseMove}
                                    onMouseLeave={() => {
                                        hovered.set(false);
                                        force.release();
                                    }}
                                    onMouseUp={() => force.release()}
                                    focusVisibleStyle={focusRingStyle(lucent.theme(), tabRadius())}
                                    style={{
                                        borderRadius: tabRadius(),
                                        opacity: isDisabled() ? DISABLED_OPACITY : 1,
                                    }}
                                >
                                    <View style={[force.scaleStyle(), { pointerEvents: "none" }]}>
                                        <View style={tabFaceStyle()}>
                                            <If when={Boolean(item().icon)}>
                                                <Icon
                                                    icon={item().icon!}
                                                    size={LUCENT_SIZES.iconMd}
                                                    color={tabTextColor()}
                                                />
                                            </If>
                                            <Text
                                                style={lucent.textStyle("ui", {
                                                    color: tabTextColor(),
                                                    fontWeight: 500,
                                                    ...hoverStateTransition(
                                                        hovered() && !isDisabled(),
                                                        force.pressed(),
                                                        "color",
                                                    ),
                                                })}
                                            >
                                                {item().label}
                                            </Text>
                                            <If when={item().count !== undefined}>
                                                <Text
                                                    style={lucent.textStyle("caption", {
                                                        color: lucent.theme().colors.inkTertiary,
                                                        fontVariant: ["tabular-nums"],
                                                    })}
                                                >
                                                    {String(item().count)}
                                                </Text>
                                            </If>
                                        </View>
                                    </View>
                                </BaseTab>
                            </View>
                        );
                    }}
                </Each>
            </BaseTabs>
        </View>
    );
}
