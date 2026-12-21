// 对话框与抽屉共用的顶部标题栏：支持可选前导图标、标题、说明文案与右上角关闭按钮。

import { X } from "lucide";
import { Text, View, type JSX } from "nsh";
import { Icon, type LucideIconNode } from "../icons";
import { useLucent } from "../theme";
import { IconButton } from "../components/IconButton";

export interface ModalHeaderProps {
    title?: string | JSX.Element;
    description?: string | JSX.Element;
    icon?: LucideIconNode;
    iconColor?: string;
    showCloseButton?: boolean;
    closeLabel: string;
    closeTestID?: string;
    onClose: () => void;
}

/** 对话框与抽屉共用的顶部标题栏，支持前导图标、标题、说明与右上角关闭按钮。 */
export function ModalHeader(props: ModalHeaderProps): JSX.Element {
    const lucent = useLucent();

    return (
        <If when={Boolean(props.title || props.description || props.icon || props.showCloseButton)}>
            <View style={{ flexDirection: "row", alignItems: "flex-start", gap: 12 }}>
                <If when={Boolean(props.icon)}>
                    <View style={{ paddingTop: 2, flexShrink: 0 }}>
                        <Icon
                            icon={props.icon!}
                            size="lg"
                            color={props.iconColor ?? lucent.theme().colors.inkSecondary}
                        />
                    </View>
                </If>
                <View style={{ flex: 1, gap: 4 }}>
                    <If when={Boolean(props.title)}>
                        <If
                            when={typeof props.title === "string"}
                            else={props.title as JSX.Element}
                        >
                            <Text
                                style={lucent.textStyle("title3", {
                                    color: lucent.theme().colors.ink,
                                })}
                            >
                                {props.title as string}
                            </Text>
                        </If>
                    </If>
                    <If when={Boolean(props.description)}>
                        <If
                            when={typeof props.description === "string"}
                            else={props.description as JSX.Element}
                        >
                            <Text
                                style={lucent.textStyle("body", {
                                    color: lucent.theme().colors.inkSecondary,
                                })}
                            >
                                {props.description as string}
                            </Text>
                        </If>
                    </If>
                </View>
                <If when={Boolean(props.showCloseButton)}>
                    <IconButton
                        icon={X}
                        label={props.closeLabel}
                        size="md"
                        variant="ghost"
                        testID={props.closeTestID}
                        onPress={props.onClose}
                    />
                </If>
            </View>
        </If>
    );
}
