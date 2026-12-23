import { mount, shadersAvailable, signal, Text, View } from "nsh";
import { Check, Circle, Hexagon, Search, SlidersHorizontal, Square, Triangle } from "lucide";
import { ForceDensityMark, GlassSurface, useDragStretch, useForcePress } from "../force";
import { Icon, type LucideIconNode } from "../icons";
import { LUCENT_FONT_FAMILIES, LucentProvider, useLucent } from "./index";

// 自定义测试图标，包含 ellipse、polyline、polygon、line、rect、circle 与 path，
// 用于在无头 Canvas 渲染中覆盖 Icon.tsx 支持的全部 SVG 图元。
const ALL_PRIMITIVES_ICON: LucideIconNode = [
    ["path", { d: "M4 12h16" }],
    ["circle", { cx: "12", cy: "12", r: "8" }],
    ["ellipse", { cx: "12", cy: "12", rx: "10", ry: "5" }],
    ["rect", { x: "3", y: "3", width: "18", height: "18", rx: "2" }],
    ["line", { x1: "4", y1: "4", x2: "20", y2: "20" }],
    ["polyline", { points: "4 18 10 12 14 16 20 8" }],
    ["polygon", { points: "12 2 15 9 22 9 16 14 18 21 12 17 6 21 8 14 2 9 9 9" }],
];

function FixtureView() {
    const lucent = useLucent();
    const press = useForcePress({ kind: "button" });
    const cardPress = useForcePress({ kind: "card" });
    const drag = useDragStretch({ axis: "x" });
    const pressCount = signal(0);

    return (
        <View
            testID="fixture-root"
            style={{
                flex: 1,
                backgroundColor: lucent.theme().colors.canvas,
                padding: 16,
                gap: 12,
            }}
        >
            <Text
                testID="mode-readout"
                style={lucent.textStyle("ui", { color: lucent.theme().colors.ink })}
            >
                mode:{lucent.mode()}
            </Text>
            <Text
                testID="weight-readout"
                style={lucent.textStyle("ui", { color: lucent.theme().colors.ink })}
            >
                weights:{lucent.weight(400)}/{lucent.weight(500)}/{lucent.weight(600)}
            </Text>
            <Text
                testID="heading-text"
                style={lucent.textStyle("title2", { color: lucent.theme().colors.ink })}
            >
                Lucent Typography Heading
            </Text>
            <Text
                testID="code-text"
                style={lucent.textStyle("code", { color: lucent.theme().colors.accentText })}
            >
                fontSans:{lucent.theme().fontSans}
            </Text>
            <Text testID="font-families-readout" style={lucent.textStyle("caption")}>
                families:{LUCENT_FONT_FAMILIES.geist}|{LUCENT_FONT_FAMILIES.geistMono}|
                {LUCENT_FONT_FAMILIES.lucentGeist}|{LUCENT_FONT_FAMILIES.lucentNotoSymbols}|
                {LUCENT_FONT_FAMILIES.lucentNotoSansSc}|{LUCENT_FONT_FAMILIES.notoSansSc}
            </Text>
            <Text testID="force-readout" style={lucent.textStyle("caption")}>
                force:{lucent.theme().force}|damping:{lucent.theme().springDamping}|shaders:
                {String(shadersAvailable())}
            </Text>
            <Text testID="card-metrics" style={lucent.textStyle("caption")}>
                cardScale:{cardPress.scale().toFixed(4)}|origin:{cardPress.transformOrigin()}|tilt:
                {cardPress.tiltAngles().rotateX.toFixed(2)},
                {cardPress.tiltAngles().rotateY.toFixed(2)}|pressed:
                {String(cardPress.pressed())}
            </Text>
            <Text testID="drag-metrics" style={lucent.textStyle("caption")}>
                drag:{drag.state().scaleX.toFixed(4)},{drag.state().scaleY.toFixed(4)}
            </Text>

            <View style={{ flexDirection: "row", gap: 8, alignItems: "center" }}>
                <Icon testID="icon-search" icon={Search} size="sm" />
                <Icon
                    testID="icon-check"
                    icon={Check}
                    size="md"
                    color={lucent.theme().colors.success}
                />
                <Icon testID="icon-sliders" icon={SlidersHorizontal} size="lg" />
                <Icon testID="icon-circle" icon={Circle} size="md" />
                <Icon testID="icon-square" icon={Square} size="md" />
                <Icon testID="icon-triangle" icon={Triangle} size="md" />
                <Icon testID="icon-hexagon" icon={Hexagon} size="md" />
                <Icon
                    testID="icon-all-primitives"
                    icon={ALL_PRIMITIVES_ICON}
                    size={20}
                    accessibilityLabel="All primitives"
                />
            </View>

            <View style={{ flexDirection: "row", gap: 8 }}>
                <View
                    testID="btn-toggle-mode"
                    role="button"
                    {...press.handlers}
                    onPress={(e) => {
                        press.handlers.onPress(e);
                        pressCount.update((n) => n + 1);
                        lucent.toggleMode();
                    }}
                    style={[
                        {
                            position: "relative",
                            height: lucent.theme().sizes.controlMd,
                            paddingHorizontal: 12,
                            borderRadius: lucent.theme().radii.md,
                            backgroundColor: lucent.theme().colors.accent,
                            justifyContent: "center",
                            alignItems: "center",
                        },
                        press.style(),
                    ]}
                >
                    <ForceDensityMark
                        style={press.markStyle()}
                        borderRadius={lucent.theme().radii.md}
                    />
                    <Text style={lucent.textStyle("ui", { color: lucent.theme().colors.onAccent })}>
                        Toggle ({pressCount()})
                    </Text>
                </View>

                <View
                    testID="btn-toggle-motion"
                    role="button"
                    onPress={() => lucent.setReducedMotion(!lucent.reducedMotion())}
                    style={{
                        height: 32,
                        paddingHorizontal: 12,
                        borderRadius: 8,
                        backgroundColor: lucent.theme().colors.control,
                        justifyContent: "center",
                    }}
                >
                    <Text style={lucent.textStyle("ui", { color: lucent.theme().colors.ink })}>
                        Toggle Motion
                    </Text>
                </View>

                <View
                    testID="btn-toggle-transparency"
                    role="button"
                    onPress={() => lucent.setReducedTransparency(!lucent.reducedTransparency())}
                    style={{
                        height: 32,
                        paddingHorizontal: 12,
                        borderRadius: 8,
                        backgroundColor: lucent.theme().colors.control,
                        justifyContent: "center",
                    }}
                >
                    <Text style={lucent.textStyle("ui", { color: lucent.theme().colors.ink })}>
                        Toggle Transparency
                    </Text>
                </View>

                <View
                    testID="btn-card-press-corner"
                    role="button"
                    onPress={() => cardPress.pressDown({ x: 180, y: 80 })}
                    style={{ height: 32, paddingHorizontal: 10, justifyContent: "center" }}
                >
                    <Text style={lucent.textStyle("ui")}>Press Card</Text>
                </View>

                <View
                    testID="btn-card-press-center"
                    role="button"
                    onPress={() => cardPress.pressDown({ x: 170, y: 150 })}
                    style={{ height: 32, paddingHorizontal: 10, justifyContent: "center" }}
                >
                    <Text style={lucent.textStyle("ui")}>Press Center</Text>
                </View>

                <View
                    testID="btn-card-release"
                    role="button"
                    onPress={() => cardPress.release()}
                    style={{ height: 32, paddingHorizontal: 10, justifyContent: "center" }}
                >
                    <Text style={lucent.textStyle("ui")}>Release Card</Text>
                </View>

                <View
                    testID="btn-drag-fast"
                    role="button"
                    onPress={() => drag.updateVelocity(2800, 0)}
                    style={{ height: 32, paddingHorizontal: 10, justifyContent: "center" }}
                >
                    <Text style={lucent.textStyle("ui")}>Drag Fast</Text>
                </View>

                <View
                    testID="btn-drag-release"
                    role="button"
                    onPress={() => drag.release()}
                    style={{ height: 32, paddingHorizontal: 10, justifyContent: "center" }}
                >
                    <Text style={lucent.textStyle("ui")}>Drag Release</Text>
                </View>
            </View>

            <GlassSurface
                testID="glass-regular"
                variant="glass"
                elevation="md"
                radius="lg"
                style={{ padding: 12 }}
            >
                <Text style={lucent.textStyle("body", { color: lucent.theme().colors.ink })}>
                    Regular Glass
                </Text>
            </GlassSurface>

            <View style={{ flexDirection: "row", gap: 16, alignItems: "flex-start" }}>
                <GlassSurface
                    testID="glass-strong"
                    variant="glass-strong"
                    elevation="lg"
                    radius="xl"
                    transmit
                    style={{ width: 380, height: 340, padding: 16 }}
                >
                    <Text style={lucent.textStyle("body", { color: lucent.theme().colors.ink })}>
                        Strong Glass (380×340, transmit r=160)
                    </Text>
                </GlassSurface>

                <View
                    testID="force-card"
                    {...cardPress.handlers}
                    style={[
                        {
                            position: "relative",
                            width: 340,
                            height: 300,
                            borderRadius: lucent.theme().radii.lg,
                            backgroundColor: lucent.theme().colors.surface,
                            borderWidth: 1,
                            borderColor: lucent.theme().colors.line,
                            padding: 16,
                        },
                        cardPress.style(),
                        drag.style(),
                    ]}
                >
                    <ForceDensityMark
                        testID="force-card-mark"
                        style={cardPress.markStyle()}
                        borderRadius={lucent.theme().radii.lg}
                    />
                    <Text style={lucent.textStyle("ui", { color: lucent.theme().colors.ink })}>
                        Card Surface (340×300, density r=140)
                    </Text>
                </View>
            </View>
        </View>
    );
}

export function FoundationFixtureApp() {
    return (
        <LucentProvider>
            <FixtureView />
        </LucentProvider>
    );
}

mount(FoundationFixtureApp);
