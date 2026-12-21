/** Lucent 可折叠导航侧栏，支持 240px/48px 平滑宽度过渡、文字无换行淡入淡出与折叠态提示框。 */

import {
    computed,
    effect,
    Scroll,
    signal,
    Text,
    View,
    type JSX,
    type StyleProp,
    type ViewRef,
    type ViewStyle,
} from "nsh";
import { Button as BaseButton } from "nsh/base";
import { PanelLeftClose, PanelLeftOpen } from "lucide";
import {
    bindBaseForcePress,
    hoverStateTransition,
    stateTransition,
    transparentOf,
    useForcePress,
} from "../force";
import { Icon, type LucideIconNode } from "../icons";
import { useControllable } from "../internal/useControllable";
import {
    DISABLED_OPACITY,
    focusRingStyle,
    LUCENT_MOTION,
    LUCENT_RADII,
    LUCENT_SIZES,
    LUCENT_SPACING,
    useLucent,
} from "../theme";
import { createLucentScrollbarTheme } from "./Scrollbar";
import { Tooltip } from "./Tooltip";

export interface SidebarItem<T extends string = string> {
    value: T;
    label: string;
    icon?: LucideIconNode;
    count?: number;
    badge?: JSX.Element;
    disabled?: boolean;
}

export interface SidebarSection<T extends string = string> {
    id?: string;
    title?: string;
    items: readonly SidebarItem<T>[];
}

export interface SidebarProps<T extends string = string> {
    sections: readonly SidebarSection<T>[];
    value?: T | null;
    defaultValue?: T | null;
    onChange?: (value: T) => void;
    /** 受控折叠状态：`true` 为 48px 图标栏，`false` 为 240px 展开栏。 */
    collapsed?: boolean;
    defaultCollapsed?: boolean;
    onCollapsedChange?: (collapsed: boolean) => void;
    /** 在底部显示内置折叠/展开切换按钮（默认 `false`）。 */
    collapsible?: boolean;
    /** 固定在可滚动导航区上方的头部插槽。 */
    header?: JSX.Element;
    /** 固定在可滚动导航区下方的底部插槽。 */
    footer?: JSX.Element;
    /** 展开态宽度，单位 pt（默认 `240`）。 */
    expandedWidth?: number;
    /** 折叠态宽度，单位 pt（默认 `48`）。 */
    collapsedWidth?: number;
    class?: string;
    style?: StyleProp<ViewStyle>;
    testID?: string;
    accessibilityLabel?: string;
}

/**
 * Lucent 可折叠导航侧栏，支持平滑宽度过渡与折叠态悬停提示。
 *
 * 在 `240px` 与 `48px` 之间平滑过渡（展开 `duration-slow` `ease-out` / 收起 `duration-base` `ease-in`），
 * 内部内容按展开宽度排版并裁剪，使文字仅淡入淡出而不会逐帧换行，支持激活项指示与分组标题。
 */
export function Sidebar<T extends string = string>(props: SidebarProps<T>): JSX.Element {
    const lucent = useLucent();
    const valueState = useControllable<T | null>({
        value: () => props.value,
        defaultValue: props.defaultValue ?? null,
    });
    const collapsedState = useControllable<boolean>({
        value: () => (props.collapsed === undefined ? undefined : Boolean(props.collapsed)),
        defaultValue: Boolean(props.defaultCollapsed),
    });

    const activeValue = valueState.value;
    const isCollapsed = collapsedState.value;

    const expandedW = () => props.expandedWidth ?? 240;
    const collapsedW = () => props.collapsedWidth ?? 48;

    let railRef: ViewRef | undefined;
    let railInitialized = false;
    effect(() => {
        const collapsed = isCollapsed();
        const t = lucent.theme();
        if (!railInitialized) {
            railInitialized = true;
            return;
        }
        if (!t.reducedMotion) {
            railRef?.animateLayout({
                type: "bezier",
                duration: collapsed ? LUCENT_MOTION.durationBase : LUCENT_MOTION.durationSlow,
                bezier: collapsed ? [...LUCENT_MOTION.bezierIn] : [...LUCENT_MOTION.bezierOut],
            });
        }
    });

    const setCollapsed = (next: boolean) => {
        collapsedState.setValue(next);
        props.onCollapsedChange?.(next);
    };

    const selectItem = (item: SidebarItem<T>) => {
        if (item.disabled) return;
        valueState.setValue(item.value);
        props.onChange?.(item.value);
    };

    const railStyle = computed<ViewStyle>(() => {
        const t = lucent.theme();
        const collapsed = isCollapsed();
        return {
            width: collapsed ? collapsedW() : expandedW(),
            flexShrink: 0,
            backgroundColor: t.colors.canvas,
            overflow: "hidden",
        };
    });

    const labelFadeStyle = computed<ViewStyle>(() => {
        const t = lucent.theme();
        const collapsed = isCollapsed();
        return {
            opacity: collapsed ? 0 : 1,
            transitionProperty: "opacity",
            transitionDuration: t.reducedMotion ? 0 : LUCENT_MOTION.durationFast,
            transitionTimingFunction: LUCENT_MOTION.easeStandard,
            pointerEvents: collapsed ? "none" : "auto",
        };
    });

    const innerContentWidth = computed(() => expandedW());

    return (
        <View
            ref={(r) => {
                railRef = r;
            }}
            testID={props.testID}
            class={props.class}
            role="navigation"
            accessibilityLabel={props.accessibilityLabel ?? "Navigation"}
            style={[railStyle(), props.style]}
        >
            {/* 内部列固定按展开宽度排版，收起时仅裁剪与淡出，避免文字逐帧换行 */}
            <View style={{ flex: 1, width: innerContentWidth() }}>
                <If when={props.header !== undefined}>
                    <View>
                        <View style={{ padding: LUCENT_SPACING[2] }}>{props.header}</View>
                        <View
                            style={{
                                height: 1,
                                marginHorizontal: LUCENT_SPACING[2],
                                backgroundColor: lucent.theme().colors.line,
                            }}
                        />
                    </View>
                </If>

                <Scroll
                    class="flex-1"
                    scrollbar={createLucentScrollbarTheme(
                        lucent.mode(),
                        lucent.theme().reducedMotion,
                    )}
                    contentStyle={{
                        padding: LUCENT_SPACING[2],
                        gap: LUCENT_SPACING[3],
                    }}
                >
                    <Each
                        of={props.sections}
                        key={(sec, idx) => sec.id ?? sec.title ?? String(idx)}
                    >
                        {(section) => (
                            <View style={{ gap: LUCENT_SPACING[1] }}>
                                {/* 有标题的分组保持固定 28px 高度：折叠时交叉淡化为 16px 细线，避免条目上下跳动。 */}
                                <If when={Boolean(section().title)}>
                                    <View
                                        style={{
                                            position: "relative",
                                            height: 28,
                                            justifyContent: "flex-end",
                                            paddingBottom: 4,
                                            paddingHorizontal: 8,
                                        }}
                                    >
                                        <View style={labelFadeStyle()}>
                                            <Text
                                                style={lucent.textStyle("label", {
                                                    color: lucent.theme().colors.inkTertiary,
                                                    numberOfLines: 1,
                                                })}
                                            >
                                                {section().title}
                                            </Text>
                                        </View>
                                        <View
                                            style={{
                                                position: "absolute",
                                                left: 8,
                                                top: 14,
                                                width: 16,
                                                height: 1,
                                                backgroundColor: lucent.theme().colors.line,
                                                opacity: isCollapsed() ? 1 : 0,
                                                pointerEvents: "none",
                                                transitionProperty: "opacity",
                                                transitionDuration: lucent.theme().reducedMotion
                                                    ? 0
                                                    : LUCENT_MOTION.durationFast,
                                                transitionTimingFunction:
                                                    LUCENT_MOTION.easeStandard,
                                            }}
                                        />
                                    </View>
                                </If>

                                <Each of={section().items} key={(it) => it.value}>
                                    {(item) => {
                                        const hovered = signal(false);
                                        const isSelected = computed(
                                            () => activeValue() === item().value,
                                        );
                                        const isDisabled = computed(() => Boolean(item().disabled));

                                        const force = useForcePress({
                                            kind: "tab",
                                            markRadius: null,
                                            disabled: isDisabled,
                                        });
                                        const pressBind = bindBaseForcePress(force, {
                                            onHoverChange: (next) => hovered.set(next),
                                        });

                                        const itemFg = computed(() => {
                                            const t = lucent.theme();
                                            if (isSelected()) return t.colors.accentText;
                                            if (hovered() && !isDisabled()) return t.colors.ink;
                                            return t.colors.inkSecondary;
                                        });

                                        const rowStyle = computed<ViewStyle>(() => {
                                            const t = lucent.theme();
                                            const collapsed = isCollapsed();
                                            return {
                                                position: "relative",
                                                flexDirection: "row",
                                                alignItems: "center",
                                                height: 32,
                                                width: collapsed ? 32 : "100%",
                                                paddingHorizontal: 0,
                                                borderRadius: LUCENT_RADII.md,
                                                backgroundColor: isSelected()
                                                    ? t.colors.accentSoft
                                                    : transparentOf(t.colors.accentSoft),
                                                opacity: isDisabled() ? DISABLED_OPACITY : 1,
                                                ...hoverStateTransition(
                                                    hovered() && !isDisabled(),
                                                    force.pressed(),
                                                    "background-color",
                                                ),
                                            };
                                        });

                                        // 悬停与按压叠加层画在选中底色之上，已选项悬停同样能叠出 fillHover。
                                        const hoverOverlayStyle = computed<ViewStyle>(() => {
                                            const t = lucent.theme();
                                            const down = force.pressed() && !isDisabled();
                                            const over = hovered() && !isDisabled();
                                            return {
                                                position: "absolute",
                                                top: 0,
                                                right: 0,
                                                bottom: 0,
                                                left: 0,
                                                borderRadius: LUCENT_RADII.md,
                                                pointerEvents: "none",
                                                backgroundColor: down
                                                    ? t.colors.fillPressed
                                                    : over
                                                      ? t.colors.fillHover
                                                      : transparentOf(t.colors.fillHover),
                                                ...hoverStateTransition(
                                                    over,
                                                    down,
                                                    "background-color",
                                                ),
                                            };
                                        });

                                        return (
                                            <Tooltip
                                                content={item().label}
                                                placement="right"
                                                offset={8}
                                                delay={300}
                                                disabled={!isCollapsed()}
                                                wrapperStyle={{
                                                    alignSelf: "stretch",
                                                    width: isCollapsed() ? 32 : "100%",
                                                }}
                                            >
                                                <View {...pressBind.capture}>
                                                    <BaseButton
                                                        testID={
                                                            props.testID
                                                                ? `${props.testID}-item-${item().value}`
                                                                : undefined
                                                        }
                                                        disabled={isDisabled()}
                                                        selected={isSelected()}
                                                        accessibilityLabel={item().label}
                                                        accessibilityState={{
                                                            current: isSelected()
                                                                ? "page"
                                                                : undefined,
                                                        }}
                                                        {...pressBind.events}
                                                        onPress={() => selectItem(item())}
                                                        focusVisibleStyle={focusRingStyle(
                                                            lucent.theme(),
                                                            LUCENT_RADII.md,
                                                        )}
                                                        style={rowStyle()}
                                                    >
                                                        <View style={hoverOverlayStyle()} />

                                                        <View
                                                            style={[
                                                                {
                                                                    flex: 1,
                                                                    flexDirection: "row",
                                                                    alignItems: "center",
                                                                    pointerEvents: "none",
                                                                },
                                                                force.scaleStyle(),
                                                            ]}
                                                        >
                                                            {/* 固定 32px 图标槽，在 48px 折叠栏中刚好居中（8 + 32 + 8 = 48） */}
                                                            <View
                                                                style={{
                                                                    width: 32,
                                                                    height: 32,
                                                                    alignItems: "center",
                                                                    justifyContent: "center",
                                                                    flexShrink: 0,
                                                                }}
                                                            >
                                                                <If when={Boolean(item().icon)}>
                                                                    <Icon
                                                                        icon={item().icon!}
                                                                        size={LUCENT_SIZES.iconMd}
                                                                        color={itemFg()}
                                                                    />
                                                                </If>
                                                            </View>

                                                            {/* 标签与计数/徽章在折叠时平滑淡出 */}
                                                            <View
                                                                style={[
                                                                    {
                                                                        flex: 1,
                                                                        flexDirection: "row",
                                                                        alignItems: "center",
                                                                        justifyContent:
                                                                            "space-between",
                                                                        paddingRight:
                                                                            LUCENT_SPACING[2],
                                                                        gap: LUCENT_SPACING[2],
                                                                    },
                                                                    labelFadeStyle(),
                                                                ]}
                                                            >
                                                                <Text
                                                                    style={lucent.textStyle("ui", {
                                                                        color: itemFg(),
                                                                        fontWeight: 500,
                                                                        numberOfLines: 1,
                                                                        flex: 1,
                                                                        ...hoverStateTransition(
                                                                            hovered() &&
                                                                                !isDisabled(),
                                                                            force.pressed(),
                                                                            "color",
                                                                        ),
                                                                    })}
                                                                >
                                                                    {item().label}
                                                                </Text>

                                                                <If
                                                                    when={
                                                                        item().badge !== undefined
                                                                    }
                                                                >
                                                                    {item().badge}
                                                                </If>

                                                                <If
                                                                    when={
                                                                        item().badge ===
                                                                            undefined &&
                                                                        item().count !== undefined
                                                                    }
                                                                >
                                                                    <Text
                                                                        style={lucent.textStyle(
                                                                            "caption",
                                                                            {
                                                                                color: lucent.theme()
                                                                                    .colors
                                                                                    .inkTertiary,
                                                                                fontVariant: [
                                                                                    "tabular-nums",
                                                                                ],
                                                                            },
                                                                        )}
                                                                    >
                                                                        {String(item().count)}
                                                                    </Text>
                                                                </If>
                                                            </View>
                                                        </View>
                                                    </BaseButton>
                                                </View>
                                            </Tooltip>
                                        );
                                    }}
                                </Each>
                            </View>
                        )}
                    </Each>
                </Scroll>

                <If when={props.footer !== undefined || Boolean(props.collapsible)}>
                    <View>
                        <View
                            style={{
                                height: 1,
                                marginHorizontal: LUCENT_SPACING[2],
                                backgroundColor: lucent.theme().colors.line,
                            }}
                        />
                        <View
                            style={{
                                padding: LUCENT_SPACING[2],
                                gap: LUCENT_SPACING[1],
                            }}
                        >
                            {props.footer}
                            <If when={Boolean(props.collapsible)}>
                                <Tooltip
                                    content="Expand sidebar"
                                    placement="right"
                                    offset={8}
                                    delay={300}
                                    disabled={!isCollapsed()}
                                    wrapperStyle={{
                                        alignSelf: "stretch",
                                        width: isCollapsed() ? 32 : "100%",
                                    }}
                                >
                                    <BaseButton
                                        testID={props.testID ? `${props.testID}-toggle` : undefined}
                                        expanded={!isCollapsed()}
                                        accessibilityLabel={
                                            isCollapsed() ? "Expand sidebar" : "Collapse sidebar"
                                        }
                                        onPress={() => setCollapsed(!isCollapsed())}
                                        hoverStyle={{
                                            backgroundColor: lucent.theme().colors.fillHover,
                                        }}
                                        activeStyle={{
                                            backgroundColor: lucent.theme().colors.fillPressed,
                                        }}
                                        focusVisibleStyle={focusRingStyle(
                                            lucent.theme(),
                                            LUCENT_RADII.md,
                                        )}
                                        style={{
                                            flexDirection: "row",
                                            alignItems: "center",
                                            height: 32,
                                            width: isCollapsed() ? 32 : "100%",
                                            borderRadius: LUCENT_RADII.md,
                                            ...stateTransition("fast", "background-color"),
                                        }}
                                    >
                                        <View
                                            style={{
                                                width: 32,
                                                height: 32,
                                                alignItems: "center",
                                                justifyContent: "center",
                                                flexShrink: 0,
                                            }}
                                        >
                                            <Icon
                                                icon={
                                                    isCollapsed() ? PanelLeftOpen : PanelLeftClose
                                                }
                                                size={LUCENT_SIZES.iconMd}
                                                color={lucent.theme().colors.inkSecondary}
                                            />
                                        </View>
                                        <View style={labelFadeStyle()}>
                                            <Text
                                                style={lucent.textStyle("ui", {
                                                    color: lucent.theme().colors.inkSecondary,
                                                    numberOfLines: 1,
                                                })}
                                            >
                                                Collapse
                                            </Text>
                                        </View>
                                    </BaseButton>
                                </Tooltip>
                            </If>
                        </View>
                    </View>
                </If>
            </View>
        </View>
    );
}
