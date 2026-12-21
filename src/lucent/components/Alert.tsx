// 嵌入页面实体表面的常驻状态提示条（不用玻璃材质，区别于浮层 toast）。

import { X } from "lucide";
import { computed, Text, View, type JSX, type StyleProp, type ViewStyle } from "nsh";
import { Icon } from "../icons";
import { resolveSemanticStatus, type SemanticStatusTone } from "../internal/statusTone";
import { useLucent } from "../theme";
import { IconButton } from "./IconButton";

export type AlertTone = SemanticStatusTone;

export interface AlertProps {
    /** 每种色调配套独立图标，避免仅靠颜色区分状态。 */
    tone?: AlertTone;
    title: string;
    description?: string;
    /** 排在说明下方的操作区插槽。 */
    action?: JSX.Element;
    /** 传入后在右侧显示关闭按钮。 */
    onDismiss?: () => void;
    /** 关闭按钮的无障碍名称，默认 `"Dismiss"`。 */
    dismissLabel?: string;
    class?: string;
    style?: StyleProp<ViewStyle>;
    testID?: string;
}

/** 嵌入实体表面的常驻语义状态提示条，配套图标、说明、操作区与可选关闭按钮。 */
export function Alert(props: AlertProps): JSX.Element {
    const lucent = useLucent();
    const look = computed(() => resolveSemanticStatus(props.tone ?? "info", lucent.theme().colors));

    const boxStyle = computed<ViewStyle>(() => ({
        flexDirection: "row",
        alignItems: "flex-start",
        gap: 12,
        paddingLeft: 14,
        paddingRight: 12,
        paddingVertical: 12,
        borderRadius: lucent.theme().radii.lg,
        backgroundColor: look().softFill,
    }));

    return (
        <View
            testID={props.testID}
            class={props.class}
            role={look().role}
            style={[boxStyle(), props.style]}
        >
            <View style={{ paddingTop: 2, flexShrink: 0 }}>
                <Icon icon={look().icon} size="md" color={look().color} />
            </View>
            <View style={{ flex: 1, gap: 2 }}>
                <Text
                    style={lucent.textStyle("ui", {
                        color: lucent.theme().colors.ink,
                        fontWeight: 600,
                    })}
                >
                    {props.title}
                </Text>
                <If when={props.description}>
                    {(desc) => (
                        <Text
                            style={lucent.textStyle("ui", {
                                color: lucent.theme().colors.inkSecondary,
                                fontWeight: 400,
                            })}
                        >
                            {desc()}
                        </Text>
                    )}
                </If>
                <If when={props.action}>
                    {(action) => (
                        <View
                            style={{
                                marginTop: 8,
                                flexDirection: "row",
                                flexWrap: "wrap",
                                gap: 8,
                            }}
                        >
                            {action()}
                        </View>
                    )}
                </If>
            </View>
            <If when={props.onDismiss}>
                {(onDismiss) => (
                    <View style={{ transform: [{ translateY: -6 }], flexShrink: 0 }}>
                        <IconButton
                            icon={X}
                            label={props.dismissLabel ?? "Dismiss"}
                            size="md"
                            variant="ghost"
                            testID={props.testID ? `${props.testID}-dismiss` : undefined}
                            onPress={onDismiss()}
                        />
                    </View>
                )}
            </If>
        </View>
    );
}
