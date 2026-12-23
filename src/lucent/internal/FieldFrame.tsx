import { computed, Text, View, type JSX, type StyleProp, type ViewStyle } from "nsh";
import { stateTransition } from "../force";
import {
    DISABLED_OPACITY,
    hexAlpha,
    LUCENT_RADII,
    LUCENT_SIZES,
    LUCENT_SPACING,
    scaleHexAlpha,
    useLucent,
    type LucentFocusStyle,
    type LucentTheme,
} from "../theme";

export type ControlFieldSize = "sm" | "md" | "lg";

const INNER_GLOW_OPACITY = 0.35;

export function getControlFieldHeight(size: ControlFieldSize): number {
    if (size === "sm") return LUCENT_SIZES.controlSm;
    if (size === "lg") return LUCENT_SIZES.controlLg;
    return LUCENT_SIZES.controlMd;
}

export function controlFieldBoxStyle(
    theme: LucentTheme,
    options: {
        lit: boolean;
        error: boolean;
        disabled: boolean;
        radius?: number;
        focusStyle?: LucentFocusStyle;
        focusColor?: string;
        focusEffect?: boolean;
    },
): ViewStyle {
    const { lit, error, disabled } = options;
    const look: LucentFocusStyle = options.focusStyle ?? "ring";
    const effectiveLit = lit && options.focusEffect !== false;
    const customColor = look === "custom" ? options.focusColor : undefined;
    const tone = customColor ?? theme.colors.focus;
    const focusHalo = customColor
        ? scaleHexAlpha(customColor, hexAlpha(theme.colors.focusHalo))
        : theme.colors.focusHalo;
    const strong = error ? theme.colors.danger : tone;
    const halo = error ? theme.colors.dangerSoft : focusHalo;

    const borderColor = error
        ? theme.colors.danger
        : effectiveLit
          ? tone
          : theme.colors.lineControl;

    // 仅在聚焦或展开时展开聚焦外环或柔光；失焦错误态只保留 1px danger 边框与基础阴影。
    let boxShadow: string = theme.elevation.shadowXs;
    if (effectiveLit) {
        if (look === "ring") {
            boxShadow = `0 0 0 1px ${strong}, 0 0 0 4px ${halo}`;
        } else {
            const innerGlow = scaleHexAlpha(strong, INNER_GLOW_OPACITY);
            boxShadow = `0 0 10px 1px ${halo}, inset 0 0 4px 0 ${innerGlow}`;
        }
    }

    const transition =
        look !== "ring" && theme.reducedMotion
            ? { transitionProperty: "none" as const, transitionDuration: 0 }
            : stateTransition("fast", "border-color, box-shadow, background-color");

    return {
        gap: LUCENT_SPACING[2],
        backgroundColor: disabled ? theme.colors.surfaceSubtle : theme.colors.control,
        borderWidth: 1,
        borderStyle: "solid",
        borderColor,
        borderRadius: options.radius ?? LUCENT_RADII.md,
        boxShadow,
        ...transition,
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
