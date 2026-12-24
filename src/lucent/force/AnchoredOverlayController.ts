import {
    cleanup,
    computed,
    createAnimatedValue,
    effect,
    pixelRatio,
    signal,
    windowSize,
    type Bounds,
    type Easing,
    type JSX,
    type Point,
    type Size,
    type StyleProp,
    type ViewRef,
    type ViewStyle,
} from "nsh";
import type { Align, Placement } from "nsh/base";
import { LUCENT_MOTION, useLucent } from "../theme";
import {
    computeAnchoredPosition,
    originForPlacement,
    pointInRect,
    shiftVectorForPlacement,
    type AnchoredPositionResult,
    type RectBox,
} from "./anchoredPosition";

export interface OverlayTreeContextValue {
    registerDescendant(id: number, rect: RectBox | null): void;
}

export interface AnchoredOverlayProps {
    open: boolean;
    /** 返回锚点元素 `ViewRef` 的访问器，用于测量同窗口绝对坐标。 */
    getAnchorRef: () => ViewRef | null | undefined;
    /** 内容独立做尺寸过渡，定位层处理换位时的位移与淡化。 */
    popupRef?: (ref: ViewRef) => void;
    positionStyle?: Pick<ViewStyle, "transform" | "opacity">;
    /** 异步测量尚未返回时的后备锚点矩形，保证打开首帧即可挂载定位。 */
    fallbackAnchorRect?: RectBox | null;
    placement?: Placement;
    align?: Align;
    offset?: number;
    margin?: number;
    /** 是否响应点击外部关闭，默认 `true`。 */
    closeOnPressOutside?: boolean;
    /** 是否响应 Escape 键关闭，默认 `true`。 */
    closeOnEscape?: boolean;
    /** 是否允许浮层接收指针事件；非交互提示气泡可传 `false`。 */
    interactive?: boolean;
    /** 关闭时是否播放 150ms 淡出过渡；被新浮层快速抢占时可传 `false` 立即卸载。 */
    animateExit?: boolean;
    onRequestClose?: (reason: "pressOutside" | "cancel") => void;
    onOpen?: () => void;
    onClose?: () => void;
    onAnchorMeasure?: (rect: RectBox) => void;
    onPosition?: (event: {
        placement: Placement;
        bounds: Bounds;
        available: Size;
        anchor: RectBox | null;
    }) => void;
    popupClass?: string | null;
    popupStyle?: StyleProp<ViewStyle>;
    testID?: string;
    children?: JSX.Element;
}

export class AnchoredOverlayController {
    private static readonly EASE_OUT: Easing = [...LUCENT_MOTION.bezierOut];
    private static readonly EASE_IN: Easing = [...LUCENT_MOTION.bezierIn];
    private static readonly EASE_STANDARD: Easing = [...LUCENT_MOTION.bezierStandard];
    // 退场兜底定时器比视觉时长多留 40ms，保证无头模拟时钟下动画 promise 未及时完成时也能卸载节点。
    private static readonly EXIT_FALLBACK_BUFFER_MS = 40;
    private static nextNodeId = 1;

    private readonly props: AnchoredOverlayProps;
    private readonly parentTree: OverlayTreeContextValue | null;
    private readonly nodeId: number;
    private readonly lucent = useLucent();

    private readonly mountedSignal;
    private readonly closingSignal = signal(false);
    private readonly enteredSignal = signal(false);
    private readonly anchorReadySignal;
    private readonly anchorRectSignal;
    private readonly popupSizeSignal = signal<Size>({ width: 0, height: 0 });

    // 用单一 UI 线程进度值（0 隐藏偏移态 -> 1 展开静止态）联动 opacity、translate 与 scale。
    // 新挂载的 <Overlay> 在 Windows Direct2D 下首帧切换 CSS transitionProperty 会直接跳过入场动画，
    // 改由原生 AnimatedValue 驱动可以保证首帧不跳变且退出中断也能从当前进度平滑反向衔接。
    private readonly progress = createAnimatedValue(0);
    private readonly shiftX = createAnimatedValue(0);
    private readonly shiftY = createAnimatedValue(-4);
    private readonly invProgress = this.progress.interpolate({
        inputRange: [0, 1],
        outputRange: [1, 0],
    });
    private readonly animTranslateX = this.invProgress.mul(this.shiftX);
    private readonly animTranslateY = this.invProgress.mul(this.shiftY);
    private readonly animScale = this.progress.interpolate({
        inputRange: [0, 1],
        outputRange: [0.96, 1],
    });

    private readonly descendantRects = new Map<number, RectBox>();
    private exitTimer: ReturnType<typeof setTimeout> | null = null;
    private measureSeq = 0;
    private animSeq = 0;
    private prevOpen: boolean | undefined;

    private readonly positionedMemo;
    private readonly resolvedPlacementMemo;
    private readonly overlayStyleMemo;
    private readonly motionStyleMemo;

    readonly treeCtx: OverlayTreeContextValue;

    constructor(props: AnchoredOverlayProps, parentTree: OverlayTreeContextValue | null) {
        this.props = props;
        this.parentTree = parentTree;
        this.nodeId = AnchoredOverlayController.nextNodeId++;

        this.mountedSignal = signal(props.open);
        this.anchorReadySignal = signal(Boolean(props.fallbackAnchorRect));
        this.anchorRectSignal = signal<RectBox | null>(props.fallbackAnchorRect ?? null);

        this.positionedMemo = computed<AnchoredPositionResult>(() => {
            const a = this.anchorRectSignal() ??
                this.props.fallbackAnchorRect ?? { x: 0, y: 0, width: 0, height: 0 };
            return computeAnchoredPosition({
                anchor: a,
                popup: this.popupSizeSignal(),
                viewport: windowSize(),
                placement: this.props.placement ?? "bottom",
                align: this.props.align ?? "start",
                offset: this.props.offset ?? 6,
                margin: this.props.margin ?? 8,
            });
        });

        this.resolvedPlacementMemo = computed<Placement>(() => this.positionedMemo().placement);

        this.overlayStyleMemo = computed<ViewStyle>(() => {
            const pos = this.positionedMemo();
            const interactive = this.props.interactive !== false && !this.closingSignal();
            // 位置修正若跨越半像素，左右边缘会再次取整，额外的宽度提交会打断尺寸动画。
            const scale = pixelRatio();
            return {
                position: "absolute",
                left: Math.round(pos.left * scale) / scale,
                top: Math.round(pos.top * scale) / scale,
                ...this.props.positionStyle,
                pointerEvents: interactive ? "auto" : "none",
            };
        });

        this.motionStyleMemo = computed<ViewStyle>(() => {
            const t = this.lucent.theme();
            const placement = this.resolvedPlacementMemo();
            const align = this.props.align ?? "start";
            if (t.reducedMotion) {
                return { opacity: this.progress };
            }
            return {
                opacity: this.progress,
                transformOrigin: originForPlacement(placement, align),
                transform: [
                    { translateX: this.animTranslateX },
                    { translateY: this.animTranslateY },
                    { scale: this.animScale },
                ],
            };
        });

        this.treeCtx = {
            registerDescendant: (id, rect) => {
                if (rect) {
                    this.descendantRects.set(id, rect);
                } else {
                    this.descendantRects.delete(id);
                }
                this.parentTree?.registerDescendant(id, rect);
            },
        };

        this.setupEffects();
    }

    get mounted(): boolean {
        return this.mountedSignal();
    }

    get closing(): boolean {
        return this.closingSignal();
    }

    get overlayStyle(): ViewStyle {
        return this.overlayStyleMemo();
    }

    get motionStyle(): ViewStyle {
        return this.motionStyleMemo();
    }

    handlePressOutside(e: { pagePosition: Point }): void {
        if (this.props.closeOnPressOutside === false || this.closingSignal()) return;
        const a = this.anchorRectSignal() ?? this.props.fallbackAnchorRect;
        if (a && pointInRect(e.pagePosition, a)) return;
        for (const rect of this.descendantRects.values()) {
            if (pointInRect(e.pagePosition, rect)) return;
        }
        this.props.onRequestClose?.("pressOutside");
    }

    handleCancel(): void {
        if (this.props.closeOnEscape === false || this.closingSignal()) return;
        this.props.onRequestClose?.("cancel");
    }

    handlePopupLayout(e: { bounds: Bounds }): void {
        const w = e.bounds.size.width;
        const h = e.bounds.size.height;
        const cur = this.popupSizeSignal();
        // 居中后左右边缘分别取整，实测宽度可能来回相差一个物理像素。
        // 将它写回定位会反复触发布局，持续打断同一段动画。
        const delta = Math.max(Math.abs(cur.width - w), Math.abs(cur.height - h));
        if (delta > 0.5 && Math.round(delta * pixelRatio()) > 1) {
            this.popupSizeSignal.set({ width: w, height: h });
        }
    }

    private setupEffects(): void {
        effect(() => {
            this.syncShiftAxis(this.resolvedPlacementMemo(), this.lucent.theme().reducedMotion);
        });

        // 用 prevOpen 守卫开关状态：主题切换或读取其他信号触发重跑时，不能重复播放入场或退场动画。
        effect(() => {
            const isOpen = this.props.open;
            if (isOpen === this.prevOpen) return;
            this.prevOpen = isOpen;

            if (isOpen) {
                this.openOverlay();
                return;
            }
            this.closeOverlay();
        });

        // 独立追踪锚点，切换触发器时只更新坐标，不重播入场。关闭后丢弃未返回的测量。
        effect(() => {
            if (this.props.open) this.runMeasure();
            else this.measureSeq++;
        });

        // 退场中途外部把 animateExit 切成 false 时，直接打断淡出并同步卸载。
        effect(() => {
            if (this.closingSignal() && this.props.animateExit === false) {
                this.animSeq++;
                this.progress.set(0);
                this.finishExit();
            }
        });

        // 等锚点坐标就绪后再启动 0 -> 1 入场，避免异步 measure 完成前浮层在 (0, 0) 处闪现。
        effect(() => {
            if (
                !this.props.open ||
                !this.mountedSignal() ||
                this.closingSignal() ||
                this.enteredSignal() ||
                !this.anchorReadySignal()
            ) {
                return;
            }
            this.enteredSignal.set(true);
            this.playEnter(true);
            this.props.onOpen?.();
        });

        // 把当前浮层几何向上注册给父级浮层，防止点击嵌套子菜单或弹层内部时误判为“点击父层外部”。
        effect(() => {
            if (!this.mountedSignal() || this.closingSignal()) {
                this.parentTree?.registerDescendant(this.nodeId, null);
                return;
            }
            const pos = this.positionedMemo();
            const rect: RectBox = {
                x: pos.left,
                y: pos.top,
                width: pos.bounds.size.width,
                height: pos.bounds.size.height,
            };
            this.parentTree?.registerDescendant(this.nodeId, rect);
            if (pos.bounds.size.width > 0 || pos.bounds.size.height > 0) {
                this.props.onPosition?.({
                    anchor: this.anchorRectSignal() ?? this.props.fallbackAnchorRect ?? null,
                    placement: pos.placement,
                    bounds: pos.bounds,
                    available: pos.available,
                });
            }
        });

        cleanup(() => {
            this.measureSeq++;
            this.animSeq++;
            this.clearExitTimer();
            this.parentTree?.registerDescendant(this.nodeId, null);
        });
    }

    private clearExitTimer(): void {
        if (this.exitTimer !== null) {
            clearTimeout(this.exitTimer);
            this.exitTimer = null;
        }
    }

    private finishExit(): void {
        this.clearExitTimer();
        this.closingSignal.set(false);
        this.mountedSignal.set(false);
        this.enteredSignal.set(false);
        this.parentTree?.registerDescendant(this.nodeId, null);
        this.props.onClose?.();
    }

    private runMeasure(): void {
        const seq = ++this.measureSeq;
        const ref = this.props.getAnchorRef();
        if (!ref) {
            this.anchorReadySignal.set(true);
            return;
        }
        void ref.measure().then((m) => {
            if (seq !== this.measureSeq) return;
            if (m) {
                const rect: RectBox = {
                    x: m.pagePosition.x,
                    y: m.pagePosition.y,
                    width: m.bounds.size.width,
                    height: m.bounds.size.height,
                };
                this.anchorRectSignal.set(rect);
                this.props.onAnchorMeasure?.(rect);
            }
            this.anchorReadySignal.set(true);
        });
    }

    private syncShiftAxis(placement: Placement, reducedMotion: boolean): void {
        if (reducedMotion) {
            this.shiftX.set(0);
            this.shiftY.set(0);
            return;
        }
        const vec = shiftVectorForPlacement(placement);
        this.shiftX.set(vec.x);
        this.shiftY.set(vec.y);
    }

    private playEnter(fromZero: boolean): void {
        const reduced = this.lucent.theme().reducedMotion;
        this.syncShiftAxis(this.resolvedPlacementMemo(), reduced);
        this.animSeq++;
        if (fromZero) {
            this.progress.set(0);
        }
        void this.progress.timing(1, {
            duration: LUCENT_MOTION.durationBase,
            easing: reduced
                ? AnchoredOverlayController.EASE_STANDARD
                : AnchoredOverlayController.EASE_OUT,
        });
    }

    private openOverlay(): void {
        this.clearExitTimer();
        const wasMounted = this.mountedSignal();
        const wasClosing = this.closingSignal();
        this.closingSignal.set(false);
        this.mountedSignal.set(true);
        if (!wasMounted) {
            this.enteredSignal.set(false);
            this.progress.set(0);
            this.anchorReadySignal.set(Boolean(this.props.fallbackAnchorRect));
        }

        // 若在退场动画中途被重新打开，直接从当前 progress 反向拉回 1，避免闪烁回零点。
        if (wasMounted && wasClosing) {
            this.enteredSignal.set(true);
            this.playEnter(false);
        }
    }

    private closeOverlay(): void {
        if (!this.mountedSignal()) return;

        if (this.props.animateExit === false) {
            this.animSeq++;
            this.progress.set(0);
            this.finishExit();
            return;
        }

        if (this.closingSignal()) return;

        const exitSeq = ++this.animSeq;
        this.closingSignal.set(true);
        this.enteredSignal.set(false);
        this.clearExitTimer();
        const reduced = this.lucent.theme().reducedMotion;
        this.syncShiftAxis(this.resolvedPlacementMemo(), reduced);

        void this.progress
            .timing(0, {
                duration: LUCENT_MOTION.durationFast,
                easing: reduced
                    ? AnchoredOverlayController.EASE_STANDARD
                    : AnchoredOverlayController.EASE_IN,
            })
            .then(({ finished }) => {
                if (finished && exitSeq === this.animSeq && this.closingSignal()) {
                    this.finishExit();
                }
            });

        this.exitTimer = setTimeout(() => {
            this.exitTimer = null;
            if (exitSeq === this.animSeq && this.closingSignal()) {
                this.finishExit();
            }
        }, LUCENT_MOTION.durationFast + AnchoredOverlayController.EXIT_FALLBACK_BUFFER_MS);
    }
}
