import type { Bounds, GestureResponderEvent, MouseEvent } from "nsh";
import {
    ForcePressController,
    type ForcePressHandlers,
    type ForcePressOptions,
    type ForcePressResult,
} from "./ForcePressController";

export {
    buildSoftRadialGradient,
    enterTransition,
    exitTransition,
    hoverStateTransition,
    pressTransition,
    springTransition,
    stateTransition,
    transparentOf,
    type ForcePressKind,
} from "./transitions";
export { type ForcePressHandlers, type ForcePressOptions, type ForcePressResult };

export function useForcePress(options: ForcePressOptions = {}): ForcePressResult {
    const ctrl = new ForcePressController(options);
    return {
        pressed: ctrl.pressed,
        shadowTightened: ctrl.shadowTightened,
        scale: ctrl.scale,
        transformOrigin: ctrl.transformOrigin,
        tiltAngles: ctrl.tiltAngles,
        markVisible: ctrl.markVisible,
        style: ctrl.style,
        scaleStyle: ctrl.scaleStyle,
        tiltStyle: ctrl.tiltStyle,
        markStyle: ctrl.markStyle,
        handlers: ctrl.handlers,
        pressDown: (point) => ctrl.pressDown(point),
        release: () => ctrl.release(),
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
    /** 展开到外层捕获 `<View>`，只在真实指针按下时记录局部坐标作为缩放锚点，键盘回车或空格触发时保持居中。 */
    readonly capture: {
        onTouchStartCapture: (e: GestureResponderEvent) => void;
    };
    readonly events: {
        onLayout: (e: { bounds: Bounds }) => void;
        onMouseEnter: () => void;
        onMouseMove: (e: MouseEvent) => void;
        onMouseLeave: () => void;
        onPressDown: () => void;
        onPressUp: () => void;
    };
}

// `nsh/base` 按钮类原语的 `onPressDown` 不携带指针坐标，也没有 `onMouseDown`；
// 通过外层捕获容器读取 `onTouchStartCapture` 的 `locationX/locationY`，
// 再在 `onPressDown` 中一次性消费并清空，避免后续键盘激活误用上一次鼠标点击坐标。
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
