// 同窗口锚定浮层原语：基于无 anchor 的原生 Overlay 实现定位、翻转夹紧与入退场动效，确保 Windows Direct2D 毛玻璃生效。

import {
    cleanup,
    computed,
    context,
    createAnimatedValue,
    effect,
    Overlay,
    signal,
    View,
    windowSize,
    type Accessor,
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
import { clamp, LUCENT_MOTION, useLucent } from "../theme";

export interface RectBox {
    x: number;
    y: number;
    width: number;
    height: number;
}

export interface AnchoredPositionResult {
    left: number;
    top: number;
    placement: Placement;
    bounds: Bounds;
    available: Size;
}

interface OverlayTreeContextValue {
    registerDescendant(id: number, rect: RectBox | null): void;
}

export interface OverlayTriggerContextValue {
    /** 供嵌套在触发器插槽内的按钮等控件转发点击以切换浮层。 */
    onTriggerPress(): void;
    readonly expanded: Accessor<boolean>;
    readonly hasPopup: boolean;
}

const OverlayTreeContext = context<OverlayTreeContextValue | null>(null);
export const OverlayTriggerContext = context<OverlayTriggerContextValue | null>(null);

/** 读取外层浮层（如 `Popover`、`Menu`）提供的触发器上下文。 */
export function useOverlayTrigger(): OverlayTriggerContextValue | null {
    return OverlayTriggerContext();
}

let nextOverlayNodeId = 1;

/**
 * 判断点是否落在给定矩形边界内（含四条边）。
 *
 * @param pt - 待检测的二维点坐标
 * @param rect - 目标矩形区域
 */
function pointInRect(pt: Point, rect: RectBox): boolean {
    return (
        pt.x >= rect.x &&
        pt.x <= rect.x + rect.width &&
        pt.y >= rect.y &&
        pt.y <= rect.y + rect.height
    );
}

/**
 * 根据锚点、浮层尺寸与视口大小计算同窗口绝对坐标，空间不足时自动翻转并贴边夹紧。
 *
 * @param params - 锚点矩形、浮层尺寸、视口尺寸及弹出方向与留白参数
 */
export function computeAnchoredPosition(params: {
    anchor: RectBox;
    popup: Size;
    viewport: Size;
    placement: Placement;
    align: Align;
    offset: number;
    margin: number;
}): AnchoredPositionResult {
    const { anchor, popup, viewport, align, offset, margin } = params;
    let placement = params.placement;

    const spaceAbove = Math.max(0, anchor.y - offset - margin);
    const spaceBelow = Math.max(0, viewport.height - margin - (anchor.y + anchor.height + offset));
    const spaceLeft = Math.max(0, anchor.x - offset - margin);
    const spaceRight = Math.max(0, viewport.width - margin - (anchor.x + anchor.width + offset));

    if (placement === "bottom" && popup.height > spaceBelow && spaceAbove > spaceBelow) {
        placement = "top";
    } else if (placement === "top" && popup.height > spaceAbove && spaceBelow > spaceAbove) {
        placement = "bottom";
    } else if (placement === "right" && popup.width > spaceRight && spaceLeft > spaceRight) {
        placement = "left";
    } else if (placement === "left" && popup.width > spaceLeft && spaceRight > spaceLeft) {
        placement = "right";
    }

    let left = margin;
    let top = margin;

    if (placement === "bottom" || placement === "top") {
        top =
            placement === "bottom"
                ? anchor.y + anchor.height + offset
                : anchor.y - offset - popup.height;
        if (align === "start") {
            left = anchor.x;
        } else if (align === "end") {
            left = anchor.x + anchor.width - popup.width;
        } else {
            left = anchor.x + (anchor.width - popup.width) / 2;
        }
    } else {
        left =
            placement === "right"
                ? anchor.x + anchor.width + offset
                : anchor.x - offset - popup.width;
        if (align === "start") {
            top = anchor.y;
        } else if (align === "end") {
            top = anchor.y + anchor.height - popup.height;
        } else {
            top = anchor.y + (anchor.height - popup.height) / 2;
        }
    }

    left = clamp(left, margin, viewport.width - margin - popup.width);
    top = clamp(top, margin, viewport.height - margin - popup.height);

    const available: Size =
        placement === "top"
            ? { width: Math.max(0, viewport.width - margin * 2), height: spaceAbove }
            : placement === "bottom"
              ? { width: Math.max(0, viewport.width - margin * 2), height: spaceBelow }
              : placement === "left"
                ? { width: spaceLeft, height: Math.max(0, viewport.height - margin * 2) }
                : { width: spaceRight, height: Math.max(0, viewport.height - margin * 2) };

    return {
        left,
        top,
        placement,
        bounds: {
            origin: { x: left, y: top },
            size: { width: popup.width, height: popup.height },
        },
        available,
    };
}

/**
 * 根据浮层弹出方向与对齐方式返回缩放锚点 `transformOrigin`。
 *
 * @param placement - 实际弹出方向
 * @param align - 交叉轴对齐方式，默认 `"center"`
 */
export function originForPlacement(placement: Placement, align: Align = "center"): string {
    const cross = align === "start" ? "0%" : align === "end" ? "100%" : "50%";
    switch (placement) {
        case "top":
            return `${cross} 100%`;
        case "left":
            return `100% ${cross}`;
        case "right":
            return `0% ${cross}`;
        default:
            return `${cross} 0%`;
    }
}

const EASE_OUT: Easing = [...LUCENT_MOTION.bezierOut];
const EASE_IN: Easing = [...LUCENT_MOTION.bezierIn];
const EASE_STANDARD: Easing = [...LUCENT_MOTION.bezierStandard];

/**
 * 按弹出方向返回收起态相对展开态的 4px 位移向量（弹出时向锚点贴近，展开时归零）。
 *
 * @param placement - 实际弹出方向
 */
export function shiftVectorForPlacement(placement: Placement): { x: number; y: number } {
    switch (placement) {
        case "top":
            return { x: 0, y: 4 };
        case "left":
            return { x: 4, y: 0 };
        case "right":
            return { x: -4, y: 0 };
        default:
            return { x: 0, y: -4 };
    }
}

export interface AnchoredOverlayProps {
    open: boolean;
    /** 返回锚点元素 `ViewRef` 的访问器，用于测量同窗口绝对坐标。 */
    getAnchorRef: () => ViewRef | null | undefined;
    /** 测量尚未完成时的后备锚点矩形，保证打开首帧即可挂载并定位。 */
    fallbackAnchorRect?: RectBox | null;
    placement?: Placement;
    align?: Align;
    offset?: number;
    margin?: number;
    /** 是否响应点击外部关闭，默认 `true`。 */
    closeOnPressOutside?: boolean;
    /** 是否响应 Escape 键关闭，默认 `true`。 */
    closeOnEscape?: boolean;
    /** 是否允许浮层接收指针事件；提示气泡等非交互层可传 `false`。 */
    interactive?: boolean;
    /** 关闭时是否播放 150ms 淡出过渡；被快速抢占时可传 `false` 立即卸载。 */
    animateExit?: boolean;
    onRequestClose?: (reason: "pressOutside" | "cancel") => void;
    onOpen?: () => void;
    onClose?: () => void;
    onAnchorMeasure?: (rect: RectBox) => void;
    onPosition?: (event: { placement: Placement; bounds: Bounds; available: Size }) => void;
    popupClass?: string | null;
    popupStyle?: StyleProp<ViewStyle>;
    testID?: string;
    children?: JSX.Element;
}

/** 使用无 `anchor` 的原生 `<Overlay>` 在主窗口合成树内渲染锚定浮层，完整保留 Direct2D `backdropFilter` 模糊。 */
export function AnchoredOverlay(props: AnchoredOverlayProps): JSX.Element {
    const lucent = useLucent();
    const parentTree = OverlayTreeContext();
    const myNodeId = nextOverlayNodeId++;

    const mounted = signal(props.open);
    const closing = signal(false);
    const entered = signal(false);
    const anchorReady = signal(Boolean(props.fallbackAnchorRect));
    const anchorRect = signal<RectBox | null>(props.fallbackAnchorRect ?? null);
    const popupSize = signal<Size>({ width: 0, height: 0 });

    // 单一原生 UI 线程进度值（0 隐藏偏移态 → 1 展开静止态），统一驱动透明度、位移与缩放，绕开 CSS transition 首帧跳变。
    const progress = createAnimatedValue(0);
    const shiftX = createAnimatedValue(0);
    const shiftY = createAnimatedValue(-4);
    const invProgress = progress.interpolate({ inputRange: [0, 1], outputRange: [1, 0] });
    const animTranslateX = invProgress.mul(shiftX);
    const animTranslateY = invProgress.mul(shiftY);
    const animScale = progress.interpolate({ inputRange: [0, 1], outputRange: [0.96, 1] });

    const descendantRects = new Map<number, RectBox>();
    let exitTimer: ReturnType<typeof setTimeout> | null = null;
    let measureSeq = 0;
    let animSeq = 0;

    const clearExitTimer = () => {
        if (exitTimer !== null) {
            clearTimeout(exitTimer);
            exitTimer = null;
        }
    };

    const finishExit = () => {
        clearExitTimer();
        closing.set(false);
        mounted.set(false);
        entered.set(false);
        parentTree?.registerDescendant(myNodeId, null);
        props.onClose?.();
    };

    const runMeasure = () => {
        const ref = props.getAnchorRef();
        if (!ref) {
            anchorReady.set(true);
            return;
        }
        const seq = ++measureSeq;
        void ref.measure().then((m) => {
            if (seq !== measureSeq) return;
            if (m) {
                const rect: RectBox = {
                    x: m.pagePosition.x,
                    y: m.pagePosition.y,
                    width: m.bounds.size.width,
                    height: m.bounds.size.height,
                };
                anchorRect.set(rect);
                props.onAnchorMeasure?.(rect);
            }
            anchorReady.set(true);
        });
    };

    const positioned = computed<AnchoredPositionResult>(() => {
        const a = anchorRect() ?? props.fallbackAnchorRect ?? { x: 0, y: 0, width: 0, height: 0 };
        const p = popupSize();
        const vp = windowSize();
        return computeAnchoredPosition({
            anchor: a,
            popup: p,
            viewport: vp,
            placement: props.placement ?? "bottom",
            align: props.align ?? "start",
            offset: props.offset ?? 6,
            margin: props.margin ?? 8,
        });
    });

    const resolvedPlacement = computed<Placement>(() => positioned().placement);

    const syncShiftAxis = (placement: Placement, reducedMotion: boolean) => {
        if (reducedMotion) {
            shiftX.set(0);
            shiftY.set(0);
            return;
        }
        const vec = shiftVectorForPlacement(placement);
        shiftX.set(vec.x);
        shiftY.set(vec.y);
    };

    effect(() => {
        syncShiftAxis(resolvedPlacement(), lucent.theme().reducedMotion);
    });

    const playEnter = (fromZero: boolean) => {
        const reduced = lucent.theme().reducedMotion;
        syncShiftAxis(resolvedPlacement(), reduced);
        animSeq++;
        if (fromZero) {
            progress.set(0);
        }
        void progress.timing(1, {
            duration: LUCENT_MOTION.durationBase,
            easing: reduced ? EASE_STANDARD : EASE_OUT,
        });
    };

    let prevOpen: boolean | undefined;

    effect(() => {
        const isOpen = props.open;
        if (isOpen === prevOpen) return;
        prevOpen = isOpen;

        if (isOpen) {
            clearExitTimer();
            const wasMounted = mounted();
            const wasClosing = closing();
            closing.set(false);
            mounted.set(true);
            if (!wasMounted) {
                entered.set(false);
                progress.set(0);
                anchorReady.set(Boolean(props.fallbackAnchorRect));
            }
            runMeasure();

            if (wasMounted && wasClosing) {
                entered.set(true);
                playEnter(false);
            }
            return;
        }

        if (!mounted()) return;

        const shouldAnimate = props.animateExit !== false;
        if (!shouldAnimate) {
            animSeq++;
            progress.set(0);
            finishExit();
            return;
        }

        if (closing()) return;

        const exitSeq = ++animSeq;
        closing.set(true);
        entered.set(false);
        clearExitTimer();
        const reduced = lucent.theme().reducedMotion;
        syncShiftAxis(resolvedPlacement(), reduced);

        void progress
            .timing(0, {
                duration: LUCENT_MOTION.durationFast,
                easing: reduced ? EASE_STANDARD : EASE_IN,
            })
            .then(({ finished }) => {
                if (finished && exitSeq === animSeq && closing()) {
                    finishExit();
                }
            });

        // 兜底定时器：确保无头模拟时钟下也能在退场完成后卸载节点。
        exitTimer = setTimeout(() => {
            exitTimer = null;
            if (exitSeq === animSeq && closing()) {
                finishExit();
            }
        }, LUCENT_MOTION.durationFast + 40);
    });

    // 退场过渡中途若外部将 animateExit 切换为 false（如被相邻 Tooltip 抢占），立即打断淡出并同步卸载。
    effect(() => {
        if (closing() && props.animateExit === false) {
            animSeq++;
            progress.set(0);
            finishExit();
        }
    });

    // 等锚点坐标就绪后立刻在 UI 线程启动 0→1 原生入场动画，避免坐标尚未落位时在 (0, 0) 处闪现。
    effect(() => {
        if (!props.open || !mounted() || closing() || entered() || !anchorReady()) return;
        entered.set(true);
        playEnter(true);
        props.onOpen?.();
    });

    cleanup(() => {
        animSeq++;
        clearExitTimer();
        parentTree?.registerDescendant(myNodeId, null);
    });

    // 将当前几何同步给上层与父级浮层，避免点击子菜单或嵌套弹层时误触发父浮层外部关闭。
    effect(() => {
        if (!mounted() || closing()) {
            parentTree?.registerDescendant(myNodeId, null);
            return;
        }
        const pos = positioned();
        const rect: RectBox = {
            x: pos.left,
            y: pos.top,
            width: pos.bounds.size.width,
            height: pos.bounds.size.height,
        };
        parentTree?.registerDescendant(myNodeId, rect);
        if (pos.bounds.size.width > 0 || pos.bounds.size.height > 0) {
            props.onPosition?.({
                placement: pos.placement,
                bounds: pos.bounds,
                available: pos.available,
            });
        }
    });

    const treeCtx: OverlayTreeContextValue = {
        registerDescendant(id, rect) {
            if (rect) {
                descendantRects.set(id, rect);
            } else {
                descendantRects.delete(id);
            }
            parentTree?.registerDescendant(id, rect);
        },
    };

    const handlePressOutside = (e: { pagePosition: Point }) => {
        if (props.closeOnPressOutside === false || closing()) return;
        const a = anchorRect() ?? props.fallbackAnchorRect;
        if (a && pointInRect(e.pagePosition, a)) return;
        for (const rect of descendantRects.values()) {
            if (pointInRect(e.pagePosition, rect)) return;
        }
        props.onRequestClose?.("pressOutside");
    };

    const handleCancel = () => {
        if (props.closeOnEscape === false || closing()) return;
        props.onRequestClose?.("cancel");
    };

    const overlayStyle = computed<ViewStyle>(() => {
        const pos = positioned();
        const interactive = props.interactive !== false && !closing();
        return {
            position: "absolute",
            left: pos.left,
            top: pos.top,
            pointerEvents: interactive ? "auto" : "none",
        };
    });

    const motionStyle = computed<ViewStyle>(() => {
        const t = lucent.theme();
        const placement = resolvedPlacement();
        const align = props.align ?? "start";
        if (t.reducedMotion) {
            return {
                opacity: progress,
            };
        }
        return {
            opacity: progress,
            transformOrigin: originForPlacement(placement, align),
            transform: [
                { translateX: animTranslateX },
                { translateY: animTranslateY },
                { scale: animScale },
            ],
        };
    });

    return (
        <If when={mounted()}>
            <Overlay
                closing={closing()}
                onPressOutside={props.interactive === false ? undefined : handlePressOutside}
                onCancel={props.interactive === false ? undefined : handleCancel}
                style={overlayStyle()}
            >
                <OverlayTreeContext.Provider value={treeCtx}>
                    <View
                        testID={props.testID}
                        class={props.popupClass ?? undefined}
                        onLayout={(e) => {
                            const w = e.bounds.size.width;
                            const h = e.bounds.size.height;
                            const cur = popupSize();
                            if (Math.abs(cur.width - w) > 0.5 || Math.abs(cur.height - h) > 0.5) {
                                popupSize.set({ width: w, height: h });
                            }
                        }}
                        style={[motionStyle(), props.popupStyle]}
                    >
                        {props.children}
                    </View>
                </OverlayTreeContext.Provider>
            </Overlay>
        </If>
    );
}
