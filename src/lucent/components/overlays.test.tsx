import { describe, expect, open, test } from "nsh/test";

describe("Lucent Overlays", () => {
    test("Dialog opens with glass-strong surface, scrim backdrop, reducedTransparency fallback, and closes cleanly", async () => {
        const app = await open("./overlays.fixture.tsx", {
            platform: "windows",
            width: 960,
            height: 640,
            colorScheme: "light",
            clock: {},
        });

        await app.press("id:btn-open-dialog");
        expect(app.texts()).toContain("Confirm Launch");
        expect(app.texts()).toContain("Dialog Body Content");

        // 校验 Dialog 内容在 960×640 视口内居中，而非贴在左上角 (0, 0)
        const bodyLayout = app.layout("id:dialog-body");
        expect(bodyLayout).not.toBeNull();
        expect(bodyLayout!.x).toBeGreaterThan(200);
        expect(bodyLayout!.x).toBeLessThan(400);
        expect(bodyLayout!.y).toBeGreaterThan(150);
        expect(bodyLayout!.y).toBeLessThan(450);

        // 遮罩使用浅色 scrim（无模糊）
        expect(app.viewStyle("id:test-dialog-backdrop")?.backgroundColor).toBe("#2125222e");

        await app.press("id:test-dialog-close");
        expect(app.texts()).not.toContain("Dialog Body Content");

        await app.press("id:btn-open-dialog");
        await app.press("id:btn-dialog-confirm");
        expect(app.texts()).toContain("event:dialog-confirm");
        expect(app.texts()).not.toContain("Dialog Body Content");

        // 开启减少透明度并切换深色模式后遮罩变为深色 scrim
        await app.press("id:btn-toggle-mode");
        await app.press("id:btn-toggle-transparency");
        await app.press("id:btn-open-dialog");
        expect(app.viewStyle("id:test-dialog-backdrop")?.backgroundColor).toBe("#00000080");
        await app.press("id:test-dialog-close");
    });

    test("Dialog clamps width on narrow viewports with safe margins", async () => {
        const app = await open("./overlays.fixture.tsx", {
            platform: "windows",
            width: 360,
            height: 640,
            colorScheme: "light",
            clock: {},
        });

        await app.press("id:btn-open-dialog");
        const box = app.layout("id:test-dialog");
        expect(box).not.toBeNull();
        expect(box!.width).toBeLessThanOrEqual(360);
        await app.press("id:test-dialog-close");
    });

    test("Sheet opens on right and bottom edges with header/footer and closes", async () => {
        const app = await open("./overlays.fixture.tsx", {
            platform: "windows",
            width: 960,
            height: 640,
            colorScheme: "light",
            clock: {},
        });

        await app.press("id:btn-open-sheet-right");
        await app.waitFor("text:Inspector");
        expect(app.texts()).toContain("Inspector");
        expect(app.texts()).toContain("Right Sheet Body");
        await app.press("id:btn-sheet-done");
        await app.waitUntil(() => !app.texts().includes("Right Sheet Body"));

        // 底部抽屉通过 back / Escape 关闭
        await app.press("id:btn-open-sheet-bottom");
        await app.waitFor("text:Quick Actions");
        expect(app.texts()).toContain("Quick Actions");
        expect(app.texts()).toContain("Bottom Sheet Body");
        await app.back();
        await app.waitUntil(() => !app.texts().includes("Bottom Sheet Body"));
    });

    test("Menu renders labels, icons, shortcuts, checkable items, separators, destructive item, and triggers onSelect", async () => {
        const app = await open("./overlays.fixture.tsx", {
            platform: "windows",
            width: 960,
            height: 640,
            colorScheme: "light",
            clock: {},
        });

        await app.press("id:btn-open-menu");
        expect(app.texts()).toContain("Actions");
        expect(app.texts()).toContain("Duplicate");
        expect(app.texts()).toContain("Ctrl+C");
        expect(app.texts()).toContain("Auto Save");
        expect(app.texts()).toContain("Move to");
        expect(app.texts()).toContain("Delete");

        await app.hover("id:menu-item-copy");
        await app.press("id:menu-item-copy");
        expect(app.texts()).toContain("event:copy");

        await app.press("id:btn-open-menu");
        await app.press("id:menu-item-check");
        expect(app.texts()).toContain("event:check:false");

        await app.press("id:btn-open-menu");
        await app.hover("id:menu-item-delete");
        await app.press("id:menu-item-delete");
        expect(app.texts()).toContain("event:delete");
    });

    test("Popover and Tooltip open cleanly and render expected content", async () => {
        const app = await open("./overlays.fixture.tsx", {
            platform: "windows",
            width: 960,
            height: 640,
            colorScheme: "light",
            clock: {},
        });

        await app.press("id:btn-open-popover");
        expect(app.texts()).toContain("Popover Content");
        expect(app.texts()).toContain("Anchored glass panel");
        await app.press("id:btn-open-popover");

        await app.press("id:btn-tooltip-trigger");
        expect(app.texts()).toContain("Save document");
        expect(app.texts()).toContain("Ctrl+S");
        await app.press("id:btn-tooltip-trigger");
    });

    test("Tooltip never overlaps two bubbles when moving quickly across triggers after warmup", async () => {
        const app = await open("./overlays.fixture.tsx", {
            platform: "windows",
            width: 960,
            height: 640,
            colorScheme: "light",
        });

        const visibleWarmupTips = () => app.texts().filter((t) => t.startsWith("Warmup "));

        // 首次悬停等待 500ms 触发显示并进入预热窗口
        await app.hover("id:btn-tip-alpha");
        await app.wait(560);
        expect(visibleWarmupTips()).toEqual(["Warmup Alpha"]);

        // 预热后快速跨相邻 Tooltip 与 IconButton 移动并折返，任意时刻只能存在 1 个气泡
        await app.hover("id:btn-tip-beta");
        expect(visibleWarmupTips()).toEqual(["Warmup Beta"]);
        await app.wait(20);
        expect(visibleWarmupTips()).toEqual(["Warmup Beta"]);

        await app.hover("id:btn-tip-icon");
        expect(visibleWarmupTips()).toEqual(["Warmup Gamma"]);
        await app.wait(20);
        expect(visibleWarmupTips()).toEqual(["Warmup Gamma"]);

        await app.hover("id:btn-tip-alpha");
        expect(visibleWarmupTips()).toEqual(["Warmup Alpha"]);

        // 移出到空白区域后保留 150ms 淡出，退场结束后彻底清空（真 Windows 下 hover 会等待原生退场动画完成）
        const exitStart = Date.now();
        await app.hover("id:last-event");
        const exitWait = Date.now() - exitStart;
        if (exitWait < 120) {
            // 无头环境下非阻塞推进时间以覆盖完整 150ms 退场周期
            await app.wait(220);
        }
        expect(visibleWarmupTips()).toEqual([]);
    });

    test("Tooltip keeps 150ms exit fade when leaving into blank space, but cuts exit immediately when switching across a gap", async () => {
        const app = await open("./overlays.fixture.tsx", {
            platform: "windows",
            width: 960,
            height: 640,
            colorScheme: "light",
            clock: {},
        });

        const visibleWarmupTips = () => app.texts().filter((t) => t.startsWith("Warmup "));

        // 暂停时钟以逐毫秒冻结并观测原生退场动画中间帧
        app.clock!.pause();

        // 悬停 Alpha 500ms 触发显示并进入预热窗口
        await app.hover("id:btn-tip-alpha");
        await app.clock!.runFor(520);
        expect(visibleWarmupTips()).toEqual(["Warmup Alpha"]);

        // 移出到空白区推进 40ms：仍处于 150ms 退场淡出中途，不会被瞬间切掉
        await app.hover("id:last-event");
        await app.clock!.runFor(40);
        expect(visibleWarmupTips()).toEqual(["Warmup Alpha"]);

        // 退场中途跨缝隙移入相邻 Beta：Alpha 的退场必须被立即打断卸载，仅保留 Beta
        await app.hover("id:btn-tip-beta");
        expect(visibleWarmupTips()).toEqual(["Warmup Beta"]);

        // 再次移出到空白区：40ms 时仍在柔和淡出，跑满 150ms 后彻底卸载
        await app.hover("id:last-event");
        await app.clock!.runFor(40);
        expect(visibleWarmupTips()).toEqual(["Warmup Beta"]);
        await app.clock!.runFor(160);
        expect(visibleWarmupTips()).toEqual([]);
    });

    test("Toaster stacks notifications, runs action callback, and dismisses individually or all", async () => {
        const app = await open("./overlays.fixture.tsx", {
            platform: "windows",
            width: 960,
            height: 640,
            colorScheme: "light",
            clock: {},
        });

        await app.press("id:btn-toast-neutral");
        expect(app.texts()).toContain("Neutral Notice");
        expect(app.texts()).toContain("Synced with workspace");

        await app.press("id:btn-toast-success");
        expect(app.texts()).toContain("Build Complete");
        expect(app.texts()).toContain("Open Log");

        await app.press("id:toast-t-success-action");
        expect(app.texts()).toContain("event:toast-action");

        await app.press("id:btn-toast-danger");
        expect(app.texts()).toContain("Sync Failed");
        await app.press("id:btn-toast-dismiss-all");
    });

    test("Toaster stays expanded while moving pointer across gaps and to 3rd/4th toasts", async () => {
        const app = await open("./overlays.fixture.tsx", {
            platform: "windows",
            width: 960,
            height: 640,
            colorScheme: "light",
        });

        await app.press("id:btn-toast-stack-4");
        await app.wait(420);

        const collapsedHeight = app.layout("id:test-toaster-stack")?.height ?? 0;
        expect(collapsedHeight).toBeGreaterThan(60);
        expect(collapsedHeight).toBeLessThan(150);

        // 悬停最新通知展开堆叠后，移入 4 条通知正中的夹缝（ToastStack 中心）及第 3/4 条通知时均应保持展开。
        await app.hover("id:toast-s4");
        await app.wait(200);
        const expandedHeight = app.layout("id:test-toaster-stack")?.height ?? 0;
        expect(expandedHeight).toBeGreaterThan(240);

        for (const target of [
            "id:test-toaster-stack",
            "id:toast-s3",
            "id:test-toaster-stack",
            "id:toast-s2",
            "id:toast-s1",
        ]) {
            await app.hover(target);
            await app.wait(80);
            expect(app.layout("id:test-toaster-stack")?.height ?? 0).toBeGreaterThan(240);
        }

        // 移出堆叠区域后自动收回。
        await app.hover("id:last-event");
        await app.wait(200);
        expect(app.layout("id:test-toaster-stack")?.height ?? 0).toBeLessThan(150);

        await app.press("id:btn-toast-dismiss-all");
    });

    test("Toaster triggers exit fade transition immediately on dismiss and unmounts after exit", async () => {
        const app = await open("./overlays.fixture.tsx", {
            platform: "windows",
            width: 960,
            height: 640,
            colorScheme: "light",
            clock: {},
        });

        await app.press("id:btn-toast-neutral");
        await app.clock!.runFor(400);
        expect(app.viewStyle("id:toast-t-neutral-motion")?.opacity).toBe(1);

        // 点击关闭按钮后应立刻进入 ending 淡出态，期间保持挂载，退场结束后再卸载。
        await app.press("id:toast-t-neutral-dismiss");
        expect(app.shows("id:toast-t-neutral")).toBe(true);
        expect(app.viewStyle("id:toast-t-neutral-motion")?.opacity).toBe(0);

        await app.clock!.runFor(100);
        expect(app.shows("id:toast-t-neutral")).toBe(true);

        await app.clock!.runFor(180);
        expect(app.shows("id:toast-t-neutral")).toBe(false);

        // 批量关闭（dismissAll）同样应立刻进入退场态，而非卡在 present 后闪退。
        await app.press("id:btn-toast-neutral");
        await app.press("id:btn-toast-danger");
        await app.clock!.runFor(400);
        await app.press("id:btn-toast-dismiss-all");
        expect(app.viewStyle("id:toast-t-neutral-motion")?.opacity).toBe(0);
        expect(app.viewStyle("id:toast-t-danger-motion")?.opacity).toBe(0);

        await app.clock!.runFor(280);
        expect(app.shows("id:toast-t-neutral")).toBe(false);
        expect(app.shows("id:toast-t-danger")).toBe(false);
    });
});
