import { mount, Scroll, signal, Text, View, type ScrollRef } from "nsh";
import { Bell, Compass, Folder, Home, Search, Settings, Sliders, Sparkles } from "lucide";
import { LucentProvider, useLucent } from "../theme";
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
} from "./inputs";
import { Disclosure, ScrollArea, Scrollbar, Sidebar, Tabs } from "./navigation";

function InputsNavFixture() {
    const lucent = useLucent();

    const textVal = signal("");
    const textError = signal<string | boolean>(false);
    const checked = signal(false);
    const radioVal = signal("fabric");
    const switchOn = signal(false);
    const sliderVal = signal(40);
    const segVal = signal("day");
    const multiToggle = signal<string[]>(["fabric"]);
    const singleToggle = signal<string | null>("list");
    const selectVal = signal<string | null>("1.21.4");

    const activeTab = signal("overview");
    const sidebarVal = signal("home");
    const sidebarCollapsed = signal(false);
    const disclosureOpen = signal(false);

    let rawScrollRef: ScrollRef | undefined;

    return (
        <View
            testID="inputs-nav-root"
            style={{
                flex: 1,
                flexDirection: "row",
                backgroundColor: lucent.theme().colors.canvas,
            }}
        >
            <Sidebar
                testID="demo-sidebar"
                value={sidebarVal()}
                onChange={(v) => sidebarVal.set(v)}
                collapsed={sidebarCollapsed()}
                onCollapsedChange={(c) => sidebarCollapsed.set(c)}
                collapsible={true}
                sections={[
                    {
                        title: "Workspace",
                        items: [
                            { value: "home", label: "Home", icon: Home, count: 3 },
                            { value: "explore", label: "Explore", icon: Compass },
                            { value: "files", label: "Files", icon: Folder },
                        ],
                    },
                    {
                        title: "System",
                        items: [
                            { value: "settings", label: "Settings", icon: Settings },
                            { value: "locked", label: "Locked", icon: Bell, disabled: true },
                        ],
                    },
                ]}
            />

            <ScrollArea testID="main-scroll" class="flex-1" contentStyle={{ padding: 16, gap: 14 }}>
                <View style={{ flexDirection: "row", gap: 8, alignItems: "center" }}>
                    <View
                        testID="btn-toggle-theme"
                        role="button"
                        onPress={() => lucent.toggleMode()}
                        style={{
                            paddingHorizontal: 10,
                            paddingVertical: 4,
                            backgroundColor: lucent.theme().colors.control,
                            borderRadius: 6,
                        }}
                    >
                        <Text style={lucent.textStyle("ui", { color: lucent.theme().colors.ink })}>
                            mode:{lucent.mode()}
                        </Text>
                    </View>
                    <View
                        testID="btn-toggle-error"
                        role="button"
                        onPress={() => textError.update((e) => (e ? false : "Name is required"))}
                        style={{
                            paddingHorizontal: 10,
                            paddingVertical: 4,
                            backgroundColor: lucent.theme().colors.control,
                            borderRadius: 6,
                        }}
                    >
                        <Text style={lucent.textStyle("ui", { color: lucent.theme().colors.ink })}>
                            toggle-error
                        </Text>
                    </View>
                    <View
                        testID="btn-toggle-transparency"
                        role="button"
                        onPress={() => lucent.setReducedTransparency(!lucent.reducedTransparency())}
                        style={{
                            paddingHorizontal: 10,
                            paddingVertical: 4,
                            backgroundColor: lucent.theme().colors.control,
                            borderRadius: 6,
                        }}
                    >
                        <Text style={lucent.textStyle("ui", { color: lucent.theme().colors.ink })}>
                            rt:{String(lucent.reducedTransparency())}
                        </Text>
                    </View>
                    <Text
                        testID="state-summary"
                        style={lucent.textStyle("caption", {
                            color: lucent.theme().colors.inkSecondary,
                        })}
                    >
                        {`sb:${sidebarVal()}|col:${sidebarCollapsed()}|tab:${activeTab()}|seg:${segVal()}|sw:${switchOn()}|chk:${checked()}|rad:${radioVal()}|sel:${selectVal()}|disc:${disclosureOpen()}`}
                    </Text>
                </View>

                <View style={{ flexDirection: "row", gap: 12 }}>
                    <TextField
                        testID="tf-main"
                        style={{ width: 240 }}
                        label="Instance Name"
                        placeholder="Type name..."
                        description="Used as folder name"
                        error={textError()}
                        leadingIcon={Search}
                        value={textVal()}
                        onChange={(v) => textVal.set(v)}
                    />
                    <TextField
                        testID="tf-sm"
                        size="sm"
                        placeholder="Small"
                        style={{ width: 120 }}
                    />
                    <TextField
                        testID="tf-lg"
                        size="lg"
                        placeholder="Large"
                        style={{ width: 120 }}
                    />
                </View>
                <Text testID="tf-value">{`text:${textVal()}`}</Text>

                <View style={{ flexDirection: "row", gap: 24, alignItems: "flex-start" }}>
                    <View style={{ gap: 8 }}>
                        <Checkbox
                            testID="cb-main"
                            checked={checked()}
                            onChange={(c) => checked.set(c)}
                            label="Auto-update mods"
                            description="Check CurseForge & Modrinth on launch"
                        />
                        <Checkbox
                            testID="cb-disabled"
                            checked={false}
                            disabled={true}
                            label="Locked option"
                        />
                    </View>

                    <RadioGroup
                        testID="rg-loader"
                        label="Mod Loader"
                        value={radioVal()}
                        onChange={(v) => radioVal.set(v)}
                    >
                        <Radio testID="rad-fabric" value="fabric" label="Fabric" />
                        <Radio testID="rad-neoforge" value="neoforge" label="NeoForge" />
                        <Radio testID="rad-forge" value="forge" label="Forge" disabled={true} />
                    </RadioGroup>
                </View>

                <View style={{ flexDirection: "row", gap: 24, alignItems: "center" }}>
                    <Switch
                        testID="sw-main"
                        checked={switchOn()}
                        onChange={(c) => switchOn.set(c)}
                        label="Hardware acceleration"
                    />
                    <View style={{ width: 220 }}>
                        <Slider
                            testID="sl-memory"
                            label="Memory (GB)"
                            min={0}
                            max={100}
                            step={10}
                            value={sliderVal()}
                            onChange={(v) => sliderVal.set(v)}
                            showValue={true}
                        />
                    </View>
                    <Text testID="sl-readout">{`slider:${sliderVal()}`}</Text>
                </View>

                <View
                    style={{
                        flexDirection: "row",
                        gap: 20,
                        alignItems: "center",
                        flexWrap: "wrap",
                    }}
                >
                    <SegmentedControl
                        testID="seg-mode"
                        value={segVal()}
                        onChange={(v) => segVal.set(v)}
                        items={[
                            { value: "day", label: "Day" },
                            { value: "dusk", label: "Dusk" },
                            { value: "night", label: "Night" },
                        ]}
                    />

                    <ToggleGroup
                        testID="tg-multi"
                        type="multiple"
                        value={multiToggle()}
                        onChange={(v) => multiToggle.set(v as string[])}
                        items={[
                            { value: "fabric", label: "Fabric", icon: Sparkles },
                            { value: "neoforge", label: "NeoForge", icon: Sliders },
                        ]}
                    />
                    <Text testID="tg-multi-readout">{`multi:${multiToggle().join(",")}`}</Text>

                    <ToggleGroup
                        testID="tg-single"
                        type="single"
                        value={singleToggle()}
                        onChange={(v) => singleToggle.set(v as string | null)}
                    >
                        <Toggle testID="tg-s-list" value="list" label="List" />
                        <Toggle testID="tg-s-grid" value="grid" label="Grid" />
                    </ToggleGroup>
                    <Text testID="tg-single-readout">{`single:${singleToggle() ?? "none"}`}</Text>
                </View>

                <View style={{ width: 240 }}>
                    <Select
                        testID="sel-version"
                        label="Minecraft Version"
                        value={selectVal()}
                        onChange={(v) => selectVal.set(v)}
                        items={[
                            { value: "1.21.4", label: "1.21.4 (Latest)" },
                            { value: "1.21.1", label: "1.21.1 (LTS)" },
                            { value: "1.20.1", label: "1.20.1 (Legacy)" },
                        ]}
                    />
                </View>

                <Tabs
                    testID="tabs-main"
                    value={activeTab()}
                    onChange={(v) => activeTab.set(v)}
                    items={[
                        { value: "overview", label: "Overview" },
                        { value: "mods", label: "Mods", count: 42 },
                        { value: "logs", label: "Logs" },
                    ]}
                />

                <Disclosure
                    testID="disc-advanced"
                    title="JVM Arguments"
                    description="Custom memory & GC tuning"
                    open={disclosureOpen()}
                    onOpenChange={(o) => disclosureOpen.set(o)}
                >
                    <Text
                        testID="disc-body"
                        style={lucent.textStyle("code", { color: lucent.theme().colors.ink })}
                    >
                        -XX:+UseG1GC -Xmx4G
                    </Text>
                </Disclosure>

                <View
                    style={{
                        position: "relative",
                        height: 90,
                        borderWidth: 1,
                        borderColor: lucent.theme().colors.line,
                        borderRadius: 8,
                    }}
                >
                    <Scroll
                        ref={(r) => {
                            rawScrollRef = r;
                        }}
                        testID="raw-scroll"
                        scrollbar={false}
                        style={{ flex: 1 }}
                        contentStyle={{ padding: 8, gap: 6 }}
                    >
                        <Text
                            style={lucent.textStyle("caption", {
                                color: lucent.theme().colors.ink,
                            })}
                        >
                            Line 1
                        </Text>
                        <Text
                            style={lucent.textStyle("caption", {
                                color: lucent.theme().colors.ink,
                            })}
                        >
                            Line 2
                        </Text>
                        <Text
                            style={lucent.textStyle("caption", {
                                color: lucent.theme().colors.ink,
                            })}
                        >
                            Line 3
                        </Text>
                        <Text
                            style={lucent.textStyle("caption", {
                                color: lucent.theme().colors.ink,
                            })}
                        >
                            Line 4
                        </Text>
                        <Text
                            style={lucent.textStyle("caption", {
                                color: lucent.theme().colors.ink,
                            })}
                        >
                            Line 5
                        </Text>
                        <Text
                            style={lucent.textStyle("caption", {
                                color: lucent.theme().colors.ink,
                            })}
                        >
                            Line 6
                        </Text>
                    </Scroll>
                    <Scrollbar testID="custom-scrollbar" scroll={rawScrollRef} mode="always" />
                </View>
            </ScrollArea>
        </View>
    );
}

mount(() => (
    <LucentProvider initialMode="light">
        <InputsNavFixture />
    </LucentProvider>
));
