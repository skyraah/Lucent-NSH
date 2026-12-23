import { Search } from "lucide";
import { describe, expect, open, test } from "nsh/test";
import {
    buildLucentTextStyle,
    buildLucentTheme,
    clamp,
    combineShadows,
    DARK_WEIGHT_SHIFT,
    DISABLED_OPACITY,
    focusRingStyle,
    LUCENT_COLORS_DARK,
    LUCENT_COLORS_LIGHT,
    LUCENT_ELEVATION_DARK,
    LUCENT_ELEVATION_LIGHT,
    LUCENT_FONT_FAMILIES,
    LUCENT_FONT_STACKS,
    LUCENT_MOTION,
    LUCENT_RADII,
    LUCENT_SIZES,
    LUCENT_SPACING,
    LUCENT_TYPOGRAPHY,
    resolveFontWeight,
    scaleHexAlpha,
    transparentOf,
    withHexAlpha,
} from "./index";
import {
    buildSoftRadialGradient,
    DITHERED_GLASS_TINT_WGSL,
    DITHERED_RADIAL_WGSL,
    dragStretchAmountForSpeed,
    enterTransition,
    exitTransition,
    pressTransition,
    resolveGlassSurfaceStyle,
    springTransition,
} from "../force";
import { isLucideIconNode } from "../icons";

describe("Lucent Foundation Tokens & Math", () => {
    test("defines all 46 Day and Night color tokens matching DESIGN-lucent.md", () => {
        const lightKeys = Object.keys(LUCENT_COLORS_LIGHT);
        const darkKeys = Object.keys(LUCENT_COLORS_DARK);
        expect(lightKeys.length).toBe(46);
        expect(darkKeys.length).toBe(46);
        expect(darkKeys).toEqual(lightKeys);

        expect(LUCENT_COLORS_LIGHT.canvas).toBe("#f8f9fa");
        expect(LUCENT_COLORS_LIGHT.accent).toBe("#548c70");
        expect(LUCENT_COLORS_LIGHT.onAccent).toBe("#ffffff");
        expect(LUCENT_COLORS_LIGHT.transmit).toBe("#ffffff00");
        expect(LUCENT_COLORS_LIGHT.success).toBe(LUCENT_COLORS_LIGHT.accentText);

        expect(LUCENT_COLORS_DARK.canvas).toBe("#0c0f0d");
        expect(LUCENT_COLORS_DARK.accent).toBe("#9ab69f");
        expect(LUCENT_COLORS_DARK.onAccent).toBe("#141d16");
        expect(LUCENT_COLORS_DARK.focus).toBe(LUCENT_COLORS_DARK.accent);
        expect(LUCENT_COLORS_DARK.transmit).toBe("#ffffff0f");
        expect(LUCENT_COLORS_DARK.success).toBe(LUCENT_COLORS_DARK.accentText);
    });

    test("applies -40 dark optical weight shift and Day/Night font substitution", () => {
        expect(DARK_WEIGHT_SHIFT).toBe(-40);
        expect(resolveFontWeight(400, "light")).toBe(400);
        expect(resolveFontWeight(500, "light")).toBe(500);
        expect(resolveFontWeight(600, "light")).toBe(600);
        expect(resolveFontWeight(400, "dark")).toBe(360);
        expect(resolveFontWeight(500, "dark")).toBe(460);
        expect(resolveFontWeight(600, "dark")).toBe(560);

        const dayUi = buildLucentTextStyle("ui", "light");
        const nightUi = buildLucentTextStyle("ui", "dark");
        expect(dayUi.fontSize).toBe(13);
        expect(dayUi.lineHeight).toBe(20);
        // 深色 -40 光学减细与等宽补偿已烘焙在深色字体族整百档位中，TextStyle 保持原始整百字重
        expect(dayUi.fontWeight).toBe(500);
        expect(nightUi.fontWeight).toBe(500);
        expect(dayUi.fontFamily).toBe(LUCENT_FONT_STACKS.daySans);
        expect(nightUi.fontFamily).toBe(LUCENT_FONT_STACKS.nightSans);

        expect(buildLucentTextStyle("ui", "dark", { fontWeight: 600 }).fontWeight).toBe(600);

        expect(LUCENT_FONT_STACKS.daySans).toContain(LUCENT_FONT_FAMILIES.geist);
        expect(LUCENT_FONT_STACKS.nightSans).toContain(LUCENT_FONT_FAMILIES.lucentGeist);
        const symbolsIdx = LUCENT_FONT_STACKS.nightSans.indexOf(
            LUCENT_FONT_FAMILIES.lucentNotoSymbols,
        );
        const nightNotoIdx = LUCENT_FONT_STACKS.nightSans.indexOf(
            LUCENT_FONT_FAMILIES.lucentNotoSansSc,
        );
        const notoIdx = LUCENT_FONT_STACKS.nightSans.indexOf(LUCENT_FONT_FAMILIES.notoSansSc);
        expect(symbolsIdx).toBeGreaterThan(-1);
        expect(nightNotoIdx).toBeGreaterThan(symbolsIdx);
        expect(notoIdx).toBeGreaterThan(nightNotoIdx);

        expect(LUCENT_TYPOGRAPHY.display.fontSize).toBe(40);
        expect(LUCENT_RADII.md).toBe(8);
        expect(LUCENT_SPACING[4]).toBe(16);
        expect(LUCENT_SIZES.controlMd).toBe(32);
        expect(
            combineShadows(LUCENT_ELEVATION_LIGHT.glassHighlight, LUCENT_ELEVATION_LIGHT.shadowMd),
        ).toBe(`${LUCENT_ELEVATION_LIGHT.glassHighlight}, ${LUCENT_ELEVATION_LIGHT.shadowMd}`);
        expect(LUCENT_ELEVATION_DARK.shadowLg).toBe(
            "0 6px 16px -4px #00000073, 0 32px 64px -16px #000000b3",
        );
    });

    test("computes Force spring/drag transitions and reduced-motion fallbacks", () => {
        const dayTheme = buildLucentTheme("light");
        const nightTheme = buildLucentTheme("dark");
        const reducedTheme = buildLucentTheme("light", { reducedMotion: true });

        expect(dayTheme.force).toBe(1);
        expect(nightTheme.force).toBe(0.5);
        expect(reducedTheme.force).toBe(0);

        expect(springTransition("light").transitionTimingFunction).toBe(
            LUCENT_MOTION.springTimingDay,
        );
        expect(springTransition("dark").transitionTimingFunction).toBe(
            LUCENT_MOTION.springTimingNight,
        );
        expect(springTransition("light", "transform", true).transitionDuration).toBe(0);

        expect(pressTransition().transitionDuration).toBe(90);
        expect(enterTransition("small").transitionDuration).toBe(220);
        expect(enterTransition("large").transitionDuration).toBe(320);
        expect(exitTransition().transitionDuration).toBe(150);
        expect(enterTransition("small", "opacity, transform", true).transitionProperty).toBe(
            "opacity",
        );

        expect(dragStretchAmountForSpeed(0)).toBe(0);
        expect(dragStretchAmountForSpeed(1400)).toBeGreaterThan(0.62);
        expect(dragStretchAmountForSpeed(1400)).toBeLessThan(0.64);

        // 径向柔光与压痕必须使用 circle closest-side 与同色相零透明终值，避免方形截断边
        const transmitGrad = buildSoftRadialGradient(LUCENT_COLORS_DARK.transmit);
        expect(transmitGrad).toContain("circle closest-side");
        expect(transmitGrad).toContain("#ffffff00 100%");
        const densityGrad = buildSoftRadialGradient(LUCENT_COLORS_LIGHT.density);
        expect(densityGrad).toContain("circle closest-side");
        expect(densityGrad).toContain("#0f172a00 100%");

        // WGSL 抖动着色器必须在物理像素坐标计算 IGN 噪声，且圆外严格返回全透明
        expect(DITHERED_RADIAL_WGSL).toContain("struct Uniforms");
        expect(DITHERED_RADIAL_WGSL).toContain("fn shade(uv: vec2f) -> vec4f");
        expect(DITHERED_RADIAL_WGSL).toContain("uv * nsh.size * nsh.scale");
        expect(DITHERED_RADIAL_WGSL).toContain("52.9829189");
        expect(DITHERED_RADIAL_WGSL).toContain("a <= 0.0001");

        // 玻璃抖动底色膜着色器需按物理像素施加零均值 IGN 抖动，且 fade=0 时严格输出全透明
        expect(DITHERED_GLASS_TINT_WGSL).toContain("struct Uniforms");
        expect(DITHERED_GLASS_TINT_WGSL).toContain("fade: f32");
        expect(DITHERED_GLASS_TINT_WGSL).toContain("uv * nsh.size * nsh.scale");
        expect(DITHERED_GLASS_TINT_WGSL).toContain("52.9829189");
        expect(DITHERED_GLASS_TINT_WGSL).toContain("a <= 0.0001");
    });

    test("provides unified color alpha, focus ring, icon guard, and glass style helpers", () => {
        const darkTheme = buildLucentTheme("dark");
        expect(DISABLED_OPACITY).toBe(0.45);
        expect(clamp(12, 0, 10)).toBe(10);
        expect(clamp(5, 8, 4)).toBe(8);
        expect(withHexAlpha("#133f23", 0.35)).toBe("#133f2359");
        expect(scaleHexAlpha("#ffffff80", 0.5)).toBe("#ffffff40");
        expect(transparentOf("#2125221a")).toBe("#21252200");

        const ring = focusRingStyle(darkTheme, LUCENT_RADII.md, { zIndex: 1 });
        expect(ring.outlineWidth).toBe(2);
        expect(ring.outlineColor).toBe(LUCENT_COLORS_DARK.focus);
        expect(ring.borderRadius).toBe(LUCENT_RADII.md);
        expect(ring.zIndex).toBe(1);

        expect(isLucideIconNode(Search)).toBe(true);
        expect(isLucideIconNode([])).toBe(false);
        expect(isLucideIconNode("not-an-icon")).toBe(false);

        // 支持 glass-strong 底色配合 20px glass 模糊（用于 Toast 卡片）以及轻量非抖动玻璃按钮计算
        const toastGlass = resolveGlassSurfaceStyle(darkTheme, {
            variant: "glass-strong",
            blur: "glass",
            elevation: "lg",
            dithered: true,
        });
        expect(toastGlass.tintColor).toBe(LUCENT_COLORS_DARK.glassStrong);
        expect(toastGlass.backgroundColor).toBeUndefined();
        expect(toastGlass.backdropFilter).toBe(LUCENT_MOTION.backdrop.glass);

        const btnGlass = resolveGlassSurfaceStyle(darkTheme, {
            variant: "glass",
            elevation: "xs",
            dithered: false,
        });
        expect(btnGlass.backgroundColor).toBe(LUCENT_COLORS_DARK.glass);
        expect(btnGlass.backdropFilter).toBe(LUCENT_MOTION.backdrop.glass);
    });
});

describe("Lucent Foundation Headless Runtime Integration", () => {
    test("registers all 6 variable fonts, switches Day/Night tokens & baked dark fonts, and renders Lucide icons", async () => {
        const app = await open("./foundation.fixture.tsx", {
            platform: "windows",
            width: 960,
            height: 640,
            colorScheme: "light",
            clock: {},
        });

        const familiesLine = app.texts().find((t) => t.startsWith("families:")) ?? "";
        const families = familiesLine.replace("families:", "").split("|");
        expect(families.length).toBe(6);
        for (const fam of families) {
            expect(fam.trim().length).toBeGreaterThan(0);
        }

        expect(app.viewStyle("id:fixture-root")?.backgroundColor).toBe("#f8f9faff");
        expect(app.viewStyle("id:btn-toggle-mode")?.backgroundColor).toBe("#548c70ff");
        expect(app.spanStyle("id:heading-text >> text:Lucent Typography Heading").fontWeight).toBe(
            600,
        );
        expect(app.spanStyle("id:heading-text >> text:Lucent Typography Heading").fontFamily).toBe(
            LUCENT_FONT_STACKS.daySans,
        );
        expect(app.texts()).toContain("weights:400/500/600");
        expect(app.texts().some((t) => t.startsWith("force:1|damping:25.4|"))).toBe(true);

        // Windows DPI 缩放下布局宽度会有像素取整误差，放宽 ±0.6pt 容差
        const expectApprox = (actual: number | undefined, expected: number) => {
            expect(actual).toBeDefined();
            expect(Math.abs((actual ?? 0) - expected)).toBeLessThanOrEqual(0.6);
        };
        expectApprox(app.layout("id:icon-search")?.width, 14);
        expectApprox(app.layout("id:icon-check")?.width, 16);
        expectApprox(app.layout("id:icon-sliders")?.width, 20);
        expectApprox(app.layout("id:icon-all-primitives")?.width, 20);

        await app.press("id:btn-toggle-mode");
        expect(app.viewStyle("id:fixture-root")?.backgroundColor).toBe("#0c0f0dff");
        expect(app.viewStyle("id:btn-toggle-mode")?.backgroundColor).toBe("#9ab69fff");
        expect(app.spanStyle("id:heading-text >> text:Lucent Typography Heading").fontWeight).toBe(
            600,
        );
        expect(app.spanStyle("id:heading-text >> text:Lucent Typography Heading").fontFamily).toBe(
            LUCENT_FONT_STACKS.nightSans,
        );
        expect(app.texts()).toContain("weights:360/460/560");
        expect(app.texts().some((t) => t.startsWith("force:0.5|damping:36.9|"))).toBe(true);
    });

    test("verifies Force press tilt/scale, drag stretch, and reduced-motion / reduced-transparency fallbacks", async () => {
        const app = await open("./foundation.fixture.tsx", {
            platform: "windows",
            width: 960,
            height: 640,
            colorScheme: "light",
            clock: {},
        });

        const hasGpuShaders = app.texts().some((t) => t.includes("shaders:true"));

        // 校验昼夜玻璃底色（GPU 可用时默认挂载 WGSL 抖动底色膜，无头环境回退为纯色 backgroundColor）、降级与夜间 transmit
        if (hasGpuShaders) {
            expect(app.shows("id:glass-regular-flutter-tint-shader")).toBe(true);
            expect(app.shows("id:glass-strong-flutter-tint-shader")).toBe(true);
        } else {
            expect(app.viewStyle("id:glass-regular")?.backgroundColor).toBe("#ffffff9e");
            expect(app.viewStyle("id:glass-strong")?.backgroundColor).toBe("#fcfdfccc");
        }

        await app.press("id:btn-toggle-transparency");
        expect(app.shows("id:glass-regular-flutter-tint-shader")).toBe(false);
        expect(app.viewStyle("id:glass-regular")?.backgroundColor).toBe("#f8f9fbff");
        expect(app.viewStyle("id:glass-strong")?.backgroundColor).toBe("#f8f9fbff");

        await app.press("id:btn-toggle-mode");
        expect(app.viewStyle("id:glass-regular")?.backgroundColor).toBe("#181a19ff");

        await app.press("id:btn-toggle-transparency");
        if (hasGpuShaders) {
            expect(app.shows("id:glass-regular-flutter-tint-shader")).toBe(true);
            expect(app.shows("id:glass-strong-flutter-tint-shader")).toBe(true);
        } else {
            expect(app.viewStyle("id:glass-regular")?.backgroundColor).toBe("#181a19b8");
            expect(app.viewStyle("id:glass-strong")?.backgroundColor).toBe("#161816e6");
        }
        await app.hover("id:glass-strong");

        // GPU 可用时深色玻璃启用 WGSL Shader，闲置卡片不挂载 Shader；按压期间挂载、淡出完成后卸载
        expect(app.shows("id:glass-strong-transmit-shader")).toBe(hasGpuShaders);
        expect(app.shows("id:force-card-mark-shader")).toBe(false);

        await app.press("id:btn-card-press-center");
        expect(app.shows("id:force-card-mark-shader")).toBe(hasGpuShaders);
        await app.press("id:btn-card-release");
        await app.clock?.runFor(1100);
        expect(app.shows("id:force-card-mark-shader")).toBe(false);

        // 切回浅色模式，依次验证卡片按压缩放/倾斜、沿 X 轴拖动拉伸及 reducedMotion 归零行为
        await app.press("id:btn-toggle-mode");
        await app.press("id:btn-card-press-corner");
        const pressedMetrics = app.texts().find((t) => t.startsWith("cardScale:")) ?? "";
        expect(pressedMetrics).toContain("cardScale:0.9880");
        expect(pressedMetrics).toContain("pressed:true");
        expect(pressedMetrics).not.toContain("tilt:0.00,0.00");

        await app.press("id:btn-card-release");
        const releasedMetrics = app.texts().find((t) => t.startsWith("cardScale:")) ?? "";
        expect(releasedMetrics).toContain("cardScale:1.0000");
        expect(releasedMetrics).toContain("pressed:false");

        await app.press("id:btn-drag-fast");
        const dragMetrics = app.texts().find((t) => t.startsWith("drag:")) ?? "";
        const [sx, sy] = dragMetrics.replace("drag:", "").split(",").map(Number);
        expect(sx).toBeGreaterThan(1.03);
        expect(sx).toBeLessThanOrEqual(1.06);
        expect(sy).toBeLessThan(0.985);
        expect(sy).toBeGreaterThanOrEqual(0.97);

        await app.press("id:btn-drag-release");
        expect(app.texts()).toContain("drag:1.0000,1.0000");

        await app.press("id:btn-toggle-motion");
        expect(app.texts().some((t) => t.startsWith("force:0|damping:25.4|"))).toBe(true);
        await app.press("id:btn-card-press-corner");
        const rmCard = app.texts().find((t) => t.startsWith("cardScale:")) ?? "";
        expect(rmCard).toContain("cardScale:1.0000");
        expect(rmCard).toContain("tilt:0.00,0.00");
        await app.press("id:btn-drag-fast");
        expect(app.texts()).toContain("drag:1.0000,1.0000");
    });
});
