import {
    computed,
    context,
    Text,
    View,
    type Accessor,
    type JSX,
    type StyleProp,
    type ViewStyle,
} from "nsh";
import { Radio as BaseRadio, RadioGroup as BaseRadioGroup } from "nsh/base";
import { springTransition, stateTransition, useForcePress } from "../force";
import { ChoiceLabel } from "../internal/ChoiceLabel";
import { useControllable } from "../internal/useControllable";
import {
    DISABLED_OPACITY,
    focusRingStyle,
    LUCENT_RADII,
    LUCENT_SPACING,
    useLucent,
} from "../theme";

interface RadioGroupContextValue {
    value: Accessor<string | undefined>;
    disabled: Accessor<boolean>;
    select: (value: string) => void;
}

const RadioGroupContext = context<RadioGroupContextValue | null>(null);

export interface RadioGroupProps {
    value?: string;
    defaultValue?: string;
    onChange?: (value: string) => void;
    /** 排列与方向键导航轴向，默认 `"vertical"`。 */
    orientation?: "vertical" | "horizontal";
    label?: string;
    disabled?: boolean;
    class?: string;
    style?: StyleProp<ViewStyle>;
    testID?: string;
    accessibilityLabel?: string;
    children?: JSX.Element;
}

export function RadioGroup(props: RadioGroupProps): JSX.Element {
    const lucent = useLucent();
    const valueState = useControllable<string | undefined>({
        value: () => props.value,
        defaultValue: props.defaultValue,
    });
    const currentValue = valueState.value;
    const groupDisabled = computed(() => Boolean(props.disabled));
    const axis = props.orientation ?? "vertical";

    function select(next: string): void {
        if (groupDisabled()) return;
        valueState.setValue(next);
        props.onChange?.(next);
    }

    return (
        <RadioGroupContext.Provider
            value={{
                value: currentValue,
                disabled: groupDisabled,
                select,
            }}
        >
            <View style={[{ gap: LUCENT_SPACING[3] }, props.style]} class={props.class}>
                <If when={Boolean(props.label)}>
                    <Text style={lucent.textStyle("title3", { color: lucent.theme().colors.ink })}>
                        {props.label}
                    </Text>
                </If>
                <BaseRadioGroup
                    testID={props.testID}
                    axis={axis}
                    accessibilityLabel={props.accessibilityLabel ?? props.label}
                    style={{
                        flexDirection: axis === "horizontal" ? "row" : "column",
                        gap: axis === "horizontal" ? LUCENT_SPACING[4] : LUCENT_SPACING[3],
                        flexWrap: axis === "horizontal" ? "wrap" : "nowrap",
                    }}
                >
                    {props.children}
                </BaseRadioGroup>
            </View>
        </RadioGroupContext.Provider>
    );
}

export interface RadioProps {
    /** 在 `RadioGroup` 中标识当前选项的值。 */
    value?: string;
    /** 脱离 `RadioGroup` 单独使用时的受控选中态。 */
    checked?: boolean;
    /** 脱离 `RadioGroup` 单独使用时的变更回调。 */
    onChange?: (checked: boolean) => void;
    label?: string;
    description?: string;
    disabled?: boolean;
    class?: string;
    style?: StyleProp<ViewStyle>;
    testID?: string;
    accessibilityLabel?: string;
}

export function Radio(props: RadioProps): JSX.Element {
    const lucent = useLucent();
    const group = RadioGroupContext();

    const isDisabled = computed(() => Boolean(props.disabled) || Boolean(group?.disabled()));
    const isChecked = computed(() => {
        if (props.checked !== undefined) return props.checked;
        if (group && props.value !== undefined) return group.value() === props.value;
        return false;
    });

    const press = useForcePress({
        kind: "checkbox",
        markRadius: null,
        disabled: isDisabled,
    });

    function handleSelect(checked: boolean): void {
        if (isDisabled() || !checked) return;
        if (group && props.value !== undefined) {
            group.select(props.value);
        }
        props.onChange?.(true);
    }

    // 圆环表面、按压缩放和内部圆点各自占独立节点，避免颜色过渡、按压弹簧和圆点弹出弹簧相互覆盖 transitionProperty。
    const circleStyle = computed<ViewStyle>(() => {
        const t = lucent.theme();
        const checked = isChecked();
        return {
            width: 16,
            height: 16,
            borderRadius: LUCENT_RADII.full,
            borderWidth: 1,
            borderStyle: "solid",
            alignItems: "center",
            justifyContent: "center",
            backgroundColor: checked ? t.colors.accent : t.colors.control,
            borderColor: checked ? t.colors.focus : t.colors.lineControl,
            boxShadow: checked ? t.elevation.sheen : t.elevation.shadowXs,
            ...stateTransition("fast", "background-color, border-color, box-shadow"),
        };
    });

    const dotStyle = computed<ViewStyle>(() => {
        const t = lucent.theme();
        const checked = isChecked();
        return {
            width: 6,
            height: 6,
            borderRadius: LUCENT_RADII.full,
            backgroundColor: t.colors.onAccent,
            opacity: checked ? 1 : 0,
            transform: t.reducedMotion ? undefined : [{ scale: checked ? 1 : 0 }],
            ...springTransition(t.mode, "transform", t.reducedMotion),
            pointerEvents: "none",
        };
    });

    const focusVisibleStyle = computed<ViewStyle>(() =>
        focusRingStyle(lucent.theme(), LUCENT_RADII.full),
    );

    return (
        <View
            class={props.class}
            style={[
                {
                    flexDirection: "row",
                    alignItems: "flex-start",
                    gap: LUCENT_SPACING[2],
                    opacity: isDisabled() ? DISABLED_OPACITY : 1,
                },
                props.style,
            ]}
        >
            <View
                onTouchStartCapture={(e) => press.pressDown({ x: e.locationX, y: e.locationY })}
                onTouchEndCapture={() => press.release()}
                onTouchCancelCapture={() => press.release()}
                onKeyDown={(e) => {
                    if (!isDisabled() && (e.key === " " || e.key === "Enter")) {
                        press.pressDown();
                    }
                }}
                onKeyUp={() => press.release()}
                style={{ marginTop: 2, flexShrink: 0 }}
            >
                <BaseRadio
                    testID={props.testID}
                    checked={isChecked()}
                    disabled={isDisabled()}
                    hitSlop={6}
                    accessibilityLabel={props.accessibilityLabel ?? props.label}
                    onLayout={press.handlers.onLayout}
                    onChange={(e) => handleSelect(e.checked)}
                    onMouseUp={() => press.release()}
                    onMouseLeave={() => press.release()}
                    focusVisibleStyle={focusVisibleStyle()}
                    style={{
                        width: 16,
                        height: 16,
                        borderRadius: LUCENT_RADII.full,
                    }}
                >
                    <View style={[press.scaleStyle(), { pointerEvents: "none" }]}>
                        <View style={circleStyle()}>
                            <View style={dotStyle()} />
                        </View>
                    </View>
                </BaseRadio>
            </View>

            <ChoiceLabel
                label={props.label}
                description={props.description}
                onPress={() => handleSelect(true)}
                onPressDown={() => {
                    if (!isDisabled()) press.pressDown();
                }}
                onPressUp={() => press.release()}
                onMouseLeave={() => press.release()}
            />
        </View>
    );
}
