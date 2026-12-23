import { computed, split, Text, View, type JSX, type StyleProp, type ViewStyle } from "nsh";
import { Icon, type LucideIconNode } from "../icons";
import { useLucent } from "../theme";

export interface EmptyStateProps {
    icon: LucideIconNode;
    title: string;
    description?: string;
    /** 排在说明文字下方的操作区插槽，通常放置主按钮或次要按钮。 */
    action?: JSX.Element;
    class?: string;
    style?: StyleProp<ViewStyle>;
    testID?: string;
}

const MAX_WIDTH = 400;

export function EmptyState(props: EmptyStateProps): JSX.Element {
    const lucent = useLucent();
    const [hostProps] = split(props, ["testID", "class"]);

    const rootStyle = computed<ViewStyle>(() => ({
        alignItems: "center",
        justifyContent: "center",
        width: "100%",
        maxWidth: MAX_WIDTH,
        alignSelf: "center",
        padding: 24,
    }));

    const tileStyle = computed<ViewStyle>(() => {
        const t = lucent.theme();
        return {
            width: t.sizes.controlLg,
            height: t.sizes.controlLg,
            borderRadius: t.radii.lg,
            backgroundColor: t.colors.surfaceSubtle,
            alignItems: "center",
            justifyContent: "center",
            marginBottom: 16,
        };
    });

    return (
        <View {...hostProps} style={[rootStyle(), props.style]}>
            <View style={tileStyle()}>
                <Icon icon={props.icon} size="lg" color={lucent.theme().colors.inkTertiary} />
            </View>
            <Text
                role="header"
                style={lucent.textStyle("title3", {
                    color: lucent.theme().colors.ink,
                    textAlign: "center",
                })}
            >
                {props.title}
            </Text>
            <If when={props.description}>
                {(desc) => (
                    <Text
                        style={[
                            lucent.textStyle("body", {
                                color: lucent.theme().colors.inkSecondary,
                                textAlign: "center",
                            }),
                            { marginTop: 4 },
                        ]}
                    >
                        {desc()}
                    </Text>
                )}
            </If>
            <If when={props.action}>
                {(action) => (
                    <View
                        style={{
                            marginTop: 16,
                            flexDirection: "row",
                            flexWrap: "wrap",
                            justifyContent: "center",
                            gap: 8,
                        }}
                    >
                        {action()}
                    </View>
                )}
            </If>
        </View>
    );
}
