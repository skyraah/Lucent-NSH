// 动作页，集中展示 Button、IconButton、ButtonGroup 和 SplitButton 的变体与交互。
import { signal, Text, View } from "nsh";
import {
    Archive,
    Copy,
    Download,
    FolderOpen,
    Lock,
    Play,
    Plus,
    Search,
    Settings,
    Trash2,
    Upload,
} from "lucide";
import {
    Badge,
    Button,
    ButtonGroup,
    IconButton,
    SplitButton,
    useLucent,
    type ButtonSize,
    type ButtonVariant,
    type GroupVariant,
} from "../../lucent";
import { DemoPageContainer, DemoRow, DemoSection } from "./Section";

const VARIANTS: ButtonVariant[] = ["primary", "secondary", "ghost", "glass", "danger"];

const SIZES: ButtonSize[] = ["sm", "md", "lg"];
const GROUP_VARIANTS: GroupVariant[] = ["primary", "secondary", "danger"];

const SPLIT_ITEMS = [
    { id: "launch", label: "直接启动 Launch", icon: Play, shortcut: "Ctrl Enter" },
    { id: "folder", label: "打开文件夹 Open folder", icon: FolderOpen, shortcut: "Ctrl O" },
    { id: "copy", label: "复制启动命令 Copy cmd", icon: Copy },
    {
        id: "export",
        label: "导出整合包 Export",
        icon: Upload,
        checked: true,
        separatorBefore: true,
    },
    { id: "archive", label: "归档备份 Archive", icon: Archive },
    {
        id: "delete",
        label: "删除实例 Delete",
        icon: Trash2,
        destructive: true,
        separatorBefore: true,
    },
];

/** 渲染动作组件展示页，演示按钮、图标按钮、按钮组与拆分按钮交互。 */
export function ActionsPage() {
    const lucent = useLucent();
    const loading = signal(false);
    const groupPicked = signal("—");
    const splitAction = signal("—");
    const pressCount = signal(0);

    return (
        <DemoPageContainer
            testID="page-actions"
            title="动作 Actions"
            description="五种按钮变体、三种尺寸、加载与停用态，以及共享外轮廓的按钮组和拆分按钮。所有控件都带有按压点缩陷和压痕。"
        >
            <DemoSection
                title="按钮 Button"
                description="5 种变体 × 3 种尺寸（sm 28 / md 32 / lg 40px）。点击任意按钮感受按压回弹。"
            >
                <View style={{ gap: lucent.theme().spacing[4] }}>
                    {SIZES.map((size) => (
                        <View style={{ gap: lucent.theme().spacing[2] }}>
                            <Text
                                style={lucent.textStyle("label", {
                                    color: lucent.theme().colors.inkTertiary,
                                })}
                            >
                                尺寸 · {size}
                            </Text>
                            <DemoRow>
                                {VARIANTS.map((variant) => (
                                    <Button
                                        testID={`btn-${variant}-${size}`}
                                        variant={variant}
                                        size={size}
                                        onPress={() => pressCount.update((n) => n + 1)}
                                    >
                                        {variant} 保存
                                    </Button>
                                ))}
                                <Button
                                    testID={`btn-disabled-${size}`}
                                    variant="secondary"
                                    size={size}
                                    disabled
                                >
                                    disabled 停用
                                </Button>
                            </DemoRow>
                        </View>
                    ))}
                    <Text
                        testID="actions-press-count"
                        style={lucent.textStyle("caption", {
                            color: lucent.theme().colors.inkSecondary,
                        })}
                    >
                        累计点击次数：{pressCount()}
                    </Text>
                </View>
            </DemoSection>

            <DemoSection
                title="加载与图标 Loading & Icons"
                description="加载中的按钮保持原本宽度，显示 Spinner，并阻止重复按下。"
            >
                <DemoRow>
                    <Button
                        testID="btn-loading-primary"
                        variant="primary"
                        icon={Download}
                        loading={loading()}
                        onPress={() => pressCount.update((n) => n + 1)}
                    >
                        安装整合包 Install
                    </Button>
                    <Button
                        testID="btn-loading-secondary"
                        variant="secondary"
                        icon={Upload}
                        loading={loading()}
                        onPress={() => pressCount.update((n) => n + 1)}
                    >
                        上传存档 Upload
                    </Button>
                    <Button
                        testID="btn-toggle-loading"
                        variant="ghost"
                        onPress={() => loading.update((v) => !v)}
                    >
                        {loading() ? "停止加载 Stop" : "开始加载 Start"}
                    </Button>
                </DemoRow>
            </DemoSection>

            <DemoSection
                title="图标按钮 IconButton"
                description="方形 28 / 32 / 40px 按钮，悬停 0.5 秒出现玻璃提示；移到相邻按钮会立即切换提示。"
            >
                <DemoRow gap={lucent.theme().spacing[2]}>
                    <IconButton
                        icon={Search}
                        label="搜索 Search"
                        onPress={() => pressCount.update((n) => n + 1)}
                    />
                    <IconButton
                        icon={Plus}
                        label="新建 New"
                        variant="primary"
                        onPress={() => pressCount.update((n) => n + 1)}
                    />
                    <IconButton
                        icon={Download}
                        label="下载 Download"
                        variant="secondary"
                        onPress={() => pressCount.update((n) => n + 1)}
                    />
                    <IconButton
                        icon={Settings}
                        label="设置 Settings"
                        variant="glass"
                        onPress={() => pressCount.update((n) => n + 1)}
                    />
                    <IconButton
                        icon={Trash2}
                        label="删除 Delete"
                        variant="danger"
                        onPress={() => pressCount.update((n) => n + 1)}
                    />
                    <IconButton icon={Lock} label="停用 Disabled" variant="secondary" disabled />
                </DemoRow>
            </DemoSection>

            <DemoSection
                title="按钮组 ButtonGroup"
                description="外轮廓共用一个圆角，内部用 1px 分隔线切开；按下时只有当前片段缩小，外框保持不动。"
            >
                <View style={{ gap: lucent.theme().spacing[3] }}>
                    {GROUP_VARIANTS.map((variant) => (
                        <DemoRow>
                            <ButtonGroup
                                testID={`btn-group-${variant}`}
                                variant={variant}
                                items={[
                                    {
                                        label: "日 Day",
                                        onPress: () => groupPicked.set(`${variant}: 日`),
                                    },
                                    {
                                        label: "周 Week",
                                        onPress: () => groupPicked.set(`${variant}: 周`),
                                    },
                                    {
                                        label: "月 Month",
                                        onPress: () => groupPicked.set(`${variant}: 月`),
                                    },
                                ]}
                            />
                        </DemoRow>
                    ))}
                    <DemoRow gap={lucent.theme().spacing[2]}>
                        <Text
                            style={lucent.textStyle("caption", {
                                color: lucent.theme().colors.inkSecondary,
                            })}
                        >
                            最近选择：
                        </Text>
                        <Badge testID="group-picked-badge" tone="accent" variant="soft">
                            {groupPicked()}
                        </Badge>
                    </DemoRow>
                </View>
            </DemoSection>

            <DemoSection
                title="拆分按钮 SplitButton"
                description="左侧执行主动作，右侧箭头展开同宽的玻璃菜单（含图标、快捷键、勾选和危险操作）。"
            >
                <DemoRow>
                    {GROUP_VARIANTS.map((variant) => (
                        <SplitButton
                            testID={`split-btn-${variant}`}
                            variant={variant}
                            icon={Play}
                            menuLabel="更多启动选项"
                            items={SPLIT_ITEMS}
                            onPress={() => splitAction.set(`${variant}: 主动作 launch`)}
                            onSelect={(id) => splitAction.set(`${variant}: 菜单 ${id}`)}
                        >
                            {variant === "danger" ? "强制运行" : "启动实例"}
                        </SplitButton>
                    ))}
                </DemoRow>
                <DemoRow gap={lucent.theme().spacing[2]}>
                    <Text
                        style={lucent.textStyle("caption", {
                            color: lucent.theme().colors.inkSecondary,
                        })}
                    >
                        最近操作：
                    </Text>
                    <Badge testID="split-action-badge" tone="neutral" variant="soft">
                        {splitAction()}
                    </Badge>
                </DemoRow>
            </DemoSection>
        </DemoPageContainer>
    );
}
