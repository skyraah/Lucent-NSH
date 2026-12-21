// 居中空状态占位组件，限宽 400px 以控制说明文字单行长度。

import { computed, Text, View, type JSX, type StyleProp, type ViewStyle } from "nsh";
import { Icon, type LucideIconNode } from "../icons";
import { useLucent } from "../theme";

export interface EmptyStateProps {
    icon: LucideIconNode;
    title: string;
    description?: string;
    /** 可选操作区插槽，通常放一个主要或次要按钮。 */
    action?: JSX.Element;
    class?: string;
    style?: StyleProp<ViewStyle>;
    testID?: string;
}

const MAX_WIDTH = 400;

/** 居中空状态占位组件，限宽 400px 展示图标、标题、说明与可选操作按钮。 */
export function EmptyState(props: EmptyStateProps): JSX.Element {
    const lucent = useLucent();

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
        <View testID={props.testID} class={props.class} style={[rootStyle(), props.style]}>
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
