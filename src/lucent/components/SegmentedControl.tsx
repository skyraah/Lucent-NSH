/** Lucent 分段控制器，基于 `nsh/base` `Tabs`/`Tab` 提供方向键与单停靠点焦点导航，并保留同心圆角连续滑块与拖拽拉伸手感。 */

import {
    computed,
    effect,
    signal,
    Text,
    View,
    type Bounds,
    type GestureResponderEvent,
    type JSX,
    type PanEvent,
    type StyleProp,
    type ViewRef,
    type ViewStyle,
} from "nsh";
import { Tab as BaseTab, Tabs as BaseTabs } from "nsh/base";
import {
    hoverStateTransition,
    pressTransition,
    springTransition,
    useDragStretch,
    useForcePress,
} from "../force";
import { Icon, type LucideIconNode } from "../icons";
import { getControlFieldHeight, type ControlFieldSize } from "../internal/FieldFrame";
import { useControllable } from "../internal/useControllable";
import {
    clamp,
    DISABLED_OPACITY,
    focusRingStyle,
    LUCENT_RADII,
    LUCENT_SIZES,
    LUCENT_SPACING,
    useLucent,
} from "../theme";

export type SegmentedControlSize = ControlFieldSize;

export interface SegmentedItem<T extends string = string> {
    value: T;
    label?: string;
    icon?: LucideIconNode;
    disabled?: boolean;
}

export interface SegmentedControlProps<T extends string = string> {
    /** 互斥分段选项列表（通常为 2–5 项）。 */
    items: readonly SegmentedItem<T>[];
    value?: T;
    defaultValue?: T;
    onChange?: (value: T) => void;
    /** 高度预设：`sm`（28px）、`md`（32px，默认）、`lg`（40px）。 */
    size?: SegmentedControlSize;
    /** 撑满父容器宽度，使各分段等宽排布。 */
    block?: boolean;
    disabled?: boolean;
    class?: string;
    style?: StyleProp<ViewStyle>;
    testID?: string;
    accessibilityLabel?: string;
}

interface SegmentRect {
    left: number;
    width: number;
}

/**
 * 根据分段控制器尺寸预设返回高度、同心圆角及内边距度量。
 * 全尺寸统一采用 `md`（8px）外圆角、`sm`（6px）同心滑块圆角、12px 水平内边距与 16px 图标。
 *
 * @param size - 分段控制器尺寸预设（`"sm"`、`"md"` 或 `"lg"`）
 */
function getSizeMetrics(size: SegmentedControlSize) {
    return {
        height: getControlFieldHeight(size),
        outerRadius: LUCENT_RADII.md,
        innerRadius: LUCENT_RADII.sm,
        paddingHorizontal: LUCENT_SPACING[3],
        iconSize: LUCENT_SIZES.iconMd,
    };
}

/**
 * 渲染分段控制器，提供同心圆角连续滑动块、拖拽拉伸与方向键焦点导航。
 * 基于 `nsh/base` `Tabs`/`Tab` 承接方向键、Home/End 与无障碍语义，采用 `track` 底色、
 * 2px（`hair`）内边距与带 `shadow-sm` 的 `raised` 滑块，按压时带 `0.96` 受力缩放。
 */
export function SegmentedControl<T extends string = string>(
    props: SegmentedControlProps<T>,
): JSX.Element {
    const lucent = useLucent();
    const hair = LUCENT_SPACING.hair;

    const valueState = useControllable<T>({
        value: () => props.value,
        defaultValue: (props.defaultValue ?? props.items[0]?.value ?? "") as T,
    });
    const rects = signal<Record<string, SegmentRect>>({});
    const dragging = signal(false);
    const dragLeft = signal<number | null>(null);
    const dragWidth = signal<number | null>(null);
    const pressedValue = signal<T | null>(null);

    const dragStretch = useDragStretch({ axis: "x" });
    const thumbPress = useForcePress({
        kind: "segment",
        markRadius: null,
        disabled: () => Boolean(props.disabled),
    });

    let dragStartPageX = 0;
    let dragStartThumbLeft = 0;
    let suppressNextPress = false;

    const selectedValue = valueState.value;
    const metrics = computed(() => getSizeMetrics(props.size ?? "md"));

    let thumbRef: ViewRef | undefined;
    let thumbInitialized = false;
    effect(() => {
        const _v = selectedValue();
        const t = lucent.theme();
        if (!thumbInitialized) {
            thumbInitialized = true;
            return;
        }
        if (!dragging() && !t.reducedMotion) {
            thumbRef?.animateLayout({
                type: "spring",
                stiffness: t.motion.springStiffness,
                damping: t.springDamping,
                mass: 1,
            });
        }
    });

    const commitValue = (next: T) => {
        if (props.disabled) return;
        const item = props.items.find((it) => it.value === next);
        if (!item || item.disabled) return;
        const prev = selectedValue();
        valueState.setValue(next);
        if (next !== prev) {
            props.onChange?.(next);
        }
    };

    const orderedRects = computed(() => {
        const map = rects();
        return props.items
            .map((item) => ({ item, rect: map[item.value] }))
            .filter((entry): entry is { item: SegmentedItem<T>; rect: SegmentRect } =>
                Boolean(entry.rect),
            );
    });

    const widthAtLeft = (x: number): number => {
        const list = orderedRects();
        if (list.length === 0) return 0;
        for (let i = 0; i < list.length - 1; i++) {
            const a = list[i].rect;
            const b = list[i + 1].rect;
            if (x <= b.left) {
                const span = b.left - a.left;
                const t = span > 0 ? clamp((x - a.left) / span, 0, 1) : 0;
                return a.width + (b.width - a.width) * t;
            }
        }
        return list[list.length - 1].rect.width;
    };

    const nearestItemAt = (left: number, width: number): SegmentedItem<T> | undefined => {
        const list = orderedRects().filter((e) => !e.item.disabled);
        if (list.length === 0) return undefined;
        const center = left + width / 2;
        let best = list[0];
        let bestDist = Infinity;
        for (const entry of list) {
            const dist = Math.abs(entry.rect.left + entry.rect.width / 2 - center);
            if (dist < bestDist) {
                bestDist = dist;
                best = entry;
            }
        }
        return best.item;
    };

    const activeRect = computed<SegmentRect | null>(() => {
        const map = rects();
        return map[selectedValue()] ?? null;
    });

    const litValue = computed<T>(() => {
        if (dragging()) {
            const dl = dragLeft();
            const dw = dragWidth();
            if (dl !== null && dw !== null) {
                const near = nearestItemAt(dl, dw);
                if (near) return near.value;
            }
        }
        return selectedValue();
    });

    const updateDragFromDelta = (dx: number) => {
        const list = orderedRects();
        if (list.length === 0) return;
        const minX = list[0].rect.left;
        const maxX = list[list.length - 1].rect.left;
        const nextLeft = clamp(dragStartThumbLeft + dx, minX, maxX);
        dragLeft.set(nextLeft);
        dragWidth.set(widthAtLeft(nextLeft));
    };

    const finishDrag = (cancelled: boolean) => {
        const wasDragging = dragging();
        const dl = dragLeft();
        const dw = dragWidth();
        dragging.set(false);
        dragLeft.set(null);
        dragWidth.set(null);
        dragStretch.release();
        thumbPress.release();
        pressedValue.set(null);

        if (wasDragging && dl !== null && dw !== null) {
            suppressNextPress = true;
            queueMicrotask(() => {
                suppressNextPress = false;
            });
            if (!cancelled) {
                const nearest = nearestItemAt(dl, dw);
                if (nearest) {
                    commitValue(nearest.value);
                }
            }
        }
    };

    const handleTouchStart = (e: GestureResponderEvent) => {
        if (props.disabled) return;
        const r = activeRect();
        if (!r) return;
        dragStartPageX = e.pageX;
        dragStartThumbLeft = r.left;
        dragStretch.reset();
        dragStretch.updatePosition(e.pageX, 0, e.timestamp);
    };

    const handleTouchMove = (e: GestureResponderEvent) => {
        if (props.disabled) return;
        const dx = e.pageX - dragStartPageX;
        if (!dragging() && Math.abs(dx) >= 4) {
            dragging.set(true);
        }
        if (dragging()) {
            updateDragFromDelta(dx);
            dragStretch.updatePosition(e.pageX, 0, e.timestamp);
        }
    };

    const handlePanStart = (e: PanEvent) => {
        if (props.disabled) return;
        const r = activeRect();
        if (!r) return;
        dragStartPageX = e.origin.x;
        dragStartThumbLeft = r.left;
        dragging.set(true);
        updateDragFromDelta(e.translation.x);
        dragStretch.updateVelocity(e.velocity.x, 0);
    };

    const handlePanEnd = (e: PanEvent) => {
        if (!dragging()) return;
        updateDragFromDelta(e.translation.x);
        finishDrag(e.cancelled);
    };

    const thumbStyle = computed<ViewStyle>(() => {
        const t = lucent.theme();
        const m = metrics();
        const r = activeRect();
        const left = dragging() ? (dragLeft() ?? r?.left ?? 0) : (r?.left ?? 0);
        const width = dragging() ? (dragWidth() ?? r?.width ?? 0) : (r?.width ?? 0);
        const stretch = dragStretch.state();
        const isGripped = thumbPress.pressed() || dragging();
        const s = thumbPress.scale();

        const transition = dragging()
            ? { transitionProperty: "none", transitionDuration: 0 }
            : thumbPress.pressed()
              ? pressTransition("transform, box-shadow", t.reducedMotion)
              : springTransition(t.mode, "transform, box-shadow", t.reducedMotion);

        return {
            position: "absolute",
            top: hair,
            bottom: hair,
            left: hair + left,
            width,
            borderRadius: m.innerRadius,
            backgroundColor: t.colors.raised,
            borderWidth: 1,
            borderStyle: "solid",
            borderColor: t.colors.line,
            boxShadow: isGripped ? t.elevation.shadowXs : t.elevation.shadowSm,
            opacity: width > 0 ? 1 : 0,
            pointerEvents: "none",
            transformOrigin: thumbPress.transformOrigin(),
            transform: t.reducedMotion
                ? undefined
                : [{ scaleX: s * stretch.scaleX }, { scaleY: s * stretch.scaleY }],
            ...transition,
        };
    });

    const recordLayout = (value: T, bounds: Bounds) => {
        const prev = rects()[value];
        if (
            prev &&
            Math.abs(prev.left - bounds.origin.x) < 0.25 &&
            Math.abs(prev.width - bounds.size.width) < 0.25
        ) {
            return;
        }
        rects.update((map) => ({
            ...map,
            [value]: { left: bounds.origin.x, width: bounds.size.width },
        }));
    };

    return (
        <View
            testID={props.testID}
            class={props.class}
            panActivation={{ activeOffsetX: 4, failOffsetY: 16 }}
            onTouchStartCapture={handleTouchStart}
            onTouchMoveCapture={handleTouchMove}
            onTouchEndCapture={() => finishDrag(false)}
            onTouchCancelCapture={() => finishDrag(true)}
            onPanStart={handlePanStart}
            onPanEnd={handlePanEnd}
            style={[
                {
                    position: "relative",
                    flexDirection: "row",
                    alignItems: "stretch",
                    alignSelf: props.block ? "stretch" : "flex-start",
                    height: metrics().height,
                    padding: hair,
                    borderRadius: metrics().outerRadius,
                    backgroundColor: lucent.theme().colors.track,
                    opacity: props.disabled ? DISABLED_OPACITY : 1,
                },
                props.style,
            ]}
        >
            {/* 唯一连续滑动的 raised 滑块 */}
            <View
                ref={(r) => {
                    thumbRef = r;
                }}
                testID={props.testID ? `${props.testID}-thumb` : undefined}
                style={thumbStyle()}
            />

            <BaseTabs
                orientation="horizontal"
                accessibilityLabel={props.accessibilityLabel}
                style={{
                    flexDirection: "row",
                    alignItems: "stretch",
                    flex: props.block ? 1 : undefined,
                }}
            >
                <Each of={props.items} key={(it) => it.value}>
                    {(item) => {
                        const hovered = signal(false);
                        const isSelected = computed(() => litValue() === item().value);
                        const isItemDisabled = computed(() =>
                            Boolean(props.disabled || item().disabled),
                        );
                        const isPressed = computed(() => pressedValue() === item().value);

                        const contentColor = computed(() => {
                            const c = lucent.theme().colors;
                            if (isSelected() || (hovered() && !isItemDisabled())) return c.ink;
                            return c.inkSecondary;
                        });

                        const itemScaleStyle = computed<ViewStyle>(() => {
                            const t = lucent.theme();
                            const pressScale =
                                isPressed() && !t.reducedMotion ? 1 - (1 - 0.96) * t.force : 1;
                            const transition = isPressed()
                                ? pressTransition("transform", t.reducedMotion)
                                : springTransition(t.mode, "transform", t.reducedMotion);
                            return {
                                flexDirection: "row",
                                alignItems: "center",
                                justifyContent: "center",
                                gap: 6,
                                pointerEvents: "none",
                                transform: t.reducedMotion ? undefined : [{ scale: pressScale }],
                                ...transition,
                            };
                        });

                        const itemStyle = computed<ViewStyle>(() => {
                            const m = metrics();
                            return {
                                flex: props.block ? 1 : undefined,
                                flexDirection: "row",
                                alignItems: "center",
                                justifyContent: "center",
                                height: "100%",
                                paddingHorizontal: m.paddingHorizontal,
                                borderRadius: m.innerRadius,
                                opacity: item().disabled && !props.disabled ? DISABLED_OPACITY : 1,
                            };
                        });

                        return (
                            <View
                                onLayout={(e) => recordLayout(item().value, e.bounds)}
                                onTouchStartCapture={(e) => {
                                    if (isItemDisabled()) return;
                                    pressedValue.set(item().value);
                                    if (item().value === selectedValue()) {
                                        thumbPress.pressDown({
                                            x: e.locationX,
                                            y: e.locationY,
                                        });
                                    }
                                }}
                                onTouchEndCapture={() => {
                                    pressedValue.set(null);
                                    thumbPress.release();
                                }}
                                onTouchCancelCapture={() => {
                                    pressedValue.set(null);
                                    thumbPress.release();
                                }}
                                style={{
                                    flex: props.block ? 1 : undefined,
                                    height: "100%",
                                }}
                            >
                                <BaseTab
                                    testID={
                                        props.testID
                                            ? `${props.testID}-item-${item().value}`
                                            : undefined
                                    }
                                    selected={selectedValue() === item().value}
                                    disabled={isItemDisabled()}
                                    accessibilityLabel={item().label ?? item().value}
                                    focusVisibleStyle={focusRingStyle(
                                        lucent.theme(),
                                        metrics().innerRadius,
                                    )}
                                    onMouseEnter={() => hovered.set(true)}
                                    onMouseLeave={() => {
                                        hovered.set(false);
                                        if (isPressed()) {
                                            pressedValue.set(null);
                                            thumbPress.release();
                                        }
                                    }}
                                    onMouseUp={() => {
                                        pressedValue.set(null);
                                        thumbPress.release();
                                    }}
                                    onPress={() => {
                                        if (suppressNextPress || dragging() || isItemDisabled())
                                            return;
                                        commitValue(item().value);
                                    }}
                                    style={itemStyle()}
                                >
                                    <View style={itemScaleStyle()}>
                                        <If when={Boolean(item().icon)}>
                                            <Icon
                                                icon={item().icon!}
                                                size={metrics().iconSize}
                                                color={contentColor()}
                                            />
                                        </If>
                                        <If when={Boolean(item().label)}>
                                            <Text
                                                style={lucent.textStyle("ui", {
                                                    color: contentColor(),
                                                    ...hoverStateTransition(
                                                        hovered() && !isItemDisabled(),
                                                        isPressed(),
                                                        "color",
                                                    ),
                                                })}
                                            >
                                                {item().label}
                                            </Text>
                                        </If>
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
