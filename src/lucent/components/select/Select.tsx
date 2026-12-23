import { computed, Scroll, signal, split, Text, View, type JSX } from "nsh";
import { Input } from "nsh/base";
import { ChevronDown, X } from "lucide";
import { AnchoredOverlay, GlassSurface, hoverStateTransition, transparentOf } from "../../force";
import { Icon } from "../../icons";
import { FieldFrame } from "../../internal/FieldFrame";
import { LUCENT_RADII, LUCENT_SIZES, LUCENT_SPACING } from "../../theme";
import { createLucentScrollbarTheme } from "../Scrollbar";
import { SelectController } from "./SelectController";
import { type SelectProps } from "./selectTypes";

export function Select(props: SelectProps): JSX.Element {
    const ctrl = new SelectController(props);
    const [frameProps] = split(props, [
        "label",
        "description",
        "error",
        "disabled",
        "class",
        "style",
        "testID",
    ]);

    return (
        <FieldFrame {...frameProps}>
            <View
                ref={(r) => ctrl.setTriggerRef(r)}
                testID={frameProps.testID ? `${frameProps.testID}-trigger` : undefined}
                role="combobox"
                accessible
                focusable={!frameProps.disabled}
                accessibilityLabel={props.accessibilityLabel ?? frameProps.label ?? "Select"}
                accessibilityState={{
                    expanded: ctrl.isOpen,
                    disabled: frameProps.disabled || undefined,
                }}
                style={[ctrl.triggerBoxStyle, props.triggerStyle]}
                onLayout={(e) => ctrl.syncTriggerWidth(e.bounds.size.width)}
                onFocusIn={() => ctrl.setFocused(true)}
                onFocusOut={() => ctrl.setFocused(false)}
                onMouseEnter={() => ctrl.setHovered(true)}
                onMouseLeave={() => ctrl.setHovered(false)}
                onPress={frameProps.disabled ? undefined : () => ctrl.setOpen(!ctrl.isOpen)}
                onKeyDown={(e) => {
                    if (frameProps.disabled) return;
                    if (e.key === "Enter" || e.key === " " || e.key === "ArrowDown") {
                        ctrl.setOpen(true);
                    }
                }}
            >
                <View style={ctrl.triggerHoverOverlayStyle} />
                <Text
                    style={[
                        ctrl.lucent.textStyle("ui", {
                            color: ctrl.selectedTitle
                                ? ctrl.lucent.theme().colors.ink
                                : ctrl.lucent.theme().colors.inkTertiary,
                            numberOfLines: 1,
                            flex: 1,
                        }),
                        { pointerEvents: "none" },
                    ]}
                >
                    {ctrl.selectedTitle ?? props.placeholder ?? ""}
                </Text>

                <If
                    when={Boolean(
                        props.cleanable && ctrl.selectedValue !== null && !frameProps.disabled,
                    )}
                >
                    <View
                        role="button"
                        accessibilityLabel="Clear selection"
                        onPress={() => ctrl.chooseValue(null)}
                        style={{
                            paddingHorizontal: 2,
                            justifyContent: "center",
                            alignItems: "center",
                        }}
                    >
                        <Icon icon={X} size={12} color={ctrl.lucent.theme().colors.inkTertiary} />
                    </View>
                </If>

                <View style={{ pointerEvents: "none" }}>
                    <Icon
                        icon={ChevronDown}
                        size={ctrl.metrics.iconSize}
                        color={ctrl.lucent.theme().colors.inkTertiary}
                    />
                </View>
            </View>

            <AnchoredOverlay
                open={ctrl.isOpen}
                getAnchorRef={() => ctrl.getTriggerRef()}
                placement="bottom"
                align="start"
                offset={4}
                margin={8}
                closeOnEscape={true}
                closeOnPressOutside={true}
                testID={frameProps.testID ? `${frameProps.testID}-popup` : undefined}
                onAnchorMeasure={(rect) => ctrl.syncTriggerWidth(rect.width)}
                onRequestClose={() => ctrl.setOpen(false)}
            >
                {/* 通过 AnchoredOverlay + 同窗口 GlassSurface 渲染实时 glass-strong 模糊。 */}
                <GlassSurface
                    variant="glass-strong"
                    elevation="md"
                    radius="lg"
                    transmit
                    role="listbox"
                    style={{
                        padding: LUCENT_SPACING[1],
                        minWidth: ctrl.popupMinWidth,
                    }}
                >
                    <If when={Boolean(props.searchable)}>
                        <Input
                            value={ctrl.query}
                            onChange={(e: { value: string }) => {
                                ctrl.query = e.value;
                            }}
                            placeholder={props.searchPlaceholder ?? "Search..."}
                            style={{
                                height: LUCENT_SIZES.controlSm,
                                paddingHorizontal: 8,
                                marginBottom: 4,
                                borderRadius: LUCENT_RADII.sm,
                                backgroundColor: ctrl.lucent.theme().colors.control,
                                borderWidth: 1,
                                borderStyle: "solid",
                                borderColor: ctrl.lucent.theme().colors.lineControl,
                                ...ctrl.lucent.textStyle("ui", {
                                    color: ctrl.lucent.theme().colors.ink,
                                }),
                                placeholderColor: ctrl.lucent.theme().colors.inkTertiary,
                            }}
                        />
                    </If>

                    <If
                        when={ctrl.filteredItems.length > 0}
                        else={
                            <View style={{ paddingVertical: 12, alignItems: "center" }}>
                                <Text
                                    style={ctrl.lucent.textStyle("caption", {
                                        color: ctrl.lucent.theme().colors.inkTertiary,
                                    })}
                                >
                                    No options
                                </Text>
                            </View>
                        }
                    >
                        <Scroll
                            style={{ maxHeight: 260 }}
                            scrollbar={createLucentScrollbarTheme(
                                ctrl.lucent.mode(),
                                ctrl.lucent.theme().reducedMotion,
                            )}
                            contentStyle={{ gap: 0 }}
                        >
                            <Each of={ctrl.filteredItems} key={(it) => it.value}>
                                {(entry, index) => {
                                    const itemHover = signal(false);
                                    const itemPressed = signal(false);
                                    const isChosen = computed(
                                        () => ctrl.selectedValue === entry().value,
                                    );
                                    const showGroupHeader = computed(() => {
                                        const g = entry().group;
                                        if (!g) return false;
                                        const idx = index();
                                        if (idx === 0) return true;
                                        return ctrl.filteredItems[idx - 1]?.group !== g;
                                    });

                                    return (
                                        <>
                                            <If when={showGroupHeader()}>
                                                <View
                                                    style={{
                                                        paddingHorizontal: LUCENT_SPACING[2],
                                                        paddingTop:
                                                            index() === 0
                                                                ? LUCENT_SPACING[1]
                                                                : LUCENT_SPACING[2],
                                                        paddingBottom: LUCENT_SPACING[1],
                                                    }}
                                                >
                                                    <Text
                                                        style={ctrl.lucent.textStyle("label", {
                                                            color: ctrl.lucent.theme().colors
                                                                .inkTertiary,
                                                            numberOfLines: 1,
                                                        })}
                                                    >
                                                        {entry().group}
                                                    </Text>
                                                </View>
                                            </If>
                                            <View
                                                role="option"
                                                accessible
                                                focusable={!entry().disabled}
                                                accessibilityState={{
                                                    selected: isChosen(),
                                                    disabled: entry().disabled || undefined,
                                                }}
                                                onMouseEnter={() => itemHover.set(true)}
                                                onMouseLeave={() => {
                                                    itemHover.set(false);
                                                    itemPressed.set(false);
                                                }}
                                                onPressDown={() => {
                                                    if (!entry().disabled) itemPressed.set(true);
                                                }}
                                                onPressUp={() => itemPressed.set(false)}
                                                onPress={
                                                    entry().disabled
                                                        ? undefined
                                                        : () => {
                                                              ctrl.chooseValue(entry().value);
                                                              ctrl.setOpen(false);
                                                          }
                                                }
                                                style={{
                                                    flexDirection: "row",
                                                    alignItems: "center",
                                                    gap: LUCENT_SPACING[2],
                                                    height: LUCENT_SIZES.controlMd,
                                                    paddingHorizontal: LUCENT_SPACING[2],
                                                    borderRadius: LUCENT_RADII.md,
                                                    backgroundColor:
                                                        itemPressed() && !entry().disabled
                                                            ? ctrl.lucent.theme().colors.fillPressed
                                                            : itemHover() && !entry().disabled
                                                              ? ctrl.lucent.theme().colors.fillHover
                                                              : transparentOf(
                                                                    ctrl.lucent.theme().colors
                                                                        .fillHover,
                                                                ),
                                                    ...hoverStateTransition(
                                                        itemHover() && !entry().disabled,
                                                        itemPressed() && !entry().disabled,
                                                        "background-color",
                                                    ),
                                                }}
                                            >
                                                {/* 左侧预留 16px 固定槽位，未选中项也保持文字左缘对齐。 */}
                                                <View
                                                    style={{
                                                        width: 16,
                                                        height: 16,
                                                        alignItems: "center",
                                                        justifyContent: "center",
                                                        flexShrink: 0,
                                                        pointerEvents: "none",
                                                    }}
                                                >
                                                    <If when={isChosen()}>
                                                        <View
                                                            style={{
                                                                width: 6,
                                                                height: 6,
                                                                borderRadius: LUCENT_RADII.full,
                                                                backgroundColor: entry().disabled
                                                                    ? ctrl.lucent.theme().colors
                                                                          .inkDisabled
                                                                    : ctrl.lucent.theme().colors
                                                                          .ink,
                                                            }}
                                                        />
                                                    </If>
                                                </View>
                                                <Text
                                                    style={[
                                                        ctrl.lucent.textStyle("ui", {
                                                            color: entry().disabled
                                                                ? ctrl.lucent.theme().colors
                                                                      .inkDisabled
                                                                : ctrl.lucent.theme().colors.ink,
                                                            numberOfLines: 1,
                                                            flex: 1,
                                                        }),
                                                        { pointerEvents: "none" },
                                                    ]}
                                                >
                                                    {entry().title}
                                                </Text>
                                            </View>
                                        </>
                                    );
                                }}
                            </Each>
                        </Scroll>
                    </If>
                </GlassSurface>
            </AnchoredOverlay>
        </FieldFrame>
    );
}
