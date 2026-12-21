/** Lucent 切换按钮与分组，基于 `nsh/base` 薄封装，支持独立多选或单选与受力压痕。 */

import {
    computed,
    context,
    signal,
    Text,
    View,
    type Accessor,
    type JSX,
    type StyleProp,
    type ViewStyle,
} from "nsh";
import { Toggle as BaseToggle, ToggleGroup as BaseToggleGroup } from "nsh/base";
import {
    bindBaseForcePress,
    ForceDensityMark,
    hoverStateTransition,
    transparentOf,
    useForcePress,
} from "../force";
import { Icon, type LucideIconNode } from "../icons";
import {
    DISABLED_OPACITY,
    focusRingStyle,
    LUCENT_RADII,
    LUCENT_SIZES,
    LUCENT_SPACING,
    useLucent,
} from "../theme";
import { Tooltip } from "./Tooltip";

export type ToggleSize = "sm" | "md" | "lg";

interface ToggleGroupContextValue {
    type: "multiple" | "single";
    /**
     * 判断指定值的按钮在当前组内是否处于选中态。
     *
     * @param value - 切换按钮的值标识
     */
    isPressed: (value: string) => boolean;
    /**
     * 切换指定值按钮的选中状态并通知分组更新值。
     *
     * @param value - 切换按钮的值标识
     */
    toggle: (value: string) => void;
    size: Accessor<ToggleSize>;
    disabled: Accessor<boolean>;
}

const ToggleGroupContext = context<ToggleGroupContextValue | null>(null);

export interface ToggleProps {
    /** 在 `ToggleGroup` 中标识当前按钮的值。 */
    value?: string;
    pressed?: boolean;
    defaultPressed?: boolean;
    onChange?: (pressed: boolean) => void;
    /** 尺寸预设：`sm`（28px）、`md`（32px，默认）、`lg`（40px）。 */
    size?: ToggleSize;
    icon?: LucideIconNode;
    label?: string;
    disabled?: boolean;
    class?: string;
    style?: StyleProp<ViewStyle>;
    testID?: string;
    accessibilityLabel?: string;
    children?: JSX.Element;
}

/**
 * 根据切换按钮尺寸预设返回高度、圆角、水平内边距与图标尺寸。
 *
 * @param size - 切换按钮尺寸预设（`"sm"`、`"md"` 或 `"lg"`）
 */
function getToggleMetrics(size: ToggleSize) {
    if (size === "sm") {
        return {
            height: LUCENT_SIZES.controlSm,
            radius: LUCENT_RADII.sm,
            paddingHorizontal: 10,
            iconSize: LUCENT_SIZES.iconSm,
        };
    }
    if (size === "lg") {
        return {
            height: LUCENT_SIZES.controlLg,
            radius: LUCENT_RADII.md,
            paddingHorizontal: 16,
            iconSize: LUCENT_SIZES.iconMd,
        };
    }
    return {
        height: LUCENT_SIZES.controlMd,
        radius: LUCENT_RADII.md,
        paddingHorizontal: 12,
        iconSize: LUCENT_SIZES.iconMd,
    };
}

/**
 * 渲染支持独立切换或分组联动的 Lucent 切换按钮。
 * 基于 `nsh/base` 的 `Toggle` 薄封装：未选中时外观同次级按钮，选中时切换为
 * `accent-soft`、`accent-text` 与 2px `focus` 边框（1px 外框加 1px 内环，宽度不变）并收起阴影，
 * 同时支持受力缩放与 `density` 压痕。
 */
export function Toggle(props: ToggleProps): JSX.Element {
    const lucent = useLucent();
    const group = ToggleGroupContext();
    const internalPressed = signal(Boolean(props.defaultPressed));
    const hovered = signal(false);

    const resolvedSize = computed<ToggleSize>(() => props.size ?? group?.size() ?? "md");
    const metrics = computed(() => getToggleMetrics(resolvedSize()));
    const isDisabled = computed(() => Boolean(props.disabled) || Boolean(group?.disabled()));

    const isSelected = computed(() => {
        if (props.pressed !== undefined) return props.pressed;
        if (group && props.value !== undefined) return group.isPressed(props.value);
        return internalPressed();
    });

    const isIconOnly = computed(
        () => Boolean(props.icon) && !props.label && props.children === undefined,
    );

    const force = useForcePress({
        kind: resolvedSize() === "lg" ? "largeButton" : "button",
        disabled: isDisabled,
    });
    const pressBind = bindBaseForcePress(force, {
        onHoverChange: (next) => hovered.set(next),
    });

    const handleToggle = (next: boolean) => {
        if (isDisabled()) return;
        if (group && props.value !== undefined) {
            group.toggle(props.value);
        } else if (props.pressed === undefined) {
            internalPressed.set(next);
        }
        props.onChange?.(next);
    };

    const activeHover = computed(() => hovered() && !isDisabled());

    const faceStyle = computed<ViewStyle>(() => {
        const t = lucent.theme();
        const m = metrics();
        const selected = isSelected();
        const isPressedDown = force.pressed();
        const isHover = activeHover();

        const backgroundColor = selected
            ? t.colors.accentSoft
            : isHover || isPressedDown
              ? t.colors.controlHover
              : t.colors.control;

        const borderColor = selected ? t.colors.focus : t.colors.lineStrong;

        // 选中态采用 1px 外框 + 1px inset 内环构成 2px focus 边框，不改变宽度并收起 shadow-xs。
        const boxShadow = selected
            ? `inset 0 0 0 1px ${t.colors.focus}`
            : isPressedDown
              ? undefined
              : t.elevation.shadowXs;

        return {
            position: "relative",
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "center",
            gap: 6,
            height: m.height,
            ...(isIconOnly()
                ? { width: m.height, paddingHorizontal: 0 }
                : { paddingHorizontal: m.paddingHorizontal }),
            borderRadius: m.radius,
            borderWidth: 1,
            borderStyle: "solid",
            borderColor,
            backgroundColor,
            ...(boxShadow ? { boxShadow } : {}),
            ...hoverStateTransition(
                isHover,
                isPressedDown,
                "background-color, border-color, box-shadow",
            ),
        };
    });

    const overlayTintStyle = computed<ViewStyle>(() => {
        const t = lucent.theme();
        const selected = isSelected();
        const pressed = selected && force.pressed();
        const over = selected && activeHover();
        const fill = pressed
            ? t.colors.fillPressed
            : over
              ? t.colors.fillHover
              : transparentOf(t.colors.fillHover);
        return {
            position: "absolute",
            top: 0,
            right: 0,
            bottom: 0,
            left: 0,
            borderRadius: metrics().radius - 1,
            backgroundColor: fill,
            pointerEvents: "none",
            ...hoverStateTransition(over, pressed, "background-color"),
        };
    });

    const contentColor = computed(() => {
        const t = lucent.theme();
        return isSelected() ? t.colors.accentText : t.colors.ink;
    });

    const button = (
        <View {...pressBind.capture}>
            <BaseToggle
                testID={props.testID}
                class={props.class}
                pressed={isSelected()}
                disabled={isDisabled()}
                accessibilityLabel={props.accessibilityLabel ?? props.label}
                onChange={(e) => handleToggle(e.pressed)}
                {...pressBind.events}
                focusVisibleStyle={focusRingStyle(lucent.theme(), metrics().radius)}
                style={[
                    {
                        borderRadius: metrics().radius,
                        opacity: isDisabled() ? DISABLED_OPACITY : 1,
                    },
                    props.style,
                ]}
            >
                <View style={[force.scaleStyle(), { pointerEvents: "none" }]}>
                    <View
                        testID={props.testID ? `${props.testID}-face` : undefined}
                        style={faceStyle()}
                    >
                        <View style={overlayTintStyle()} />
                        <ForceDensityMark
                            style={force.markStyle()}
                            borderRadius={metrics().radius}
                        />

                        <If when={Boolean(props.icon)}>
                            <Icon
                                icon={props.icon!}
                                size={metrics().iconSize}
                                color={contentColor()}
                            />
                        </If>

                        <If when={Boolean(props.label)}>
                            <Text
                                style={lucent.textStyle(resolvedSize() === "lg" ? "body" : "ui", {
                                    color: contentColor(),
                                    fontWeight: 500,
                                })}
                            >
                                {props.label}
                            </Text>
                        </If>

                        {props.children}
                    </View>
                </View>
            </BaseToggle>
        </View>
    );

    if (isIconOnly() && props.accessibilityLabel) {
        return (
            <Tooltip
                content={props.accessibilityLabel}
                placement="top"
                delay={500}
                disabled={isDisabled()}
            >
                {button}
            </Tooltip>
        );
    }

    return button;
}

export interface ToggleGroupItem {
    value: string;
    label?: string;
    icon?: LucideIconNode;
    disabled?: boolean;
    accessibilityLabel?: string;
}

export interface ToggleGroupProps {
    /** 选择模式：`"multiple"`（默认多选）或 `"single"`（单选）。 */
    type?: "multiple" | "single";
    /** 受控选中值：多选为 `string[]`，单选为 `string | null`。 */
    value?: string | string[] | null;
    defaultValue?: string | string[] | null;
    onChange?: (value: string | string[] | null) => void;
    /** 组内所有 Toggle 共享的按钮尺寸。 */
    size?: ToggleSize;
    orientation?: "horizontal" | "vertical";
    disabled?: boolean;
    /** 数据驱动选项列表，可替代手写 `<Toggle>` 子节点。 */
    items?: readonly ToggleGroupItem[];
    class?: string;
    style?: StyleProp<ViewStyle>;
    testID?: string;
    accessibilityLabel?: string;
    children?: JSX.Element;
}

/**
 * 将单值、数组或空值规范化为多选模式的字符串数组。
 *
 * @param v - 原始受控值或默认选中值
 */
function normalizeMulti(v: string | string[] | null | undefined): string[] {
    if (Array.isArray(v)) return v;
    if (typeof v === "string" && v.length > 0) return [v];
    return [];
}

/**
 * Lucent 切换按钮组，基于 `nsh/base` 的 `ToggleGroup` 薄封装。
 * 将独立切换按钮以 `4px`（`spacing.1`）间距排布，并提供方向键焦点游走。
 */
export function ToggleGroup(props: ToggleGroupProps): JSX.Element {
    const mode: "multiple" | "single" = props.type ?? "multiple";
    const axis = props.orientation ?? "horizontal";

    const internalMulti = signal<string[]>(normalizeMulti(props.defaultValue));
    const internalSingle = signal<string | null>(
        typeof props.defaultValue === "string" ? props.defaultValue : null,
    );

    const isControlled = () => props.value !== undefined;

    const isPressed = (itemValue: string): boolean => {
        if (mode === "single") {
            const cur = isControlled()
                ? typeof props.value === "string"
                    ? props.value
                    : null
                : internalSingle();
            return cur === itemValue;
        }
        const list = isControlled() ? normalizeMulti(props.value) : internalMulti();
        return list.includes(itemValue);
    };

    const toggle = (itemValue: string) => {
        if (props.disabled) return;
        if (mode === "single") {
            const cur = isControlled()
                ? typeof props.value === "string"
                    ? props.value
                    : null
                : internalSingle();
            const next = cur === itemValue ? null : itemValue;
            if (!isControlled()) internalSingle.set(next);
            props.onChange?.(next);
        } else {
            const cur = isControlled() ? normalizeMulti(props.value) : internalMulti();
            const next = cur.includes(itemValue)
                ? cur.filter((v) => v !== itemValue)
                : [...cur, itemValue];
            if (!isControlled()) internalMulti.set(next);
            props.onChange?.(next);
        }
    };

    const groupSize = computed<ToggleSize>(() => props.size ?? "md");
    const groupDisabled = computed(() => Boolean(props.disabled));

    return (
        <ToggleGroupContext.Provider
            value={{
                type: mode,
                isPressed,
                toggle,
                size: groupSize,
                disabled: groupDisabled,
            }}
        >
            <BaseToggleGroup
                testID={props.testID}
                class={props.class}
                axis={axis}
                disabled={props.disabled}
                accessibilityLabel={props.accessibilityLabel}
                style={[
                    {
                        flexDirection: axis === "vertical" ? "column" : "row",
                        flexWrap: axis === "horizontal" ? "wrap" : "nowrap",
                        gap: LUCENT_SPACING[1],
                        alignItems: "center",
                    },
                    props.style,
                ]}
            >
                <If when={Boolean(props.items && props.items.length > 0)}>
                    <Each of={props.items ?? []} key={(it) => it.value}>
                        {(item) => (
                            <Toggle
                                testID={
                                    props.testID ? `${props.testID}-${item().value}` : undefined
                                }
                                value={item().value}
                                label={item().label}
                                icon={item().icon}
                                disabled={item().disabled}
                                accessibilityLabel={item().accessibilityLabel ?? item().label}
                            />
                        )}
                    </Each>
                </If>
                {props.children}
            </BaseToggleGroup>
        </ToggleGroupContext.Provider>
    );
}
