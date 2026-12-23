import {
    split,
    type Bounds,
    type JSX,
    type Size,
    type StyleProp,
    type ViewRef,
    type ViewStyle,
} from "nsh";
import type { Align, MenuPresentation, OpenChangeReason, Placement } from "nsh/base";
import { AnchoredOverlay } from "../../force";
import { AnchoredTrigger } from "../../internal/AnchoredTrigger";
import { useControllable } from "../../internal/useControllable";
import { MenuControllerContext, type MenuControllerContextValue } from "./menuContext";
import { MenuHighlightController } from "./MenuHighlightController";
import { MenuSurface } from "./MenuSurface";

export interface MenuProps {
    open?: boolean | null;
    defaultOpen?: boolean;
    presentation?: MenuPresentation;
    placement?: Placement;
    align?: Align;
    offset?: number;
    margin?: number;
    closeOnPressOutside?: boolean;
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
    backdropClass?: string | null;
    backdropStyle?: StyleProp<ViewStyle>;
    testID?: string;
}

export function Menu(props: MenuProps): JSX.Element {
    const [own] = split(props, [
        "open",
        "defaultOpen",
        "placement",
        "align",
        "offset",
        "margin",
        "closeOnPressOutside",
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

    const highlight = new MenuHighlightController();
    const openState = useControllable<boolean>({
        value: () => (own.open === undefined || own.open === null ? undefined : Boolean(own.open)),
        defaultValue: Boolean(own.defaultOpen),
        nullAsUncontrolled: true,
    });
    let triggerRef: ViewRef | undefined;

    function setOpen(next: boolean, reason: OpenChangeReason): void {
        if (!next) {
            highlight.setActive(null);
        }
        openState.setValue(next);
        own.onOpenChange?.({ open: next, reason });
    }

    const controller: MenuControllerContextValue = {
        closeMenu(reason) {
            setOpen(false, reason);
        },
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
                getAnchorRef={() => triggerRef}
                placement={own.placement ?? "bottom"}
                align={own.align ?? "start"}
                offset={own.offset ?? 4}
                margin={own.margin ?? 8}
                closeOnPressOutside={own.closeOnPressOutside ?? true}
                closeOnEscape={true}
                popupClass={own.popupClass}
                popupStyle={own.popupStyle}
                testID={own.testID}
                onOpen={own.onOpen}
                onClose={() => {
                    highlight.setActive(null);
                    own.onClose?.();
                }}
                onPosition={own.onPosition}
                onRequestClose={(reason) => {
                    if (reason === "cancel") own.onCancel?.();
                    setOpen(false, reason);
                }}
            >
                <MenuControllerContext.Provider value={controller}>
                    <MenuSurface
                        class={own.class}
                        style={own.style}
                        highlight={highlight}
                        highlightTestID={own.testID ? `${own.testID}-highlight` : undefined}
                    >
                        {own.children}
                    </MenuSurface>
                </MenuControllerContext.Provider>
            </AnchoredOverlay>
        </>
    );
}
