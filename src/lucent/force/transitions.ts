import type { ViewStyle } from "nsh";
import { LUCENT_MOTION, transparentOf, type LucentMode } from "../theme";

export { transparentOf };

export type ForcePressKind = "button" | "largeButton" | "checkbox" | "segment" | "tab" | "card";

/** 昼夜物理弹簧过渡（白天 `spring(420, 25.4)`、夜晚 `spring(420, 36.9)`）；减少动态时直接落到终点。 */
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

/** 按下即时过渡（90ms `ease-standard`），减少动态时只保留透明度与颜色过渡。 */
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

/** 进场过渡（`"small"` 220ms / `"large"` 320ms），减少动态时仅保留透明度淡入。 */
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

/** 离场过渡（150ms `ease-in`），减少动态时仅保留透明度淡出。 */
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

/** 常规状态过渡（`"instant"` 90ms / `"fast"` 150ms / `"base"` 220ms）。 */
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

/** 悬停与按压的非对称状态过渡：按下 90ms、悬停进入 150ms、退回静止 220ms。 */
export function hoverStateTransition(
    hovered: boolean,
    pressed: boolean,
    properties = "background-color, border-color, color, opacity",
): ViewStyle {
    const duration = pressed ? "instant" : hovered ? "fast" : "base";
    return stateTransition(duration, properties);
}

/** 构造内切圆线性衰减的径向渐变，避免向黑色 `transparent` 插值产生的暗边和方形边界硬切。 */
export function buildSoftRadialGradient(color: string): string {
    const match = /^#([0-9a-f]{6})([0-9a-f]{2})$/i.exec(color.trim());
    if (!match) {
        return `radial-gradient(circle closest-side, ${color} 0%, transparent 100%)`;
    }
    const rgb = match[1];
    return `radial-gradient(circle closest-side, #${rgb}${match[2]} 0%, #${rgb}00 100%)`;
}
