// 表单字段外壳与输入控件框样式计算：供 TextField 与 Select 复用标签、双层焦点/错误光晕与底部提示。

import { computed, Text, View, type JSX, type StyleProp, type ViewStyle } from "nsh";
import { stateTransition } from "../force";
import {
    DISABLED_OPACITY,
    LUCENT_RADII,
    LUCENT_SIZES,
    LUCENT_SPACING,
    useLucent,
    type LucentTheme,
} from "../theme";

export type ControlFieldSize = "sm" | "md" | "lg";

/**
 * 将表单控件尺寸档位映射为标准高度（pt）。
 *
 * @param size - 控件尺寸档位（`"sm"` / `"md"` / `"lg"`）
 */
export function getControlFieldHeight(size: ControlFieldSize): number {
    if (size === "sm") return LUCENT_SIZES.controlSm;
    if (size === "lg") return LUCENT_SIZES.controlLg;
    return LUCENT_SIZES.controlMd;
}

/**
 * 计算输入型控件框的公共表面、边框、焦点/错误双层光晕与过渡样式。
 *
 * @param theme - 当前主题快照
 * @param options - 点亮态、错误态、禁用态与圆角配置
 */
export function controlFieldBoxStyle(
    theme: LucentTheme,
    options: {
        lit: boolean;
        error: boolean;
        disabled: boolean;
        radius?: number;
    },
): ViewStyle {
    const { lit, error, disabled } = options;
    const borderColor = error
        ? theme.colors.danger
        : lit
          ? theme.colors.focus
          : theme.colors.lineControl;

    // 仅在聚焦或展开时展开外环与 4px 光晕，失焦错误态只保留 1px danger 边框与 shadowXs。
    const boxShadow = lit
        ? error
            ? `0 0 0 1px ${theme.colors.danger}, 0 0 0 4px ${theme.colors.dangerSoft}`
            : `0 0 0 1px ${theme.colors.focus}, 0 0 0 4px ${theme.colors.focusHalo}`
        : theme.elevation.shadowXs;

    return {
        gap: LUCENT_SPACING[2],
        backgroundColor: disabled ? theme.colors.surfaceSubtle : theme.colors.control,
        borderWidth: 1,
        borderStyle: "solid",
        borderColor,
        borderRadius: options.radius ?? LUCENT_RADII.md,
        boxShadow,
        ...stateTransition("fast", "border-color, box-shadow, background-color"),
    };
}

export interface FieldFrameProps {
    label?: string;
    description?: string;
    error?: string | boolean;
    disabled?: boolean;
    class?: string;
    style?: StyleProp<ViewStyle>;
    testID?: string;
    children?: JSX.Element;
}

/** 表单字段通用外壳，负责排布顶部标签、中间输入控件与底部错误或说明文案。 */
export function FieldFrame(props: FieldFrameProps): JSX.Element {
    const lucent = useLucent();
    const errorText = computed(() =>
        typeof props.error === "string" && props.error.length > 0 ? props.error : undefined,
    );

    return (
        <View
            testID={props.testID ? `${props.testID}-field` : undefined}
            class={props.class}
            style={[{ gap: 6, opacity: props.disabled ? DISABLED_OPACITY : 1 }, props.style]}
        >
            <If when={Boolean(props.label)}>
                <Text
                    style={lucent.textStyle("ui", {
                        color: lucent.theme().colors.ink,
                    })}
                >
                    {props.label}
                </Text>
            </If>

            {props.children}

            <If when={Boolean(errorText() || props.description)}>
                <Text
                    testID={props.testID ? `${props.testID}-caption` : undefined}
                    style={lucent.textStyle("caption", {
                        color: errorText()
                            ? lucent.theme().colors.danger
                            : lucent.theme().colors.inkSecondary,
                    })}
                >
                    {errorText() ?? props.description}
                </Text>
            </If>
        </View>
    );
}
