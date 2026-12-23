import { cleanup, computed, effect, signal, type Bounds, type ViewRef, type ViewStyle } from "nsh";
import { useControllable } from "../../internal/useControllable";
import { focusRingStyle, LUCENT_RADII, useLucent } from "../../theme";
import { type TabBounds, type TabsProps, type TabsVariant } from "./tabsTypes";

export class TabsController<T extends string = string> {
    private static readonly TRAIL_DELAY_MS = 50;
    private static readonly LAYOUT_EPSILON = 0.25;

    readonly lucent = useLucent();

    private readonly props: TabsProps<T>;
    private readonly valueState;
    private readonly rectsSignal = signal<Record<string, TabBounds>>({});
    private readonly indicatorLeftSignal = signal(0);
    private readonly indicatorRightSignal = signal(0);
    private readonly placedSignal = signal(false);

    private readonly variantMemo;
    private readonly indicatorStyleMemo;

    private trailTimer: number | undefined;
    private indicatorRef: ViewRef | undefined;

    constructor(props: TabsProps<T>) {
        this.props = props;
        this.valueState = useControllable<T>({
            value: () => this.props.value,
            defaultValue: (this.props.defaultValue ?? this.props.items[0]?.value ?? "") as T,
        });

        cleanup(() => this.clearTrailTimer());

        this.variantMemo = computed<TabsVariant>(() => this.props.variant ?? "underline");

        // 流动指示条分两步推进：先按运动方向移动前缘，约 50ms 后再启动后缘跟上，形成轻微拉长再收敛的手感。
        // 首次测量只直接落位并置 `placed=true`，防止页面首帧从 left=0 横扫过来；
        // 快速连点切换时必须先清理上一次 `trailTimer`，避免旧定时器的后缘坐标把新目标扯偏。
        effect(() => {
            const val = this.activeValue;
            const target = this.rectsSignal()[val];
            if (!target) return;

            const reduced = this.lucent.theme().reducedMotion;

            if (!this.placedSignal()) {
                this.indicatorLeftSignal.set(target.left);
                this.indicatorRightSignal.set(target.right);
                this.placedSignal.set(true);
                return;
            }

            const curLeft = this.indicatorLeftSignal();
            const curRight = this.indicatorRightSignal();
            if (
                Math.abs(curLeft - target.left) < TabsController.LAYOUT_EPSILON &&
                Math.abs(curRight - target.right) < TabsController.LAYOUT_EPSILON
            ) {
                return;
            }

            this.clearTrailTimer();

            if (reduced) {
                this.indicatorLeftSignal.set(target.left);
                this.indicatorRightSignal.set(target.right);
                return;
            }

            const movingForward = target.left + target.right >= curLeft + curRight;
            if (movingForward) {
                this.animateIndicator();
                this.indicatorRightSignal.set(target.right);
                this.trailTimer = setTimeout(() => {
                    this.trailTimer = undefined;
                    this.animateIndicator();
                    this.indicatorLeftSignal.set(target.left);
                }, TabsController.TRAIL_DELAY_MS);
            } else {
                this.animateIndicator();
                this.indicatorLeftSignal.set(target.left);
                this.trailTimer = setTimeout(() => {
                    this.trailTimer = undefined;
                    this.animateIndicator();
                    this.indicatorRightSignal.set(target.right);
                }, TabsController.TRAIL_DELAY_MS);
            }
        });

        this.indicatorStyleMemo = computed<ViewStyle>(() => {
            const t = this.lucent.theme();
            const left = this.indicatorLeftSignal();
            const width = Math.max(0, this.indicatorRightSignal() - left);
            const isPill = this.isPill;

            if (isPill) {
                return {
                    position: "absolute",
                    left,
                    width,
                    top: 0,
                    bottom: 0,
                    borderRadius: LUCENT_RADII.sm,
                    backgroundColor: t.colors.fillPressed,
                    opacity: this.placedSignal() && width > 0 ? 1 : 0,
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
                opacity: this.placedSignal() && width > 0 ? 1 : 0,
                pointerEvents: "none",
            };
        });
    }

    get activeValue(): T {
        return this.valueState.value();
    }

    get variant(): TabsVariant {
        return this.variantMemo();
    }

    get isPill(): boolean {
        return this.variant === "pill";
    }

    get tabRadius(): number {
        return this.isPill ? LUCENT_RADII.sm : LUCENT_RADII.md;
    }

    get indicatorStyle(): ViewStyle {
        return this.indicatorStyleMemo();
    }

    get focusVisibleStyle(): ViewStyle {
        return focusRingStyle(this.lucent.theme(), this.tabRadius);
    }

    setIndicatorRef(ref: ViewRef | undefined): void {
        this.indicatorRef = ref;
    }

    selectTab(val: T): void {
        const item = this.props.items.find((it) => it.value === val);
        if (!item || item.disabled) return;
        const prev = this.activeValue;
        this.valueState.setValue(val);
        if (val !== prev) {
            this.props.onChange?.(val);
        }
    }

    recordTabLayout(val: T, bounds: Bounds): void {
        const left = bounds.origin.x;
        const right = left + bounds.size.width;
        const prev = this.rectsSignal()[val];
        if (
            prev &&
            Math.abs(prev.left - left) < TabsController.LAYOUT_EPSILON &&
            Math.abs(prev.right - right) < TabsController.LAYOUT_EPSILON
        ) {
            return;
        }
        this.rectsSignal.update((map) => ({
            ...map,
            [val]: { left, right },
        }));
    }

    private clearTrailTimer(): void {
        if (this.trailTimer !== undefined) {
            clearTimeout(this.trailTimer);
            this.trailTimer = undefined;
        }
    }

    private animateIndicator(): void {
        const t = this.lucent.theme();
        if (!t.reducedMotion) {
            this.indicatorRef?.animateLayout({
                type: "spring",
                stiffness: t.motion.springStiffness,
                damping: t.springDamping,
                mass: 1,
            });
        }
    }
}
