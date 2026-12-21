// 定义 Lucent 昼夜色板、排版、间距、尺寸、阴影与受力动效 token，以及主题构建工具函数。

import type { TextStyle, Theme, ViewStyle } from "nsh";
import {
    DARK_WEIGHT_SHIFT,
    LUCENT_FONT_STACKS,
    resolveFontFamily,
    resolveFontWeight,
    type LucentFontKind,
    type LucentMode,
} from "./fonts";

export interface LucentColors {
    // 表面层级
    canvas: string;
    surface: string;
    surfaceSubtle: string;
    control: string;
    controlHover: string;
    raised: string;
    thumb: string;
    // 玻璃与遮罩
    glass: string;
    glassStrong: string;
    glassFallback: string;
    glassLine: string;
    scrim: string;
    // 边线与中性叠色
    line: string;
    lineStrong: string;
    lineControl: string;
    track: string;
    trackActive: string;
    fillHover: string;
    fillPressed: string;
    // 文字与图标
    ink: string;
    inkSecondary: string;
    inkTertiary: string;
    inkDisabled: string;
    // 品牌强调色
    accent: string;
    accentHover: string;
    accentText: string;
    accentSoft: string;
    onAccent: string;
    focus: string;
    focusHalo: string;
    // 语义状态色
    success: string;
    successSoft: string;
    info: string;
    infoSoft: string;
    warning: string;
    warningSoft: string;
    danger: string;
    dangerSoft: string;
    onDanger: string;
    // 陪衬装饰色（仅用于分类与装饰，不表达状态）
    glow: string;
    glowSoft: string;
    sky: string;
    skySoft: string;
    onCompanion: string;
    // 受力反馈叠色
    density: string;
    transmit: string;
}

/** 浅色（白天马卡龙）全部 46 个语义颜色 token。 */
export const LUCENT_COLORS_LIGHT: Readonly<LucentColors> = {
    canvas: "#f6f7f6",
    surface: "#ffffff",
    surfaceSubtle: "#f1f3f2",
    control: "#ffffff",
    controlHover: "#f7f8f7",
    raised: "#ffffff",
    thumb: "#ffffff",
    glass: "#ffffffb8",
    glassStrong: "#fdfefde6",
    glassFallback: "#f9fafa",
    glassLine: "#2125221a",
    scrim: "#2125222e",
    line: "#21252214",
    lineStrong: "#21252226",
    lineControl: "#888c88",
    track: "#2125221a",
    trackActive: "#579766",
    fillHover: "#2125220d",
    fillPressed: "#21252217",
    ink: "#212522",
    inkSecondary: "#535653",
    inkTertiary: "#626663",
    inkDisabled: "#a3a5a3",
    accent: "#b0eebf",
    accentHover: "#9fe4b1",
    accentText: "#256a3e",
    accentSoft: "#b0eebf8c",
    onAccent: "#133f23",
    focus: "#418954",
    focusHalo: "#b0eebfb2",
    success: "#256a3e",
    successSoft: "#b0eebf8c",
    info: "#216190",
    infoSoft: "#b6d5f0bf",
    warning: "#8d5416",
    warningSoft: "#ffdeccd9",
    danger: "#aa3239",
    dangerSoft: "#ffcac9cc",
    onDanger: "#ffffff",
    glow: "#fed6e8",
    glowSoft: "#fed6e8bf",
    sky: "#d8d9fd",
    skySoft: "#d8d9fdb2",
    onCompanion: "#212522",
    density: "#2125221a",
    transmit: "#ffffff00",
};

/** 深色（夜晚莫兰迪）全部 46 个语义颜色 token。 */
export const LUCENT_COLORS_DARK: Readonly<LucentColors> = {
    canvas: "#0c0f0d",
    surface: "#151815",
    surfaceSubtle: "#101310",
    control: "#1d1e1d",
    controlHover: "#232524",
    raised: "#3c3e3c",
    thumb: "#f6f7f6",
    glass: "#181a19b8",
    glassStrong: "#161816e6",
    glassFallback: "#181a19",
    glassLine: "#ffffff17",
    scrim: "#00000080",
    line: "#ffffff12",
    lineStrong: "#ffffff21",
    lineControl: "#6b6e6b",
    track: "#ffffff1a",
    trackActive: "#57715b",
    fillHover: "#ffffff0d",
    fillPressed: "#ffffff17",
    ink: "#e3e8e4",
    inkSecondary: "#b3b7b4",
    inkTertiary: "#929693",
    inkDisabled: "#545654",
    accent: "#9ab69f",
    accentHover: "#a7c3ac",
    accentText: "#a8c7ad",
    accentSoft: "#9ab69f29",
    onAccent: "#141d16",
    focus: "#9ab69f",
    focusHalo: "#9ab69f4c",
    success: "#a8c7ad",
    successSoft: "#9ab69f29",
    info: "#a5bad1",
    infoSoft: "#a5bad129",
    warning: "#d7b88f",
    warningSoft: "#d7b88f26",
    danger: "#d58f8d",
    dangerSoft: "#d58f8d26",
    onDanger: "#2b1311",
    glow: "#b29daf",
    glowSoft: "#b29daf3d",
    sky: "#92a4b2",
    skySoft: "#92a4b23d",
    onCompanion: "#151715",
    density: "#ffffff14",
    transmit: "#ffffff0f",
};

export interface LucentTypographySpec {
    readonly fontKind: LucentFontKind;
    readonly fontSize: number;
    readonly fontWeight: number;
    readonly lineHeight: number;
    readonly letterSpacingEm: number;
    /** 预计算好的点数（`fontSize * letterSpacingEm`），直接适配 NSH 的 `TextStyle.letterSpacing`。 */
    readonly letterSpacing: number;
}

export type LucentTypographyToken =
    | "display"
    | "title1"
    | "title2"
    | "title3"
    | "body"
    | "ui"
    | "caption"
    | "label"
    | "code"
    | "kbd";

export const LUCENT_TYPOGRAPHY: Readonly<Record<LucentTypographyToken, LucentTypographySpec>> = {
    display: {
        fontKind: "sans",
        fontSize: 40,
        fontWeight: 600,
        lineHeight: 48,
        letterSpacingEm: -0.025,
        letterSpacing: -1,
    },
    title1: {
        fontKind: "sans",
        fontSize: 28,
        fontWeight: 600,
        lineHeight: 36,
        letterSpacingEm: -0.02,
        letterSpacing: -0.56,
    },
    title2: {
        fontKind: "sans",
        fontSize: 20,
        fontWeight: 600,
        lineHeight: 28,
        letterSpacingEm: -0.012,
        letterSpacing: -0.24,
    },
    title3: {
        fontKind: "sans",
        fontSize: 16,
        fontWeight: 600,
        lineHeight: 24,
        letterSpacingEm: -0.006,
        letterSpacing: -0.096,
    },
    body: {
        fontKind: "sans",
        fontSize: 14,
        fontWeight: 400,
        lineHeight: 22,
        letterSpacingEm: 0,
        letterSpacing: 0,
    },
    ui: {
        fontKind: "sans",
        fontSize: 13,
        fontWeight: 500,
        lineHeight: 20,
        letterSpacingEm: 0,
        letterSpacing: 0,
    },
    caption: {
        fontKind: "sans",
        fontSize: 12,
        fontWeight: 400,
        lineHeight: 18,
        letterSpacingEm: 0,
        letterSpacing: 0,
    },
    label: {
        fontKind: "sans",
        fontSize: 11,
        fontWeight: 500,
        lineHeight: 16,
        letterSpacingEm: 0.02,
        letterSpacing: 0.22,
    },
    code: {
        fontKind: "mono",
        fontSize: 13,
        fontWeight: 400,
        lineHeight: 20,
        letterSpacingEm: 0,
        letterSpacing: 0,
    },
    kbd: {
        fontKind: "mono",
        fontSize: 11,
        fontWeight: 500,
        lineHeight: 16,
        letterSpacingEm: 0,
        letterSpacing: 0,
    },
};

export const LUCENT_RADII = {
    xs: 4,
    sm: 6,
    md: 8,
    lg: 12,
    xl: 16,
    full: 9999,
} as const;

export type LucentRadiusToken = keyof typeof LUCENT_RADII;

export const LUCENT_SPACING = {
    hair: 2,
    1: 4,
    2: 8,
    3: 12,
    4: 16,
    5: 20,
    6: 24,
    8: 32,
    12: 48,
    16: 64,
} as const;

export type LucentSpacingToken = keyof typeof LUCENT_SPACING;

export const LUCENT_SIZES = {
    controlSm: 28,
    controlMd: 32,
    controlLg: 40,
    hitTarget: 44,
    iconSm: 14,
    iconMd: 16,
    iconLg: 20,
} as const;

export type LucentSizeToken = keyof typeof LUCENT_SIZES;

/** 控件禁用态统一不透明度。 */
export const DISABLED_OPACITY = 0.45;

export interface LucentElevation {
    shadowXs: string;
    shadowSm: string;
    shadowMd: string;
    shadowLg: string;
    glassHighlight: string;
    sheen: string;
}

export const LUCENT_ELEVATION_LIGHT: Readonly<LucentElevation> = {
    shadowXs: "0 1px 2px #181b200f",
    shadowSm: "0 1px 2px #181b200a, 0 2px 6px -1px #181b2012",
    shadowMd: "0 2px 4px -1px #181b200d, 0 10px 24px -6px #181b201f",
    shadowLg: "0 6px 12px -4px #181b2012, 0 28px 56px -16px #181b2038",
    glassHighlight: "inset 0 1px 0 0 #ffffffd9, inset 0 0 0 1px #ffffff52",
    sheen: "inset 0 1px 0 0 #ffffff2e",
};

export const LUCENT_ELEVATION_DARK: Readonly<LucentElevation> = {
    shadowXs: "0 1px 2px #00000066",
    shadowSm: "0 1px 2px #00000052, 0 2px 8px -2px #00000066",
    shadowMd: "0 2px 6px -1px #00000059, 0 12px 28px -6px #00000099",
    shadowLg: "0 6px 16px -4px #00000073, 0 32px 64px -16px #000000b3",
    glassHighlight: "inset 0 1px 0 0 #ffffff1f, inset 0 0 0 1px #ffffff0a",
    sheen: "inset 0 1px 0 0 #ffffff47",
};

/** 动效与受力常量；NSH `spring(stiffness, damping)` 使用物理阻尼系数 `c = 2 * dampingRatio * sqrt(stiffness)`（白天 25.4、夜晚 36.9）。 */
export const LUCENT_MOTION = {
    durationInstant: 90,
    durationFast: 150,
    durationBase: 220,
    durationSlow: 320,
    durationSpring: 480,
    durationRelax: 900,
    easeStandard: "cubic-bezier(0.2, 0, 0, 1)" as const,
    easeOut: "cubic-bezier(0.16, 1, 0.3, 1)" as const,
    easeIn: "cubic-bezier(0.3, 0, 0.8, 0.15)" as const,
    bezierStandard: [0.2, 0, 0, 1] as const,
    bezierOut: [0.16, 1, 0.3, 1] as const,
    bezierIn: [0.3, 0, 0.8, 0.15] as const,
    springStiffness: 420,
    springDampingRatioDay: 0.62,
    springDampingRatioNight: 0.9,
    springDampingDay: 25.4,
    springDampingNight: 36.9,
    springTimingDay: "spring(420, 25.4)" as ViewStyle["transitionTimingFunction"],
    springTimingNight: "spring(420, 36.9)" as ViewStyle["transitionTimingFunction"],
    forceDay: 1,
    forceNight: 0.5,
    pressTiltDeg: 1.5,
    dragStretchMax: 0.06,
    pressScale: {
        button: 0.95,
        largeButton: 0.975,
        checkbox: 0.92,
        segment: 0.96,
        tab: 0.97,
        card: 0.988,
    } as const,
    markRadius: {
        button: 44,
        largeButton: 44,
        checkbox: null,
        segment: null,
        tab: null,
        card: 140,
    } as const,
    transmitRadius: 160,
    backdrop: {
        glass: "blur(20px) saturate(150%)",
        glassStrong: "blur(32px) saturate(150%)",
        tooltip: "blur(8px) saturate(150%)",
    } as const,
} as const;

export interface LucentTheme {
    readonly mode: LucentMode;
    readonly colors: Readonly<LucentColors>;
    readonly elevation: Readonly<LucentElevation>;
    readonly radii: typeof LUCENT_RADII;
    readonly spacing: typeof LUCENT_SPACING;
    readonly sizes: typeof LUCENT_SIZES;
    readonly motion: typeof LUCENT_MOTION;
    /** 当前生效的受力幅度：开启 `reducedMotion` 时为 0，否则白天 1、夜晚 0.5。 */
    readonly force: number;
    /** 主题本身的受力幅度（不受 `reducedMotion` 影响）：白天 1、夜晚 0.5。 */
    readonly themeForce: number;
    readonly springDampingRatio: number;
    /** NSH `spring(420, c)` 与 `Animated.spring` 使用的物理阻尼系数 `c`。 */
    readonly springDamping: number;
    readonly springTiming: ViewStyle["transitionTimingFunction"];
    readonly fontSans: string;
    readonly fontMono: string;
    readonly weightShift: number;
    readonly reducedMotion: boolean;
    readonly reducedTransparency: boolean;
}

/**
 * 根据明暗模式与无障碍偏好组装完整的 Lucent 主题快照。
 *
 * @param mode - 当前明暗模式（`"light"` 或 `"dark"`）
 * @param options - 减少动态与减少透明度开关覆盖
 */
export function buildLucentTheme(
    mode: LucentMode,
    options?: { reducedMotion?: boolean; reducedTransparency?: boolean },
): LucentTheme {
    const reducedMotion = options?.reducedMotion ?? false;
    const reducedTransparency = options?.reducedTransparency ?? false;
    const isDark = mode === "dark";
    const themeForce = isDark ? LUCENT_MOTION.forceNight : LUCENT_MOTION.forceDay;

    return {
        mode,
        colors: isDark ? LUCENT_COLORS_DARK : LUCENT_COLORS_LIGHT,
        elevation: isDark ? LUCENT_ELEVATION_DARK : LUCENT_ELEVATION_LIGHT,
        radii: LUCENT_RADII,
        spacing: LUCENT_SPACING,
        sizes: LUCENT_SIZES,
        motion: LUCENT_MOTION,
        force: reducedMotion ? 0 : themeForce,
        themeForce,
        springDampingRatio: isDark
            ? LUCENT_MOTION.springDampingRatioNight
            : LUCENT_MOTION.springDampingRatioDay,
        springDamping: isDark ? LUCENT_MOTION.springDampingNight : LUCENT_MOTION.springDampingDay,
        springTiming: isDark ? LUCENT_MOTION.springTimingNight : LUCENT_MOTION.springTimingDay,
        fontSans: resolveFontFamily("sans", mode),
        fontMono: LUCENT_FONT_STACKS.mono,
        weightShift: isDark ? DARK_WEIGHT_SHIFT : 0,
        reducedMotion,
        reducedTransparency,
    };
}

/**
 * 安全拼接多层 CSS `boxShadow`，自动忽略空值与假值。
 *
 * @param layers - 待拼接的阴影层列表
 */
export function combineShadows(
    ...layers: ReadonlyArray<string | false | null | undefined>
): string | undefined {
    const active = layers.filter(
        (layer): layer is string => typeof layer === "string" && layer.length > 0,
    );
    return active.length > 0 ? active.join(", ") : undefined;
}

/**
 * 将数值钳制到 `[min, max]` 区间，当 `max < min` 时返回 `min`。
 *
 * @param value - 原始数值
 * @param min - 区间下界
 * @param max - 区间上界
 */
export function clamp(value: number, min: number, max: number): number {
    if (max < min) return min;
    return value < min ? min : value > max ? max : value;
}

/**
 * 将 `#rrggbb` / `#rrggbbaa` 色值设为指定的绝对不透明度。
 *
 * @param hex - 原始十六进制色值
 * @param opacity - 目标不透明度（`0..1`）
 */
export function withHexAlpha(hex: string, opacity: number): string {
    const trimmed = hex.trim();
    const match = /^#([0-9a-f]{6})(?:[0-9a-f]{2})?$/i.exec(trimmed);
    if (!match) return hex;
    const alpha = Math.round(clamp(opacity, 0, 1) * 255)
        .toString(16)
        .padStart(2, "0");
    return `#${match[1]}${alpha}`;
}

/**
 * 将 `#rrggbb` / `#rrggbbaa` 色值的透明通道按比例缩放，供玻璃联动淡入与退场使用。
 *
 * @param hex - 原始十六进制色值
 * @param factor - 透明度缩放系数（`0..1`）
 */
export function scaleHexAlpha(hex: string, factor: number): string {
    const f = clamp(factor, 0, 1);
    const trimmed = hex.trim();
    if (!trimmed.startsWith("#")) return hex;
    const raw = trimmed.slice(1);
    if (raw.length !== 6 && raw.length !== 8) return hex;
    const rgb = raw.slice(0, 6);
    const baseAlpha = raw.length === 8 ? parseInt(raw.slice(6, 8), 16) : 255;
    if (Number.isNaN(baseAlpha)) return hex;
    const scaled = Math.round(baseAlpha * f)
        .toString(16)
        .padStart(2, "0");
    return `#${rgb}${scaled}`;
}

/**
 * 返回保留原色 RGB 通道、仅将透明度归零的色值，防止透明淡入淡出时经过黑灰中间色。
 *
 * @param color - 原始十六进制色值
 */
export function transparentOf(color: string): string {
    const trimmed = color.trim();
    const match = /^#([0-9a-f]{6})(?:[0-9a-f]{2})?$/i.exec(trimmed);
    return match ? `#${match[1]}00` : "#00000000";
}

/**
 * 生成全库统一的键盘焦点外框样式（2px `focus` 描边、2px 外偏移）。
 *
 * @param theme - 当前主题快照
 * @param borderRadius - 可选外框圆角半径（pt）
 * @param extra - 需要合并的额外视图样式（如 `zIndex`）
 */
export function focusRingStyle(
    theme: LucentTheme,
    borderRadius?: number,
    extra?: ViewStyle,
): ViewStyle {
    return {
        outlineWidth: 2,
        outlineStyle: "solid",
        outlineColor: theme.colors.focus,
        outlineOffset: 2,
        ...(borderRadius !== undefined ? { borderRadius } : {}),
        ...extra,
    };
}

/**
 * 按排版 token 生成 NSH `TextStyle`，自动处理昼夜字体替换与深色 -40 字重偏移。
 *
 * @param token - 排版等级 token
 * @param mode - 当前明暗模式
 * @param overrides - 需要叠加的局部文字样式覆盖（含数字 `fontWeight` 自动减重）
 */
export function buildLucentTextStyle(
    token: LucentTypographyToken,
    mode: LucentMode,
    overrides?: TextStyle,
): TextStyle {
    const spec = LUCENT_TYPOGRAPHY[token];
    const baseWeight =
        typeof overrides?.fontWeight === "number" ? overrides.fontWeight : spec.fontWeight;
    const resolvedWeight =
        overrides?.fontWeight === "normal" || overrides?.fontWeight === "bold"
            ? overrides.fontWeight
            : typeof overrides?.fontWeight === "string" && /^\d+$/.test(overrides.fontWeight)
              ? resolveFontWeight(Number(overrides.fontWeight), mode)
              : resolveFontWeight(baseWeight, mode);

    const style: TextStyle = {
        fontFamily: resolveFontFamily(spec.fontKind, mode),
        fontSize: spec.fontSize,
        lineHeight: spec.lineHeight,
        letterSpacing: spec.letterSpacing,
        ...overrides,
        fontWeight: resolvedWeight,
    };
    return style;
}

/** 供 `setTheme` 使用的 NSH 主题变量映射，让原生基础控件与 Tailwind 类名保持 Lucent 昼夜配色一致。 */
export const LUCENT_NSH_THEME: Theme = {
    cssVars: {
        theme: {
            radius: `${LUCENT_RADII.md}px`,
            "font-sans": LUCENT_FONT_STACKS.daySans,
            "font-mono": LUCENT_FONT_STACKS.mono,
        },
        light: {
            background: LUCENT_COLORS_LIGHT.canvas,
            foreground: LUCENT_COLORS_LIGHT.ink,
            card: LUCENT_COLORS_LIGHT.surface,
            "card-foreground": LUCENT_COLORS_LIGHT.ink,
            popover: LUCENT_COLORS_LIGHT.glassStrong,
            "popover-foreground": LUCENT_COLORS_LIGHT.ink,
            primary: LUCENT_COLORS_LIGHT.accent,
            "primary-foreground": LUCENT_COLORS_LIGHT.onAccent,
            secondary: LUCENT_COLORS_LIGHT.control,
            "secondary-foreground": LUCENT_COLORS_LIGHT.ink,
            muted: LUCENT_COLORS_LIGHT.surfaceSubtle,
            "muted-foreground": LUCENT_COLORS_LIGHT.inkSecondary,
            accent: LUCENT_COLORS_LIGHT.accentSoft,
            "accent-foreground": LUCENT_COLORS_LIGHT.accentText,
            destructive: LUCENT_COLORS_LIGHT.danger,
            border: LUCENT_COLORS_LIGHT.line,
            input: LUCENT_COLORS_LIGHT.lineControl,
            ring: LUCENT_COLORS_LIGHT.focus,
        },
        dark: {
            background: LUCENT_COLORS_DARK.canvas,
            foreground: LUCENT_COLORS_DARK.ink,
            card: LUCENT_COLORS_DARK.surface,
            "card-foreground": LUCENT_COLORS_DARK.ink,
            popover: LUCENT_COLORS_DARK.glassStrong,
            "popover-foreground": LUCENT_COLORS_DARK.ink,
            primary: LUCENT_COLORS_DARK.accent,
            "primary-foreground": LUCENT_COLORS_DARK.onAccent,
            secondary: LUCENT_COLORS_DARK.control,
            "secondary-foreground": LUCENT_COLORS_DARK.ink,
            muted: LUCENT_COLORS_DARK.surfaceSubtle,
            "muted-foreground": LUCENT_COLORS_DARK.inkSecondary,
            accent: LUCENT_COLORS_DARK.accentSoft,
            "accent-foreground": LUCENT_COLORS_DARK.accentText,
            destructive: LUCENT_COLORS_DARK.danger,
            border: LUCENT_COLORS_DARK.line,
            input: LUCENT_COLORS_DARK.lineControl,
            ring: LUCENT_COLORS_DARK.focus,
        },
    },
};
