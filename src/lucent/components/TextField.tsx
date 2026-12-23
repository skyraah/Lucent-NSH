import {
    computed,
    signal,
    split,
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
import { LUCENT_RADII, LUCENT_SIZES, useLucent, type LucentFocusStyle } from "../theme";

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
    /** 聚焦视觉样式；省略时继承 `LucentProvider` 的 `focusStyle`。 */
    focusStyle?: LucentFocusStyle;
    /** `focusStyle="custom"` 时的自定义聚焦色；省略时继承 `LucentProvider` 的 `focusColor`。 */
    focusColor?: string;
    /** 设为 `false` 时关闭聚焦边框与发光效果，默认 `true`。 */
    focusEffect?: boolean;
    leadingIcon?: LucideIconNode | JSX.Element;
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

function sizeMetrics(size: TextFieldSize) {
    return {
        height: getControlFieldHeight(size),
        radius: LUCENT_RADII.md,
        paddingHorizontal: 10,
        iconSize: LUCENT_SIZES.iconMd,
    };
}

export function TextField(props: TextFieldProps): JSX.Element {
    const lucent = useLucent();
    const [frameProps, afterFrame] = split(props, [
        "label",
        "description",
        "error",
        "disabled",
        "class",
        "style",
        "testID",
    ]);
    const [own, inputProps] = split(afterFrame, [
        "size",
        "focusStyle",
        "focusColor",
        "focusEffect",
        "leadingIcon",
        "trailingIcon",
        "inputRef",
        "inputClass",
        "inputStyle",
        "accessibilityLabel",
        "onFocus",
        "onBlur",
        "onChange",
        "onSubmit",
    ]);
    const focused = signal(false);

    const hasError = computed(() => Boolean(frameProps.error));
    const metrics = computed(() => sizeMetrics(own.size ?? "md"));

    const containerStyle = computed<ViewStyle>(() => {
        const m = metrics();
        return {
            flexDirection: "row",
            alignItems: inputProps.multiline ? "flex-start" : "center",
            ...(inputProps.multiline
                ? { minHeight: m.height, paddingVertical: 6 }
                : { height: m.height }),
            paddingHorizontal: m.paddingHorizontal,
            ...controlFieldBoxStyle(lucent.theme(), {
                lit: focused() && !frameProps.disabled,
                error: hasError(),
                disabled: Boolean(frameProps.disabled),
                radius: m.radius,
                focusStyle: own.focusStyle ?? lucent.focusStyle(),
                focusColor: own.focusColor ?? lucent.focusColor(),
                focusEffect: own.focusEffect,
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
            height: inputProps.multiline ? undefined : textStyles.lineHeight,
            minWidth: 0,
            backgroundColor: "transparent",
            borderWidth: 0,
            padding: 0,
            ...textStyles,
            textAlignVertical: inputProps.multiline ? "top" : "center",
            placeholderColor: t.colors.inkTertiary,
            caretColor: t.colors.ink,
        };
    });

    const iconColor = computed(() => lucent.theme().colors.inkTertiary);

    function renderSlot(slot: LucideIconNode | JSX.Element | undefined) {
        if (slot === undefined || slot === null || slot === false) return null;
        if (isLucideIconNode(slot)) {
            return <Icon icon={slot} size={metrics().iconSize} color={iconColor()} />;
        }
        return slot;
    }

    return (
        <FieldFrame {...frameProps}>
            <View
                testID={frameProps.testID ? `${frameProps.testID}-box` : undefined}
                style={containerStyle()}
            >
                <If when={own.leadingIcon !== undefined}>
                    <View
                        style={{
                            justifyContent: "center",
                            alignItems: "center",
                            paddingTop: inputProps.multiline ? 2 : 0,
                        }}
                    >
                        {() => renderSlot(own.leadingIcon)}
                    </View>
                </If>

                <Input
                    {...inputProps}
                    ref={own.inputRef}
                    testID={frameProps.testID}
                    class={own.inputClass}
                    style={[resolvedInputStyle(), own.inputStyle]}
                    disabled={frameProps.disabled}
                    accessibilityLabel={
                        own.accessibilityLabel ?? frameProps.label ?? inputProps.placeholder
                    }
                    accessibilityState={{ disabled: frameProps.disabled, invalid: hasError() }}
                    onFocus={() => {
                        focused.set(true);
                        own.onFocus?.();
                    }}
                    onBlur={() => {
                        focused.set(false);
                        own.onBlur?.();
                    }}
                    onChange={(e) => own.onChange?.(e.value)}
                    onSubmit={(e) => own.onSubmit?.(e.text)}
                />

                <If when={own.trailingIcon !== undefined}>
                    <View
                        style={{
                            justifyContent: "center",
                            alignItems: "center",
                            paddingTop: inputProps.multiline ? 2 : 0,
                        }}
                    >
                        {() => renderSlot(own.trailingIcon)}
                    </View>
                </If>
            </View>
        </FieldFrame>
    );
}
