// 显示页，展示卡片、状态反馈、图标集以及昼夜 -40 字重排版对比。
import { signal, Text, View } from "nsh";
import {
    Bell,
    Compass,
    Download,
    FolderOpen,
    Heart,
    Layers,
    Lock,
    Moon,
    Search,
    Settings,
    Sparkles,
    Sun,
    Terminal,
    Zap,
} from "lucide";
import {
    Alert,
    Badge,
    Button,
    Card,
    EmptyState,
    Icon,
    Kbd,
    Progress,
    Separator,
    Spinner,
    Tag,
    useLucent,
    type AlertTone,
    type BadgeTone,
    type LucentTypographyToken,
} from "../../lucent";
import { DemoPageContainer, DemoRow, DemoSection } from "./Section";

const BADGE_TONES: BadgeTone[] = [
    "neutral",
    "accent",
    "success",
    "info",
    "warning",
    "danger",
    "glow",
    "sky",
];

const ALERT_TONES: { tone: AlertTone; title: string; description: string }[] = [
    { tone: "info", title: "已发现新版本", description: "Lucent 0.2.0 正在后台准备更新包。" },
    { tone: "success", title: "校验通过", description: "所有 214 个模组文件哈希一致，可以启动。" },
    {
        tone: "warning",
        title: "内存偏低",
        description: "当前实例仅分配了 2 GB 内存，建议调至 4 GB。",
    },
    { tone: "danger", title: "加载失败", description: "找不到兼容的 Java 25 运行时，请检查设置。" },
];

const SHOWCASE_ICONS = [
    { name: "Search", node: Search },
    { name: "Download", node: Download },
    { name: "FolderOpen", node: FolderOpen },
    { name: "Settings", node: Settings },
    { name: "Sparkles", node: Sparkles },
    { name: "Layers", node: Layers },
    { name: "Compass", node: Compass },
    { name: "Terminal", node: Terminal },
    { name: "Bell", node: Bell },
    { name: "Heart", node: Heart },
    { name: "Lock", node: Lock },
    { name: "Zap", node: Zap },
    { name: "Sun", node: Sun },
    { name: "Moon", node: Moon },
];

const TYPE_SPECIMENS: { token: LucentTypographyToken; sample: string; baseWeight: number }[] = [
    { token: "display", sample: "Lucent 设计系统 1234", baseWeight: 600 },
    { token: "title1", sample: "松烟绿与莫兰迪 2026", baseWeight: 600 },
    { token: "title2", sample: "受力反馈与透光材料 Force & Glass", baseWeight: 600 },
    { token: "title3", sample: "标题层级 Title 3 · 0123456789", baseWeight: 600 },
    {
        token: "body",
        sample: "正文阅读流畅清晰，中英文混排与数字 1024 MB 保持和谐。",
        baseWeight: 400,
    },
    { token: "ui", sample: "界面基准 13px · 保存设置 Save changes (42)", baseWeight: 500 },
    { token: "caption", sample: "说明文字 Caption · 上次同步于 3 分钟前", baseWeight: 400 },
    { token: "label", sample: "LABEL TAG · JVM / GC / 60 FPS", baseWeight: 500 },
    {
        token: "code",
        sample: "const spring = `spring(420, ${25.4})`; // Geist Mono",
        baseWeight: 400,
    },
    { token: "kbd", sample: "Ctrl + Shift + K", baseWeight: 500 },
];

const INITIAL_TAGS = ["Fabric", "1.21.4", "Sodium", "光影 Shaders"];

/** 渲染信息展示页，演示卡片、徽章、进度条、提示条、图标与昼夜排版。 */
export function DisplayPage() {
    const lucent = useLucent();
    const cardTaps = signal(0);
    const progress = signal(42);
    const tags = signal<string[]>(INITIAL_TAGS);
    const selectedTag = signal("Fabric");
    const dismissed = signal<Record<string, boolean>>({});

    const stepProgress = (delta: number) =>
        progress.update((v) => Math.max(0, Math.min(100, v + delta)));

    return (
        <DemoPageContainer
            testID="page-display"
            title="显示 Display"
            description="卡片、徽章、标签、快捷键、进度条、警告条、空状态、图标集，以及昼夜 -40 字重排版对比。"
        >
            <DemoSection
                title="卡片 Card"
                description="支持 surface、subtle、interactive（1.5° 倾斜与压痕）以及 glass（悬浮于彩色背景上）。"
            >
                <DemoRow align="stretch" gap={lucent.theme().spacing[4]}>
                    <Card variant="surface" style={{ width: 220 }}>
                        <Text style={lucent.textStyle("ui", { color: lucent.theme().colors.ink })}>
                            Surface 静态卡片
                        </Text>
                        <Text
                            style={lucent.textStyle("caption", {
                                color: lucent.theme().colors.inkSecondary,
                            })}
                        >
                            用于承载沉静、不透明的主要内容。
                        </Text>
                    </Card>

                    <Card variant="subtle" style={{ width: 220 }}>
                        <Text style={lucent.textStyle("ui", { color: lucent.theme().colors.ink })}>
                            Subtle 柔和卡片
                        </Text>
                        <Text
                            style={lucent.textStyle("caption", {
                                color: lucent.theme().colors.inkSecondary,
                            })}
                        >
                            低对比度次级表面，适合内嵌分组。
                        </Text>
                    </Card>

                    <Card
                        testID="display-interactive-card"
                        variant="surface"
                        interactive
                        onPress={() => cardTaps.update((n) => n + 1)}
                        style={{ width: 230 }}
                    >
                        <Text style={lucent.textStyle("ui", { color: lucent.theme().colors.ink })}>
                            Interactive 可点击卡片
                        </Text>
                        <Text
                            testID="display-card-taps"
                            style={lucent.textStyle("caption", {
                                color: lucent.theme().colors.accentText,
                            })}
                        >
                            按住边缘观察倾斜 · 已按 {cardTaps()} 次
                        </Text>
                    </Card>

                    <View
                        style={{
                            width: 240,
                            padding: 12,
                            borderRadius: lucent.theme().radii.xl,
                            backgroundImage: `linear-gradient(135deg, ${lucent.theme().colors.glow}, ${lucent.theme().colors.accent}, ${lucent.theme().colors.sky})`,
                        }}
                    >
                        <Card variant="glass">
                            <Text
                                style={lucent.textStyle("ui", { color: lucent.theme().colors.ink })}
                            >
                                Glass 玻璃卡片
                            </Text>
                            <Text
                                style={lucent.textStyle("caption", {
                                    color: lucent.theme().colors.inkSecondary,
                                })}
                            >
                                浮在彩色背景上方，受减少透明度控制。
                            </Text>
                        </Card>
                    </View>
                </DemoRow>
            </DemoSection>

            <DemoSection
                title="徽章 Badge"
                description="dot 与 soft 两种形态，完整覆盖 8 个语义与伴生色（含 glow / sky）。"
            >
                <View style={{ gap: lucent.theme().spacing[3] }}>
                    <DemoRow gap={lucent.theme().spacing[2]}>
                        {BADGE_TONES.map((tone) => (
                            <Badge tone={tone} variant="dot">
                                {tone}
                            </Badge>
                        ))}
                    </DemoRow>
                    <DemoRow gap={lucent.theme().spacing[2]}>
                        {BADGE_TONES.map((tone) => (
                            <Badge tone={tone} variant="soft">
                                {tone} 状态
                            </Badge>
                        ))}
                    </DemoRow>
                </View>
            </DemoSection>

            <DemoSection title="标签 Tag & 快捷键 Kbd">
                <DemoRow gap={lucent.theme().spacing[2]}>
                    {tags().map((item) => (
                        <Tag
                            selected={selectedTag() === item}
                            onSelectedChange={() => selectedTag.set(item)}
                            onRemove={() => tags.update((prev) => prev.filter((t) => t !== item))}
                            removeLabel={`移除 ${item}`}
                        >
                            {item}
                        </Tag>
                    ))}
                    <Button size="sm" variant="ghost" onPress={() => tags.set(INITIAL_TAGS)}>
                        重置标签
                    </Button>
                </DemoRow>
                <DemoRow gap={lucent.theme().spacing[3]}>
                    <Kbd keys="Ctrl K" />
                    <Kbd keys="Ctrl Shift P" />
                    <Kbd keys="Enter" />
                    <Kbd keys="Esc" />
                </DemoRow>
            </DemoSection>

            <DemoSection title="进度 Progress & 加载圈 Spinner">
                <View style={{ gap: lucent.theme().spacing[3], maxWidth: 640 }}>
                    <DemoRow>
                        <View style={{ flex: 1, minWidth: 240 }}>
                            <Progress
                                testID="display-progress"
                                value={progress()}
                                label="下载进度"
                            />
                        </View>
                        <Text
                            testID="display-progress-value"
                            style={lucent.textStyle("code", {
                                color: lucent.theme().colors.inkSecondary,
                            })}
                        >
                            {progress()}%
                        </Text>
                        <Button size="sm" onPress={() => stepProgress(-10)}>
                            −10%
                        </Button>
                        <Button size="sm" onPress={() => stepProgress(10)}>
                            +10%
                        </Button>
                    </DemoRow>
                    <Progress indeterminate label="不定进度准备中" />
                    <DemoRow gap={lucent.theme().spacing[4]}>
                        <Spinner size="sm" label="小号加载" />
                        <Spinner size="md" label="中号加载" />
                        <Spinner size="lg" label="大号加载" />
                        <Spinner
                            size="md"
                            color={lucent.theme().colors.accentText}
                            label="品牌色加载"
                        />
                    </DemoRow>
                </View>
            </DemoSection>

            <DemoSection title="提示 Alert & 空状态 EmptyState">
                <View style={{ gap: lucent.theme().spacing[2], maxWidth: 720 }}>
                    {ALERT_TONES.map((item) =>
                        dismissed()[item.tone] ? null : (
                            <Alert
                                tone={item.tone}
                                title={item.title}
                                description={item.description}
                                onDismiss={() =>
                                    dismissed.update((prev) => ({ ...prev, [item.tone]: true }))
                                }
                            />
                        ),
                    )}
                    <View style={{ flexDirection: "row", justifyContent: "flex-start" }}>
                        <Button size="sm" variant="ghost" onPress={() => dismissed.set({})}>
                            恢复全部提示
                        </Button>
                    </View>
                </View>

                <Separator strong />

                <Card variant="subtle" style={{ maxWidth: 520 }}>
                    <EmptyState
                        icon={Layers}
                        title="还没有创建实例"
                        description="导入一个整合包或创建纯净实例，开始管理你的模组与存档。"
                        action={<Button variant="primary">新建实例</Button>}
                    />
                </Card>
            </DemoSection>

            <DemoSection
                title="图标 Icon (Lucide + Path2D 1.5pt)"
                description="官方 lucide 节点数据直接绘制在 NSH Canvas 上，统一圆角端点与 1.5pt 屏显线宽。"
            >
                <DemoRow gap={lucent.theme().spacing[3]}>
                    {SHOWCASE_ICONS.map((entry) => (
                        <Card
                            variant="surface"
                            padding={10}
                            style={{
                                width: 96,
                                alignItems: "center",
                                gap: 6,
                            }}
                        >
                            <Icon icon={entry.node} size="md" color={lucent.theme().colors.ink} />
                            <Text
                                style={lucent.textStyle("label", {
                                    color: lucent.theme().colors.inkSecondary,
                                })}
                            >
                                {entry.name}
                            </Text>
                        </Card>
                    ))}
                </DemoRow>
            </DemoSection>

            <DemoSection
                title="排版与昼夜 -40 字重对比 Typography"
                description={`当前模式：${lucent.mode() === "dark" ? "夜晚 Dark（自动 -40 字重：400→360, 500→460, 600→560）" : "白天 Light（原始字重：400 / 500 / 600）"}`}
            >
                <Card variant="surface" style={{ gap: lucent.theme().spacing[3] }}>
                    {TYPE_SPECIMENS.map((spec) => (
                        <View style={{ gap: 2 }}>
                            <Text
                                style={lucent.textStyle("label", {
                                    color: lucent.theme().colors.inkTertiary,
                                })}
                            >
                                {spec.token} · weight {lucent.weight(spec.baseWeight)} (base{" "}
                                {spec.baseWeight})
                            </Text>
                            <Text
                                testID={`type-sample-${spec.token}`}
                                style={lucent.textStyle(spec.token, {
                                    color: lucent.theme().colors.ink,
                                })}
                            >
                                {spec.sample}
                            </Text>
                        </View>
                    ))}
                </Card>
            </DemoSection>
        </DemoPageContainer>
    );
}
