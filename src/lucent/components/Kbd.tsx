import { computed, split, Text, View, type JSX, type StyleProp, type ViewStyle } from "nsh";
import { useLucent } from "../theme";

export interface KbdProps {
    /** 以空格分隔的按键序列，每个按键渲染为一枚独立键帽，例如 `"Ctrl K"`。 */
    keys?: string;
    children?: JSX.Element;
    class?: string;
    style?: StyleProp<ViewStyle>;
    testID?: string;
}

export function Kbd(props: KbdProps): JSX.Element {
    const lucent = useLucent();
    const [hostProps] = split(props, ["testID", "class"]);
    const caps = computed(() => (props.keys ?? "").split(" ").filter((k) => k.length > 0));

    const capStyle = computed<ViewStyle>(() => {
        const t = lucent.theme();
        return {
            height: 18,
            minWidth: 18,
            paddingHorizontal: 4,
            alignItems: "center",
            justifyContent: "center",
            borderRadius: t.radii.xs,
            borderWidth: 1,
            borderColor: t.colors.line,
            backgroundColor: t.colors.fillHover,
        };
    });

    const textStyle = computed(() =>
        lucent.textStyle("kbd", {
            color: lucent.theme().colors.inkTertiary,
            lineHeight: 11,
            numberOfLines: 1,
        }),
    );

    return (
        <View
            {...hostProps}
            style={[{ flexDirection: "row", alignItems: "center", gap: 2 }, props.style]}
        >
            <If when={props.keys === undefined}>
                <View style={capStyle()}>
                    <Text style={textStyle()}>{props.children}</Text>
                </View>
            </If>
            <Each of={caps()}>
                {(key) => (
                    <View style={capStyle()}>
                        <Text style={textStyle()}>{key()}</Text>
                    </View>
                )}
            </Each>
        </View>
    );
}
