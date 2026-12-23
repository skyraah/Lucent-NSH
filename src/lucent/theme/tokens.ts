import type { TextStyle, Theme, ViewStyle } from "nsh";
import {
    DARK_WEIGHT_SHIFT,
    LUCENT_FONT_STACKS,
    resolveFontFamily,
    type LucentFontKind,
    type LucentMode,
} from "./fonts";

export interface LucentColors {
    canvas: string;
    surface: string;
    surfaceSubtle: string;
    control: string;
    controlHover: string;
    raised: string;
    thumb: string;
    glass: string;
    glassStrong: string;
    glassFallback: string;
    glassLine: string;
    scrim: string;
    line: string;
    lineStrong: string;
    lineControl: string;
    track: string;
    trackActive: string;
    fillHover: string;
    fillPressed: string;
    ink: string;
    inkSecondary: string;
    inkTertiary: string;
    inkDisabled: string;
    accent: string;
    accentHover: string;
    accentText: string;
    accentSoft: string;
    onAccent: string;
    focus: string;
    focusHalo: string;
    success: string;
    successSoft: string;
    info: string;
    infoSoft: string;
    warning: string;
    warningSoft: string;
    danger: string;
    dangerSoft: string;
    onDanger: string;
    glow: string;
    glowSoft: string;
    sky: string;
    skySoft: string;
    onCompanion: string;
    density: string;
    transmit: string;
}

export const LUCENT_COLORS_LIGHT: Readonly<LucentColors> = {
    canvas: "#f8f9fa",
    surface: "#ffffff",
    surfaceSubtle: "#f2f4f7",
    control: "#ffffff",
    controlHover: "#f6f7f9",
    raised: "#ffffff",
    thumb: "#ffffff",
    glass: "#ffffff9e",
    glassStrong: "#fcfdfccc",
    glassFallback: "#f8f9fb",
    glassLine: "#0f172a14",
    scrim: "#0f172a26",
    line: "#0f172a0d",
    lineStrong: "#0f172a1a",
    lineControl: "#c6cdd6",
    track: "#e3e7ed",
    trackActive: "#639c7f",
    fillHover: "#0f172a08",
    fillPressed: "#0f172a10",
    ink: "#262b33",
    inkSecondary: "#5f6875",
    inkTertiary: "#88919f",
    inkDisabled: "#b6bec9",
    accent: "#548c70",
    accentHover: "#487e63",
    accentText: "#43745b",
    accentSoft: "#548c7016",
    onAccent: "#ffffff",
    focus: "#5d9478",
    focusHalo: "#5d947829",
    success: "#43745b",
    successSoft: "#548c7016",
    info: "#5582a6",
    infoSoft: "#5582a616",
    warning: "#b08043",
    warningSoft: "#b080431a",
    danger: "#c46262",
    dangerSoft: "#c4626216",
    onDanger: "#ffffff",
    glow: "#cfaab5",
    glowSoft: "#cfaab524",
    sky: "#9bb3c7",
    skySoft: "#9bb3c724",
    onCompanion: "#262b33",
    density: "#0f172a12",
    transmit: "#ffffff00",
};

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
    /** 预计算的点数（`fontSize * letterSpacingEm`），直接适配 NSH `TextStyle.letterSpacing`。 */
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
    shadowXs: "0 1px 2px #0f172a0a",
    shadowSm: "0 1px 2px #0f172a08, 0 2px 6px -1px #0f172a0d",
    shadowMd: "0 2px 4px -1px #0f172a0a, 0 10px 24px -6px #0f172a14",
    shadowLg: "0 6px 12px -4px #0f172a0d, 0 24px 48px -14px #0f172a24",
    glassHighlight: "inset 0 1px 0 0 #ffffffe6, inset 0 0 0 1px #ffffff66",
    sheen: "inset 0 1px 0 0 #ffffff24",
};

export const LUCENT_ELEVATION_DARK: Readonly<LucentElevation> = {
    shadowXs: "0 1px 2px #00000066",
    shadowSm: "0 1px 2px #00000052, 0 2px 8px -2px #00000066",
    shadowMd: "0 2px 6px -1px #00000059, 0 12px 28px -6px #00000099",
    shadowLg: "0 6px 16px -4px #00000073, 0 32px 64px -16px #000000b3",
    glassHighlight: "inset 0 1px 0 0 #ffffff1f, inset 0 0 0 1px #ffffff0a",
    sheen: "inset 0 1px 0 0 #ffffff47",
};

// NSH spring(stiffness, damping) 接收的是物理阻尼系数 c = 2 * dampingRatio * sqrt(stiffness)
// （白天 25.4 对应阻尼比 0.62、夜晚 36.9 对应 0.9），而非无量纲阻尼比。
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
    /** 当前生效的受力幅度：开启 `reducedMotion` 时为 `0`，否则白天 `1`、夜晚 `0.5`。 */
    readonly force: number;
    /** 主题本身的基础受力幅度（不受 `reducedMotion` 影响）：白天 `1`、夜晚 `0.5`。 */
    readonly themeForce: number;
    readonly springDampingRatio: number;
    /** 物理阻尼系数 `c`，供 NSH `spring(420, c)` 与 `Animated.spring` 使用。 */
    readonly springDamping: number;
    readonly springTiming: ViewStyle["transitionTimingFunction"];
    readonly fontSans: string;
    readonly fontMono: string;
    readonly weightShift: number;
    readonly reducedMotion: boolean;
    readonly reducedTransparency: boolean;
}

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

export function combineShadows(
    ...layers: ReadonlyArray<string | false | null | undefined>
): string | undefined {
    const active = layers.filter(
        (layer): layer is string => typeof layer === "string" && layer.length > 0,
    );
    return active.length > 0 ? active.join(", ") : undefined;
}

/** 将数值钳制到 `[min, max]`；当 `max < min` 时返回 `min`。 */
export function clamp(value: number, min: number, max: number): number {
    if (max < min) return min;
    return value < min ? min : value > max ? max : value;
}

/** 把 `#rrggbb` / `#rrggbbaa` 色值的透明通道替换为指定绝对不透明度。 */
export function withHexAlpha(hex: string, opacity: number): string {
    const trimmed = hex.trim();
    const match = /^#([0-9a-f]{6})(?:[0-9a-f]{2})?$/i.exec(trimmed);
    if (!match) return hex;
    const alpha = Math.round(clamp(opacity, 0, 1) * 255)
        .toString(16)
        .padStart(2, "0");
    return `#${match[1]}${alpha}`;
}

/** 读取 `#rrggbb` / `#rrggbbaa` 色值的不透明度（`0..1`）；无法解析时返回 `1`。 */
export function hexAlpha(hex: string): number {
    const trimmed = hex.trim();
    const match = /^#[0-9a-f]{6}([0-9a-f]{2})?$/i.exec(trimmed);
    if (!match) return 1;
    return match[1] ? parseInt(match[1], 16) / 255 : 1;
}

/** 按比例缩放 `#rrggbb` / `#rrggbbaa` 色值原有的透明通道，供玻璃淡入淡出联动使用。 */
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

/** 保留原色 RGB 通道并把透明度归零，防止透明淡入淡出经过黑色 `transparent` 产生暗边。 */
export function transparentOf(color: string): string {
    const trimmed = color.trim();
    const match = /^#([0-9a-f]{6})(?:[0-9a-f]{2})?$/i.exec(trimmed);
    return match ? `#${match[1]}00` : "#00000000";
}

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
 * 按排版 token 生成 NSH `TextStyle`。
 * 深色模式的 -40 光学减细与等宽补偿已烘焙在深色字体族的整百档位中，这里直接输出原始字重，
 * 避免与 NSH 整百字重吸附或未来连续可变字重叠加产生双重偏移。
 */
export function buildLucentTextStyle(
    token: LucentTypographyToken,
    mode: LucentMode,
    overrides?: TextStyle,
): TextStyle {
    const spec = LUCENT_TYPOGRAPHY[token];
    const resolvedWeight =
        overrides?.fontWeight === "normal" || overrides?.fontWeight === "bold"
            ? overrides.fontWeight
            : typeof overrides?.fontWeight === "number"
              ? clamp(Math.round(overrides.fontWeight), 100, 900)
              : typeof overrides?.fontWeight === "string" && /^\d+$/.test(overrides.fontWeight)
                ? clamp(Math.round(Number(overrides.fontWeight)), 100, 900)
                : spec.fontWeight;

    return {
        fontFamily: resolveFontFamily(spec.fontKind, mode),
        fontSize: spec.fontSize,
        lineHeight: spec.lineHeight,
        letterSpacing: spec.letterSpacing,
        ...overrides,
        fontWeight: resolvedWeight,
    };
}

/** 供 `setTheme` 使用的 NSH 变量映射，使原生基础控件与 Tailwind 类名保持 Lucent 昼夜配色。 */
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
