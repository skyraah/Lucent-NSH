import {
    computed,
    effect,
    signal,
    type GestureResponderEvent,
    type PanEvent,
    type ViewRef,
    type ViewStyle,
} from "nsh";
import { pressTransition, springTransition, useDragStretch } from "../../force";
import { useControllable } from "../../internal/useControllable";
import { clamp, focusRingStyle, LUCENT_RADII, useLucent } from "../../theme";
import { getSwitchMetrics, type SwitchMetrics, type SwitchProps } from "./switchTypes";

export class SwitchController {
    private static readonly THUMB_WIDEN = 4;
    private static readonly DRAG_THRESHOLD_PX = 3;
    private static readonly SUPPRESS_CLICK_MS = 120;

    private readonly props: SwitchProps;
    private readonly lucent = useLucent();
    private readonly checkedState;
    private readonly heldSignal = signal(false);
    private readonly draggingSignal = signal(false);
    private readonly dragProgressSignal = signal<number | null>(null);
    private readonly dragStretch = useDragStretch({ axis: "x" });

    private readonly metricsMemo;
    private readonly progressMemo;
    private readonly trackStyleMemo;
    private readonly thumbStyleMemo;
    private readonly focusVisibleStyleMemo;

    private dragStartX = 0;
    private dragStartProgress = 0;
    private panActive = false;
    private suppressToggleUntil = 0;
    private trackWrapRef: ViewRef | undefined;
    private initialized = false;

    constructor(props: SwitchProps) {
        this.props = props;
        this.checkedState = useControllable<boolean>({
            value: () =>
                this.props.checked === undefined ? undefined : Boolean(this.props.checked),
            defaultValue: Boolean(this.props.defaultChecked),
        });

        this.metricsMemo = computed(() => getSwitchMetrics(this.props.size ?? "md"));
        this.progressMemo = computed(() => {
            const dp = this.dragProgressSignal();
            return dp !== null ? dp : this.checked ? 1 : 0;
        });

        // 切换或按住圆钮时通过 `animateLayout` 补间圆钮 left/width 变化；
        // 拖拽期间必须跳过，否则布局弹簧会和实时跟手坐标抢控制权导致抖动。
        effect(() => {
            const _c = this.checked;
            const isHeld = this.heldSignal();
            const t = this.lucent.theme();
            if (!this.initialized) {
                this.initialized = true;
                return;
            }
            if (!this.draggingSignal() && !t.reducedMotion) {
                this.trackWrapRef?.animateLayout(
                    isHeld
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

        this.trackStyleMemo = computed<ViewStyle>(() => {
            const t = this.lucent.theme();
            const m = this.metrics;
            const active = this.progress >= 0.5;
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

        // 按住时圆钮加宽 4px × theme.force，并利用 `left = hair + (travel + thumb - width) * p` 锚定远端边缘，
        // 使关闭态向右伸展、开启态向左伸展，始终朝切换行进方向拉长。
        // 拖拽期间关闭 CSS transition，松手切回弹簧过渡让速度拉伸自然回弹。
        this.thumbStyleMemo = computed<ViewStyle>(() => {
            const t = this.lucent.theme();
            const m = this.metrics;
            const p = this.progress;
            const isHeld = this.heldSignal() && !this.props.disabled;
            const widen = isHeld && !t.reducedMotion ? SwitchController.THUMB_WIDEN * t.force : 0;
            const width = m.thumb + widen;
            const left = m.hair + (m.travel + m.thumb - width) * p;
            const stretch = this.dragStretch.state();

            const transitionStyle = this.draggingSignal()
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

        this.focusVisibleStyleMemo = computed<ViewStyle>(() =>
            focusRingStyle(this.lucent.theme(), LUCENT_RADII.full),
        );
    }

    get checked(): boolean {
        return this.checkedState.value();
    }

    get metrics(): SwitchMetrics {
        return this.metricsMemo();
    }

    get progress(): number {
        return this.progressMemo();
    }

    get trackStyle(): ViewStyle {
        return this.trackStyleMemo();
    }

    get thumbStyle(): ViewStyle {
        return this.thumbStyleMemo();
    }

    get focusVisibleStyle(): ViewStyle {
        return this.focusVisibleStyleMemo();
    }

    setTrackWrapRef(ref: ViewRef | undefined): void {
        this.trackWrapRef = ref;
    }

    handleTouchStart(e: GestureResponderEvent): void {
        if (this.props.disabled) return;
        this.heldSignal.set(true);
        this.panActive = false;
        this.dragStartX = e.pageX;
        this.dragStartProgress = this.checked ? 1 : 0;
        this.dragStretch.reset();
        this.dragStretch.updatePosition(e.pageX, 0, e.timestamp);
    }

    // 触摸流与 Pan 手势并行监听：`panActive` 一旦置位，touchEnd/touchCancel 就不再重复提交，
    // 确保桌面与移动平台都能完整处理超过 3px 的拖拽切换而不会双触发。
    handleTouchMove(e: GestureResponderEvent): void {
        if (this.props.disabled || !this.heldSignal()) return;
        const dx = e.pageX - this.dragStartX;
        if (!this.draggingSignal() && Math.abs(dx) >= SwitchController.DRAG_THRESHOLD_PX) {
            this.draggingSignal.set(true);
        }
        if (this.draggingSignal()) {
            const nextP = clamp(this.dragStartProgress + dx / this.metrics.travel, 0, 1);
            this.dragProgressSignal.set(nextP);
            this.dragStretch.updatePosition(e.pageX, 0, e.timestamp);
        }
    }

    handleTouchEnd(cancelled: boolean): void {
        if (!this.panActive) {
            this.finishDrag(cancelled);
        }
    }

    handlePanStart(e: PanEvent): void {
        if (this.props.disabled) return;
        this.heldSignal.set(true);
        this.panActive = true;
        this.draggingSignal.set(true);
        this.dragStartX = e.origin.x;
        this.dragStartProgress = this.checked ? 1 : 0;
        this.dragProgressSignal.set(
            clamp(this.dragStartProgress + e.translation.x / this.metrics.travel, 0, 1),
        );
        this.dragStretch.updateVelocity(e.velocity.x, 0);
    }

    handlePanEnd(e: PanEvent): void {
        if (!this.panActive && !this.draggingSignal()) return;
        const finalP = clamp(this.dragStartProgress + e.translation.x / this.metrics.travel, 0, 1);
        this.finishDrag(e.cancelled, finalP);
    }

    handleMouseLeave(): void {
        if (this.heldSignal() && !this.draggingSignal()) {
            this.heldSignal.set(false);
        }
    }

    handleBaseChange(next: boolean): void {
        if (performance.now() < this.suppressToggleUntil || this.draggingSignal()) return;
        this.commitChecked(next);
    }

    handleLabelPress(): void {
        if (
            performance.now() < this.suppressToggleUntil ||
            this.draggingSignal() ||
            this.props.disabled
        ) {
            return;
        }
        this.commitChecked(!this.checked);
    }

    private commitChecked(next: boolean): void {
        if (this.props.disabled) return;
        this.checkedState.setValue(next);
        this.props.onChange?.(next);
    }

    // 拖拽结束后开启 120ms 的点击抑制窗口，防止松手紧接着派发的 `BaseSwitch.onChange` 或标签 `onPress`
    // 把刚刚按过半阈值提交的状态又翻转回去。未过半或取消时直接置空 dragProgress，交由布局弹簧弹回。
    private finishDrag(cancelled: boolean, overrideProgress?: number): void {
        const wasDragging = this.draggingSignal() || overrideProgress !== undefined;
        const finalP =
            overrideProgress !== undefined ? overrideProgress : this.dragProgressSignal();
        this.heldSignal.set(false);
        this.panActive = false;
        this.draggingSignal.set(false);
        this.dragProgressSignal.set(null);
        this.dragStretch.release();

        if (wasDragging && finalP !== null) {
            this.suppressToggleUntil = performance.now() + SwitchController.SUPPRESS_CLICK_MS;
            if (!cancelled) {
                const nextChecked = finalP >= 0.5;
                if (nextChecked !== this.checked) {
                    this.commitChecked(nextChecked);
                }
            }
        }
    }
}
