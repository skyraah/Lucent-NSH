import geistFamily from "../../../assets/fonts/geist/Geist-Variable.ttf";
import geistMonoFamily from "../../../assets/fonts/geist_mono/GeistMono-Variable.ttf";
import lucentGeistFamily from "../../../assets/fonts/lucent_geist/LucentGeist-Variable.ttf";
import lucentNotoSansScFamily from "../../../assets/fonts/lucent_noto_sans_sc/LucentNotoSansSC-Variable.ttf";
import lucentNotoSymbolsFamily from "../../../assets/fonts/lucent_noto_symbols/LucentNotoSymbols-Variable.ttf";
import notoSansScFamily from "../../../assets/fonts/noto_sans_sc/NotoSansSC-Variable.ttf";

export type LucentMode = "light" | "dark";
export type LucentFontKind = "sans" | "mono";

// 浅色文字在深色底上会产生光学扩散，看起来比浅色模式同字重更粗；
// 深色模式统一把字重偏移 -40（400/500/600 -> 360/460/560），拉齐昼夜的视觉笔画粗细。
export const DARK_WEIGHT_SHIFT = -40 as const;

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

/** 静态导入 `.ttf` 会在首帧前完成字体注册，解析值为运行时的字体族名。 */
export const LUCENT_FONT_FAMILIES = {
    geist: geistFamily || "Geist",
    geistMono: geistMonoFamily || "Geist Mono",
    lucentGeist: lucentGeistFamily || "Lucent Geist",
    lucentNotoSansSc: lucentNotoSansScFamily || "Lucent Noto Sans SC",
    lucentNotoSymbols: lucentNotoSymbolsFamily || "Lucent Noto Symbols",
    notoSansSc: notoSansScFamily || "Noto Sans SC",
} as const;

// NSH 当前在原生排版通道只按 100–900 整百档位匹配字重，传 360/460/560 会被吸附回 400/500/600。
// 因此深色字体族（Lucent Geist / Lucent Noto Symbols / Lucent Noto Sans SC）直接把 -40 光学减细与
// 等宽补偿烘焙在整百档位上：深色模式只需切换字体族并保持原始整百 fontWeight，即可实现昼夜等宽不抖动且笔画真正变细。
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
        LUCENT_FONT_FAMILIES.lucentNotoSansSc,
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

export function resolveFontWeight(baseWeight: number, mode: LucentMode): number {
    const shifted = mode === "dark" ? baseWeight + DARK_WEIGHT_SHIFT : baseWeight;
    return Math.max(100, Math.min(900, Math.round(shifted)));
}

export function resolveFontFamily(kind: LucentFontKind, mode: LucentMode): string {
    if (kind === "mono") return LUCENT_FONT_STACKS.mono;
    return mode === "dark" ? LUCENT_FONT_STACKS.nightSans : LUCENT_FONT_STACKS.daySans;
}
