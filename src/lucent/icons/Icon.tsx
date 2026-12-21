// 将官方 `lucide` 纯数据图标节点通过 `Path2D` 绘制到 NSH `<Canvas>`，保持恒定 1.5pt 屏幕描边。

import {
    Canvas,
    computed,
    Path2D,
    type CanvasRenderingContext2D,
    type JSX,
    type StyleProp,
    type ViewStyle,
} from "nsh";
import { LUCENT_SIZES, useLucent } from "../theme";

/** 兼容官方 `lucide` 的 24×24 viewBox 纯数据图标节点格式（零 DOM 依赖）。 */
export type LucideIconElement = readonly [
    tag: string,
    attrs: Readonly<Record<string, string | number>>,
];
export type LucideIconNode = readonly LucideIconElement[];

/**
 * 判断入参是否为官方 `lucide` 纯数据图标节点，用于区分图标数据与自定义 JSX 元素。
 *
 * @param value - 待检查的图标入参
 */
export function isLucideIconNode(value: unknown): value is LucideIconNode {
    return (
        Array.isArray(value) &&
        value.length > 0 &&
        Array.isArray(value[0]) &&
        typeof value[0][0] === "string"
    );
}

export type LucentIconSize = "sm" | "md" | "lg";

export interface IconProps {
    /** 直接从 `"lucide"` 导入的图标节点（如 `Search`、`Check`）。 */
    icon: LucideIconNode;
    /** 预设档位（`"sm"` 14 / `"md"` 16 / `"lg"` 20）或自定义点数，默认 `"md"`。 */
    size?: LucentIconSize | number;
    /** 描边与填充色，默认跟随当前主题 `colors.ink`。 */
    color?: string;
    /** 屏幕上的恒定描边粗细（单位：pt，默认 `1.5`）。 */
    strokeWidth?: number;
    class?: string;
    style?: StyleProp<ViewStyle>;
    testID?: string;
    accessibilityLabel?: string;
}

const LUCIDE_VIEWBOX_SIZE = 24;

/**
 * 将预设尺寸档位或自定义数值解析为图标绘制边长（pt）。
 *
 * @param size - 预设档位或自定义点数
 */
function resolveIconSize(size: LucentIconSize | number | undefined): number {
    if (typeof size === "number") return size;
    if (size === "sm") return LUCENT_SIZES.iconSm;
    if (size === "lg") return LUCENT_SIZES.iconLg;
    return LUCENT_SIZES.iconMd;
}

/**
 * 从 SVG 图元属性表读取有限浮点数值，缺失或非法时返回回退值。
 *
 * @param attrs - SVG 图元属性表
 * @param key - 属性名
 * @param fallback - 解析失败时的默认值
 */
function numAttr(
    attrs: Readonly<Record<string, string | number>>,
    key: string,
    fallback = 0,
): number {
    const value = attrs[key];
    if (typeof value === "number") return Number.isFinite(value) ? value : fallback;
    if (typeof value === "string") {
        const parsed = Number.parseFloat(value);
        return Number.isFinite(parsed) ? parsed : fallback;
    }
    return fallback;
}

/**
 * 解析 SVG `polyline` / `polygon` 的 `points` 坐标序列为数字数组。
 *
 * @param raw - 原始 `points` 属性值
 */
function parsePoints(raw: string | number | undefined): number[] {
    if (typeof raw !== "string") return [];
    const matches = raw.match(/-?\d*\.?\d+(?:e[-+]?\d+)?/gi);
    if (!matches) return [];
    const nums: number[] = [];
    for (const m of matches) {
        const n = Number.parseFloat(m);
        if (Number.isFinite(n)) nums.push(n);
    }
    return nums;
}

/**
 * 将单个 Lucide SVG 图元节点转换为 `Path2D` 路径对象。
 *
 * @param tag - SVG 图元标签名（如 `"path"`、`"circle"`、`"rect"`）
 * @param attrs - 图元属性键值对
 */
function buildPrimitivePath(
    tag: string,
    attrs: Readonly<Record<string, string | number>>,
): Path2D | null {
    switch (tag) {
        case "path": {
            const d = attrs.d;
            if (typeof d !== "string" || d.length === 0) return null;
            return new Path2D(d);
        }
        case "circle": {
            const cx = numAttr(attrs, "cx");
            const cy = numAttr(attrs, "cy");
            const r = numAttr(attrs, "r");
            if (r <= 0) return null;
            const p = new Path2D();
            p.arc(cx, cy, r, 0, Math.PI * 2);
            return p;
        }
        case "ellipse": {
            const cx = numAttr(attrs, "cx");
            const cy = numAttr(attrs, "cy");
            const rx = numAttr(attrs, "rx");
            const ry = numAttr(attrs, "ry");
            if (rx <= 0 || ry <= 0) return null;
            const p = new Path2D();
            p.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
            return p;
        }
        case "rect": {
            const x = numAttr(attrs, "x");
            const y = numAttr(attrs, "y");
            const w = numAttr(attrs, "width");
            const h = numAttr(attrs, "height");
            if (w <= 0 || h <= 0) return null;
            const rx = numAttr(attrs, "rx", 0);
            const ry = numAttr(attrs, "ry", 0);
            const radius = rx > 0 ? rx : ry > 0 ? ry : 0;
            const p = new Path2D();
            if (radius > 0) {
                p.roundRect(x, y, w, h, radius);
            } else {
                p.rect(x, y, w, h);
            }
            return p;
        }
        case "line": {
            const x1 = numAttr(attrs, "x1");
            const y1 = numAttr(attrs, "y1");
            const x2 = numAttr(attrs, "x2");
            const y2 = numAttr(attrs, "y2");
            const p = new Path2D();
            p.moveTo(x1, y1);
            p.lineTo(x2, y2);
            return p;
        }
        case "polyline":
        case "polygon": {
            const pts = parsePoints(attrs.points);
            if (pts.length < 4) return null;
            const p = new Path2D();
            p.moveTo(pts[0], pts[1]);
            for (let i = 2; i + 1 < pts.length; i += 2) {
                p.lineTo(pts[i], pts[i + 1]);
            }
            if (tag === "polygon") {
                p.closePath();
            }
            return p;
        }
        default:
            return null;
    }
}

/**
 * 将 Lucide 图标节点直接绘制到指定 2D 画布上下文，并保持恒定屏幕描边粗细。
 *
 * @param cx - 目标 2D 绘图上下文
 * @param icon - Lucide 纯数据图标节点
 * @param width - 画布绘制区域宽度（pt）
 * @param height - 画布绘制区域高度（pt）
 * @param color - 描边与填充默认颜色
 * @param strokeWidth - 屏幕上的恒定描边粗细（pt，默认 `1.5`）
 */
export function drawLucideIcon(
    cx: CanvasRenderingContext2D,
    icon: LucideIconNode,
    width: number,
    height: number,
    color: string,
    strokeWidth = 1.5,
): void {
    const side = Math.min(width, height);
    if (side <= 0) return;

    const scale = side / LUCIDE_VIEWBOX_SIZE;
    const offsetX = (width - side) / 2;
    const offsetY = (height - side) / 2;

    cx.save();
    if (offsetX !== 0 || offsetY !== 0) {
        cx.translate(offsetX, offsetY);
    }
    cx.scale(scale, scale);
    cx.strokeStyle = color;
    cx.fillStyle = color;
    // 先缩放 24×24 几何路径，再按比例反向除回 lineWidth，使屏幕描边粗细始终恒定为 strokeWidth pt。
    cx.lineWidth = strokeWidth / scale;
    cx.lineCap = "round";
    cx.lineJoin = "round";

    for (const [tag, attrs] of icon) {
        const path = buildPrimitivePath(tag, attrs);
        if (!path) continue;

        const fillAttr = attrs.fill;
        const strokeAttr = attrs.stroke;

        if (typeof fillAttr === "string" && fillAttr !== "none") {
            cx.fillStyle = fillAttr === "currentColor" ? color : fillAttr;
            cx.fill(path);
        }
        if (strokeAttr !== "none") {
            cx.strokeStyle =
                typeof strokeAttr === "string" && strokeAttr !== "currentColor"
                    ? strokeAttr
                    : color;
            cx.stroke(path);
        }
    }

    cx.restore();
}

/** 将官方 `lucide` `IconNode` 绘制到 `<Canvas>`，各尺寸档位统一保持圆形端点与 1.5pt 恒定描边。 */
export function Icon(props: IconProps): JSX.Element {
    const lucent = useLucent();
    const px = computed(() => resolveIconSize(props.size));

    const boxStyle = computed<ViewStyle>(() => {
        const d = px();
        return {
            width: d,
            height: d,
            flexShrink: 0,
        };
    });

    return (
        <Canvas
            testID={props.testID}
            class={props.class}
            accessible={Boolean(props.accessibilityLabel)}
            accessibilityLabel={props.accessibilityLabel}
            role={props.accessibilityLabel ? "image" : "none"}
            importantForAccessibility={props.accessibilityLabel ? "yes" : "no"}
            style={[boxStyle(), props.style]}
            draw={(cx, size) => {
                const resolvedColor = props.color ?? lucent.theme().colors.ink;
                const resolvedStroke = props.strokeWidth ?? 1.5;
                drawLucideIcon(
                    cx,
                    props.icon,
                    size.width,
                    size.height,
                    resolvedColor,
                    resolvedStroke,
                );
            }}
        />
    );
}
