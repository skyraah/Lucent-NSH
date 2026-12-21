// 实现基于拖动速度的弹性拉伸（最高 6% × 主题受力，垂直轴收窄一半）及松手弹簧回弹。

import { cleanup, computed, signal, type Accessor, type TransformStep, type ViewStyle } from "nsh";
import { LUCENT_MOTION, useLucent } from "../theme";
import { springTransition } from "./press";

/** 拖动拉伸达到最大幅度约 63%（`1 - e^-1`）时的参考速度（px/s）。 */
export const DRAG_STRETCH_SPEED_SCALE = 1400;

/** 连续超过该毫秒数未收到新速度采样时，视为手指停下并回弹归位。 */
export const DRAG_STRETCH_STOP_AFTER_MS = 90;

/**
 * 计算拖动速度对应的归一化拉伸比例 `[0, 1]`（未乘以主题受力幅度）。
 *
 * @param speedPxPerSec - 瞬时拖动速度（px/s）
 */
export function dragStretchAmountForSpeed(speedPxPerSec: number): number {
    if (!Number.isFinite(speedPxPerSec) || speedPxPerSec <= 0) return 0;
    return 1 - Math.exp(-speedPxPerSec / DRAG_STRETCH_SPEED_SCALE);
}

/**
 * 阻尼橡皮筋位移函数，超出边界后按渐近上限平滑衰减。
 *
 * @param overshoot - 超出边界的原始位移量（正负均支持）
 * @param limit - 渐近最大位移上限（须大于 0）
 */
export function rubberBandOffset(overshoot: number, limit: number): number {
    if (limit <= 0 || overshoot === 0) return 0;
    const abs = Math.abs(overshoot);
    const damped = limit * (1 - 1 / ((abs * 0.55) / limit + 1));
    return overshoot < 0 ? -damped : damped;
}

export interface DragStretchOptions {
    /** 限制拉伸轴向（单轴控件用 `"x"` / `"y"`，二维面板用 `"both"`），默认 `"both"`。 */
    axis?: "x" | "y" | "both";
    /** 覆盖最大拉伸比例（默认上限 `0.06`）。 */
    maxStretch?: number;
    /** 拉伸达到约 63% 时的参考速度（px/s，默认 `1400`）。 */
    speedScale?: number;
    /** 指针停止更新后自动回弹的超时时间（ms，默认 `90`）。 */
    stopAfterMs?: number;
}

export interface DragStretchState {
    readonly active: boolean;
    readonly amount: number;
    readonly scaleX: number;
    readonly scaleY: number;
    readonly angleDeg: number;
}

export interface DragStretchResult {
    readonly state: Accessor<DragStretchState>;
    /** 响应式 `transform` 与松手弹簧回弹样式，直接应用到可拖动元素。 */
    readonly style: Accessor<ViewStyle>;
    /**
     * 传入瞬时拖动速度以更新拉伸形变。
     *
     * @param vx - 水平速度（px/s，如 `PanEvent.velocity.x`）
     * @param vy - 垂直速度（px/s，默认 `0`）
     */
    updateVelocity(vx: number, vy?: number): void;
    /**
     * 传入指针坐标，按与上次采样的时间差自动估算速度并更新拉伸。
     *
     * @param x - 当前水平坐标
     * @param y - 当前垂直坐标（默认 `0`）
     * @param timeMs - 采样时间戳（ms，省略时取 `performance.now()`）
     */
    updatePosition(x: number, y?: number, timeMs?: number): void;
    /** 结束拖动并触发弹簧回弹至原形。 */
    release(): void;
    /** 立即清空采样历史并重置为静止状态。 */
    reset(): void;
}

/**
 * 创建基于拖动速度的弹性拉伸控制器，松手后以近临界阻尼弹簧回弹至原形。
 *
 * @param options - 拉伸轴向、最大幅度、参考速度与静止超时配置
 */
export function useDragStretch(options: DragStretchOptions = {}): DragStretchResult {
    const lucent = useLucent();
    const axis = options.axis ?? "both";
    const maxBase = Math.min(
        options.maxStretch ?? LUCENT_MOTION.dragStretchMax,
        LUCENT_MOTION.dragStretchMax,
    );
    const speedScale = options.speedScale ?? DRAG_STRETCH_SPEED_SCALE;
    const stopAfterMs = options.stopAfterMs ?? DRAG_STRETCH_STOP_AFTER_MS;

    const active = signal(false);
    const normalizedAmount = signal(0);
    const angleDeg = signal(0);

    let stopTimer: number | undefined;
    let lastSample: { x: number; y: number; t: number } | null = null;

    const clearStopTimer = () => {
        if (stopTimer !== undefined) {
            clearTimeout(stopTimer);
            stopTimer = undefined;
        }
    };

    cleanup(clearStopTimer);

    const release = () => {
        clearStopTimer();
        lastSample = null;
        active.set(false);
        normalizedAmount.set(0);
    };

    const reset = () => {
        clearStopTimer();
        lastSample = null;
        active.set(false);
        normalizedAmount.set(0);
        angleDeg.set(0);
    };

    const updateVelocity = (vx: number, vy = 0) => {
        clearStopTimer();
        const ax = axis === "y" ? 0 : vx;
        const ay = axis === "x" ? 0 : vy;
        const speed = Math.hypot(ax, ay);

        if (!Number.isFinite(speed) || speed < 1) {
            active.set(false);
            normalizedAmount.set(0);
            return;
        }

        const norm = 1 - Math.exp(-speed / speedScale);
        active.set(true);
        normalizedAmount.set(norm);
        if (axis === "both") {
            angleDeg.set((Math.atan2(ay, ax) * 180) / Math.PI);
        } else if (axis === "y") {
            angleDeg.set(90);
        } else {
            angleDeg.set(0);
        }

        stopTimer = setTimeout(() => {
            stopTimer = undefined;
            active.set(false);
            normalizedAmount.set(0);
        }, stopAfterMs);
    };

    const updatePosition = (x: number, y = 0, timeMs?: number) => {
        const now = timeMs ?? performance.now();
        if (lastSample) {
            const dtSec = (now - lastSample.t) / 1000;
            if (dtSec > 0.001) {
                updateVelocity((x - lastSample.x) / dtSec, (y - lastSample.y) / dtSec);
            }
        }
        lastSample = { x, y, t: now };
    };

    const state = computed<DragStretchState>(() => {
        const t = lucent.theme();
        if (t.reducedMotion) {
            return { active: false, amount: 0, scaleX: 1, scaleY: 1, angleDeg: 0 };
        }
        const max = maxBase * t.force;
        const amount = Math.min(max, Math.max(0, normalizedAmount() * max));
        const isStretchX = axis === "x" || axis === "both";
        const scaleX = isStretchX ? 1 + amount : 1 - amount / 2;
        const scaleY = isStretchX ? 1 - amount / 2 : 1 + amount;
        return {
            active: active() && amount > 1e-4,
            amount,
            scaleX,
            scaleY,
            angleDeg: angleDeg(),
        };
    });

    const style = computed<ViewStyle>(() => {
        const t = lucent.theme();
        if (t.reducedMotion) {
            return {};
        }
        const s = state();
        let transform: TransformStep[];
        if (axis === "both" && Math.abs(s.angleDeg) > 0.01 && s.amount > 1e-4) {
            const deg = `${s.angleDeg.toFixed(2)}deg`;
            const negDeg = `${(-s.angleDeg).toFixed(2)}deg`;
            transform = [
                { rotateZ: deg },
                { scaleX: s.scaleX },
                { scaleY: s.scaleY },
                { rotateZ: negDeg },
            ];
        } else {
            transform = [{ scaleX: s.scaleX }, { scaleY: s.scaleY }];
        }

        // 松手回弹使用近临界阻尼弹簧，避免白天欠阻尼过冲把拉伸反向压扁到 1.0 以下。
        const transition: ViewStyle = s.active
            ? {
                  transitionProperty: "transform",
                  transitionDuration: 45,
                  transitionTimingFunction: LUCENT_MOTION.easeOut,
              }
            : springTransition("dark", "transform", false);

        return {
            ...transition,
            transformOrigin: "50% 50%",
            transform,
        };
    });

    return {
        state,
        style,
        updateVelocity,
        updatePosition,
        release,
        reset,
    };
}
