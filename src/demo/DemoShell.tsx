// 无边框桌面窗口外壳，承载自定义标题栏、常驻主题/无障碍开关、侧边栏和全局 toast。
import { signal, Text, View } from "nsh";
import { TitleBar } from "nsh/base";
import { Window } from "nsh/desktop";
import {
    Compass,
    EyeOff,
    Layers,
    LayoutGrid,
    Moon,
    MousePointerClick,
    SlidersHorizontal,
    Sparkles,
    Sun,
    ZapOff,
} from "lucide";
import {
    Separator,
    Sidebar,
    Toggle,
    Toaster,
    Tooltip,
    useLucent,
    type SidebarSection,
} from "../lucent";
import { ActionsPage } from "./pages/ActionsPage";
import { DisplayPage } from "./pages/DisplayPage";
import { ForceGlassPage } from "./pages/ForceGlassPage";
import { InputsPage } from "./pages/InputsPage";
import { NavigationPage } from "./pages/NavigationPage";
import { OverlaysPage } from "./pages/OverlaysPage";

/** 展示应用侧边栏支持切换的页面路由标识类型。 */
export type DemoPageId =
    "actions" | "inputs" | "display" | "navigation" | "overlays" | "force-glass";

const NAV_SECTIONS: SidebarSection[] = [
    {
        id: "components",
        title: "组件 Components",
        items: [
            { value: "actions", label: "动作 Actions", icon: MousePointerClick },
            { value: "inputs", label: "输入 Inputs", icon: SlidersHorizontal },
            { value: "display", label: "显示 Display", icon: LayoutGrid },
            { value: "navigation", label: "导航 Navigation", icon: Compass },
            { value: "overlays", label: "浮层 Overlays", icon: Layers },
        ],
    },
    {
        id: "material",
        title: "材料 Material",
        items: [{ value: "force-glass", label: "受力与玻璃 Force & Glass", icon: Sparkles }],
    },
];

const PAGE_TITLES: Record<DemoPageId, string> = {
    actions: "动作 Actions",
    inputs: "输入 Inputs",
    display: "显示 Display",
    navigation: "导航 Navigation",
    overlays: "浮层 Overlays",
    "force-glass": "受力与玻璃 Force & Glass",
};

/**
 * 根据页面标识渲染对应的 Lucent 组件展示页。
 *
 * @param id - 目标展示页面的路由标识
 */
function renderPage(id: DemoPageId) {
    switch (id) {
        case "inputs":
            return <InputsPage />;
        case "display":
            return <DisplayPage />;
        case "navigation":
            return <NavigationPage />;
        case "overlays":
            return <OverlaysPage />;
        case "force-glass":
            return <ForceGlassPage />;
        case "actions":
        default:
            return <ActionsPage />;
    }
}

/**
 * 渲染无边框桌面窗口外壳，承载标题栏开关、侧边栏与页面切换区。
 *
 * 保留 Win11 原生窗口按钮，并借助 TitleBar 处理拖拽与右侧控制区自动留白。
 */
export function DemoShell() {
    const lucent = useLucent();
    const activePage = signal<DemoPageId>("actions");
    const sidebarCollapsed = signal(false);

    const c = () => lucent.theme().colors;
    const isDark = () => lucent.mode() === "dark";

    return (
        <Window
            id="main"
            title="Lucent NSH"
            defaultSize={{ width: 1160, height: 760 }}
            minSize={{ width: 860, height: 580 }}
            titleBar={{ style: "hidden", height: 48, controls: "system" }}
        >
            <View
                testID="demo-shell"
                style={{
                    flex: 1,
                    backgroundColor: c().canvas,
                }}
            >
                {/* 不要直接给 <TitleBar> 写 paddingLeft/paddingRight，否则会覆盖原生窗口按钮（Win11 — □ ×）的自动留白。 */}
                <TitleBar
                    testID="demo-titlebar"
                    style={{
                        height: 48,
                        flexDirection: "row",
                        alignItems: "center",
                        backgroundColor: c().surfaceSubtle,
                        borderBottomWidth: 1,
                        borderBottomColor: c().line,
                    }}
                >
                    <View
                        style={{
                            flex: 1,
                            flexDirection: "row",
                            alignItems: "center",
                            justifyContent: "space-between",
                            paddingLeft: lucent.theme().spacing[4],
                            paddingRight: lucent.theme().spacing[3],
                            gap: lucent.theme().spacing[3],
                        }}
                    >
                        <View
                            style={{
                                flexDirection: "row",
                                alignItems: "center",
                                gap: lucent.theme().spacing[2],
                            }}
                        >
                            <View
                                style={{
                                    width: 10,
                                    height: 10,
                                    borderRadius: 9999,
                                    backgroundColor: c().accent,
                                    borderWidth: 1,
                                    borderColor: c().accentText,
                                }}
                            />
                            <Text
                                testID="demo-brand-title"
                                style={lucent.textStyle("ui", {
                                    color: c().ink,
                                    fontWeight: 600,
                                })}
                            >
                                Lucent
                            </Text>
                            <Separator orientation="vertical" style={{ height: 14 }} />
                            <Text
                                testID="demo-active-page-title"
                                style={lucent.textStyle("caption", {
                                    color: c().inkSecondary,
                                })}
                            >
                                {PAGE_TITLES[activePage()]}
                            </Text>
                        </View>

                        <View
                            style={{
                                flexDirection: "row",
                                alignItems: "center",
                                gap: lucent.theme().spacing[2],
                            }}
                        >
                            <Tooltip
                                content={isDark() ? "切换为马卡龙浅色" : "切换为莫兰迪深色"}
                                placement="bottom"
                            >
                                <Toggle
                                    testID="toggle-theme"
                                    size="sm"
                                    pressed={isDark()}
                                    onChange={(dark) => lucent.setMode(dark ? "dark" : "light")}
                                    icon={isDark() ? Moon : Sun}
                                    label={isDark() ? "夜晚 Night" : "白天 Day"}
                                />
                            </Tooltip>

                            <Tooltip content="减少缩放、倾斜与位移效果" placement="bottom">
                                <Toggle
                                    testID="toggle-reduced-motion"
                                    size="sm"
                                    pressed={lucent.reducedMotion()}
                                    onChange={(val) => lucent.setReducedMotion(val)}
                                    icon={ZapOff}
                                    label="减少动态"
                                />
                            </Tooltip>

                            <Tooltip content="玻璃层退回不透明实底" placement="bottom">
                                <Toggle
                                    testID="toggle-reduced-transparency"
                                    size="sm"
                                    pressed={lucent.reducedTransparency()}
                                    onChange={(val) => lucent.setReducedTransparency(val)}
                                    icon={EyeOff}
                                    label="减少透明度"
                                />
                            </Tooltip>
                        </View>
                    </View>
                </TitleBar>

                <View style={{ flex: 1, flexDirection: "row", minHeight: 0 }}>
                    <Sidebar
                        testID="demo-sidebar"
                        sections={NAV_SECTIONS}
                        value={activePage()}
                        onChange={(value) => activePage.set(value as DemoPageId)}
                        collapsed={sidebarCollapsed()}
                        onCollapsedChange={(next) => sidebarCollapsed.set(next)}
                        expandedWidth={240}
                        collapsedWidth={48}
                        footer={
                            sidebarCollapsed() ? null : (
                                <View style={{ gap: 2, paddingHorizontal: 4 }}>
                                    <Text
                                        style={lucent.textStyle("label", {
                                            color: c().inkTertiary,
                                        })}
                                    >
                                        {isDark() ? "Morandi Dark · -40 字重" : "Macaron Light"}
                                    </Text>
                                    <Text
                                        style={lucent.textStyle("label", {
                                            color: c().inkTertiary,
                                        })}
                                    >
                                        阻尼 {lucent.theme().springDampingRatio} · 力道{" "}
                                        {lucent.theme().themeForce}
                                    </Text>
                                </View>
                            )
                        }
                    />

                    <View style={{ flex: 1, minWidth: 0, minHeight: 0 }}>
                        {renderPage(activePage())}
                    </View>
                </View>

                <Toaster placement="bottomRight" />
            </View>
        </Window>
    );
}
