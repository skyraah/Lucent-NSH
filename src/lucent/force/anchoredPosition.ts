import type { Bounds, Point, Size } from "nsh";
import type { Align, Placement } from "nsh/base";
import { clamp } from "../theme";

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

export function pointInRect(pt: Point, rect: RectBox): boolean {
    return (
        pt.x >= rect.x &&
        pt.x <= rect.x + rect.width &&
        pt.y >= rect.y &&
        pt.y <= rect.y + rect.height
    );
}

/** 根据锚点、浮层尺寸与视口大小计算同窗口绝对坐标，主方向空间不足且对侧更宽敞时自动翻转，最后贴边夹紧。 */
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

/** 按实际弹出方向与对齐方式返回缩放原点 `transformOrigin`，让浮层从靠近锚点的一侧展开。 */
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

/** 收起态相对展开态的 4px 起始偏移向量，入场时从锚点方向滑出并归零。 */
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
