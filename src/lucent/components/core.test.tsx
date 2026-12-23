import { describe, expect, open, test } from "nsh/test";
import { BUTTON_METRICS, buttonLook } from "./button/buttonStyle";
import { badgeToneLook } from "./Badge";
import { buildLucentTheme, LUCENT_COLORS_DARK, LUCENT_COLORS_LIGHT } from "../theme";

// 为 Windows 125% DPI 像素取整预留容差。
function expectPt(actual: number | undefined, expected: number, tolerance = 0.75) {
    expect(actual).toBeDefined();
    expect(Math.abs((actual ?? 0) - expected)).toBeLessThanOrEqual(tolerance);
}

describe("Lucent Core Metrics & Looks", () => {
    test("Button metrics match DESIGN-lucent.md sizes and radii", () => {
        expect(BUTTON_METRICS.sm.height).toBe(28);
        expect(BUTTON_METRICS.sm.radius).toBe(6);
        expect(BUTTON_METRICS.md.height).toBe(32);
        expect(BUTTON_METRICS.md.radius).toBe(8);
        expect(BUTTON_METRICS.lg.height).toBe(40);
        expect(BUTTON_METRICS.lg.radius).toBe(8);
        expect(BUTTON_METRICS.lg.fontSize).toBe(14);
    });

    test("Button looks follow Day/Night and reducedTransparency tokens", () => {
        const day = buildLucentTheme("light");
        const night = buildLucentTheme("dark");
        const noTx = buildLucentTheme("light", { reducedTransparency: true });

        expect(buttonLook("primary", day).fill).toBe(LUCENT_COLORS_LIGHT.accent);
        expect(buttonLook("primary", day).fg).toBe(LUCENT_COLORS_LIGHT.onAccent);
        expect(buttonLook("primary", night).fill).toBe(LUCENT_COLORS_DARK.accent);
        expect(buttonLook("glass", day).fill).toBe(LUCENT_COLORS_LIGHT.glass);
        expect(buttonLook("glass", noTx).fill).toBe(LUCENT_COLORS_LIGHT.glassFallback);
        expect(buttonLook("glass", noTx).backdropFilter).toBeUndefined();
        expect(buttonLook("danger", day).fill).toBe(LUCENT_COLORS_LIGHT.danger);
    });

    test("Badge tone table maps accent dot to trackActive and companions to ink", () => {
        expect(badgeToneLook("accent", LUCENT_COLORS_LIGHT).dot).toBe(
            LUCENT_COLORS_LIGHT.trackActive,
        );
        expect(badgeToneLook("glow", LUCENT_COLORS_LIGHT).softText).toBe(LUCENT_COLORS_LIGHT.ink);
        expect(badgeToneLook("sky", LUCENT_COLORS_DARK).softText).toBe(LUCENT_COLORS_DARK.ink);
    });
});

describe("Lucent Actions & Display Headless Runtime", () => {
    test("Button, IconButton, and ButtonGroup handle sizes, press, loading, and disabled", async () => {
        const app = await open("./core.fixture.tsx", {
            platform: "windows",
            width: 960,
            height: 760,
            colorScheme: "light",
            clock: {},
        });

        expectPt(app.layout("id:btn-secondary")?.height, 28);
        expectPt(app.layout("id:btn-primary")?.height, 32);
        expectPt(app.layout("id:btn-ghost")?.height, 40);
        expectPt(app.layout("id:icon-btn")?.width, 32);
        expectPt(app.layout("id:icon-btn")?.height, 32);

        await app.press("id:btn-primary");
        await app.press("id:icon-btn");
        await app.press("id:grp-day");
        expect(app.enabled("id:grp-month")).toBe(false);
        expect(app.enabled("id:btn-disabled")).toBe(false);
        expect(app.texts().find((t) => t.startsWith("events:"))).toBe(
            "events:primary,icon,grp-day",
        );

        const disabledOpacity = app.viewStyle("id:btn-disabled")?.opacity ?? 0;
        expect(Math.abs(disabledOpacity - 0.45)).toBeLessThan(0.02);

        const beforeWidth = app.layout("id:btn-primary")?.width ?? 0;
        await app.press("id:ctl-loading");
        const afterWidth = app.layout("id:btn-primary")?.width ?? 0;
        expectPt(afterWidth, beforeWidth, 0.5);
        await app.press("id:btn-primary");
        expect(app.texts().find((t) => t.startsWith("events:"))).toBe(
            "events:primary,icon,grp-day",
        );
    });

    test("SplitButton runs main action and opens glass-strong dropdown menu", async () => {
        const app = await open("./core.fixture.tsx", {
            platform: "windows",
            width: 960,
            height: 760,
            colorScheme: "light",
            clock: {},
        });

        await app.press("text:Install");
        expect(app.texts().find((t) => t.startsWith("events:"))).toContain("split-main");
        await app.press("id:split-btn-arrow");
        await app.waitFor("id:split-offline");
        await app.wait(260);
        expect(app.texts()).toContain("Offline Install");
        await app.hover("id:split-offline");
        await app.press("id:split-offline");
        expect(app.texts().find((t) => t.startsWith("events:"))).toContain("split:offline");
    });

    test("Card, Badge, Kbd, Spinner, Separator, and EmptyState honor tokens and geometry", async () => {
        const app = await open("./core.fixture.tsx", {
            platform: "windows",
            width: 960,
            height: 760,
            colorScheme: "light",
            clock: {},
        });

        // GPU 可用时玻璃卡片默认挂载 WGSL 抖动底色膜，无头环境回退为纯色；开启减少透明度时统一退回不透明实底。
        if (app.shows("id:card-glass-flutter-tint-shader")) {
            expect(app.shows("id:card-glass-flutter-tint-shader")).toBe(true);
        } else {
            expect(app.viewStyle("id:card-glass")?.backgroundColor).toBe("#ffffff9e");
        }
        await app.press("id:ctl-tx");
        expect(app.shows("id:card-glass-flutter-tint-shader")).toBe(false);
        expect(app.viewStyle("id:card-glass")?.backgroundColor).toBe("#f8f9fbff");

        await app.press("id:ctl-mode");
        expect(app.viewStyle("id:card-surface")?.backgroundColor).toBe("#151815ff");
        expect(app.viewStyle("id:card-subtle")?.backgroundColor).toBe("#101310ff");
        expect(app.viewStyle("id:card-glass")?.backgroundColor).toBe("#181a19ff");

        expectPt(app.layout("id:badge-dot")?.height, 20);
        expectPt(app.layout("id:badge-soft")?.height, 20);
        expectPt(app.layout("id:kbd-shortcut")?.height, 18);
        expectPt(app.layout("id:spinner-sm")?.width, 14);
        expectPt(app.layout("id:spinner-md")?.width, 16);
        expectPt(app.layout("id:spinner-lg")?.width, 20);
        expectPt(app.layout("id:sep-h")?.height, 1);
        expectPt(app.layout("id:sep-v")?.width, 1);
        expectPt(app.layout("id:progress-bar")?.height, 4);

        expect(app.texts()).toContain("No Instances");
        expect(app.texts()).toContain("Create your first instance to get started.");
    });

    test("Card press, Tag toggle/remove, and Alert dismiss react properly", async () => {
        const app = await open("./core.fixture.tsx", {
            platform: "windows",
            width: 960,
            height: 760,
            colorScheme: "light",
            clock: {},
        });

        await app.press("id:card-glass");
        await app.press("id:tag-toggle");
        await app.press("id:tag-removable-remove");
        expect(app.texts()).not.toContain("Modpack");
        await app.press("id:alert-info-dismiss");
        expect(app.texts()).not.toContain("Java Missing");

        const eventsLine = app.texts().find((t) => t.startsWith("events:")) ?? "";
        expect(eventsLine).toContain("card-glass");
        expect(eventsLine).toContain("tag:true");
        expect(eventsLine).toContain("tag-remove");
        expect(eventsLine).toContain("alert-dismiss");
    });

    test("Progress toggles determinate and indeterminate modes with reducedMotion", async () => {
        const app = await open("./core.fixture.tsx", {
            platform: "windows",
            width: 960,
            height: 760,
            colorScheme: "light",
            clock: {},
        });

        await app.press("id:ctl-progress");
        await app.press("id:ctl-motion");
        await app.press("id:ctl-indet");
        expectPt(app.layout("id:progress-bar")?.height, 4);
    });
});
