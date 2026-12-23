import { computed, split, Text, View, type JSX, type StyleProp, type ViewStyle } from "nsh";
import { useLucent, type LucentColors } from "../theme";

export type BadgeVariant = "dot" | "soft";
export type BadgeTone =
    "neutral" | "accent" | "success" | "info" | "warning" | "danger" | "glow" | "sky";

export interface BadgeToneLook {
    dot: string;
    softFill: string;
    softText: string;
}

/**
 * 解析徽章的圆点色与淡底配色。状态色表达业务状态，`glow`、`sky` 和 `neutral` 仅作分类装饰。
 */
export function badgeToneLook(tone: BadgeTone, c: LucentColors): BadgeToneLook {
    switch (tone) {
        case "accent":
            // accent 是浅底色，直接画成 6px 圆点对比度不足，圆点改用深一档的 trackActive。
            return { dot: c.trackActive, softFill: c.accentSoft, softText: c.accentText };
        case "success":
            return { dot: c.success, softFill: c.successSoft, softText: c.success };
        case "info":
            return { dot: c.info, softFill: c.infoSoft, softText: c.info };
        case "warning":
            return { dot: c.warning, softFill: c.warningSoft, softText: c.warning };
        case "danger":
            return { dot: c.danger, softFill: c.dangerSoft, softText: c.danger };
        case "glow":
            // 陪衬色淡底对比度较低，统一用主文字色 ink 保证可读性。
            return { dot: c.glow, softFill: c.glowSoft, softText: c.ink };
        case "sky":
            return { dot: c.sky, softFill: c.skySoft, softText: c.ink };
        default:
            return { dot: c.inkTertiary, softFill: c.fillPressed, softText: c.inkSecondary };
    }
}

export interface BadgeProps {
    children?: JSX.Element;
    /** `"dot"`（默认）为发丝边框胶囊配 6px 圆点，`"soft"` 为淡底方角标签。 */
    variant?: BadgeVariant;
    /** 状态或分类色调；颜色仅作辅助，文案本身仍需把状态写清楚。 */
    tone?: BadgeTone;
    class?: string;
    style?: StyleProp<ViewStyle>;
    testID?: string;
}

export function Badge(props: BadgeProps): JSX.Element {
    const lucent = useLucent();
    const [hostProps] = split(props, ["testID", "class"]);
    function soft(): boolean {
        return props.variant === "soft";
    }
    const look = computed(() => badgeToneLook(props.tone ?? "neutral", lucent.theme().colors));

    const boxStyle = computed<ViewStyle>(() => {
        const t = lucent.theme();
        return soft()
            ? {
                  height: 20,
                  flexDirection: "row",
                  alignItems: "center",
                  paddingHorizontal: 6,
                  borderRadius: t.radii.xs,
                  backgroundColor: look().softFill,
              }
            : {
                  height: 20,
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 6,
                  paddingHorizontal: 8,
                  borderRadius: t.radii.full,
                  borderWidth: 1,
                  borderColor: t.colors.lineStrong,
              };
    });

    const textStyle = computed(() => {
        const c = lucent.theme().colors;
        return lucent.textStyle("caption", {
            color: soft() ? look().softText : c.inkSecondary,
            numberOfLines: 1,
        });
    });

    return (
        <View {...hostProps} style={[boxStyle(), props.style]}>
            <If when={!soft()}>
                <View
                    style={{
                        width: 6,
                        height: 6,
                        borderRadius: 3,
                        flexShrink: 0,
                        backgroundColor: look().dot,
                    }}
                />
            </If>
            <Text style={textStyle()}>{props.children}</Text>
        </View>
    );
}
