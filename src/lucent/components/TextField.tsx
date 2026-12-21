/** Lucent 文本输入框，支持标签、说明/错误提示、前后图标与焦点光晕状态。 */

import {
    computed,
    signal,
    View,
    type InputRef,
    type InputStyle,
    type JSX,
    type KeyboardType,
    type StyleProp,
    type ViewStyle,
} from "nsh";
import { Input } from "nsh/base";
import { Icon, isLucideIconNode, type LucideIconNode } from "../icons";
import {
    controlFieldBoxStyle,
    FieldFrame,
    getControlFieldHeight,
    type ControlFieldSize,
} from "../internal/FieldFrame";
import { LUCENT_RADII, LUCENT_SIZES, useLucent } from "../theme";

export type TextFieldSize = ControlFieldSize;

export interface TextFieldProps {
    value?: string;
    defaultValue?: string;
    onChange?: (value: string) => void;
    onSubmit?: (value: string) => void;
    onFocus?: () => void;
    onBlur?: () => void;
    placeholder?: string;
    label?: string;
    description?: string;
    /** 设为 `true` 仅标红边框与光晕，传字符串时同时在下方替换说明文字。 */
    error?: string | boolean;
    /** 高度预设：`sm`（28px）、`md`（32px，默认）、`lg`（40px）。 */
    size?: TextFieldSize;
    /** 输入框内前导图标，接受 Lucide 图标节点或自定义 JSX 元素。 */
    leadingIcon?: LucideIconNode | JSX.Element;
    /** 输入框内尾部图标，接受 Lucide 图标节点或自定义 JSX 元素。 */
    trailingIcon?: LucideIconNode | JSX.Element;
    disabled?: boolean;
    readonly?: boolean;
    /** 密码掩码模式。 */
    masked?: boolean;
    multiline?: boolean;
    /** 允许输入的最大 Unicode 码点数量。 */
    maxLength?: number;
    autoFocus?: boolean;
    keyboardType?: KeyboardType;
    /** 透传给底层 `<Input>` 的 ref。 */
    inputRef?: InputRef | ((ref: InputRef) => void);
    class?: string;
    style?: StyleProp<ViewStyle>;
    inputClass?: string;
    inputStyle?: StyleProp<InputStyle>;
    testID?: string;
    accessibilityLabel?: string;
}

/**
 * 根据输入框尺寸预设返回高度、圆角、水平内边距与图标尺寸。
 * 全尺寸统一使用 `md` 圆角、10px 水平内边距和 16px 图标。
 *
 * @param size - 输入框尺寸预设（`"sm"`、`"md"` 或 `"lg"`）
 */
function sizeMetrics(size: TextFieldSize) {
    return {
        height: getControlFieldHeight(size),
        radius: LUCENT_RADII.md,
        paddingHorizontal: 10,
        iconSize: LUCENT_SIZES.iconMd,
    };
}

/**
 * Lucent 文本输入框，基于 `nsh/base` 的 `Input` 薄封装。
 * 支持上方标签、下方说明或错误提示、前后图标插槽，以及聚焦时的 `focus` / `danger` 光晕。
 */
export function TextField(props: TextFieldProps): JSX.Element {
    const lucent = useLucent();
    const focused = signal(false);

    const hasError = computed(() => Boolean(props.error));
    const metrics = computed(() => sizeMetrics(props.size ?? "md"));

    const containerStyle = computed<ViewStyle>(() => {
        const m = metrics();
        return {
            flexDirection: "row",
            alignItems: props.multiline ? "flex-start" : "center",
            ...(props.multiline
                ? { minHeight: m.height, paddingVertical: 6 }
                : { height: m.height }),
            paddingHorizontal: m.paddingHorizontal,
            ...controlFieldBoxStyle(lucent.theme(), {
                lit: focused() && !props.disabled,
                error: hasError(),
                disabled: Boolean(props.disabled),
                radius: m.radius,
            }),
        };
    });

    const resolvedInputStyle = computed<InputStyle>(() => {
        const t = lucent.theme();
        const textStyles = lucent.textStyle("ui", {
            color: t.colors.ink,
        });
        return {
            flex: 1,
            height: props.multiline ? undefined : textStyles.lineHeight,
            minWidth: 0,
            backgroundColor: "transparent",
            borderWidth: 0,
            padding: 0,
            ...textStyles,
            textAlignVertical: props.multiline ? "top" : "center",
            placeholderColor: t.colors.inkTertiary,
            caretColor: t.colors.ink,
        };
    });

    const iconColor = computed(() => lucent.theme().colors.inkTertiary);

    const renderSlot = (slot: LucideIconNode | JSX.Element | undefined) => {
        if (slot === undefined || slot === null || slot === false) return null;
        if (isLucideIconNode(slot)) {
            return <Icon icon={slot} size={metrics().iconSize} color={iconColor()} />;
        }
        return slot;
    };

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
                testID={props.testID ? `${props.testID}-box` : undefined}
                style={containerStyle()}
            >
                <If when={props.leadingIcon !== undefined}>
                    <View
                        style={{
                            justifyContent: "center",
                            alignItems: "center",
                            paddingTop: props.multiline ? 2 : 0,
                        }}
                    >
                        {() => renderSlot(props.leadingIcon)}
                    </View>
                </If>

                <Input
                    ref={props.inputRef}
                    testID={props.testID}
                    class={props.inputClass}
                    style={[resolvedInputStyle(), props.inputStyle]}
                    value={props.value}
                    defaultValue={props.defaultValue}
                    placeholder={props.placeholder}
                    disabled={props.disabled}
                    readonly={props.readonly}
                    masked={props.masked}
                    multiline={props.multiline}
                    maxLength={props.maxLength}
                    autoFocus={props.autoFocus}
                    keyboardType={props.keyboardType}
                    accessibilityLabel={
                        props.accessibilityLabel ?? props.label ?? props.placeholder
                    }
                    accessibilityState={{ disabled: props.disabled, invalid: hasError() }}
                    onFocus={() => {
                        focused.set(true);
                        props.onFocus?.();
                    }}
                    onBlur={() => {
                        focused.set(false);
                        props.onBlur?.();
                    }}
                    onChange={(e) => props.onChange?.(e.value)}
                    onSubmit={(e) => props.onSubmit?.(e.text)}
                />

                <If when={props.trailingIcon !== undefined}>
                    <View
                        style={{
                            justifyContent: "center",
                            alignItems: "center",
                            paddingTop: props.multiline ? 2 : 0,
                        }}
                    >
                        {() => renderSlot(props.trailingIcon)}
                    </View>
                </If>
            </View>
        </FieldFrame>
    );
}
