import { split, Text, View, type JSX } from "nsh";
import { useLucent } from "../theme";

export interface ChoiceLabelProps {
    label?: string;
    description?: string;
    onPress?: () => void;
    onPressDown?: () => void;
    onPressUp?: () => void;
    onMouseLeave?: () => void;
}

export function ChoiceLabel(props: ChoiceLabelProps): JSX.Element {
    const lucent = useLucent();
    const [own, rest] = split(props, ["label", "description"]);

    return (
        <If when={Boolean(own.label || own.description)}>
            <View {...rest} style={{ flexShrink: 1 }}>
                <If when={Boolean(own.label)}>
                    <Text style={lucent.textStyle("ui", { color: lucent.theme().colors.ink })}>
                        {own.label}
                    </Text>
                </If>
                <If when={Boolean(own.description)}>
                    <Text
                        style={lucent.textStyle("caption", {
                            color: lucent.theme().colors.inkSecondary,
                        })}
                    >
                        {own.description}
                    </Text>
                </If>
            </View>
        </If>
    );
}
