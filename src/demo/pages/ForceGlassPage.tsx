// 受力与玻璃实验页，用于对比玻璃层级、按压倾斜、拖动拉伸与昼夜弹簧手感。
import { signal, Text, View } from "nsh";
import {
    Badge,
    Button,
    Card,
    ForceDensityMark,
    GlassSurface,
    hexAlpha,
    LUCENT_COLORS_DARK,
    LUCENT_COLORS_LIGHT,
    LucentProvider,
    SegmentedControl,
    Slider,
    Switch,
    useDragStretch,
    useForcePress,
    useLucent,
} from "../../lucent";
import { DemoPageContainer, DemoRow, DemoSection } from "./Section";

const STRIPES = Array.from({ length: 14 }, (_, i) => i);

/** 渲染可拖动的拉伸演示方块，跟随指针移动并沿速度方向拉长。 */
function DragStretchBox() {
    const lucent = useLucent();
    const drag = useDragStretch({ axis: "both" });
    const pos = signal({ x: 24, y: 24 });
    const dragging = signal(false);

    return (
        <View
            style={{
                height: 150,
                borderRadius: lucent.theme().radii.lg,
                borderWidth: 1,
                borderColor: lucent.theme().colors.line,
                backgroundColor: lucent.theme().colors.surfaceSubtle,
                position: "relative",
                overflow: "hidden",
            }}
            onMouseMove={(e) => {
                if (!dragging()) return;
                const nx = Math.max(8, Math.min(280, e.position.x - 56));
                const ny = Math.max(8, Math.min(90, e.position.y - 26));
                drag.updatePosition(nx, ny, Date.now());
                pos.set({ x: nx, y: ny });
            }}
            onMouseUp={() => {
                if (!dragging()) return;
                dragging.set(false);
                drag.release();
            }}
            onMouseLeave={() => {
                if (!dragging()) return;
                dragging.set(false);
                drag.release();
            }}
        >
            <View
                testID="force-drag-box"
                onPressDown={() => {
                    dragging.set(true);
                    drag.updatePosition(pos().x, pos().y, Date.now());
                }}
                onPressUp={() => {
                    dragging.set(false);
                    drag.release();
                }}
                style={[
                    {
                        position: "absolute",
                        left: pos().x,
                        top: pos().y,
                        width: 112,
                        height: 52,
                        borderRadius: lucent.theme().radii.lg,
                        backgroundColor: lucent.theme().colors.raised,
                        borderWidth: 1,
                        borderColor: lucent.theme().colors.lineStrong,
                        boxShadow: lucent.theme().elevation.shadowMd,
                        justifyContent: "center",
                        alignItems: "center",
                    },
                    drag.style(),
                ]}
            >
                <Text style={lucent.textStyle("ui", { color: lucent.theme().colors.ink })}>
                    拖我 Drag
                </Text>
            </View>
        </View>
    );
}

/** 渲染昼夜手感对比样本卡片，通过嵌套主题上下文隔离物理参数。 */
function FeelSampleBox(props: { modeLabel: string; modeNote: string; testID: string }) {
    const lucent = useLucent();
    const press = useForcePress({ kind: "card", tilt: true });

    return (
        <View
            testID={props.testID}
            {...press.handlers}
            style={[
                {
                    position: "relative",
                    flex: 1,
                    minWidth: 260,
                    height: 150,
                    padding: lucent.theme().spacing[4],
                    borderRadius: lucent.theme().radii.lg,
                    backgroundColor: lucent.theme().colors.surface,
                    borderWidth: 1,
                    borderColor: lucent.theme().colors.lineStrong,
                    justifyContent: "space-between",
                    boxShadow: press.shadowTightened()
                        ? lucent.theme().elevation.shadowXs
                        : lucent.theme().elevation.shadowSm,
                },
                press.style(),
            ]}
        >
            <ForceDensityMark style={press.markStyle()} borderRadius={lucent.theme().radii.lg} />
            <View style={{ gap: 4 }}>
                <Text style={lucent.textStyle("title3", { color: lucent.theme().colors.ink })}>
                    {props.modeLabel}
                </Text>
                <Text
                    style={lucent.textStyle("caption", {
                        color: lucent.theme().colors.inkSecondary,
                    })}
                >
                    {props.modeNote}
                </Text>
            </View>
            <DemoRow gap={6}>
                <Badge tone="accent" variant="soft">
                    force {lucent.theme().themeForce}
                </Badge>
                <Badge tone="neutral" variant="soft">
                    damping {lucent.theme().springDampingRatio}
                </Badge>
            </DemoRow>
        </View>
    );
}

/** 渲染受力与玻璃实验页，对比玻璃层级、按压倾斜、拉伸与昼夜手感。 */
export function ForceGlassPage() {
    const lucent = useLucent();
    const cardPresses = signal(0);
    const sw = signal(true);
    const sliderVal = signal(55);
    const seg = signal("b");
    const glassFadePct = signal(100);

    const c = () => lucent.theme().colors;
    const glassFade = () => glassFadePct() / 100;

    return (
        <DemoPageContainer
            testID="page-force-glass"
            title="受力与玻璃 Force & Glass"
            description="在对称高对比色块背景上并排对比 glass 与 glass-strong 玻璃层级，体验按压倾斜、900ms 压痕、拖动拉伸以及昼夜弹性差异。"
        >
            <DemoSection
                title="玻璃材质对比 GlassSurface"
                description={`当前状态：${lucent.reducedTransparency() ? "减少透明度已开启（退回 glass-fallback 不透明实底）" : "已启用原生 backdropFilter + WGSL 物理像素抖动底色膜与联动淡入"}`}
            >
                <DemoRow gap={lucent.theme().spacing[4]} align="center">
                    <View style={{ width: 220 }}>
                        <Slider
                            testID="glass-fade-slider"
                            value={glassFadePct()}
                            min={0}
                            max={100}
                            step={5}
                            showValue
                            formatValue={(v) => `显隐 ${Math.round(v)}%`}
                            onChange={(v) => glassFadePct.set(v)}
                        />
                    </View>
                    <DemoRow gap={6}>
                        <Button
                            testID="glass-fade-100"
                            size="sm"
                            variant={glassFadePct() === 100 ? "primary" : "secondary"}
                            onPress={() => glassFadePct.set(100)}
                        >
                            100% 静止
                        </Button>
                        <Button
                            testID="glass-fade-45"
                            size="sm"
                            variant={glassFadePct() === 45 ? "primary" : "secondary"}
                            onPress={() => glassFadePct.set(45)}
                        >
                            45% 半淡入
                        </Button>
                    </DemoRow>
                </DemoRow>

                <View
                    style={{
                        position: "relative",
                        borderRadius: lucent.theme().radii.xl,
                        overflow: "hidden",
                        padding: lucent.theme().spacing[6],
                        backgroundImage: `linear-gradient(90deg, ${c().glow} 0%, ${c().accent} 25%, ${c().sky} 50%, ${c().accent} 75%, ${c().glow} 100%)`,
                        minHeight: 260,
                        justifyContent: "center",
                    }}
                >
                    {/* 左右对称的高对比条纹背景，确保两侧玻璃背后的亮度轮廓一致便于肉眼对比 */}
                    <View
                        style={{
                            position: "absolute",
                            left: 0,
                            right: 0,
                            top: 86,
                            height: 92,
                            flexDirection: "row",
                            opacity: 0.78,
                            pointerEvents: "none",
                        }}
                    >
                        {STRIPES.map((idx) => (
                            <View
                                style={{
                                    flex: 1,
                                    backgroundColor: idx % 2 === 0 ? c().danger : c().canvas,
                                }}
                            />
                        ))}
                    </View>

                    <DemoRow gap={lucent.theme().spacing[5]} align="stretch">
                        <View style={{ flex: 1, minWidth: 240 }}>
                            <GlassSurface
                                testID="glass-surface-default"
                                fade={glassFade()}
                                variant="glass"
                                elevation="md"
                                radius="lg"
                                transmit
                                style={{
                                    flex: 1,
                                    padding: lucent.theme().spacing[5],
                                }}
                            >
                                <View style={{ gap: 8, opacity: glassFade() }}>
                                    <DemoRow gap={8} align="center">
                                        <Text
                                            style={lucent.textStyle("title3", { color: c().ink })}
                                        >
                                            glass
                                        </Text>
                                        <Badge tone="neutral" variant="soft">
                                            {`${Math.round(hexAlpha(c().glass) * 100)}% · blur 20px`}
                                        </Badge>
                                    </DemoRow>
                                    <Text
                                        style={lucent.textStyle("body", {
                                            color: c().inkSecondary,
                                        })}
                                    >
                                        适合浮动卡片、工具条等轻量半透明表面，兼顾背景通透感与夜间指针柔光。
                                    </Text>
                                </View>
                            </GlassSurface>
                        </View>

                        <View style={{ flex: 1, minWidth: 240 }}>
                            <GlassSurface
                                testID="glass-surface-strong"
                                fade={glassFade()}
                                variant="glass-strong"
                                elevation="lg"
                                radius="lg"
                                transmit
                                style={{
                                    flex: 1,
                                    padding: lucent.theme().spacing[5],
                                }}
                            >
                                <View style={{ gap: 8, opacity: glassFade() }}>
                                    <DemoRow gap={8} align="center">
                                        <Text
                                            style={lucent.textStyle("title3", { color: c().ink })}
                                        >
                                            glass-strong
                                        </Text>
                                        <Badge tone="accent" variant="soft">
                                            {`${Math.round(hexAlpha(c().glassStrong) * 100)}% · blur 32px`}
                                        </Badge>
                                    </DemoRow>
                                    <Text
                                        style={lucent.textStyle("body", {
                                            color: c().inkSecondary,
                                        })}
                                    >
                                        用于弹窗、菜单、抽屉等阅读密集型浮层，WGSL
                                        物理像素抖动打散暗色环带，联动淡入不穿帮。
                                    </Text>
                                </View>
                            </GlassSurface>
                        </View>
                    </DemoRow>
                </View>
            </DemoSection>

            <DemoSection
                title="大面积受力卡片 Interactive Card"
                description="按住卡片四个角落或中心：按压点作为 transformOrigin 缩陷（0.988），产生 1.5° 3D 倾斜和 900ms 褪去压痕。"
            >
                <Card
                    testID="force-large-card"
                    variant="surface"
                    interactive
                    radius="xl"
                    padding={24}
                    onPress={() => cardPresses.update((n) => n + 1)}
                    style={{
                        minHeight: 150,
                        justifyContent: "space-between",
                    }}
                >
                    <View style={{ gap: 6 }}>
                        <Text style={lucent.textStyle("title2", { color: c().ink })}>
                            按住不同边缘试试 Press anywhere
                        </Text>
                        <Text style={lucent.textStyle("body", { color: c().inkSecondary })}>
                            白天力道
                            1.0，夜晚莫兰迪力道减半（0.5）；开启「减少动态」后取消缩放与倾斜，仅保留柔和色彩反馈。
                        </Text>
                    </View>
                    <Text
                        testID="force-card-count"
                        style={lucent.textStyle("ui", { color: c().accentText })}
                    >
                        已触发按压：{cardPresses()} 次
                    </Text>
                </Card>
            </DemoSection>

            <DemoSection
                title="拖动拉伸 Drag Stretch"
                description="拖动滑块、开关、分段控制器或下方方块，轮廓顺着速度方向拉长最高 6%。"
            >
                <DragStretchBox />
                <DemoRow gap={lucent.theme().spacing[6]}>
                    <Switch checked={sw()} onChange={(v) => sw.set(v)} label="拖动开关" />
                    <View style={{ width: 220 }}>
                        <Slider
                            value={sliderVal()}
                            min={0}
                            max={100}
                            showValue
                            formatValue={(v) => `${Math.round(v)}%`}
                            onChange={(v) => sliderVal.set(v)}
                        />
                    </View>
                    <SegmentedControl
                        value={seg()}
                        onChange={(v) => seg.set(v)}
                        items={[
                            { value: "a", label: "柔和" },
                            { value: "b", label: "弹性" },
                            { value: "c", label: "沉静" },
                        ]}
                    />
                </DemoRow>
            </DemoSection>

            <DemoSection
                title="昼夜性格并排对比 Day vs Night Physics"
                description="左侧独立采用白天松烟浅色参数（活泼回弹），右侧独立采用夜晚莫兰迪参数（沉静收敛）。"
            >
                <View
                    style={{
                        flexDirection: "row",
                        flexWrap: "wrap",
                        gap: lucent.theme().spacing[4],
                    }}
                >
                    <LucentProvider initialMode="light" syncSystemTheme={false}>
                        <View
                            style={{
                                flex: 1,
                                minWidth: 280,
                                padding: 16,
                                borderRadius: lucent.theme().radii.xl,
                                backgroundColor: LUCENT_COLORS_LIGHT.canvas,
                            }}
                        >
                            <FeelSampleBox
                                testID="feel-day-card"
                                modeLabel="白天 Day · 松烟浅色"
                                modeNote="spring(420, 25.4) · 多弹一下，力道十足"
                            />
                        </View>
                    </LucentProvider>

                    <LucentProvider initialMode="dark" syncSystemTheme={false}>
                        <View
                            style={{
                                flex: 1,
                                minWidth: 280,
                                padding: 16,
                                borderRadius: lucent.theme().radii.xl,
                                backgroundColor: LUCENT_COLORS_DARK.canvas,
                            }}
                        >
                            <FeelSampleBox
                                testID="feel-night-card"
                                modeLabel="夜晚 Night · 莫兰迪"
                                modeNote="spring(420, 36.9) · 沉静克制，力道减半"
                            />
                        </View>
                    </LucentProvider>
                </View>
            </DemoSection>
        </DemoPageContainer>
    );
}
