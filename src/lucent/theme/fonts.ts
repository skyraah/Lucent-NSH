// 注册内置可变字体，并提供昼夜字体回退栈与深色模式 -40 字重光学补偿。

import geistFamily from "../../../assets/fonts/geist/Geist-Variable.ttf";
import geistMonoFamily from "../../../assets/fonts/geist_mono/GeistMono-Variable.ttf";
import lucentGeistFamily from "../../../assets/fonts/lucent_geist/LucentGeist-Variable.ttf";
import lucentNotoSymbolsFamily from "../../../assets/fonts/lucent_noto_symbols/LucentNotoSymbols-Variable.ttf";
import notoSansScFamily from "../../../assets/fonts/noto_sans_sc/NotoSansSC-Variable.ttf";

export type LucentMode = "light" | "dark";
export type LucentFontKind = "sans" | "mono";

/** 深色模式下全量文字字重的光学补偿偏移（400/500/600 -> 360/460/560），避免暗底浅字显得偏粗。 */
export const DARK_WEIGHT_SHIFT = -40 as const;

/**
 * 为包含空白字符的字体族名补齐单引号，便于拼接 CSS `fontFamily`。
 *
 * @param family - 原始字体族名称
 */
function quoteFamily(family: string): string {
    const trimmed = family.trim();
    if (!trimmed) return "";
    if (
        (trimmed.startsWith("'") && trimmed.endsWith("'")) ||
        (trimmed.startsWith('"') && trimmed.endsWith('"'))
    ) {
        return trimmed;
    }
    return /\s/.test(trimmed) ? `'${trimmed}'` : trimmed;
}

/**
 * 去重并拼接字体回退栈字符串。
 *
 * @param families - 按优先级排列的字体族名称列表
 */
function buildFontList(families: readonly string[]): string {
    const seen = new Set<string>();
    const out: string[] = [];
    for (const family of families) {
        const quoted = quoteFamily(family);
        if (!quoted || seen.has(quoted)) continue;
        seen.add(quoted);
        out.push(quoted);
    }
    return out.join(", ");
}

/** 静态导入 `.ttf` 会在首帧前自动完成字体注册，解析结果为各字体族名。 */
export const LUCENT_FONT_FAMILIES = {
    geist: geistFamily || "Geist",
    geistMono: geistMonoFamily || "Geist Mono",
    lucentGeist: lucentGeistFamily || "Lucent Geist",
    lucentNotoSymbols: lucentNotoSymbolsFamily || "Lucent Noto Symbols",
    notoSansSc: notoSansScFamily || "Noto Sans SC",
} as const;

/** 昼夜无衬线与等宽字体回退栈；深色模式换用等宽补偿版 Lucent Geist 与 Lucent Noto Symbols，避免减重后排版抖动。 */
export const LUCENT_FONT_STACKS = {
    daySans: buildFontList([
        LUCENT_FONT_FAMILIES.geist,
        LUCENT_FONT_FAMILIES.notoSansSc,
        "system-ui",
        "sans-serif",
    ]),
    nightSans: buildFontList([
        LUCENT_FONT_FAMILIES.lucentGeist,
        LUCENT_FONT_FAMILIES.lucentNotoSymbols,
        LUCENT_FONT_FAMILIES.notoSansSc,
        "system-ui",
        "sans-serif",
    ]),
    mono: buildFontList([
        LUCENT_FONT_FAMILIES.geistMono,
        "ui-monospace",
        "SF Mono",
        "Menlo",
        "monospace",
    ]),
} as const;

/**
 * 按明暗模式换算生效字重，深色模式应用 -40 光学偏移并钳制在 `[100, 900]`。
 *
 * @param baseWeight - 浅色基准字重（如 `400`、`500`、`600`）
 * @param mode - 当前明暗模式
 */
export function resolveFontWeight(baseWeight: number, mode: LucentMode): number {
    const shifted = mode === "dark" ? baseWeight + DARK_WEIGHT_SHIFT : baseWeight;
    return Math.max(100, Math.min(900, Math.round(shifted)));
}

/**
 * 根据字体类别与明暗模式返回当前生效的 `fontFamily` 回退栈。
 *
 * @param kind - 字体类别（无衬线 `"sans"` 或等宽 `"mono"`）
 * @param mode - 当前明暗模式
 */
export function resolveFontFamily(kind: LucentFontKind, mode: LucentMode): string {
    if (kind === "mono") return LUCENT_FONT_STACKS.mono;
    return mode === "dark" ? LUCENT_FONT_STACKS.nightSans : LUCENT_FONT_STACKS.daySans;
}
