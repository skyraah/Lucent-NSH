/** 锚定触发器的浮动面板：基于同窗口 AnchoredOverlay 渲染 glass-strong 表面，保留实时背景模糊与边缘避让。 */

import {
    split,
    type Bounds,
    type JSX,
    type Size,
    type StyleProp,
    type ViewRef,
    type ViewStyle,
} from "nsh";
import type { Align, OpenChangeReason, Placement } from "nsh/base";
import { AnchoredOverlay, GlassSurface } from "../force";
import { AnchoredTrigger } from "../internal/AnchoredTrigger";
import { useControllable } from "../internal/useControllable";

export interface PopoverProps {
    open?: boolean | null;
    defaultOpen?: boolean;
    placement?: Placement;
    align?: Align;
    offset?: number;
    margin?: number;
    closeOnEscape?: boolean;
    closeOnPressOutside?: boolean;
    /** 自定义锚点视图引用，未传时默认锚定触发器。 */
    anchor?: ViewRef | null;
    /** 玻璃面板内部的内容内边距，默认 `12`。 */
    padding?: number;
    trigger?: JSX.Element;
    children?: JSX.Element;
    onOpenChange?: (event: { open: boolean; reason: OpenChangeReason }) => void;
    onOpen?: () => void;
    onClose?: () => void;
    onCancel?: () => void;
    onPosition?: (event: { placement: Placement; bounds: Bounds; available: Size }) => void;
    class?: string;
    style?: StyleProp<ViewStyle>;
    popupClass?: string | null;
    popupStyle?: StyleProp<ViewStyle>;
    testID?: string;
}

/** 锚定触发器的 `glass-strong` 浮动面板，从触发点缩放展开。 */
export function Popover(props: PopoverProps): JSX.Element {
    const [own] = split(props, [
        "open",
        "defaultOpen",
        "placement",
        "align",
        "offset",
        "margin",
        "closeOnEscape",
        "closeOnPressOutside",
        "anchor",
        "padding",
        "trigger",
        "children",
        "onOpenChange",
        "onOpen",
        "onClose",
        "onCancel",
        "onPosition",
        "class",
        "style",
        "popupClass",
        "popupStyle",
        "testID",
    ]);

    const openState = useControllable<boolean>({
        value: () => (own.open === undefined || own.open === null ? undefined : Boolean(own.open)),
        defaultValue: Boolean(own.defaultOpen),
        nullAsUncontrolled: true,
    });
    let triggerRef: ViewRef | undefined;

    const setOpen = (next: boolean, reason: OpenChangeReason) => {
        openState.setValue(next);
        own.onOpenChange?.({ open: next, reason });
    };

    return (
        <>
            <AnchoredTrigger
                trigger={own.trigger}
                expanded={openState.value}
                onRef={(r) => {
                    triggerRef = r;
                }}
                onToggle={() => setOpen(!openState.value(), "triggerPress")}
            />

            <AnchoredOverlay
                open={openState.value()}
                getAnchorRef={() => own.anchor ?? triggerRef}
                placement={own.placement ?? "bottom"}
                align={own.align ?? "start"}
                offset={own.offset ?? 4}
                margin={own.margin ?? 8}
                closeOnEscape={own.closeOnEscape ?? true}
                closeOnPressOutside={own.closeOnPressOutside ?? true}
                popupClass={own.popupClass}
                popupStyle={own.popupStyle}
                testID={own.testID}
                onOpen={own.onOpen}
                onClose={own.onClose}
                onPosition={own.onPosition}
                onRequestClose={(reason) => {
                    if (reason === "cancel") own.onCancel?.();
                    setOpen(false, reason);
                }}
            >
                <GlassSurface
                    variant="glass-strong"
                    elevation="md"
                    radius="lg"
                    transmit
                    class={own.class}
                    style={[{ padding: own.padding ?? 12 }, own.style]}
                >
                    {own.children}
                </GlassSurface>
            </AnchoredOverlay>
        </>
    );
}
