// 实现按压受力物理反馈（按压点锚定缩放、大表面 3D 倾斜、900ms 径向压痕）及通用过渡样式构造器。

import {
    cleanup,
    computed,
    signal,
    type Accessor,
    type Bounds,
    type GestureResponderEvent,
    type MouseEvent,
    type PressEvent,
    type TransformStep,
    type ViewStyle,
} from "nsh";
import { clamp, LUCENT_MOTION, transparentOf, useLucent, type LucentMode } from "../theme";

export { transparentOf };

export type ForcePressKind = "button" | "largeButton" | "checkbox" | "segment" | "tab" | "card";

/**
 * 昼夜物理弹簧过渡（白天 `spring(420, 25.4)`、夜晚 `spring(420, 36.9)`），开启减少动态时直接落到终点。
 *
 * @param mode - 明暗模式，决定阻尼系数，默认 `"light"`
 * @param properties - 参与弹簧过渡的 CSS 属性列表
 * @param reducedMotion - 是否开启减少动态，默认 `false`
 */
export function springTransition(
    mode: LucentMode = "light",
    properties = "transform, box-shadow",
    reducedMotion = false,
): ViewStyle {
    if (reducedMotion) {
        return {
            transitionProperty: "none",
            transitionDuration: 0,
        };
    }
    return {
        transitionProperty: properties,
        transitionDuration: LUCENT_MOTION.durationSpring,
        transitionTimingFunction:
            mode === "dark" ? LUCENT_MOTION.springTimingNight : LUCENT_MOTION.springTimingDay,
    };
}

/**
 * 按下即时过渡（90ms `ease-standard`），确保首帧内开始下陷反馈。
 *
 * @param properties - 参与过渡的 CSS 属性列表
 * @param reducedMotion - 开启后仅保留透明度与颜色过渡，默认 `false`
 */
export function pressTransition(
    properties = "transform, box-shadow, background-color, border-color",
    reducedMotion = false,
): ViewStyle {
    return {
        transitionProperty: reducedMotion ? "opacity, background-color, border-color" : properties,
        transitionDuration: LUCENT_MOTION.durationInstant,
        transitionTimingFunction: LUCENT_MOTION.easeStandard,
    };
}

/**
 * 浮层与面板进场过渡（小组件 220ms、大面板 320ms），开启减少动态时仅保留透明度淡入。
 *
 * @param size - 进场体量档位（`"small"` 220ms / `"large"` 320ms），默认 `"small"`
 * @param properties - 参与过渡的 CSS 属性列表
 * @param reducedMotion - 是否开启减少动态，默认 `false`
 */
export function enterTransition(
    size: "small" | "large" = "small",
    properties = "opacity, transform",
    reducedMotion = false,
): ViewStyle {
    return {
        transitionProperty: reducedMotion ? "opacity" : properties,
        transitionDuration:
            size === "large" ? LUCENT_MOTION.durationSlow : LUCENT_MOTION.durationBase,
        transitionTimingFunction: reducedMotion
            ? LUCENT_MOTION.easeStandard
            : LUCENT_MOTION.easeOut,
    };
}

/**
 * 浮层与面板离场过渡（150ms `ease-in`），开启减少动态时仅保留透明度淡出。
 *
 * @param properties - 参与过渡的 CSS 属性列表
 * @param reducedMotion - 是否开启减少动态，默认 `false`
 */
export function exitTransition(
    properties = "opacity, transform",
    reducedMotion = false,
): ViewStyle {
    return {
        transitionProperty: reducedMotion ? "opacity" : properties,
        transitionDuration: LUCENT_MOTION.durationFast,
        transitionTimingFunction: reducedMotion ? LUCENT_MOTION.easeStandard : LUCENT_MOTION.easeIn,
    };
}

/**
 * 页面内悬停、选中、色值等常规状态过渡（`ease-standard`）。
 *
 * @param duration - 时长档位（`"instant"` 90ms / `"fast"` 150ms / `"base"` 220ms），默认 `"fast"`
 * @param properties - 参与过渡的 CSS 属性列表
 */
export function stateTransition(
    duration: "instant" | "fast" | "base" = "fast",
    properties = "background-color, border-color, color, opacity",
): ViewStyle {
    const ms =
        duration === "instant"
            ? LUCENT_MOTION.durationInstant
            : duration === "base"
              ? LUCENT_MOTION.durationBase
              : LUCENT_MOTION.durationFast;
    return {
        transitionProperty: properties,
        transitionDuration: ms,
        transitionTimingFunction: LUCENT_MOTION.easeStandard,
    };
}

/**
 * 按压与悬停状态颜色的非对称过渡（按下 90ms、悬停进入 150ms、退回静止 220ms）。
 *
 * @param hovered - 当前是否处于悬停态
 * @param pressed - 当前是否处于按下态
 * @param properties - 参与过渡的 CSS 属性列表
 */
export function hoverStateTransition(
    hovered: boolean,
    pressed: boolean,
    properties = "background-color, border-color, color, opacity",
): ViewStyle {
    const duration = pressed ? "instant" : hovered ? "fast" : "base";
    return stateTransition(duration, properties);
}

export interface ForcePressOptions {
    /** 预设受力档位（决定缩放比、是否倾斜与压痕半径），默认 `"button"`。 */
    kind?: ForcePressKind;
    /** 覆盖白天模式下的目标按压缩放比（如按钮 `0.95`、卡片 `0.988`）。 */
    targetScale?: number;
    /** 是否开启朝按压点倾斜的 3D 效果（`"card"` 默认开启，其余默认关闭）。 */
    tilt?: boolean;
    /** 白天模式下的最大倾斜角度（单位：度，默认 `1.5`）。 */
    tiltMaxDeg?: number;
    /** `density` 径向压痕半径（点数；按钮 `44`、卡片 `140`，`null` 表示不绘制压痕）。 */
    markRadius?: number | null;
    disabled?: boolean | Accessor<boolean>;
    onPress?: (e: PressEvent) => void;
    onPressDown?: (e: PressEvent) => void;
    onPressUp?: (e: PressEvent) => void;
    onLongPress?: (e: PressEvent) => void;
    onLayout?: (e: { bounds: Bounds }) => void;
}

export interface ForcePressHandlers {
    onLayout: (e: { bounds: Bounds }) => void;
    onPressDown: (e: PressEvent) => void;
    onPressUp: (e: PressEvent) => void;
    onPress: (e: PressEvent) => void;
    onLongPress?: (e: PressEvent) => void;
    onMouseMove: (e: MouseEvent) => void;
    onTouchCancel: (e: GestureResponderEvent) => void;
}

export interface ForcePressResult {
    readonly pressed: Accessor<boolean>;
    /** 按下期间为 true，提示调用方收紧阴影（按钮收掉 `shadow-xs`，卡片由 `shadow-sm` 降为 `shadow-xs`）。 */
    readonly shadowTightened: Accessor<boolean>;
    /** 当前按压缩放比（静止 `1`，按下时按主题受力幅度缩放）。 */
    readonly scale: Accessor<number>;
    /** 锚定到按压点的 `transformOrigin`（键盘触发时居中为 `"50% 50%"`）。 */
    readonly transformOrigin: Accessor<string>;
    /** 当前 3D 倾斜角度（单位：度）。 */
    readonly tiltAngles: Accessor<{ rotateX: number; rotateY: number }>;
    /** 径向 `density` 压痕是否可见（含松开后 900ms 淡出阶段）。 */
    readonly markVisible: Accessor<boolean>;
    /** 响应式 `transform` 与过渡样式，合并到可按压视图的 `style`。 */
    readonly style: Accessor<ViewStyle>;
    /** 仅含按压点缩放的 `transform` 样式（用于与 `tiltStyle` 分层，避免倾斜绕角落旋转）。 */
    readonly scaleStyle: Accessor<ViewStyle>;
    /** 仅含绕中心 3D 倾斜的 `transform` 样式（大面积卡片的外层倾斜容器使用）。 */
    readonly tiltStyle: Accessor<ViewStyle>;
    /** 径向 `density` 压痕浮层样式，需配合 `<ForceDensityMark>` 或 `overflow: "hidden"` 容器使用。 */
    readonly markStyle: Accessor<ViewStyle>;
    /** 需展开绑定到可按压 `<View>` 上的事件处理器集合。 */
    readonly handlers: ForcePressHandlers;
    /**
     * 以代码方式触发按下反馈。
     *
     * @param point - 元素内部局部坐标，省略时视为键盘居中按压
     */
    pressDown(point?: { x: number; y: number }): void;
    /** 结束按压并以弹簧回弹，同时启动 900ms 压痕淡出。 */
    release(): void;
}

/**
 * 构造内切圆线性衰减的径向渐变，消除方形容器截断硬边与向黑色 `transparent` 插值产生的暗边。
 *
 * @param color - 带透明通道的 `#rrggbbaa` 中心色值
 */
export function buildSoftRadialGradient(color: string): string {
    const match = /^#([0-9a-f]{6})([0-9a-f]{2})$/i.exec(color.trim());
    if (!match) {
        return `radial-gradient(circle closest-side, ${color} 0%, transparent 100%)`;
    }
    const rgb = match[1];
    return `radial-gradient(circle closest-side, #${rgb}${match[2]} 0%, #${rgb}00 100%)`;
}

/**
 * 创建按压受力物理反馈控制器，管理按压点缩放、大面积 3D 倾斜与 900ms 径向压痕。
 *
 * @param options - 受力档位、倾斜、压痕半径与事件回调配置
 */
export function useForcePress(options: ForcePressOptions = {}): ForcePressResult {
    const lucent = useLucent();
    const kind: ForcePressKind = options.kind ?? "button";
    const targetScale = options.targetScale ?? LUCENT_MOTION.pressScale[kind];
    const tiltEnabled = options.tilt ?? kind === "card";
    const tiltMaxDeg = options.tiltMaxDeg ?? LUCENT_MOTION.pressTiltDeg;
    const markRadius =
        options.markRadius !== undefined ? options.markRadius : LUCENT_MOTION.markRadius[kind];

    const isDisabled = (): boolean => {
        const d = options.disabled;
        return typeof d === "function" ? d() : Boolean(d);
    };

    const pressed = signal(false);
    const fromPointer = signal(false);
    const boxSize = signal({ width: 0, height: 0 });
    const localPoint = signal<{ x: number; y: number } | null>(null);
    const normPoint = signal({ x: 0.5, y: 0.5 });
    const markVisible = signal(false);
    const markActive = signal(false);

    let relaxTimer: number | undefined;
    let fadeInTimer: number | undefined;

    const clearRelaxTimer = () => {
        if (relaxTimer !== undefined) {
            clearTimeout(relaxTimer);
            relaxTimer = undefined;
        }
    };

    const clearFadeInTimer = () => {
        if (fadeInTimer !== undefined) {
            clearTimeout(fadeInTimer);
            fadeInTimer = undefined;
        }
    };

    cleanup(() => {
        clearRelaxTimer();
        clearFadeInTimer();
    });

    const updatePoint = (x: number, y: number) => {
        const { width, height } = boxSize();
        if (width > 0 && height > 0) {
            const cx = clamp(x, 0, width);
            const cy = clamp(y, 0, height);
            localPoint.set({ x: cx, y: cy });
            normPoint.set({ x: cx / width, y: cy / height });
        } else {
            localPoint.set({ x, y });
            normPoint.set({ x: 0.5, y: 0.5 });
        }
    };

    const pressDown = (point?: { x: number; y: number }) => {
        if (isDisabled()) return;
        clearRelaxTimer();
        clearFadeInTimer();
        if (point) {
            fromPointer.set(true);
            updatePoint(point.x, point.y);
        } else {
            fromPointer.set(false);
            const { width, height } = boxSize();
            localPoint.set(width > 0 && height > 0 ? { x: width / 2, y: height / 2 } : null);
            normPoint.set({ x: 0.5, y: 0.5 });
        }
        pressed.set(true);
        if (markRadius !== null && markRadius > 0 && lucent.theme().force > 0) {
            const wasVisible = markVisible();
            markVisible.set(true);
            if (wasVisible) {
                markActive.set(true);
            } else {
                // 新挂载压痕时先以 0 透明度落帧，下一拍再切到激活态触发 90ms 淡入。
                markActive.set(false);
                fadeInTimer = setTimeout(() => {
                    fadeInTimer = undefined;
                    if (pressed() && lucent.theme().force > 0) {
                        markActive.set(true);
                    }
                }, 0);
            }
        }
    };

    const release = () => {
        if (!pressed()) return;
        clearFadeInTimer();
        pressed.set(false);
        if (markRadius !== null && markRadius > 0 && markVisible()) {
            markActive.set(false);
            clearRelaxTimer();
            relaxTimer = setTimeout(() => {
                relaxTimer = undefined;
                if (!pressed()) {
                    markVisible.set(false);
                }
            }, LUCENT_MOTION.durationRelax + 60);
        }
    };

    const scale = computed<number>(() => {
        const t = lucent.theme();
        if (!pressed() || t.reducedMotion) return 1;
        return 1 - (1 - targetScale) * t.force;
    });

    const transformOrigin = computed<string>(() => {
        if (!fromPointer()) return "50% 50%";
        const { x, y } = normPoint();
        return `${(x * 100).toFixed(1)}% ${(y * 100).toFixed(1)}%`;
    });

    const tiltAngles = computed<{ rotateX: number; rotateY: number }>(() => {
        const t = lucent.theme();
        if (!tiltEnabled || !pressed() || !fromPointer() || t.reducedMotion) {
            return { rotateX: 0, rotateY: 0 };
        }
        const { x, y } = normPoint();
        const ax = x * 2 - 1;
        const ay = y * 2 - 1;
        const angle = tiltMaxDeg * t.force;
        return {
            rotateX: -ay * angle,
            rotateY: ax * angle,
        };
    });

    const transformTransition = computed<ViewStyle>(() => {
        const t = lucent.theme();
        if (t.reducedMotion) {
            return { transitionProperty: "none", transitionDuration: 0 };
        }
        return pressed()
            ? pressTransition("transform", false)
            : springTransition(t.mode, "transform", false);
    });

    const scaleStyle = computed<ViewStyle>(() => {
        const t = lucent.theme();
        if (t.reducedMotion) return {};
        return {
            ...transformTransition(),
            transformOrigin: transformOrigin(),
            transform: [{ scale: scale() }],
        };
    });

    const tiltStyle = computed<ViewStyle>(() => {
        const t = lucent.theme();
        if (!tiltEnabled || t.reducedMotion) return {};
        const { rotateX, rotateY } = tiltAngles();
        return {
            ...transformTransition(),
            transformOrigin: "50% 50%",
            transform: [
                { perspective: 1000 },
                { rotateX: `${rotateX.toFixed(3)}deg` },
                { rotateY: `${rotateY.toFixed(3)}deg` },
            ],
        };
    });

    const style = computed<ViewStyle>(() => {
        const t = lucent.theme();
        if (t.reducedMotion) {
            return {};
        }

        const s = scale();
        const { rotateX, rotateY } = tiltAngles();
        const transform: TransformStep[] = tiltEnabled
            ? [
                  { perspective: 1000 },
                  { rotateX: `${rotateX.toFixed(3)}deg` },
                  { rotateY: `${rotateY.toFixed(3)}deg` },
                  { scale: s },
              ]
            : [{ scale: s }];

        return {
            ...transformTransition(),
            transformOrigin: tiltEnabled ? "50% 50%" : transformOrigin(),
            transform,
        };
    });

    const markStyle = computed<ViewStyle>(() => {
        const r = markRadius ?? 0;
        const base: ViewStyle = {
            position: "absolute",
            top: 0,
            left: 0,
            width: r * 2,
            height: r * 2,
            borderRadius: r,
            pointerEvents: "none",
        };

        const t = lucent.theme();
        if (r <= 0 || !markVisible() || t.force <= 0) {
            return { ...base, opacity: 0 };
        }

        const active = markActive();
        const pt = localPoint();
        const { width, height } = boxSize();
        const cx = pt ? pt.x : width > 0 ? width / 2 : r;
        const cy = pt ? pt.y : height > 0 ? height / 2 : r;

        return {
            ...base,
            left: cx - r,
            top: cy - r,
            opacity: active ? t.force : 0,
            backgroundImage: buildSoftRadialGradient(t.colors.density),
            transitionProperty: "opacity",
            transitionDuration: active
                ? LUCENT_MOTION.durationInstant
                : LUCENT_MOTION.durationRelax,
            transitionTimingFunction: active ? LUCENT_MOTION.easeStandard : LUCENT_MOTION.easeIn,
        };
    });

    const handlers: ForcePressHandlers = {
        onLayout(e) {
            boxSize.set({ width: e.bounds.size.width, height: e.bounds.size.height });
            options.onLayout?.(e);
        },
        onPressDown(e) {
            if (isDisabled()) return;
            if (e.clickCount === 0) {
                pressDown();
            } else {
                pressDown(e.position);
            }
            options.onPressDown?.(e);
        },
        onPressUp(e) {
            release();
            options.onPressUp?.(e);
        },
        onPress(e) {
            if (isDisabled()) return;
            options.onPress?.(e);
        },
        ...(options.onLongPress ? { onLongPress: options.onLongPress } : {}),
        onMouseMove(e) {
            if (pressed() && fromPointer() && e.pressedButton === "left") {
                updatePoint(e.position.x, e.position.y);
            }
        },
        onTouchCancel() {
            release();
        },
    };

    return {
        pressed,
        shadowTightened: pressed,
        scale,
        transformOrigin,
        tiltAngles,
        markVisible,
        style,
        scaleStyle,
        tiltStyle,
        markStyle,
        handlers,
        pressDown,
        release,
    };
}

export interface BaseForcePressBindOptions {
    onHoverChange?: (hovered: boolean) => void;
    onPressDown?: () => void;
    onPressUp?: () => void;
    onMouseLeave?: () => void;
    onLayout?: (e: { bounds: Bounds }) => void;
}

export interface BaseForcePressBindings {
    /** 展开到外层捕获容器的指针坐标记录回调，确保仅鼠标真实按下时使用指针坐标作为缩放锚点。 */
    readonly capture: {
        onTouchStartCapture: (e: GestureResponderEvent) => void;
    };
    /** 展开到 `nsh/base` 交互控件上的布局、悬停与按压事件集合。 */
    readonly events: {
        onLayout: (e: { bounds: Bounds }) => void;
        onMouseEnter: () => void;
        onMouseMove: (e: MouseEvent) => void;
        onMouseLeave: () => void;
        onPressDown: () => void;
        onPressUp: () => void;
    };
}

/**
 * 将 `useForcePress` 桥接到 `nsh/base` 按钮类原语，统一管理真实按下坐标捕获与移出释放。
 *
 * @param force - 已创建的按压受力控制器
 * @param options - 悬停、按压与布局透传回调
 */
export function bindBaseForcePress(
    force: ForcePressResult,
    options: BaseForcePressBindOptions = {},
): BaseForcePressBindings {
    let pointerDownPos: { x: number; y: number } | null = null;

    return {
        capture: {
            onTouchStartCapture(e) {
                pointerDownPos = { x: e.locationX, y: e.locationY };
            },
        },
        events: {
            onLayout(e) {
                force.handlers.onLayout(e);
                options.onLayout?.(e);
            },
            onMouseEnter() {
                options.onHoverChange?.(true);
            },
            onMouseMove(e) {
                force.handlers.onMouseMove(e);
            },
            onMouseLeave() {
                pointerDownPos = null;
                options.onHoverChange?.(false);
                force.release();
                options.onMouseLeave?.();
            },
            onPressDown() {
                const pt = pointerDownPos;
                pointerDownPos = null;
                options.onPressDown?.();
                force.pressDown(pt ?? undefined);
            },
            onPressUp() {
                pointerDownPos = null;
                force.release();
                options.onPressUp?.();
            },
        },
    };
}
