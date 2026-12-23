import { type JSX, type StyleProp, type ViewStyle } from "nsh";
import { resolveGlassSurfaceStyle, transparentOf } from "../../force";
import { type LucideIconNode } from "../../icons";
import { LUCENT_RADII, LUCENT_SIZES, LUCENT_SPACING, type LucentTheme } from "../../theme";

export type ButtonVariant = "primary" | "secondary" | "ghost" | "glass" | "danger";
export type ButtonSize = "sm" | "md" | "lg";
/** 在分组容器中的位置，决定左右圆角是否拉直。 */
export type SegmentPosition = "first" | "middle" | "last";

export interface ButtonMetrics {
    height: number;
    radius: number;
    paddingX: number;
    icon: number;
    /** 纯图标方形按钮（`shape="icon"`）的图标尺寸，对齐 32×32 默认 16px。 */
    squareIcon: number;
    fontSize: number | undefined;
    lineHeight: number | undefined;
    force: "button" | "largeButton";
}

export const BUTTON_METRICS: Readonly<Record<ButtonSize, ButtonMetrics>> = {
    sm: {
        height: LUCENT_SIZES.controlSm,
        radius: LUCENT_RADII.sm,
        paddingX: 10,
        icon: LUCENT_SIZES.iconSm,
        squareIcon: LUCENT_SIZES.iconSm,
        fontSize: undefined,
        lineHeight: undefined,
        force: "button",
    },
    md: {
        height: LUCENT_SIZES.controlMd,
        radius: LUCENT_RADII.md,
        paddingX: LUCENT_SPACING[3],
        icon: LUCENT_SIZES.iconSm,
        squareIcon: LUCENT_SIZES.iconMd,
        fontSize: undefined,
        lineHeight: undefined,
        force: "button",
    },
    lg: {
        height: LUCENT_SIZES.controlLg,
        radius: LUCENT_RADII.md,
        paddingX: LUCENT_SPACING[4],
        icon: LUCENT_SIZES.iconMd,
        squareIcon: LUCENT_SIZES.iconMd,
        fontSize: 14,
        lineHeight: 22,
        force: "largeButton",
    },
};

export interface ButtonLook {
    fill: string;
    fillHover: string;
    fillPressed: string | undefined;
    fg: string;
    fgHover: string;
    border: string | undefined;
    /** 按下时仍保留的内高光（实色按钮的 sheen 或玻璃按钮的 highlight）。 */
    inset: string | undefined;
    /** 外阴影 `shadow-xs`，按下时收掉。 */
    drop: string | undefined;
    backdropFilter: string | undefined;
}

export function buttonLook(variant: ButtonVariant, theme: LucentTheme): ButtonLook {
    const c = theme.colors;
    const e = theme.elevation;
    switch (variant) {
        case "primary":
            return {
                fill: c.accent,
                fillHover: c.accentHover,
                fillPressed: undefined,
                fg: c.onAccent,
                fgHover: c.onAccent,
                border: undefined,
                inset: e.sheen,
                drop: e.shadowXs,
                backdropFilter: undefined,
            };
        case "danger":
            return {
                fill: c.danger,
                fillHover: c.danger,
                fillPressed: undefined,
                fg: c.onDanger,
                fgHover: c.onDanger,
                border: undefined,
                inset: e.sheen,
                drop: e.shadowXs,
                backdropFilter: undefined,
            };
        case "ghost":
            return {
                fill: transparentOf(c.fillHover),
                fillHover: c.fillHover,
                fillPressed: c.fillPressed,
                fg: c.inkSecondary,
                fgHover: c.ink,
                border: undefined,
                inset: undefined,
                drop: undefined,
                backdropFilter: undefined,
            };
        case "glass": {
            // 小面积玻璃按钮走轻量原生 backdropFilter，不挂载额外 WGSL 着色器节点。
            const glass = resolveGlassSurfaceStyle(theme, {
                variant: "glass",
                elevation: "xs",
                dithered: false,
            });
            const fill = glass.backgroundColor ?? glass.tintColor;
            return {
                fill,
                fillHover: fill,
                fillPressed: undefined,
                fg: c.ink,
                fgHover: c.ink,
                border: glass.borderColor,
                inset: glass.innerHighlight,
                drop: glass.outerShadow,
                backdropFilter: glass.backdropFilter,
            };
        }
        default:
            return {
                fill: c.control,
                fillHover: c.controlHover,
                fillPressed: undefined,
                fg: c.ink,
                fgHover: c.ink,
                border: c.lineStrong,
                inset: undefined,
                drop: e.shadowXs,
                backdropFilter: undefined,
            };
    }
}

export function segmentRadii(radius: number, segment: SegmentPosition | undefined): ViewStyle {
    const left = segment === "middle" || segment === "last" ? 0 : radius;
    const right = segment === "middle" || segment === "first" ? 0 : radius;
    return {
        borderTopLeftRadius: left,
        borderBottomLeftRadius: left,
        borderTopRightRadius: right,
        borderBottomRightRadius: right,
    };
}

export interface ButtonProps {
    variant?: ButtonVariant;
    size?: ButtonSize;
    disabled?: boolean;
    /** 加载中：忽略点击并在原文案位置显示转圈，保持原宽度和焦点。 */
    loading?: boolean;
    icon?: LucideIconNode;
    trailingIcon?: LucideIconNode;
    /** 标记按钮会弹出菜单或浮层，配合 `expanded` 报告展开状态。 */
    hasPopup?: boolean;
    expanded?: boolean | null;
    accessibilityLabel?: string;
    onPress?: () => void;
    class?: string;
    style?: StyleProp<ViewStyle>;
    testID?: string;
    children?: JSX.Element;
}

export interface ButtonBaseProps extends ButtonProps {
    /** 设为 `"icon"` 时渲染为正方形纯图标按钮，忽略 `children`。 */
    shape?: "text" | "icon";
    /** 忽略点击和按压反馈，但保持正常外观和焦点（不变灰，也不显示转圈）。 */
    inert?: boolean;
    /** 在分组容器中的位置；传入后边框和外阴影交给容器统一画，按压时只缩内容。 */
    segment?: SegmentPosition;
    /** 按压状态变化时回调，供分组外框同步收紧阴影。 */
    onPressedChange?: (pressed: boolean) => void;
    tooltip?: JSX.Element;
    onLayout?: (e: {
        bounds: { origin: { x: number; y: number }; size: { width: number; height: number } };
    }) => void;
    onFocusIn?: () => void;
    onFocusOut?: () => void;
}
