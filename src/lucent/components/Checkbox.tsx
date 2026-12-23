import { computed, split, View, type JSX, type StyleProp, type ViewStyle } from "nsh";
import { Checkbox as BaseCheckbox } from "nsh/base";
import { Check, Minus } from "lucide";
import { stateTransition, useForcePress } from "../force";
import { Icon } from "../icons";
import { ChoiceLabel } from "../internal/ChoiceLabel";
import { useControllable } from "../internal/useControllable";
import {
    DISABLED_OPACITY,
    focusRingStyle,
    LUCENT_RADII,
    LUCENT_SPACING,
    useLucent,
} from "../theme";

export interface CheckboxProps {
    checked?: boolean;
    defaultChecked?: boolean;
    /** 半选态，视觉优先级高于 `checked`。 */
    indeterminate?: boolean;
    onChange?: (checked: boolean) => void;
    label?: string;
    description?: string;
    disabled?: boolean;
    /** 未勾选时将边框切换为 `danger` 以提示校验失败。 */
    error?: boolean;
    class?: string;
    style?: StyleProp<ViewStyle>;
    testID?: string;
    accessibilityLabel?: string;
}

export function Checkbox(props: CheckboxProps): JSX.Element {
    const lucent = useLucent();
    const [baseProps] = split(props, ["testID", "indeterminate", "disabled"]);

    const checkedState = useControllable<boolean>({
        value: () => (props.checked === undefined ? undefined : Boolean(props.checked)),
        defaultValue: Boolean(props.defaultChecked),
    });
    const isChecked = checkedState.value;
    const isActive = computed(() => Boolean(props.indeterminate) || isChecked());

    const press = useForcePress({
        kind: "checkbox",
        markRadius: null,
        disabled: () => Boolean(props.disabled),
    });

    function handleChange(next: boolean): void {
        if (props.disabled) return;
        checkedState.setValue(next);
        props.onChange?.(next);
    }

    // 视觉盒面与按压缩放必须分节点承载：外层 `press.scaleStyle()` 负责 transform 缩放，
    // 内层盒面只做 background-color / border-color / box-shadow 的 fast 过渡，合并到同一节点会互相覆盖 transitionProperty。
    const boxSurfaceStyle = computed<ViewStyle>(() => {
        const t = lucent.theme();
        const active = isActive();
        return {
            width: 16,
            height: 16,
            borderRadius: LUCENT_RADII.xs,
            borderWidth: 1,
            borderStyle: "solid",
            alignItems: "center",
            justifyContent: "center",
            backgroundColor: active ? t.colors.accent : t.colors.control,
            borderColor: active
                ? t.colors.focus
                : props.error
                  ? t.colors.danger
                  : t.colors.lineControl,
            boxShadow: active ? t.elevation.sheen : t.elevation.shadowXs,
            ...stateTransition("fast", "background-color, border-color, box-shadow"),
        };
    });

    const focusVisibleStyle = computed<ViewStyle>(() =>
        focusRingStyle(lucent.theme(), LUCENT_RADII.xs),
    );

    const markStyle = computed<ViewStyle>(() => {
        const t = lucent.theme();
        const active = isActive();
        return {
            opacity: active ? 1 : 0,
            transform: t.reducedMotion ? undefined : [{ scale: active ? 1 : 0.6 }],
            transitionProperty: t.reducedMotion ? "opacity" : "opacity, transform",
            transitionDuration: active ? t.motion.durationBase : t.motion.durationInstant,
            transitionTimingFunction: active ? t.motion.easeOut : t.motion.easeIn,
            pointerEvents: "none",
        };
    });

    return (
        <View
            class={props.class}
            style={[
                {
                    flexDirection: "row",
                    alignItems: "flex-start",
                    gap: LUCENT_SPACING[2],
                    opacity: props.disabled ? DISABLED_OPACITY : 1,
                },
                props.style,
            ]}
        >
            {/* 焦点框与按压坐标只包在 16×16 复选框盒本身，避免连同右侧文字一起套框或算错按压锚点。 */}
            <View
                onTouchStartCapture={(e) => press.pressDown({ x: e.locationX, y: e.locationY })}
                onTouchEndCapture={() => press.release()}
                onTouchCancelCapture={() => press.release()}
                onKeyDown={(e) => {
                    if (!props.disabled && (e.key === " " || e.key === "Enter")) {
                        press.pressDown();
                    }
                }}
                onKeyUp={() => press.release()}
                style={{ marginTop: 2, flexShrink: 0 }}
            >
                <BaseCheckbox
                    {...baseProps}
                    checked={isChecked()}
                    invalid={props.error}
                    hitSlop={6}
                    accessibilityLabel={props.accessibilityLabel ?? props.label}
                    onLayout={press.handlers.onLayout}
                    onChange={(e) => handleChange(e.checked)}
                    onMouseUp={() => press.release()}
                    onMouseLeave={() => press.release()}
                    focusVisibleStyle={focusVisibleStyle()}
                    style={{
                        width: 16,
                        height: 16,
                        borderRadius: LUCENT_RADII.xs,
                    }}
                    indicatorStyle={{ width: 16, height: 16 }}
                    indicator={
                        <View style={press.scaleStyle()}>
                            <View style={boxSurfaceStyle()}>
                                <View style={markStyle()}>
                                    <If
                                        when={Boolean(props.indeterminate)}
                                        else={
                                            <Icon
                                                icon={Check}
                                                size={11}
                                                strokeWidth={2.2}
                                                color={lucent.theme().colors.onAccent}
                                            />
                                        }
                                    >
                                        <Icon
                                            icon={Minus}
                                            size={11}
                                            strokeWidth={2.2}
                                            color={lucent.theme().colors.onAccent}
                                        />
                                    </If>
                                </View>
                            </View>
                        </View>
                    }
                />
            </View>

            <ChoiceLabel
                label={props.label}
                description={props.description}
                onPress={() => {
                    if (!props.disabled) handleChange(!isChecked());
                }}
                onPressDown={() => {
                    if (!props.disabled) press.pressDown();
                }}
                onPressUp={() => press.release()}
                onMouseLeave={() => press.release()}
            />
        </View>
    );
}
