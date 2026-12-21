/** Lucent 16px 复选框，基于 `nsh/base` `Checkbox` 薄封装并叠加受力按压反馈。 */

import { computed, View, type JSX, type StyleProp, type ViewStyle } from "nsh";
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

/**
 * Lucent 16px 复选框，基于 `nsh/base` 的 `Checkbox` 薄封装。
 * 勾选时填充 `accent` + `sheen` 并使用 `focus` 边框，按压时带 `0.92` 受力缩放反馈。
 */
export function Checkbox(props: CheckboxProps): JSX.Element {
    const lucent = useLucent();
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

    const handleChange = (next: boolean) => {
        if (props.disabled) return;
        checkedState.setValue(next);
        props.onChange?.(next);
    };

    // 复选框悬停不变色、按压保留 shadowXs，视觉面与按压缩放分层避免过渡互相覆盖。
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
            {/* 焦点框仅包在 16×16 复选框本身，按压锚点坐标也只相对该 16px 盒计算。 */}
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
                    testID={props.testID}
                    checked={isChecked()}
                    indeterminate={props.indeterminate}
                    disabled={props.disabled}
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
