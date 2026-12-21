/** Lucent 下拉选择器：基于同窗口 AnchoredOverlay 与 GlassSurface 渲染实时模糊的 glass-strong 弹层。 */

import {
    computed,
    Scroll,
    signal,
    Text,
    View,
    type JSX,
    type StyleProp,
    type ViewRef,
    type ViewStyle,
} from "nsh";
import { Input } from "nsh/base";
import { ChevronDown, X } from "lucide";
import { AnchoredOverlay, GlassSurface, hoverStateTransition, transparentOf } from "../force";
import { Icon } from "../icons";
import {
    controlFieldBoxStyle,
    FieldFrame,
    getControlFieldHeight,
    type ControlFieldSize,
} from "../internal/FieldFrame";
import { useControllable } from "../internal/useControllable";
import { LUCENT_RADII, LUCENT_SIZES, LUCENT_SPACING, useLucent } from "../theme";
import { createLucentScrollbarTheme } from "./Scrollbar";

export type SelectSize = ControlFieldSize;

export interface SelectOption {
    value: string;
    label?: string;
    /** `label` 别名，兼容常用选项数据结构。 */
    title?: string;
    disabled?: boolean;
    group?: string;
}

export interface SelectProps {
    items: readonly SelectOption[];
    value?: string | null;
    defaultValue?: string | null;
    onChange?: (value: string | null) => void;
    open?: boolean;
    onOpenChange?: (open: boolean) => void;
    placeholder?: string;
    label?: string;
    description?: string;
    /** 设为 `true` 仅标红边框与光晕，传字符串时在下方替换说明文字。 */
    error?: string | boolean;
    /** 触发器高度预设：`sm`（28px）、`md`（32px，默认）、`lg`（40px）。 */
    size?: SelectSize;
    /** 在下拉面板顶部启用过滤搜索框。 */
    searchable?: boolean;
    searchPlaceholder?: string;
    /** 已选状态下显示清空按钮。 */
    cleanable?: boolean;
    disabled?: boolean;
    class?: string;
    style?: StyleProp<ViewStyle>;
    triggerStyle?: StyleProp<ViewStyle>;
    testID?: string;
    accessibilityLabel?: string;
}

interface NormalizedOption {
    value: string;
    title: string;
    disabled: boolean;
    group?: string;
}

/**
 * 根据尺寸档位计算选择器触发器的高度、圆角与图标尺寸指标。
 *
 * 全尺寸统一采用 md（8px）圆角、10px 水平内边距与 14px 静态下拉箭头。
 *
 * @param size - 触发器尺寸档位（`sm`、`md` 或 `lg`）。
 */
function getSizeMetrics(size: SelectSize) {
    return {
        height: getControlFieldHeight(size),
        radius: LUCENT_RADII.md,
        paddingHorizontal: 10,
        iconSize: LUCENT_SIZES.iconSm,
    };
}

/**
 * 带毛玻璃下拉面板的 Lucent 选择器，支持搜索过滤与分组。
 *
 * 触发器样式与输入框一致，下拉面板采用同窗口 `glass-strong` 玻璃材质
 * （`lg` 圆角、4px 内边距、同心 `md` 选项圆角与左侧 6px 圆形选中点）。
 */
export function Select(props: SelectProps): JSX.Element {
    const lucent = useLucent();
    const valueState = useControllable<string | null>({
        value: () => props.value,
        defaultValue: props.defaultValue ?? null,
    });
    const openState = useControllable<boolean>({
        value: () => props.open,
        defaultValue: false,
    });
    const triggerHovered = signal(false);
    const triggerFocused = signal(false);
    const query = signal("");
    const triggerWidth = signal(180);
    let triggerRef: ViewRef | undefined;

    const selectedValue = valueState.value;
    const isOpen = openState.value;

    const setOpen = (next: boolean) => {
        if (props.disabled && next) return;
        if (!next) query.set("");
        openState.setValue(next);
        props.onOpenChange?.(next);
    };

    const chooseValue = (next: string | null) => {
        valueState.setValue(next);
        props.onChange?.(next);
    };

    const hasError = computed(() => Boolean(props.error));
    const metrics = computed(() => getSizeMetrics(props.size ?? "md"));

    const normalizedItems = computed<NormalizedOption[]>(() =>
        props.items.map((opt) => ({
            value: opt.value,
            title: opt.label ?? opt.title ?? opt.value,
            disabled: Boolean(opt.disabled),
            group: opt.group,
        })),
    );

    const filteredItems = computed<NormalizedOption[]>(() => {
        const q = query().trim().toLowerCase();
        if (!props.searchable || q.length === 0) return normalizedItems();
        return normalizedItems().filter(
            (it) => it.title.toLowerCase().includes(q) || it.value.toLowerCase().includes(q),
        );
    });

    const selectedTitle = computed<string | null>(() => {
        const val = selectedValue();
        if (val === null) return null;
        const match = normalizedItems().find((it) => it.value === val);
        return match ? match.title : null;
    });

    const triggerBoxStyle = computed<ViewStyle>(() => {
        const m = metrics();
        return {
            position: "relative",
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            height: m.height,
            paddingHorizontal: m.paddingHorizontal,
            ...controlFieldBoxStyle(lucent.theme(), {
                lit: (isOpen() || triggerFocused()) && !props.disabled,
                error: hasError(),
                disabled: Boolean(props.disabled),
                radius: m.radius,
            }),
        };
    });

    const triggerHoverOverlayStyle = computed<ViewStyle>(() => {
        const t = lucent.theme();
        const over = triggerHovered() && !props.disabled;
        return {
            position: "absolute",
            top: 0,
            right: 0,
            bottom: 0,
            left: 0,
            borderRadius: metrics().radius - 1,
            backgroundColor: over ? t.colors.fillHover : transparentOf(t.colors.fillHover),
            pointerEvents: "none",
            ...hoverStateTransition(over, false, "background-color"),
        };
    });

    return (
        <FieldFrame
            label={props.label}
            description={props.description}
            error={props.error}
            disabled={props.disabled}
            class={props.class}
            style={props.style}
            testID={props.testID}
        >
            <View
                ref={(r) => {
                    triggerRef = r;
                }}
                testID={props.testID ? `${props.testID}-trigger` : undefined}
                role="combobox"
                accessible
                focusable={!props.disabled}
                accessibilityLabel={props.accessibilityLabel ?? props.label ?? "Select"}
                accessibilityState={{
                    expanded: isOpen(),
                    disabled: props.disabled || undefined,
                }}
                style={[triggerBoxStyle(), props.triggerStyle]}
                onLayout={(e) => {
                    if (e.bounds.size.width > 0) {
                        triggerWidth.set(e.bounds.size.width);
                    }
                }}
                onFocusIn={() => triggerFocused.set(true)}
                onFocusOut={() => triggerFocused.set(false)}
                onMouseEnter={() => triggerHovered.set(true)}
                onMouseLeave={() => triggerHovered.set(false)}
                onPress={props.disabled ? undefined : () => setOpen(!isOpen())}
                onKeyDown={(e) => {
                    if (props.disabled) return;
                    if (e.key === "Enter" || e.key === " " || e.key === "ArrowDown") {
                        setOpen(true);
                    }
                }}
            >
                <View style={triggerHoverOverlayStyle()} />
                <Text
                    style={[
                        lucent.textStyle("ui", {
                            color: selectedTitle()
                                ? lucent.theme().colors.ink
                                : lucent.theme().colors.inkTertiary,
                            numberOfLines: 1,
                            flex: 1,
                        }),
                        { pointerEvents: "none" },
                    ]}
                >
                    {selectedTitle() ?? props.placeholder ?? ""}
                </Text>

                <If when={Boolean(props.cleanable && selectedValue() !== null && !props.disabled)}>
                    <View
                        role="button"
                        accessibilityLabel="Clear selection"
                        onPress={() => chooseValue(null)}
                        style={{
                            paddingHorizontal: 2,
                            justifyContent: "center",
                            alignItems: "center",
                        }}
                    >
                        <Icon icon={X} size={12} color={lucent.theme().colors.inkTertiary} />
                    </View>
                </If>

                <View style={{ pointerEvents: "none" }}>
                    <Icon
                        icon={ChevronDown}
                        size={metrics().iconSize}
                        color={lucent.theme().colors.inkTertiary}
                    />
                </View>
            </View>

            <AnchoredOverlay
                open={isOpen()}
                getAnchorRef={() => triggerRef}
                placement="bottom"
                align="start"
                offset={4}
                margin={8}
                closeOnEscape={true}
                closeOnPressOutside={true}
                testID={props.testID ? `${props.testID}-popup` : undefined}
                onAnchorMeasure={(rect) => {
                    if (rect.width > 0) triggerWidth.set(rect.width);
                }}
                onRequestClose={() => setOpen(false)}
            >
                <GlassSurface
                    variant="glass-strong"
                    elevation="md"
                    radius="lg"
                    transmit
                    role="listbox"
                    style={{
                        padding: LUCENT_SPACING[1],
                        minWidth: Math.max(triggerWidth(), 140),
                    }}
                >
                    <If when={Boolean(props.searchable)}>
                        <Input
                            value={query()}
                            onChange={(e: { value: string }) => query.set(e.value)}
                            placeholder={props.searchPlaceholder ?? "Search..."}
                            style={{
                                height: LUCENT_SIZES.controlSm,
                                paddingHorizontal: 8,
                                marginBottom: 4,
                                borderRadius: LUCENT_RADII.sm,
                                backgroundColor: lucent.theme().colors.control,
                                borderWidth: 1,
                                borderStyle: "solid",
                                borderColor: lucent.theme().colors.lineControl,
                                ...lucent.textStyle("ui", { color: lucent.theme().colors.ink }),
                                placeholderColor: lucent.theme().colors.inkTertiary,
                            }}
                        />
                    </If>

                    <If
                        when={filteredItems().length > 0}
                        else={
                            <View style={{ paddingVertical: 12, alignItems: "center" }}>
                                <Text
                                    style={lucent.textStyle("caption", {
                                        color: lucent.theme().colors.inkTertiary,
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
                                lucent.mode(),
                                lucent.theme().reducedMotion,
                            )}
                            contentStyle={{ gap: 0 }}
                        >
                            <Each of={filteredItems()} key={(it) => it.value}>
                                {(entry, index) => {
                                    const itemHover = signal(false);
                                    const itemPressed = signal(false);
                                    const isChosen = computed(
                                        () => selectedValue() === entry().value,
                                    );
                                    const showGroupHeader = computed(() => {
                                        const g = entry().group;
                                        if (!g) return false;
                                        const idx = index();
                                        if (idx === 0) return true;
                                        return filteredItems()[idx - 1]?.group !== g;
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
                                                        style={lucent.textStyle("label", {
                                                            color: lucent.theme().colors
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
                                                              chooseValue(entry().value);
                                                              setOpen(false);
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
                                                            ? lucent.theme().colors.fillPressed
                                                            : itemHover() && !entry().disabled
                                                              ? lucent.theme().colors.fillHover
                                                              : transparentOf(
                                                                    lucent.theme().colors.fillHover,
                                                                ),
                                                    ...hoverStateTransition(
                                                        itemHover() && !entry().disabled,
                                                        itemPressed() && !entry().disabled,
                                                        "background-color",
                                                    ),
                                                }}
                                            >
                                                {/* 左侧共享 16px 槽位：选中项显示 6px 圆形 ink 点。 */}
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
                                                                    ? lucent.theme().colors
                                                                          .inkDisabled
                                                                    : lucent.theme().colors.ink,
                                                            }}
                                                        />
                                                    </If>
                                                </View>
                                                <Text
                                                    style={[
                                                        lucent.textStyle("ui", {
                                                            color: entry().disabled
                                                                ? lucent.theme().colors.inkDisabled
                                                                : lucent.theme().colors.ink,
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
