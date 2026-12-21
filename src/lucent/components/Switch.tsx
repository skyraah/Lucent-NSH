/** Lucent 胶囊开关，支持点击与拖动过半切换、按住向行进方向拉宽及拖拽速度拉伸。 */

import {
    computed,
    effect,
    signal,
    View,
    type GestureResponderEvent,
    type JSX,
    type PanEvent,
    type StyleProp,
    type ViewRef,
    type ViewStyle,
} from "nsh";
import { Switch as BaseSwitch } from "nsh/base";
import { pressTransition, springTransition, useDragStretch } from "../force";
import { ChoiceLabel } from "../internal/ChoiceLabel";
import { useControllable } from "../internal/useControllable";
import {
    clamp,
    DISABLED_OPACITY,
    focusRingStyle,
    LUCENT_RADII,
    LUCENT_SPACING,
    useLucent,
} from "../theme";

export type SwitchSize = "sm" | "md";

export interface SwitchProps {
    checked?: boolean;
    defaultChecked?: boolean;
    /** 点击、键盘或拖动超过 50% 切换状态时触发。 */
    onChange?: (checked: boolean) => void;
    label?: string;
    description?: string;
    /** 尺寸预设：`sm`（28×16）或 `md`（36×20，默认）。 */
    size?: SwitchSize;
    disabled?: boolean;
    class?: string;
    style?: StyleProp<ViewStyle>;
    testID?: string;
    accessibilityLabel?: string;
}

const THUMB_WIDEN = 4;

/**
 * 根据开关尺寸预设计算轨道宽高、圆钮直径与可滑动行程。
 *
 * @param size - 开关尺寸预设（`"sm"` 或 `"md"`）
 */
function getMetrics(size: SwitchSize) {
    const hair = LUCENT_SPACING.hair;
    if (size === "sm") {
        const width = 28;
        const height = 16;
        const thumb = height - hair * 2;
        return { width, height, hair, thumb, travel: width - hair * 2 - thumb };
    }
    const width = 36;
    const height = 20;
    const thumb = height - hair * 2;
    return { width, height, hair, thumb, travel: width - hair * 2 - thumb };
}

/**
 * Lucent 36×20px 胶囊开关，基于 `nsh/base` 的 `Switch` 薄封装。
 * 支持点击/键盘切换与拖动切换（超过 50% 松手切换，未过半弹回），
 * 按住时圆钮向行进方向拉宽 4px，拖动时叠加 `useDragStretch`（最多 6% × 主题受力）。
 */
export function Switch(props: SwitchProps): JSX.Element {
    const lucent = useLucent();
    const checkedState = useControllable<boolean>({
        value: () => (props.checked === undefined ? undefined : Boolean(props.checked)),
        defaultValue: Boolean(props.defaultChecked),
    });
    const held = signal(false);
    const dragging = signal(false);
    const dragProgress = signal<number | null>(null);

    const dragStretch = useDragStretch({ axis: "x" });

    let dragStartX = 0;
    let dragStartProgress = 0;
    let panActive = false;
    let suppressToggleUntil = 0;

    const isChecked = checkedState.value;
    const metrics = computed(() => getMetrics(props.size ?? "md"));

    let trackWrapRef: ViewRef | undefined;
    let initialized = false;
    effect(() => {
        const _c = isChecked();
        const _h = held();
        const t = lucent.theme();
        if (!initialized) {
            initialized = true;
            return;
        }
        if (!dragging() && !t.reducedMotion) {
            trackWrapRef?.animateLayout(
                _h
                    ? {
                          type: "bezier",
                          duration: t.motion.durationInstant,
                          bezier: [...t.motion.bezierStandard],
                      }
                    : {
                          type: "spring",
                          stiffness: t.motion.springStiffness,
                          damping: t.springDamping,
                          mass: 1,
                      },
            );
        }
    });

    const commitChecked = (next: boolean) => {
        if (props.disabled) return;
        checkedState.setValue(next);
        props.onChange?.(next);
    };

    const progress = computed(() => {
        const dp = dragProgress();
        if (dp !== null) return dp;
        return isChecked() ? 1 : 0;
    });

    const handleTouchStart = (e: GestureResponderEvent) => {
        if (props.disabled) return;
        held.set(true);
        panActive = false;
        dragStartX = e.pageX;
        dragStartProgress = isChecked() ? 1 : 0;
        dragStretch.reset();
        dragStretch.updatePosition(e.pageX, 0, e.timestamp);
    };

    const handleTouchMove = (e: GestureResponderEvent) => {
        if (props.disabled || !held()) return;
        const dx = e.pageX - dragStartX;
        if (!dragging() && Math.abs(dx) >= 3) {
            dragging.set(true);
        }
        if (dragging()) {
            const m = metrics();
            const nextP = clamp(dragStartProgress + dx / m.travel, 0, 1);
            dragProgress.set(nextP);
            dragStretch.updatePosition(e.pageX, 0, e.timestamp);
        }
    };

    const finishDrag = (cancelled: boolean, overrideProgress?: number) => {
        const wasDragging = dragging() || overrideProgress !== undefined;
        const finalP = overrideProgress !== undefined ? overrideProgress : dragProgress();
        held.set(false);
        panActive = false;
        dragging.set(false);
        dragProgress.set(null);
        dragStretch.release();

        if (wasDragging && finalP !== null) {
            suppressToggleUntil = performance.now() + 120;
            if (!cancelled) {
                const nextChecked = finalP >= 0.5;
                if (nextChecked !== isChecked()) {
                    commitChecked(nextChecked);
                }
            }
        }
    };

    const handlePanStart = (e: PanEvent) => {
        if (props.disabled) return;
        held.set(true);
        panActive = true;
        dragging.set(true);
        dragStartX = e.origin.x;
        dragStartProgress = isChecked() ? 1 : 0;
        const m = metrics();
        dragProgress.set(clamp(dragStartProgress + e.translation.x / m.travel, 0, 1));
        dragStretch.updateVelocity(e.velocity.x, 0);
    };

    const handlePanEnd = (e: PanEvent) => {
        if (!panActive && !dragging()) return;
        const m = metrics();
        const finalP = clamp(dragStartProgress + e.translation.x / m.travel, 0, 1);
        finishDrag(e.cancelled, finalP);
    };

    const trackStyle = computed<ViewStyle>(() => {
        const t = lucent.theme();
        const m = metrics();
        const active = progress() >= 0.5;
        return {
            position: "relative",
            width: m.width,
            height: m.height,
            borderRadius: LUCENT_RADII.full,
            backgroundColor: active ? t.colors.trackActive : t.colors.track,
            padding: 0,
            overflow: "visible",
            transitionProperty: "background-color",
            transitionDuration: t.reducedMotion ? 0 : t.motion.durationFast,
            transitionTimingFunction: t.motion.easeStandard,
        };
    });

    const thumbStyle = computed<ViewStyle>(() => {
        const t = lucent.theme();
        const m = metrics();
        const p = progress();
        const isHeld = held() && !props.disabled;
        const widen = isHeld && !t.reducedMotion ? THUMB_WIDEN * t.force : 0;
        const width = m.thumb + widen;
        // 按住变宽时锚定远端边缘，让圆钮始终朝行进方向伸展
        const left = m.hair + (m.travel + m.thumb - width) * p;
        const stretch = dragStretch.state();

        const transitionStyle = dragging()
            ? { transitionProperty: "none", transitionDuration: 0 }
            : isHeld
              ? pressTransition("transform", t.reducedMotion)
              : springTransition(t.mode, "transform", t.reducedMotion);

        return {
            position: "absolute",
            top: m.hair,
            left,
            width,
            height: m.thumb,
            borderRadius: LUCENT_RADII.full,
            backgroundColor: t.colors.thumb,
            boxShadow: t.elevation.shadowSm,
            transformOrigin: "50% 50%",
            transform: t.reducedMotion
                ? undefined
                : [{ scaleX: stretch.scaleX }, { scaleY: stretch.scaleY }],
            ...transitionStyle,
        };
    });

    const focusVisibleStyle = computed<ViewStyle>(() =>
        focusRingStyle(lucent.theme(), LUCENT_RADII.full),
    );

    return (
        <View
            ref={(r) => {
                trackWrapRef = r;
            }}
            testID={props.testID ? `${props.testID}-wrap` : undefined}
            class={props.class}
            style={[
                {
                    flexDirection: "row",
                    alignItems: props.description ? "flex-start" : "center",
                    gap: LUCENT_SPACING[2],
                    opacity: props.disabled ? DISABLED_OPACITY : 1,
                },
                props.style,
            ]}
            panActivation={{ activeOffsetX: 3, failOffsetY: 16 }}
            onTouchStartCapture={handleTouchStart}
            onTouchMoveCapture={handleTouchMove}
            onTouchEndCapture={() => {
                if (!panActive) finishDrag(false);
            }}
            onTouchCancelCapture={() => {
                if (!panActive) finishDrag(true);
            }}
            onPanStart={handlePanStart}
            onPanEnd={handlePanEnd}
            onMouseLeave={() => {
                if (held() && !dragging()) held.set(false);
            }}
        >
            <BaseSwitch
                testID={props.testID}
                checked={isChecked()}
                disabled={props.disabled}
                hitSlop={6}
                accessibilityLabel={props.accessibilityLabel ?? props.label}
                onChange={(e) => {
                    if (performance.now() < suppressToggleUntil || dragging()) return;
                    commitChecked(e.checked);
                }}
                focusVisibleStyle={focusVisibleStyle()}
                style={{
                    borderRadius: LUCENT_RADII.full,
                    flexShrink: 0,
                    marginTop: props.description ? 2 : 0,
                }}
                trackStyle={trackStyle()}
                thumbStyle={thumbStyle()}
            />

            <ChoiceLabel
                label={props.label}
                description={props.description}
                onPress={() => {
                    if (performance.now() < suppressToggleUntil || dragging() || props.disabled)
                        return;
                    commitChecked(!isChecked());
                }}
            />
        </View>
    );
}
