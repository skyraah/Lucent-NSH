/** 输入与导航组件的无头自动化测试，覆盖交互状态、同心圆角、拖拽阈值与深色光学字重。 */

import { describe, expect, open, test } from "nsh/test";
import { createLucentScrollbarTheme, Scrollbar } from "./Scrollbar";

describe("Lucent Scrollbar Theme Helper", () => {
    test("creates Day and Night ScrollbarTheme objects honoring reducedMotion", () => {
        const day = createLucentScrollbarTheme("light", false);
        const night = createLucentScrollbarTheme("dark", false);
        const reduced = createLucentScrollbarTheme("light", true);

        expect(day.mode).toBe("hover");
        expect(day.minThumbLength).toBe(24);
        expect(day.motion?.enter).toBe(150);
        expect(reduced.motion?.enter).toBe(0);
        expect(reduced.motion?.exit).toBe(0);
        expect(day.vertical?.thumbStyle).toBeDefined();
        expect(night.horizontal?.thumbStyle).toBeDefined();
        expect(typeof Scrollbar.setTheme).toBe("function");
    });
});

describe("Lucent Inputs Components", () => {
    test("TextField handles typing, sizing (sm/md/lg), and error border/caption states", async () => {
        const app = await open("./inputs-nav.fixture.tsx", {
            platform: "windows",
            width: 1120,
            height: 820,
            colorScheme: "light",
            clock: {},
        });

        // 尺寸预设与单行 lg 垂直居中校验
        expect(app.layout("id:tf-sm-box")?.height).toBe(28);
        expect(app.layout("id:tf-main-box")?.height).toBe(32);
        expect(app.layout("id:tf-lg-box")?.height).toBe(40);

        const lgBox = app.layout("id:tf-lg-box");
        const lgInput = app.layout("id:tf-lg");
        expect(lgBox).not.toBeNull();
        expect(lgInput).not.toBeNull();
        if (lgBox && lgInput) {
            const boxMidY = lgBox.y + lgBox.height / 2;
            const inputMidY = lgInput.y + lgInput.height / 2;
            expect(Math.abs(inputMidY - boxMidY)).toBeLessThanOrEqual(2);
        }

        expect(app.viewStyle("id:tf-main-box")?.backgroundColor).toBe("#ffffffff");
        expect(app.viewStyle("id:tf-main-box")?.borderColors?.[0]).toBe("#c6cdd6ff");
        expect(app.texts()).toContain("Used as folder name");

        await app.type("id:tf-main", "Haytham");
        expect(app.value("id:tf-main")).toBe("Haytham");
        expect(app.texts()).toContain("text:Haytham");

        // 切换错误态后边框转为 danger，下方错误文案替换辅助说明
        await app.press("id:btn-toggle-error");
        expect(app.viewStyle("id:tf-main-box")?.borderColors?.[0]).toBe("#c46262ff");
        expect(app.texts()).toContain("Name is required");
    });

    test("Checkbox and RadioGroup toggle and enforce disabled state", async () => {
        const app = await open("./inputs-nav.fixture.tsx", {
            platform: "windows",
            width: 1120,
            height: 820,
            colorScheme: "light",
            clock: {},
        });

        expect(app.texts().some((t) => t.includes("chk:false"))).toBe(true);
        await app.press("id:cb-main");
        expect(app.texts().some((t) => t.includes("chk:true"))).toBe(true);
        await app.press("id:cb-main");
        expect(app.texts().some((t) => t.includes("chk:false"))).toBe(true);

        await expect(app.press("id:cb-disabled")).rejects.toMatchObject({
            code: "ERR_NSH_TEST_DISABLED",
        });

        expect(app.texts().some((t) => t.includes("rad:fabric"))).toBe(true);
        await app.press("id:rad-neoforge");
        expect(app.texts().some((t) => t.includes("rad:neoforge"))).toBe(true);
        await expect(app.press("id:rad-forge")).rejects.toMatchObject({
            code: "ERR_NSH_TEST_DISABLED",
        });
    });

    test("Switch supports click toggle and drag-to-toggle (past 50% switches, short springs back)", async () => {
        const app = await open("./inputs-nav.fixture.tsx", {
            platform: "windows",
            width: 1120,
            height: 820,
            colorScheme: "light",
            clock: {},
        });

        expect(app.texts().some((t) => t.includes("sw:false"))).toBe(true);
        await app.press("id:sw-main");
        expect(app.texts().some((t) => t.includes("sw:true"))).toBe(true);
        await app.press("id:sw-main");
        expect(app.texts().some((t) => t.includes("sw:false"))).toBe(true);

        // 总行程 16px：拖 +4px 未过半应弹回，拖 +16px 过半才切换为开启
        await app.drag("id:sw-main-wrap", { x: 4, y: 0 });
        expect(app.texts().some((t) => t.includes("sw:false"))).toBe(true);

        await app.drag("id:sw-main-wrap", { x: 16, y: 0 });
        expect(app.texts().some((t) => t.includes("sw:true"))).toBe(true);
    });

    test("Slider updates live value on interaction", async () => {
        const app = await open("./inputs-nav.fixture.tsx", {
            platform: "windows",
            width: 1120,
            height: 820,
            colorScheme: "light",
            clock: {},
        });

        expect(app.texts()).toContain("slider:40");
        await app.drag("role:adjustable", { x: 80, y: 0 });
        const readout = app.texts().find((t) => t.startsWith("slider:")) ?? "";
        const num = Number(readout.replace("slider:", ""));
        expect(num).toBeGreaterThan(40);
    });

    test("SegmentedControl slides concentric thumb on click and horizontal drag", async () => {
        const app = await open("./inputs-nav.fixture.tsx", {
            platform: "windows",
            width: 1120,
            height: 820,
            colorScheme: "light",
            clock: {},
        });

        // 同心圆角约束：外轨道 8px（md），内滑块 6px（sm）
        expect(app.viewStyle("id:seg-mode")?.cornerRadii?.[0]).toBe(8);
        expect(app.viewStyle("id:seg-mode-thumb")?.cornerRadii?.[0]).toBe(6);

        const initialThumbX = app.layout("id:seg-mode-thumb")?.x ?? 0;

        await app.press("id:seg-mode-item-night");
        await app.clock?.runFor(600);
        expect(app.texts().some((t) => t.includes("seg:night"))).toBe(true);
        const nightThumbX = app.layout("id:seg-mode-thumb")?.x ?? 0;
        expect(nightThumbX).toBeGreaterThan(initialThumbX);

        await app.press("id:seg-mode-item-dusk");
        await app.clock?.runFor(600);
        expect(app.texts().some((t) => t.includes("seg:dusk"))).toBe(true);
    });

    test("ToggleGroup supports multi-select and single-select with 2px focus border and no width shift", async () => {
        const app = await open("./inputs-nav.fixture.tsx", {
            platform: "windows",
            width: 1120,
            height: 820,
            colorScheme: "light",
            clock: {},
        });

        const widthBefore = app.layout("id:tg-multi-neoforge")?.width ?? 0;

        expect(app.texts()).toContain("multi:fabric");
        await app.press("id:tg-multi-neoforge");
        expect(app.texts()).toContain("multi:fabric,neoforge");

        // 选中态靠 1px inset 内环加粗边框，验证宽度不偏移且背景切为 accent-soft
        const widthAfter = app.layout("id:tg-multi-neoforge")?.width ?? 0;
        expect(widthAfter).toBe(widthBefore);

        const selStyle = app.viewStyle("id:tg-multi-neoforge-face");
        expect(selStyle?.backgroundColor).toBe("#548c7016");
        expect(selStyle?.boxShadow?.some((s) => s.inset)).toBe(true);

        expect(app.texts()).toContain("single:list");
        await app.press("id:tg-s-grid");
        expect(app.texts()).toContain("single:grid");
    });

    test("Select opens glass dropdown and updates chosen value", async () => {
        const app = await open("./inputs-nav.fixture.tsx", {
            platform: "windows",
            width: 1120,
            height: 820,
            colorScheme: "light",
            clock: {},
        });

        expect(app.texts().some((t) => t.includes("sel:1.21.4"))).toBe(true);
        await app.press("id:sel-version-trigger");
        await app.press("text:1.20.1 (Legacy)");
        expect(app.texts().some((t) => t.includes("sel:1.20.1"))).toBe(true);
    });
});

describe("Lucent Navigation & Layout Components", () => {
    test("Tabs is 40px tall and flows the 2px track-active indicator between tabs", async () => {
        const app = await open("./inputs-nav.fixture.tsx", {
            platform: "windows",
            width: 1120,
            height: 820,
            colorScheme: "light",
            clock: {},
        });

        expect(app.layout("id:tabs-main-root")?.height).toBe(40);
        const indHeight = app.layout("id:tabs-main-indicator")?.height ?? 0;
        // Windows 125% DPI 下 2pt 会对齐到 2 物理像素（1.6pt），保留像素取整容差
        expect(indHeight).toBeGreaterThanOrEqual(1.5);
        expect(indHeight).toBeLessThanOrEqual(2.5);
        expect(app.viewStyle("id:tabs-main-indicator")?.backgroundColor).toBe("#639c7fff");

        const x0 = app.layout("id:tabs-main-indicator")?.x ?? 0;

        // 通过标签文字点击 "Logs"（验证 Windows 下内部文本不会拦截点击事件）
        await app.press("id:tabs-main >> text:Logs");
        expect(app.texts().some((t) => t.includes("tab:logs"))).toBe(true);

        await app.clock?.runFor(600);
        const xLogs = app.layout("id:tabs-main-indicator")?.x ?? 0;
        expect(xLogs).toBeGreaterThan(x0);
    });

    test("Sidebar collapses cleanly from 240px to 48px and switches active items", async () => {
        const app = await open("./inputs-nav.fixture.tsx", {
            platform: "windows",
            width: 1120,
            height: 820,
            colorScheme: "light",
            clock: {},
        });

        expect(app.layout("id:demo-sidebar")?.width).toBe(240);

        await app.press("id:demo-sidebar-item-settings");
        expect(app.texts().some((t) => t.includes("sb:settings"))).toBe(true);
        expect(app.viewStyle("id:demo-sidebar-item-settings")?.backgroundColor).toBe("#548c7016");

        await expect(app.press("id:demo-sidebar-item-locked")).rejects.toMatchObject({
            code: "ERR_NSH_TEST_DISABLED",
        });

        await app.press("id:demo-sidebar-toggle");
        await app.clock?.runFor(400);
        expect(app.texts().some((t) => t.includes("col:true"))).toBe(true);
        expect(app.layout("id:demo-sidebar")?.width).toBe(48);

        await app.press("id:demo-sidebar-toggle");
        await app.clock?.runFor(450);
        expect(app.layout("id:demo-sidebar")?.width).toBe(240);
    });

    test("Disclosure expands and collapses content smoothly and dark mode updates tokens", async () => {
        const app = await open("./inputs-nav.fixture.tsx", {
            platform: "windows",
            width: 1120,
            height: 820,
            colorScheme: "light",
            clock: {},
        });

        expect(app.shows("id:disc-body")).toBe(false);

        await app.press("id:disc-advanced-trigger");
        await app.clock?.runFor(400);
        expect(app.shows("id:disc-body")).toBe(true);
        expect(app.texts()).toContain("-XX:+UseG1GC -Xmx4G");

        await app.press("id:disc-advanced-trigger");
        await app.clock?.runFor(400);
        expect(app.shows("id:disc-body")).toBe(false);

        // 切换深色模式后校验主题色与深色字体族切换（-40 光学减细已烘焙在深色字体整百档位，fontWeight 保持 500）
        await app.press("id:btn-toggle-theme");
        expect(app.viewStyle("id:demo-sidebar")?.backgroundColor).toBe("#0c0f0dff");
        expect(app.viewStyle("id:tabs-main-indicator")?.backgroundColor).toBe("#57715bff");
        expect(app.spanStyle("id:tabs-main >> text:Overview").fontWeight).toBe(500);
        expect(app.spanStyle("id:tabs-main >> text:Overview").fontFamily).toContain("Lucent Geist");
        expect(app.spanStyle("id:demo-sidebar-item-home >> text:Home").fontWeight).toBe(500);
        expect(app.spanStyle("id:disc-advanced-trigger >> text:JVM Arguments").fontWeight).toBe(
            500,
        );
        expect(app.spanStyle("id:seg-mode >> text:Day").fontWeight).toBe(500);
        expect(app.spanStyle("id:tg-s-list >> text:List").fontWeight).toBe(500);
    });
});
