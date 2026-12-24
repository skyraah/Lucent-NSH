import { describe, expect, open, test } from "nsh/test";
import { aimsAtSubmenu } from "./menu/submenuAim";
import { MenuHighlightController } from "./menu/MenuHighlightController";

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
        expect(app.viewStyle("id:test-dialog-backdrop")?.backgroundColor).toBe("#0f172a26");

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

    test("Menu highlight tracks submenu row accurately and fades out over non-hoverable regions", async () => {
        const app = await open("./overlays.fixture.tsx", {
            platform: "windows",
            width: 960,
            height: 640,
            colorScheme: "light",
            clock: {},
        });

        await app.press("id:btn-open-menu");

        const labelBox = app.layout("id:menu-label-actions");
        const copyBox = app.layout("id:menu-item-copy");
        const submenuBox = app.layout("id:menu-item-submenu");
        expect(labelBox).not.toBeNull();
        expect(copyBox).not.toBeNull();
        expect(submenuBox).not.toBeNull();
        expect(copyBox!.y).toBeGreaterThan(labelBox!.y);
        expect(submenuBox!.y).toBeGreaterThan(copyBox!.y);

        // 悬停普通菜单项：高亮条亮起
        await app.hover("id:menu-item-copy");
        expect(app.viewStyle("id:test-menu-highlight")?.opacity).toBe(1);

        // 悬停子菜单触发行：高亮条保持可见且与子菜单行对齐
        await app.hover("id:menu-item-submenu");
        expect(app.viewStyle("id:test-menu-highlight")?.opacity).toBe(1);

        // 移入分组标题、分隔线或禁用项等不可 hover 区域时，高亮条应原地淡出而不是停在旧项或跳回第一项
        await app.hover("id:menu-label-actions");
        expect(app.viewStyle("id:test-menu-highlight")?.opacity).toBe(0);

        await app.hover("id:menu-item-copy");
        expect(app.viewStyle("id:test-menu-highlight")?.opacity).toBe(1);
        await app.hover("id:menu-separator");
        expect(app.viewStyle("id:test-menu-highlight")?.opacity).toBe(0);

        await app.hover("id:menu-item-delete");
        expect(app.viewStyle("id:test-menu-highlight")?.opacity).toBe(1);
        await app.hover("id:menu-item-disabled");
        expect(app.viewStyle("id:test-menu-highlight")?.opacity).toBe(0);
    });

    test("aimsAtSubmenu detects diagonal movement toward right or flipped-left submenu and rejects vertical or away motion", () => {
        const rightSubmenu = { x: 240, y: 100, width: 180, height: 120 };
        // 右侧子菜单：斜向朝向子菜单左边缘（含上下 4px 缓冲）应命中预测锥
        expect(aimsAtSubmenu({ x: 160, y: 120 }, { x: 200, y: 150 }, rightSubmenu)).toBe(true);
        expect(aimsAtSubmenu({ x: 160, y: 120 }, { x: 220, y: 190 }, rightSubmenu)).toBe(true);
        expect(aimsAtSubmenu({ x: 160, y: 100 }, { x: 240, y: 97 }, rightSubmenu)).toBe(true);
        expect(aimsAtSubmenu({ x: 160, y: 220 }, { x: 240, y: 223 }, rightSubmenu)).toBe(true);
        // 垂直向下或向左远离应判定离开预测锥
        expect(aimsAtSubmenu({ x: 160, y: 120 }, { x: 160, y: 160 }, rightSubmenu)).toBe(false);
        expect(aimsAtSubmenu({ x: 160, y: 120 }, { x: 140, y: 140 }, rightSubmenu)).toBe(false);
        // 陡峭偏离到子菜单底部之外也应判定离开预测锥
        expect(aimsAtSubmenu({ x: 160, y: 120 }, { x: 180, y: 260 }, rightSubmenu)).toBe(false);

        const leftSubmenu = { x: 20, y: 100, width: 180, height: 120 };
        // 翻转到左侧的子菜单：斜向朝向其右边缘 (x = 200) 应命中预测锥，向右远离应拒绝
        expect(aimsAtSubmenu({ x: 260, y: 120 }, { x: 220, y: 160 }, leftSubmenu)).toBe(true);
        expect(aimsAtSubmenu({ x: 260, y: 120 }, { x: 280, y: 140 }, leftSubmenu)).toBe(false);
    });

    test("MenuHighlightController defers switching inside submenu aim triangle and switches immediately when leaving it", async () => {
        const ctrl = new MenuHighlightController();
        ctrl.setRect("sub", { x: 0, y: 64, width: 180, height: 32 });
        ctrl.setRect("next", { x: 0, y: 96, width: 180, height: 32 });

        let closed = false;
        ctrl.setActive("sub");
        ctrl.setOpenSubmenu("sub", { x: 240, y: 100, width: 180, height: 120 }, () => {
            closed = true;
        });

        // 从触发行斜向经过下方项朝子菜单移动：命中预测锥，不立刻抢走高亮也不关闭子菜单
        ctrl.recordPointer({ x: 160, y: 120 });
        ctrl.handlePointerHover("next", { x: 200, y: 150 });
        expect(ctrl.activeId).toBe("sub");
        expect(closed).toBe(false);

        // 中途手抖 1px 往回偏：回溯到稳定锚点，仍保持在预测锥内不误关子菜单
        ctrl.handlePointerHover("next", { x: 199, y: 151 });
        expect(ctrl.activeId).toBe("sub");
        expect(closed).toBe(false);

        // 指针明确转向远离子菜单：偏离预测锥，立刻关闭子菜单并切到目标项
        ctrl.handlePointerHover("next", { x: 180, y: 160 });
        expect(ctrl.activeId).toBe("next");
        expect(closed).toBe(true);

        // 再次展开并命中预测锥，停顿超过宽限时长 (150ms) 后自动切到目标项
        closed = false;
        ctrl.setActive("sub");
        ctrl.setOpenSubmenu("sub", { x: 240, y: 100, width: 180, height: 120 }, () => {
            closed = true;
        });
        ctrl.recordPointer({ x: 160, y: 120 });
        ctrl.handlePointerHover("next", { x: 200, y: 150 });
        expect(ctrl.activeId).toBe("sub");
        expect(closed).toBe(false);

        await new Promise((resolve) => setTimeout(resolve, 200));
        expect(ctrl.activeId).toBe("next");
        expect(closed).toBe(true);
        ctrl.dispose();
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

    test("Tooltip follows its trigger and resizes for changing text and shortcuts", async () => {
        const app = await open("./overlays.fixture.tsx", {
            platform: "windows",
            width: 960,
            height: 640,
            clock: {},
        });
        app.clock!.pause();
        await app.hover("id:btn-tip-alpha");
        await app.clock!.runFor(800);
        const alpha = app.layout("id:tip-alpha")!;
        await app.press("id:btn-tip-alpha");
        await app.clock!.runFor(300);
        const wide = app.layout("id:tip-alpha")!;
        expect(wide.width).toBeGreaterThan(alpha.width);
        const moved = app.layout("id:btn-tip-alpha")!;
        expect(moved.x + moved.width / 2).toBeGreaterThan(alpha.x + alpha.width / 2);
        expect(Math.abs(wide.x + wide.width / 2 - moved.x - moved.width / 2)).toBeLessThan(2);
        await app.hover("id:btn-tip-beta");
        await app.clock!.runFor(300);
        const beta = app.layout("id:tip-beta")!;
        const trigger = app.layout("id:btn-tip-beta")!;
        expect(app.texts()).toContain("Ctrl B");
        expect(beta.width).toBeLessThan(wide.width);
        expect(beta.y).toBeGreaterThan(trigger.y + trigger.height);
        expect(Math.abs(beta.x + beta.width / 2 - trigger.x - trigger.width / 2)).toBeLessThan(2);
        await app.hover("id:btn-tip-alpha");
        await app.clock!.runFor(300);
        expect(app.texts()).not.toContain("Ctrl B");
        expect(app.layout("id:tip-alpha")!.width).toBe(wide.width);

        await app.press("id:btn-tip-alpha");
        await app.clock!.runFor(300);
        expect(app.layout("id:tip-alpha")!.width).toBe(alpha.width);
        expect(app.layout("id:tip-alpha")!.x).toBe(alpha.x);
    });

    test("Tooltip transfers the bubble when its original trigger unmounts without reopening", async () => {
        const app = await open("./overlays.fixture.tsx", {
            platform: "windows",
            width: 960,
            height: 640,
            clock: {},
        });
        const clock = app.clock!;
        clock.pause();
        await app.hover("id:btn-tip-alpha");
        await clock.runFor(800);
        await app.hover("id:btn-tip-beta");
        await clock.runFor(200);
        expect(app.texts()).toContain("event:beta-open-1");

        // Beta 仍处于悬停态，点击移除最初挂载气泡的 Alpha。
        await app.press("id:btn-tip-beta");
        await clock.runFor(300);
        expect(app.shows("id:btn-tip-alpha")).toBe(false);
        expect(app.count("id:tip-beta")).toBe(1);
        expect(app.texts()).toContain("event:beta-open-1");
        const tip = app.layout("id:tip-beta")!;
        const trigger = app.layout("id:btn-tip-beta")!;
        expect(Math.abs(tip.x + tip.width / 2 - trigger.x - trigger.width / 2)).toBeLessThan(2);

        await app.hover("id:last-event");
        await clock.runFor(220);
        expect(app.shows("id:tip-beta")).toBe(false);
    });

    test("Tooltip crossfades text in a single bubble for 80ms", async () => {
        const app = await open("./overlays.fixture.tsx", {
            platform: "windows",
            width: 960,
            height: 640,
            clock: {},
        });
        const clock = app.clock!;
        clock.pause();
        await app.hover("id:btn-tip-alpha");
        await clock.runFor(800);
        await app.press("id:btn-tip-alpha");
        await clock.runFor(40);
        expect(app.count("id:tip-alpha")).toBe(1);
        expect(app.texts()).toContain("Warmup Alpha");
        expect(app.texts()).toContain("Warmup Alpha with a longer description");
        await clock.runFor(41);
        expect(app.texts()).not.toContain("Warmup Alpha");
        expect(app.texts()).toContain("Warmup Alpha with a longer description");
    });

    test("Tooltip replaces captions immediately with reduced motion", async () => {
        const app = await open("./overlays.fixture.tsx", {
            platform: "windows",
            width: 960,
            height: 640,
            clock: {},
        });
        const clock = app.clock!;
        clock.pause();
        await app.press("id:btn-toggle-motion");
        expect(app.texts()).toContain("rm:true");
        await app.hover("id:btn-tip-alpha");
        await clock.runFor(800);
        await app.hover("id:btn-tip-beta");
        expect(app.texts().filter((t) => t.startsWith("Warmup "))).toEqual(["Warmup Beta"]);
        expect(app.texts()).toContain("Ctrl B");
    });

    test("Tooltip retargets mid-fade without losing the latest anchor", async () => {
        const app = await open("./overlays.fixture.tsx", {
            platform: "windows",
            width: 960,
            height: 640,
            clock: {},
        });
        const clock = app.clock!;
        clock.pause();
        await app.hover("id:btn-tip-alpha");
        await clock.runFor(800);
        const start = app.layout("id:tip-alpha")!;
        await app.hover("id:btn-tip-beta");
        await clock.runFor(25);
        await app.hover("id:btn-tip-icon");
        await clock.runFor(65);
        expect(
            app
                .texts()
                .filter((t) => t.startsWith("Warmup "))
                .sort(),
        ).toEqual(["Warmup Beta", "Warmup Gamma"]);
        expect(app.shows("id:tip-beta")).toBe(false);
        await app.hover("id:btn-tip-alpha");
        await clock.runFor(350);
        expect(app.texts().filter((t) => t.startsWith("Warmup "))).toEqual(["Warmup Alpha"]);
        expect(app.layout("id:tip-alpha")).toEqual(start);
        await app.hover("id:last-event");
        await clock.runFor(220);
        expect(app.shows("id:tip-alpha")).toBe(false);
    });

    test("Tooltip keeps the bubble across a gap and fades out when leaving into blank space", async () => {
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

        // 跨过间隙时只有 Beta 的气泡，旧文字短暂保留在同一气泡内。
        await app.hover("id:btn-tip-beta");
        expect(app.count("id:tip-beta")).toBe(1);
        expect(app.shows("id:tip-alpha")).toBe(false);
        expect(visibleWarmupTips().sort()).toEqual(["Warmup Alpha", "Warmup Beta"]);
        await app.clock!.runFor(85);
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
