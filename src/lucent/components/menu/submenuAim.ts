export interface SubmenuRect {
    x: number;
    y: number;
    width: number;
    height: number;
}

export interface AimPoint {
    x: number;
    y: number;
}

function crossSign(px: number, py: number, qx: number, qy: number, rx: number, ry: number): number {
    return (px - rx) * (qy - ry) - (qx - rx) * (py - ry);
}

const DEFAULT_AIM_BUFFER = 4;

/**
 * 判断指针从 `from` 移动到 `to` 时是否正斜向趋近已展开的 `submenu` 面板：
 * 以 `from` 为顶点、`submenu` 靠近指针的一侧边（上下各外扩 `buffer` 缓冲像素）为底边构成预测锥，
 * `to` 落在该三角形内时返回 `true`，父菜单中途经过的行应暂缓抢占高亮或关闭子菜单。
 */
export function aimsAtSubmenu(
    from: AimPoint,
    to: AimPoint,
    submenu: SubmenuRect,
    buffer = DEFAULT_AIM_BUFFER,
): boolean {
    if (submenu.width <= 0 || submenu.height <= 0) return false;
    // 子菜单位于右侧时取其左边缘；靠窗口右边翻转到左侧时改取右边缘。
    const edgeX = from.x <= submenu.x ? submenu.x : submenu.x + submenu.width;
    const by = submenu.y - buffer;
    const cy = submenu.y + submenu.height + buffer;

    const d1 = crossSign(to.x, to.y, from.x, from.y, edgeX, by);
    const d2 = crossSign(to.x, to.y, edgeX, by, edgeX, cy);
    const d3 = crossSign(to.x, to.y, edgeX, cy, from.x, from.y);
    const hasNegative = d1 < 0 || d2 < 0 || d3 < 0;
    const hasPositive = d1 > 0 || d2 > 0 || d3 > 0;
    return !(hasNegative && hasPositive);
}
