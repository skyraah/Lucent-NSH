// 输入页，集中展示表单输入、选择、开关、滑块和分段控制组件。
import { signal, Text, View } from "nsh";
import { Grid2x2, List, Lock, Search, Sparkles, Tag, Terminal } from "lucide";
import {
    Checkbox,
    Radio,
    RadioGroup,
    SegmentedControl,
    Select,
    Slider,
    Switch,
    TextField,
    Toggle,
    ToggleGroup,
    useLucent,
    type LucentFocusStyle,
} from "../../lucent";
import { DemoPageContainer, DemoRow, DemoSection } from "./Section";

const LANGUAGES = [
    { value: "zh-CN", label: "简体中文 (Chinese)" },
    { value: "zh-TW", label: "繁體中文 (Traditional)" },
    { value: "en-US", label: "English (US)" },
    { value: "ja-JP", label: "日本語 (Japanese)" },
    { value: "ko-KR", label: "한국어 (Korean)" },
    { value: "de-DE", label: "Deutsch (German)" },
    { value: "fr-FR", label: "Français (French)" },
];

/** 渲染表单输入展示页，演示文本框、选择控件、开关、滑块与下拉框。 */
export function InputsPage() {
    const lucent = useLucent();
    const search = signal("");
    const memoryText = signal("512");
    const agree = signal(true);
    const betas = signal(false);
    const loader = signal("fabric");
    const autoClose = signal(true);
    const compact = signal(false);
    const memoryGb = signal(4);
    const volume = signal(65);
    const viewMode = signal("grid");
    const channel = signal("release");
    const filterTags = signal<string[]>(["mods", "shaders"]);
    const density = signal("md");
    const language = signal("zh-CN");
    const customFocusColor = signal("#3b82f6");

    const memoryError = () => {
        const val = Number(memoryText());
        if (!Number.isFinite(val) || memoryText().trim() === "") {
            return "请输入有效的整数 Enter a whole number";
        }
        if (val < 1024) return "至少 1024 MB · At least 1024 MB";
        return undefined;
    };

    return (
        <DemoPageContainer
            testID="page-inputs"
            title="输入 Inputs"
            description="输入框、复选框、单选组、可拖动开关、滑块、分段控制器、切换按钮组和下拉选择器。"
        >
            <DemoSection
                title="文本框 TextField"
                description="支持 ring（实心双环）、glow（外扩散柔光 + 内发光凹槽）与 custom（自定义色柔光）三种聚焦样式，出错时切换为 danger 配色。"
            >
                <DemoRow align="center" gap={lucent.theme().spacing[4]}>
                    <SegmentedControl
                        testID="inputs-focus-style"
                        size="sm"
                        value={lucent.focusStyle()}
                        onChange={(v) => {
                            const next = v as LucentFocusStyle;
                            lucent.setFocusStyle(next);
                            if (next === "custom" && !lucent.focusColor()) {
                                lucent.setFocusColor(customFocusColor());
                            }
                        }}
                        items={[
                            { value: "ring", label: "Ring 实心环" },
                            { value: "glow", label: "Glow 柔光" },
                            { value: "custom", label: "Custom 自定义色" },
                        ]}
                    />
                    <If when={lucent.focusStyle() === "custom"}>
                        <SegmentedControl
                            size="sm"
                            value={customFocusColor()}
                            onChange={(v) => {
                                customFocusColor.set(v);
                                lucent.setFocusColor(v);
                            }}
                            items={[
                                { value: "#3b82f6", label: "蓝 Blue" },
                                { value: "#a855f7", label: "紫 Purple" },
                                { value: "#f59e0b", label: "琥珀 Amber" },
                            ]}
                        />
                    </If>
                </DemoRow>
                <DemoRow align="flex-start" gap={lucent.theme().spacing[4]}>
                    <View style={{ width: 280 }}>
                        <TextField
                            testID="input-search"
                            label="搜索实例 Search"
                            placeholder="输入名称筛选..."
                            leadingIcon={Search}
                            value={search()}
                            onChange={(v) => search.set(v)}
                            description={search() ? `正在筛选：${search()}` : "支持拼音和关键词"}
                        />
                    </View>
                    <View style={{ width: 280 }}>
                        <TextField
                            testID="input-memory"
                            label="最大内存 Max memory (MB)"
                            value={memoryText()}
                            onChange={(v) => memoryText.set(v)}
                            error={memoryError()}
                            description="推荐 4096 MB 或以上"
                        />
                    </View>
                    <View style={{ width: 260 }}>
                        <TextField
                            label="令牌 Token"
                            placeholder="••••••••"
                            leadingIcon={Lock}
                            masked
                            defaultValue="secret-demo-token"
                            description="密码掩码输入"
                        />
                    </View>
                </DemoRow>
                <DemoRow align="flex-end" gap={lucent.theme().spacing[3]}>
                    <View style={{ width: 180 }}>
                        <TextField size="sm" placeholder="sm 28px" />
                    </View>
                    <View style={{ width: 180 }}>
                        <TextField size="md" placeholder="md 32px" />
                    </View>
                    <View style={{ width: 180 }}>
                        <TextField size="lg" placeholder="lg 40px" />
                    </View>
                    <View style={{ width: 180 }}>
                        <TextField disabled value="停用状态 Disabled" />
                    </View>
                </DemoRow>
            </DemoSection>

            <DemoSection
                title="复选框 Checkbox & 单选组 RadioGroup"
                description="16px 几何轮廓，选中时带 sheen 顶边高光，方向键可切换单选项。"
            >
                <DemoRow align="flex-start" gap={lucent.theme().spacing[8]}>
                    <View style={{ gap: lucent.theme().spacing[3], minWidth: 240 }}>
                        <Checkbox
                            testID="checkbox-agree"
                            checked={agree()}
                            onChange={(v) => agree.set(v)}
                            label="启动后保持日志窗口打开"
                            description="方便排查崩溃或模组冲突"
                        />
                        <Checkbox
                            testID="checkbox-betas"
                            checked={betas()}
                            onChange={(v) => betas.set(v)}
                            label="包含预发布版本 Betas"
                        />
                        <Checkbox indeterminate label="部分选中 Indeterminate" />
                        <Checkbox disabled checked label="不可修改 Disabled" />
                    </View>

                    <RadioGroup
                        testID="radio-loader"
                        label="模组加载器 Loader"
                        value={loader()}
                        onChange={(v) => loader.set(v)}
                    >
                        <Radio value="fabric" label="Fabric" description="轻量、更新迅速" />
                        <Radio value="neoforge" label="NeoForge" description="大型整合包生态" />
                        <Radio value="quilt" label="Quilt" description="兼容大部分 Fabric 模组" />
                    </RadioGroup>
                </DemoRow>
            </DemoSection>

            <DemoSection
                title="开关 Switch & 滑块 Slider"
                description="Switch 支持点击和水平拖动切换（过半翻转，否则弹回）；Slider 拖动时滑块放大 1.2× 并沿速度拉伸。"
            >
                <DemoRow align="flex-start" gap={lucent.theme().spacing[8]}>
                    <View style={{ gap: lucent.theme().spacing[3], minWidth: 260 }}>
                        <Switch
                            testID="switch-autoclose"
                            checked={autoClose()}
                            onChange={(v) => autoClose.set(v)}
                            label={`启动后自动关闭：${autoClose() ? "开" : "关"}`}
                            description="试试直接按住圆点向右或向左拖动"
                        />
                        <Switch
                            testID="switch-compact"
                            size="sm"
                            checked={compact()}
                            onChange={(v) => compact.set(v)}
                            label="紧凑列表视图 Compact"
                        />
                        <Switch disabled checked label="停用开关 Disabled" />
                    </View>

                    <View style={{ gap: lucent.theme().spacing[4], width: 320 }}>
                        <Slider
                            testID="slider-memory"
                            label="JVM 内存分配 Memory"
                            value={memoryGb()}
                            min={1}
                            max={16}
                            step={1}
                            showValue
                            formatValue={(v) => `${v} GB`}
                            onChange={(v) => memoryGb.set(v)}
                        />
                        <Slider
                            testID="slider-volume"
                            label="界面音效 Volume"
                            value={volume()}
                            min={0}
                            max={100}
                            step={5}
                            showValue
                            formatValue={(v) => `${v}%`}
                            onChange={(v) => volume.set(v)}
                        />
                    </View>
                </DemoRow>
            </DemoSection>

            <DemoSection
                title="分段控制器 SegmentedControl"
                description="单块 raised 滑块在选项间连续滑动，点击或横向拖动均可切换。"
            >
                <DemoRow gap={lucent.theme().spacing[6]}>
                    <SegmentedControl
                        testID="segmented-view"
                        value={viewMode()}
                        onChange={(v) => viewMode.set(v)}
                        items={[
                            { value: "list", label: "列表", icon: List },
                            { value: "grid", label: "网格", icon: Grid2x2 },
                        ]}
                    />
                    <SegmentedControl
                        testID="segmented-channel"
                        size="lg"
                        value={channel()}
                        onChange={(v) => channel.set(v)}
                        items={[
                            { value: "release", label: "正式版" },
                            { value: "beta", label: "测试版" },
                            { value: "snapshot", label: "快照" },
                        ]}
                    />
                </DemoRow>
                <Text
                    testID="inputs-segmented-status"
                    style={lucent.textStyle("caption", {
                        color: lucent.theme().colors.inkSecondary,
                    })}
                >
                    当前视图：{viewMode()} · 频道：{channel()}
                </Text>
            </DemoSection>

            <DemoSection
                title="切换组 ToggleGroup & 下拉选择 Select"
                description="选中态通过 1px 外边框 + 1px 内描边形成 2px focus 框，切换时宽度零抖动。"
            >
                <DemoRow align="flex-start" gap={lucent.theme().spacing[8]}>
                    <View style={{ gap: lucent.theme().spacing[3] }}>
                        <Text
                            style={lucent.textStyle("label", {
                                color: lucent.theme().colors.inkTertiary,
                            })}
                        >
                            多选 ToggleGroup ({filterTags().join(", ") || "无"})
                        </Text>
                        <ToggleGroup
                            testID="toggle-group-multi"
                            type="multiple"
                            value={filterTags()}
                            onChange={(next) => filterTags.set(next as string[])}
                        >
                            <Toggle value="mods" icon={Sparkles} label="模组 Mods" />
                            <Toggle value="shaders" icon={Tag} label="光影 Shaders" />
                            <Toggle value="logs" icon={Terminal} label="日志 Logs" />
                        </ToggleGroup>

                        <Text
                            style={lucent.textStyle("label", {
                                color: lucent.theme().colors.inkTertiary,
                            })}
                        >
                            单选密度 ({density()})
                        </Text>
                        <ToggleGroup
                            type="single"
                            value={density()}
                            onChange={(next) => {
                                if (typeof next === "string") density.set(next);
                            }}
                        >
                            <Toggle value="sm" label="紧凑" />
                            <Toggle value="md" label="标准" />
                            <Toggle value="lg" label="宽松" />
                        </ToggleGroup>
                    </View>

                    <View style={{ width: 260, gap: lucent.theme().spacing[3] }}>
                        <Select
                            testID="select-language"
                            label="界面语言 Language"
                            items={LANGUAGES}
                            value={language()}
                            onChange={(val) => language.set(val ?? "zh-CN")}
                            searchable
                            searchPlaceholder="搜索语言..."
                            description="下拉面板使用 glass-strong 材质"
                        />
                        <Select
                            label="出错状态 Error"
                            items={LANGUAGES}
                            placeholder="请选择..."
                            error="必须指定一个默认语言"
                        />
                    </View>
                </DemoRow>
            </DemoSection>
        </DemoPageContainer>
    );
}
