// 导航页，演示 Tabs、可折叠 Sidebar、Disclosure 和 Lucent 滚动容器。
import { signal, Text, View } from "nsh";
import { Compass, FolderOpen, Layers, Package, Settings, Sparkles, Terminal } from "lucide";
import {
    Badge,
    Button,
    Card,
    Disclosure,
    ScrollArea,
    Sidebar,
    Tabs,
    useLucent,
    type SidebarSection,
    type TabItem,
} from "../../lucent";
import { DemoPageContainer, DemoRow, DemoSection } from "./Section";

const TAB_ITEMS: TabItem[] = [
    { value: "overview", label: "概览 Overview", icon: Compass },
    { value: "mods", label: "模组 Mods", icon: Package, count: 214 },
    { value: "logs", label: "日志 Logs", icon: Terminal },
    { value: "settings", label: "设置 Settings", icon: Settings },
];

const MINI_SIDEBAR_SECTIONS: SidebarSection[] = [
    {
        id: "workspace",
        title: "工作区 Workspace",
        items: [
            { value: "instances", label: "实例列表", icon: Layers, count: 6 },
            { value: "downloads", label: "下载队列", icon: Package, count: 2 },
            { value: "folders", label: "资源目录", icon: FolderOpen },
        ],
    },
    {
        id: "prefs",
        title: "偏好",
        items: [
            { value: "appearance", label: "外观与材料", icon: Sparkles },
            { value: "system", label: "系统设置", icon: Settings },
        ],
    },
];

const SCROLL_ROWS = Array.from({ length: 24 }, (_, i) => ({
    index: i + 1,
    name: [
        "Sodium 0.6.5",
        "Iris Shaders 1.8.0",
        "Lithium 0.14.2",
        "Fabric API 0.108.0",
        "ModMenu 12.0.0",
        "FerriteCore 7.0.2",
    ][i % 6],
    note: `校验通过 · ${120 + i * 17} KB · Fabric 1.21.4`,
}));

/** 渲染导航组件展示页，演示标签页、可折叠侧边栏、折叠面板与滚动区。 */
export function NavigationPage() {
    const lucent = useLucent();
    const activeTab = signal("overview");
    const pillTab = signal("mods");
    const miniPage = signal("instances");
    const miniCollapsed = signal(false);

    return (
        <DemoPageContainer
            testID="page-navigation"
            title="导航 Navigation"
            description="流动指示条标签页、可折叠侧边栏、平滑展开折叠区域以及 Lucent 滚动条容器。"
        >
            <DemoSection
                title="标签页 Tabs"
                description="underline 形态的 2px track-active 指示条在切换时前缘先行、后缘滞后 ~50ms 跟随。"
            >
                <Card variant="surface" padding={0} style={{ overflow: "hidden" }}>
                    <View
                        style={{
                            borderBottomWidth: 1,
                            borderBottomColor: lucent.theme().colors.line,
                            paddingHorizontal: lucent.theme().spacing[4],
                        }}
                    >
                        <Tabs
                            testID="nav-tabs-underline"
                            items={TAB_ITEMS}
                            value={activeTab()}
                            onChange={(v) => activeTab.set(v)}
                            variant="underline"
                        />
                    </View>
                    <View style={{ padding: lucent.theme().spacing[4], gap: 6 }}>
                        <Text
                            testID="nav-tab-content"
                            style={lucent.textStyle("ui", { color: lucent.theme().colors.ink })}
                        >
                            当前标签：{activeTab()}
                        </Text>
                        <Text
                            style={lucent.textStyle("body", {
                                color: lucent.theme().colors.inkSecondary,
                            })}
                        >
                            切换不同选项观察底部绿色指示条的弹性流动与按压反馈。
                        </Text>
                    </View>
                </Card>

                <DemoRow>
                    <Tabs
                        items={TAB_ITEMS}
                        value={pillTab()}
                        onChange={(v) => pillTab.set(v)}
                        variant="pill"
                    />
                </DemoRow>
            </DemoSection>

            <DemoSection
                title="可折叠侧边栏 Sidebar"
                description="在 240px 展开与 48px 折叠间平滑过渡，标签渐隐而不逐帧换行，折叠时悬停显示玻璃提示。"
            >
                <DemoRow>
                    <Button
                        testID="nav-toggle-mini-sidebar"
                        size="sm"
                        onPress={() => miniCollapsed.update((v) => !v)}
                    >
                        {miniCollapsed() ? "展开侧边栏 Expand" : "折叠侧边栏 Collapse"}
                    </Button>
                    <Badge tone="accent" variant="soft">
                        当前页面：{miniPage()}
                    </Badge>
                </DemoRow>

                <View
                    style={{
                        height: 280,
                        flexDirection: "row",
                        borderRadius: lucent.theme().radii.lg,
                        borderWidth: 1,
                        borderColor: lucent.theme().colors.line,
                        overflow: "hidden",
                        backgroundColor: lucent.theme().colors.surface,
                    }}
                >
                    <Sidebar
                        testID="nav-mini-sidebar"
                        sections={MINI_SIDEBAR_SECTIONS}
                        value={miniPage()}
                        onChange={(v) => miniPage.set(v)}
                        collapsed={miniCollapsed()}
                        onCollapsedChange={(v) => miniCollapsed.set(v)}
                        expandedWidth={240}
                        collapsedWidth={48}
                    />
                    <View
                        style={{
                            flex: 1,
                            padding: lucent.theme().spacing[5],
                            justifyContent: "center",
                            gap: 6,
                        }}
                    >
                        <Text
                            style={lucent.textStyle("title3", { color: lucent.theme().colors.ink })}
                        >
                            嵌套演示区域 · {miniPage()}
                        </Text>
                        <Text
                            style={lucent.textStyle("body", {
                                color: lucent.theme().colors.inkSecondary,
                            })}
                        >
                            点击右上角按钮或侧边栏自带折叠按钮即可体验过渡动画。
                        </Text>
                    </View>
                </View>
            </DemoSection>

            <DemoSection title="展开折叠 Disclosure">
                <View style={{ gap: lucent.theme().spacing[2], maxWidth: 640 }}>
                    <Disclosure
                        testID="nav-disclosure-jvm"
                        title="JVM 启动参数高级选项"
                        description="仅在排查内存回收或兼容问题时调整"
                        icon={Terminal}
                        defaultOpen
                    >
                        <View style={{ paddingLeft: 32, paddingVertical: 6 }}>
                            <Text
                                style={lucent.textStyle("code", {
                                    color: lucent.theme().colors.inkSecondary,
                                })}
                            >
                                -XX:+UseG1GC -XX:+UnlockExperimentalVMOptions -Xmx4096M
                            </Text>
                        </View>
                    </Disclosure>
                    <Disclosure
                        title="环境变量与前置脚本"
                        description="点击箭头平滑展开"
                        icon={Settings}
                    >
                        <View style={{ paddingLeft: 32, paddingVertical: 6 }}>
                            <Text
                                style={lucent.textStyle("body", {
                                    color: lucent.theme().colors.inkSecondary,
                                })}
                            >
                                这里可以配置启动游戏前自动执行的环境变量或调试参数。
                            </Text>
                        </View>
                    </Disclosure>
                    <Disclosure title="停用的折叠项 Disabled" disabled>
                        <Text style={lucent.textStyle("body")}>不可展开内容</Text>
                    </Disclosure>
                </View>
            </DemoSection>

            <DemoSection
                title="滚动条 ScrollArea / Scrollbar"
                description="基于 nsh/base Scrollbar 注入 Lucent 昼夜主题样式。"
            >
                <View
                    style={{
                        height: 220,
                        maxWidth: 640,
                        borderRadius: lucent.theme().radii.lg,
                        borderWidth: 1,
                        borderColor: lucent.theme().colors.line,
                        backgroundColor: lucent.theme().colors.surface,
                        overflow: "hidden",
                    }}
                >
                    <ScrollArea
                        style={{ flex: 1 }}
                        contentStyle={{ padding: lucent.theme().spacing[3], gap: 6 }}
                    >
                        {SCROLL_ROWS.map((row) => (
                            <View
                                style={{
                                    flexDirection: "row",
                                    justifyContent: "space-between",
                                    alignItems: "center",
                                    paddingHorizontal: lucent.theme().spacing[3],
                                    paddingVertical: lucent.theme().spacing[2],
                                    borderRadius: lucent.theme().radii.md,
                                    backgroundColor: lucent.theme().colors.surfaceSubtle,
                                }}
                            >
                                <Text
                                    style={lucent.textStyle("ui", {
                                        color: lucent.theme().colors.ink,
                                    })}
                                >
                                    {row.index}. {row.name}
                                </Text>
                                <Text
                                    style={lucent.textStyle("caption", {
                                        color: lucent.theme().colors.inkSecondary,
                                    })}
                                >
                                    {row.note}
                                </Text>
                            </View>
                        ))}
                    </ScrollArea>
                </View>
            </DemoSection>
        </DemoPageContainer>
    );
}
