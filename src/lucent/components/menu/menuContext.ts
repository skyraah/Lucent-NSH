import { context } from "nsh";
import type { OpenChangeReason } from "nsh/base";
import type { MenuHighlightController } from "./MenuHighlightController";

export interface MenuControllerContextValue {
    closeMenu: (reason: OpenChangeReason) => void;
}

export const MenuHighlightContext = context<MenuHighlightController | null>(null);
export const MenuControllerContext = context<MenuControllerContextValue | null>(null);
