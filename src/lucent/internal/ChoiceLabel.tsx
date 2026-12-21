// 选择类控件（Checkbox、Radio、Switch）共用的右侧标题与说明排布容器。

import { Text, View, type JSX } from "nsh";
import { useLucent } from "../theme";

export interface ChoiceLabelProps {
    label?: string;
    description?: string;
    onPress?: () => void;
    onPressDown?: () => void;
    onPressUp?: () => void;
    onMouseLeave?: () => void;
}

/** 选择类控件右侧的标题与说明排布容器。 */
export function ChoiceLabel(props: ChoiceLabelProps): JSX.Element {
    const lucent = useLucent();

    return (
        <If when={Boolean(props.label || props.description)}>
            <View
                style={{ flexShrink: 1 }}
                onPress={props.onPress}
                onPressDown={props.onPressDown}
                onPressUp={props.onPressUp}
                onMouseLeave={props.onMouseLeave}
            >
                <If when={Boolean(props.label)}>
                    <Text style={lucent.textStyle("ui", { color: lucent.theme().colors.ink })}>
                        {props.label}
                    </Text>
                </If>
                <If when={Boolean(props.description)}>
                    <Text
                        style={lucent.textStyle("caption", {
                            color: lucent.theme().colors.inkSecondary,
                        })}
                    >
                        {props.description}
                    </Text>
                </If>
            </View>
        </If>
    );
}
