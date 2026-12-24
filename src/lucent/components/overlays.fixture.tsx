import { mount, signal, Text, View } from "nsh";
import { Bell, Copy, Folder, Settings, Trash2 } from "lucide";
import { LucentProvider, useLucent } from "../theme";
import { IconButton } from "./button";
import {
    Dialog,
    Menu,
    MenuItem,
    MenuLabel,
    MenuSeparator,
    Popover,
    Sheet,
    Submenu,
    toast,
    Toaster,
    Tooltip,
} from "./overlays";

function OverlaysHarness() {
    const lucent = useLucent();
    const dialogOpen = signal(false);
    const dialogLargeOpen = signal(false);
    const sheetRightOpen = signal(false);
    const sheetBottomOpen = signal(false);
    const menuOpen = signal(false);
    const popoverOpen = signal(false);
    const tooltipControlled = signal(false);
    const expandedHint = signal(false);
    const showAlpha = signal(true);
    let betaOpenCount = 0;
    const checkEnabled = signal(true);
    const lastEvent = signal("none");

    return (
        <View
            testID="overlays-root"
            style={{
                flex: 1,
                padding: 16,
                gap: 12,
                backgroundColor: lucent.theme().colors.canvas,
            }}
        >
            <View style={{ flexDirection: "row", gap: 8, flexWrap: "wrap" }}>
                <View
                    role="button"
                    testID="btn-toggle-mode"
                    onPress={() => lucent.toggleMode()}
                    style={{ paddingHorizontal: 10, height: 28, justifyContent: "center" }}
                >
                    <Text>mode:{lucent.mode()}</Text>
                </View>
                <View
                    role="button"
                    testID="btn-toggle-transparency"
                    onPress={() => lucent.setReducedTransparency(!lucent.reducedTransparency())}
                    style={{ paddingHorizontal: 10, height: 28, justifyContent: "center" }}
                >
                    <Text>rt:{String(lucent.reducedTransparency())}</Text>
                </View>
                <View
                    role="button"
                    testID="btn-toggle-motion"
                    onPress={() => lucent.setReducedMotion(!lucent.reducedMotion())}
                    style={{ paddingHorizontal: 10, height: 28, justifyContent: "center" }}
                >
                    <Text>rm:{String(lucent.reducedMotion())}</Text>
                </View>
            </View>

            <Text testID="last-event">event:{lastEvent()}</Text>

            <View style={{ flexDirection: "row", gap: 8 }}>
                <View
                    role="button"
                    testID="btn-open-dialog"
                    onPress={() => dialogOpen.set(true)}
                    style={{ paddingHorizontal: 12, height: 32, justifyContent: "center" }}
                >
                    <Text>Open Dialog</Text>
                </View>
                <View
                    role="button"
                    testID="btn-open-dialog-lg"
                    onPress={() => dialogLargeOpen.set(true)}
                    style={{ paddingHorizontal: 12, height: 32, justifyContent: "center" }}
                >
                    <Text>Open Large Dialog</Text>
                </View>
            </View>

            <View style={{ flexDirection: "row", gap: 8 }}>
                <View
                    role="button"
                    testID="btn-open-sheet-right"
                    onPress={() => sheetRightOpen.set(true)}
                    style={{ paddingHorizontal: 12, height: 32, justifyContent: "center" }}
                >
                    <Text>Open Right Sheet</Text>
                </View>
                <View
                    role="button"
                    testID="btn-open-sheet-bottom"
                    onPress={() => sheetBottomOpen.set(true)}
                    style={{ paddingHorizontal: 12, height: 32, justifyContent: "center" }}
                >
                    <Text>Open Bottom Sheet</Text>
                </View>
            </View>

            <View style={{ flexDirection: "row", gap: 8, alignItems: "center" }}>
                <Menu
                    testID="test-menu"
                    open={menuOpen()}
                    onOpenChange={(e) => menuOpen.set(e.open)}
                    trigger={
                        <View
                            role="button"
                            testID="btn-open-menu"
                            style={{ paddingHorizontal: 12, height: 32, justifyContent: "center" }}
                        >
                            <Text>Open Menu</Text>
                        </View>
                    }
                >
                    <MenuLabel testID="menu-label-actions">Actions</MenuLabel>
                    <MenuItem
                        testID="menu-item-copy"
                        icon={Copy}
                        shortcut="Ctrl+C"
                        onSelect={() => lastEvent.set("copy")}
                    >
                        Duplicate
                    </MenuItem>
                    <MenuItem
                        testID="menu-item-check"
                        checked={checkEnabled()}
                        onSelect={() => {
                            const next = !checkEnabled();
                            checkEnabled.set(next);
                            lastEvent.set(`check:${next}`);
                        }}
                    >
                        Auto Save
                    </MenuItem>
                    <Submenu testID="menu-item-submenu" label="Move to" icon={Folder}>
                        <MenuItem
                            testID="menu-item-archive"
                            onSelect={() => lastEvent.set("archive")}
                        >
                            Archive
                        </MenuItem>
                    </Submenu>
                    <MenuSeparator testID="menu-separator" />
                    <MenuItem
                        testID="menu-item-delete"
                        icon={Trash2}
                        destructive
                        onSelect={() => lastEvent.set("delete")}
                    >
                        Delete
                    </MenuItem>
                    <MenuItem testID="menu-item-disabled" icon={Settings} disabled>
                        Disabled Option
                    </MenuItem>
                </Menu>

                <Popover
                    testID="test-popover"
                    open={popoverOpen()}
                    onOpenChange={(e) => popoverOpen.set(e.open)}
                    trigger={
                        <View
                            role="button"
                            testID="btn-open-popover"
                            style={{ paddingHorizontal: 12, height: 32, justifyContent: "center" }}
                        >
                            <Text>Open Popover</Text>
                        </View>
                    }
                >
                    <View testID="popover-surface" style={{ width: 200, gap: 6 }}>
                        <Text style={lucent.textStyle("ui", { color: lucent.theme().colors.ink })}>
                            Popover Content
                        </Text>
                        <Text
                            style={lucent.textStyle("caption", {
                                color: lucent.theme().colors.inkSecondary,
                            })}
                        >
                            Anchored glass panel
                        </Text>
                    </View>
                </Popover>

                <Tooltip
                    testID="test-tooltip"
                    content="Save document"
                    shortcut="Ctrl+S"
                    open={tooltipControlled()}
                    onOpenChange={(e) => tooltipControlled.set(e.open)}
                >
                    <View
                        role="button"
                        testID="btn-tooltip-trigger"
                        onPress={() => tooltipControlled.set(!tooltipControlled())}
                        style={{ paddingHorizontal: 12, height: 32, justifyContent: "center" }}
                    >
                        <Text>Tooltip Target</Text>
                    </View>
                </Tooltip>

                <View
                    testID="btn-slot-tooltip"
                    tooltip={<Tooltip content={undefined}>Slot hint</Tooltip>}
                    style={{ paddingHorizontal: 10, height: 32, justifyContent: "center" }}
                >
                    <Text>Slot</Text>
                </View>

                <If when={showAlpha()}>
                    <Tooltip
                        testID="tip-alpha"
                        wrapperStyle={{ marginLeft: expandedHint() ? 32 : 0 }}
                        content={
                            expandedHint()
                                ? "Warmup Alpha with a longer description"
                                : "Warmup Alpha"
                        }
                        placement="top"
                    >
                        <View
                            testID="btn-tip-alpha"
                            onPress={() => expandedHint.set(!expandedHint())}
                            style={{ paddingHorizontal: 10, height: 32, justifyContent: "center" }}
                        >
                            <Text>Alpha</Text>
                        </View>
                    </Tooltip>
                </If>
                <Tooltip
                    testID="tip-beta"
                    onOpen={() => lastEvent.set("beta-open-" + ++betaOpenCount)}
                    content="Warmup Beta"
                    shortcut="Ctrl B"
                    placement="bottom"
                >
                    <View
                        testID="btn-tip-beta"
                        onPress={() => showAlpha.set(false)}
                        style={{ paddingHorizontal: 10, height: 32, justifyContent: "center" }}
                    >
                        <Text>Beta</Text>
                    </View>
                </Tooltip>

                <IconButton
                    testID="btn-tip-icon"
                    icon={Settings}
                    label="Warmup Gamma"
                    tooltipPlacement="right"
                />
            </View>

            <View style={{ flexDirection: "row", gap: 8, flexWrap: "wrap" }}>
                <View
                    role="button"
                    testID="btn-toast-neutral"
                    onPress={() =>
                        toast({
                            id: "t-neutral",
                            title: "Neutral Notice",
                            description: "Synced with workspace",
                            icon: Bell,
                            duration: Infinity,
                        })
                    }
                    style={{ paddingHorizontal: 10, height: 28, justifyContent: "center" }}
                >
                    <Text>Toast Neutral</Text>
                </View>
                <View
                    role="button"
                    testID="btn-toast-success"
                    onPress={() =>
                        toast.success("Build Complete", {
                            id: "t-success",
                            description: "All checks passed",
                            duration: Infinity,
                            action: {
                                label: "Open Log",
                                onPress: () => lastEvent.set("toast-action"),
                            },
                        })
                    }
                    style={{ paddingHorizontal: 10, height: 28, justifyContent: "center" }}
                >
                    <Text>Toast Success</Text>
                </View>
                <View
                    role="button"
                    testID="btn-toast-danger"
                    onPress={() =>
                        toast.danger("Sync Failed", {
                            id: "t-danger",
                            description: "Check connection",
                            duration: Infinity,
                        })
                    }
                    style={{ paddingHorizontal: 10, height: 28, justifyContent: "center" }}
                >
                    <Text>Toast Danger</Text>
                </View>
                <View
                    role="button"
                    testID="btn-toast-stack-4"
                    onPress={() => {
                        toast.info("Stack Item 1", {
                            id: "s1",
                            description: "Oldest notification",
                            duration: Infinity,
                        });
                        toast.success("Stack Item 2", {
                            id: "s2",
                            description: "Third from bottom",
                            duration: Infinity,
                        });
                        toast.warning("Stack Item 3", {
                            id: "s3",
                            description: "Second from bottom",
                            duration: Infinity,
                        });
                        toast.danger("Stack Item 4", {
                            id: "s4",
                            description: "Newest notification",
                            duration: Infinity,
                        });
                    }}
                    style={{ paddingHorizontal: 10, height: 28, justifyContent: "center" }}
                >
                    <Text>Toast Stack 4</Text>
                </View>
                <View
                    role="button"
                    testID="btn-toast-dismiss-all"
                    onPress={() => toast.dismissAll()}
                    style={{ paddingHorizontal: 10, height: 28, justifyContent: "center" }}
                >
                    <Text>Dismiss All</Text>
                </View>
            </View>

            <Dialog
                testID="test-dialog"
                backdropTestID="test-dialog-backdrop"
                open={dialogOpen()}
                onOpenChange={(e) => dialogOpen.set(e.open)}
                title="Confirm Launch"
                description="Start instance with current profile settings."
                showCloseButton
                footer={
                    <View
                        role="button"
                        testID="btn-dialog-confirm"
                        onPress={() => {
                            lastEvent.set("dialog-confirm");
                            dialogOpen.set(false);
                        }}
                        style={{ paddingHorizontal: 12, height: 32, justifyContent: "center" }}
                    >
                        <Text>Launch</Text>
                    </View>
                }
            >
                <Text testID="dialog-body">Dialog Body Content</Text>
            </Dialog>

            <Dialog
                testID="test-dialog-lg"
                open={dialogLargeOpen()}
                onOpenChange={(e) => dialogLargeOpen.set(e.open)}
                size="lg"
                title="Wide Dialog"
            >
                <Text>Wide Content</Text>
            </Dialog>

            <Sheet
                testID="test-sheet-right"
                side="right"
                open={sheetRightOpen()}
                onOpenChange={(e) => sheetRightOpen.set(e.open)}
                title="Inspector"
                description="Instance configuration"
                showCloseButton
                footer={
                    <View
                        role="button"
                        testID="btn-sheet-done"
                        onPress={() => sheetRightOpen.set(false)}
                        style={{ paddingHorizontal: 12, height: 32, justifyContent: "center" }}
                    >
                        <Text>Done</Text>
                    </View>
                }
            >
                <Text testID="sheet-right-body">Right Sheet Body</Text>
            </Sheet>

            <Sheet
                testID="test-sheet-bottom"
                side="bottom"
                grabber
                open={sheetBottomOpen()}
                onOpenChange={(e) => sheetBottomOpen.set(e.open)}
                title="Quick Actions"
                showCloseButton
            >
                <Text testID="sheet-bottom-body">Bottom Sheet Body</Text>
            </Sheet>

            <Toaster testID="test-toaster" placement="bottomRight" />
        </View>
    );
}

export function OverlaysFixture() {
    return (
        <LucentProvider initialMode="light">
            <OverlaysHarness />
        </LucentProvider>
    );
}

mount(OverlaysFixture);
