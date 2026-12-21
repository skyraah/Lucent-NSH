// 展示应用的端到端集成测试，覆盖六页渲染、主题与无障碍开关以及主要交互流程。
import { describe, expect, open, test } from "nsh/test";

async function openShowcase(colorScheme: "light" | "dark" = "light") {
    const app = await open("./App.tsx", {
        width: 1160,
        height: 760,
        platform: "windows",
        colorScheme,
        clock: {},
    });
    await app.wait(300);
    return app;
}

function hasText(app: Awaited<ReturnType<typeof openShowcase>>, needle: string) {
    return app.texts().some((t) => t.includes(needle));
}

describe("Lucent NSH Showcase", () => {
    test("renders all 6 pages cleanly in light mode", async () => {
        const app = await openShowcase("light");
        expect(app.layout("id:demo-shell")).toBeTruthy();
        expect(app.layout("id:page-actions")).toBeTruthy();

        await app.press("text:输入 Inputs");
        await app.wait(100);
        expect(app.layout("id:page-inputs")).toBeTruthy();

        await app.press("text:显示 Display");
        await app.wait(100);
        expect(app.layout("id:page-display")).toBeTruthy();

        await app.press("text:导航 Navigation");
        await app.wait(100);
        expect(app.layout("id:page-navigation")).toBeTruthy();

        await app.press("text:浮层 Overlays");
        await app.wait(100);
        expect(app.layout("id:page-overlays")).toBeTruthy();

        await app.press("text:受力与玻璃 Force & Glass");
        await app.wait(100);
        expect(app.layout("id:page-force-glass")).toBeTruthy();
    });

    test("switches Day/Night theme, Reduced Motion, and Reduced Transparency", async () => {
        const app = await openShowcase("light");

        expect(hasText(app, "白天 Day")).toBe(true);
        await app.press("id:toggle-theme");
        await app.wait(150);
        expect(hasText(app, "夜晚 Night")).toBe(true);
        expect(hasText(app, "Morandi Dark · -40 字重")).toBe(true);

        await app.press("text:显示 Display");
        await app.wait(100);
        expect(hasText(app, "title1 · weight 560 (base 600)")).toBe(true);

        await app.press("id:toggle-reduced-motion");
        await app.press("id:toggle-reduced-transparency");
        await app.press("text:受力与玻璃 Force & Glass");
        await app.wait(100);
        expect(hasText(app, "减少透明度已开启")).toBe(true);
        expect(app.viewStyle("id:glass-surface-default")?.backgroundColor).toBe("#181a19ff");
    });

    test("interactive flows succeed on Actions and Inputs", async () => {
        const app = await openShowcase("light");

        await app.press("id:btn-primary-md");
        await app.wait(100);
        expect(hasText(app, "累计点击次数：1")).toBe(true);
        await app.press("id:btn-toggle-loading");
        await app.wait(100);
        expect(hasText(app, "停止加载 Stop")).toBe(true);

        await app.press("text:输入 Inputs");
        await app.wait(100);
        await app.press("id:switch-autoclose");
        await app.wait(100);
        expect(hasText(app, "启动后自动关闭：关")).toBe(true);
    });

    test("interactive flows succeed on Display", async () => {
        const app = await openShowcase("light");

        await app.press("text:显示 Display");
        await app.wait(100);
        await app.press("id:display-interactive-card");
        await app.wait(100);
        expect(hasText(app, "已按 1 次")).toBe(true);
        await app.press("text:+10%");
        await app.wait(100);
        expect(hasText(app, "52%")).toBe(true);
    });

    test("interactive flows succeed on Navigation, Overlays, and Force & Glass", async () => {
        const app = await openShowcase("light");

        await app.press("text:导航 Navigation");
        await app.wait(100);
        await app.press("id:nav-tabs-underline >> text:模组 Mods");
        await app.wait(100);
        expect(hasText(app, "当前标签：mods")).toBe(true);
        await app.press("id:nav-toggle-mini-sidebar");
        await app.wait(100);
        expect(hasText(app, "展开侧边栏 Expand")).toBe(true);

        await app.press("text:浮层 Overlays");
        await app.wait(100);
        await app.press("id:open-dialog-btn");
        await app.wait(150);
        expect(hasText(app, "重命名实例 Rename instance")).toBe(true);
        await app.press("text:保存");
        await app.wait(200);
        expect(hasText(app, "结果：已保存：生存 1.21.4")).toBe(true);

        await app.press("id:toast-neutral-btn");
        await app.wait(150);
        expect(hasText(app, "已复制到剪贴板")).toBe(true);

        await app.press("text:受力与玻璃 Force & Glass");
        await app.wait(100);
        await app.press("id:glass-fade-45");
        await app.wait(100);
        expect(hasText(app, "显隐 45%")).toBe(true);
        await app.press("id:glass-fade-100");
        await app.wait(100);
        await app.press("id:force-large-card");
        await app.wait(100);
        expect(hasText(app, "已触发按压：1 次")).toBe(true);
        expect(app.layout("id:feel-day-card")).toBeTruthy();
        expect(app.layout("id:feel-night-card")).toBeTruthy();
    });
});
