import { mount, signal, Text, View } from "nsh";
import { Download, FolderOpen, Plus, Settings, Sparkles } from "lucide";
import { LucentProvider, useLucent } from "../theme";
import { Button, ButtonGroup, IconButton, SplitButton } from "./actions";
import { Alert, Badge, Card, EmptyState, Kbd, Progress, Separator, Spinner, Tag } from "./display";

function CoreFixtureView() {
    const lucent = useLucent();
    const events = signal<string[]>([]);
    const loading = signal(false);
    const progressValue = signal(45);
    const indeterminate = signal(false);
    const tagSelected = signal(false);
    const tagRemoved = signal(false);
    const alertVisible = signal(true);

    const log = (name: string) => {
        events.update((list) => [...list, name]);
    };

    return (
        <View
            testID="core-root"
            style={{
                flex: 1,
                backgroundColor: lucent.theme().colors.canvas,
                padding: 16,
                gap: 10,
            }}
        >
            <Text testID="events-readout" style={lucent.textStyle("caption")}>
                events:{events().join(",")}
            </Text>
            <Text testID="mode-readout" style={lucent.textStyle("caption")}>
                mode:{lucent.mode()}|motion:{lucent.reducedMotion() ? "reduced" : "full"}|tx:
                {lucent.reducedTransparency() ? "reduced" : "glass"}
            </Text>

            <View style={{ flexDirection: "row", gap: 6 }}>
                <Button testID="ctl-mode" size="sm" onPress={() => lucent.toggleMode()}>
                    Mode
                </Button>
                <Button
                    testID="ctl-motion"
                    size="sm"
                    onPress={() => lucent.setReducedMotion(!lucent.reducedMotion())}
                >
                    Motion
                </Button>
                <Button
                    testID="ctl-tx"
                    size="sm"
                    onPress={() => lucent.setReducedTransparency(!lucent.reducedTransparency())}
                >
                    Tx
                </Button>
                <Button testID="ctl-loading" size="sm" onPress={() => loading.update((v) => !v)}>
                    Toggle Loading
                </Button>
                <Button testID="ctl-progress" size="sm" onPress={() => progressValue.set(80)}>
                    Set 80
                </Button>
                <Button
                    testID="ctl-indet"
                    size="sm"
                    onPress={() => indeterminate.update((v) => !v)}
                >
                    Toggle Indet
                </Button>
            </View>

            <View style={{ flexDirection: "row", gap: 8, alignItems: "center" }}>
                <Button
                    testID="btn-primary"
                    variant="primary"
                    size="md"
                    icon={Plus}
                    loading={loading()}
                    onPress={() => log("primary")}
                >
                    Create
                </Button>
                <Button
                    testID="btn-secondary"
                    variant="secondary"
                    size="sm"
                    onPress={() => log("secondary")}
                >
                    Cancel
                </Button>
                <Button testID="btn-ghost" variant="ghost" size="lg" onPress={() => log("ghost")}>
                    More
                </Button>
                <Button testID="btn-glass" variant="glass" onPress={() => log("glass")}>
                    Glass
                </Button>
                <Button testID="btn-danger" variant="danger" onPress={() => log("danger")}>
                    Delete
                </Button>
                <Button testID="btn-disabled" disabled onPress={() => log("disabled")}>
                    Disabled
                </Button>
                <IconButton
                    testID="icon-btn"
                    icon={Settings}
                    label="Settings"
                    variant="secondary"
                    size="md"
                    onPress={() => log("icon")}
                />
            </View>

            <View style={{ flexDirection: "row", gap: 12, alignItems: "center" }}>
                <ButtonGroup
                    testID="btn-group"
                    variant="secondary"
                    items={[
                        { label: "Day", testID: "grp-day", onPress: () => log("grp-day") },
                        { label: "Week", testID: "grp-week", onPress: () => log("grp-week") },
                        {
                            label: "Month",
                            testID: "grp-month",
                            disabled: true,
                            onPress: () => log("grp-month"),
                        },
                    ]}
                />
                <SplitButton
                    testID="split-btn"
                    variant="primary"
                    icon={Download}
                    menuLabel="More install options"
                    onPress={() => log("split-main")}
                    onSelect={(id) => log(`split:${id}`)}
                    items={[
                        { id: "offline", label: "Offline Install", testID: "split-offline" },
                        {
                            id: "debug",
                            label: "Attach Debugger",
                            shortcut: "Ctrl+D",
                            separatorBefore: true,
                        },
                    ]}
                >
                    Install
                </SplitButton>
            </View>

            <View style={{ flexDirection: "row", gap: 8 }}>
                <Card testID="card-surface" variant="surface" style={{ width: 160 }}>
                    <Text>Surface Card</Text>
                </Card>
                <Card testID="card-subtle" variant="subtle" style={{ width: 160 }}>
                    <Text>Subtle Card</Text>
                </Card>
                <Card
                    testID="card-glass"
                    variant="glass"
                    radius="xl"
                    interactive
                    onPress={() => log("card-glass")}
                    style={{ width: 180 }}
                >
                    <Text>Glass Card</Text>
                </Card>
            </View>

            <View style={{ flexDirection: "row", gap: 6, alignItems: "center", flexWrap: "wrap" }}>
                <Badge testID="badge-dot" variant="dot" tone="success">
                    Ready
                </Badge>
                <Badge testID="badge-soft" variant="soft" tone="glow">
                    Design
                </Badge>
                <Badge testID="badge-sky" variant="soft" tone="sky">
                    Docs
                </Badge>
                <Badge testID="badge-accent" variant="dot" tone="accent">
                    New
                </Badge>
                <Tag
                    testID="tag-toggle"
                    tone="accent"
                    icon={Sparkles}
                    selected={tagSelected()}
                    onSelectedChange={(next) => {
                        tagSelected.set(next);
                        log(`tag:${next}`);
                    }}
                >
                    Fabric
                </Tag>
                <If when={!tagRemoved()}>
                    <Tag
                        testID="tag-removable"
                        tone="info"
                        onRemove={() => {
                            tagRemoved.set(true);
                            log("tag-remove");
                        }}
                    >
                        Modpack
                    </Tag>
                </If>
                <Kbd testID="kbd-shortcut" keys="Ctrl K" />
            </View>

            <View style={{ flexDirection: "row", gap: 12, alignItems: "center" }}>
                <View style={{ width: 220 }}>
                    <Progress
                        testID="progress-bar"
                        value={progressValue()}
                        indeterminate={indeterminate()}
                        label="Downloading"
                    />
                </View>
                <Spinner testID="spinner-sm" size="sm" label="Loading small" />
                <Spinner testID="spinner-md" size="md" />
                <Spinner testID="spinner-lg" size="lg" />
            </View>

            <Separator testID="sep-h" />
            <View style={{ flexDirection: "row", height: 20, gap: 8, alignItems: "center" }}>
                <Text>Left</Text>
                <Separator testID="sep-v" orientation="vertical" strong />
                <Text>Right</Text>
            </View>

            <If when={alertVisible()}>
                <Alert
                    testID="alert-info"
                    tone="warning"
                    title="Java Missing"
                    description="Install Java 25 to continue."
                    onDismiss={() => {
                        alertVisible.set(false);
                        log("alert-dismiss");
                    }}
                    action={
                        <Button size="sm" onPress={() => log("alert-action")}>
                            Install Java
                        </Button>
                    }
                />
            </If>

            <EmptyState
                testID="empty-state"
                icon={FolderOpen}
                title="No Instances"
                description="Create your first instance to get started."
                action={
                    <Button size="sm" variant="primary" onPress={() => log("empty-action")}>
                        New Instance
                    </Button>
                }
            />
        </View>
    );
}

export function CoreFixtureApp() {
    return (
        <LucentProvider>
            <CoreFixtureView />
        </LucentProvider>
    );
}

mount(CoreFixtureApp);
