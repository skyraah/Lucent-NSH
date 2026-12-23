import { Text, View, type JSX, type StyleProp, type ViewStyle } from "nsh";
import { useLucent } from "../../theme";
import { MenuHighlightContext } from "./menuContext";

export interface MenuSeparatorProps {
    class?: string;
    style?: StyleProp<ViewStyle>;
    testID?: string;
}

export function MenuSeparator(props: MenuSeparatorProps): JSX.Element {
    const lucent = useLucent();
    const highlight = MenuHighlightContext();
    return (
        <View
            class={props.class}
            testID={props.testID}
            onMouseEnter={(e) => highlight?.handlePointerHover(null, e.pagePosition)}
            onMouseMove={(e) => highlight?.handlePointerHover(null, e.pagePosition)}
            style={[
                {
                    height: 1,
                    marginVertical: 4,
                    marginHorizontal: 8,
                    backgroundColor: lucent.theme().colors.line,
                },
                props.style,
            ]}
        />
    );
}

export interface MenuLabelProps {
    class?: string;
    style?: StyleProp<ViewStyle>;
    testID?: string;
    children?: JSX.Element | string;
}

export function MenuLabel(props: MenuLabelProps): JSX.Element {
    const lucent = useLucent();
    const highlight = MenuHighlightContext();
    return (
        <View
            class={props.class}
            testID={props.testID}
            onMouseEnter={(e) => highlight?.handlePointerHover(null, e.pagePosition)}
            onMouseMove={(e) => highlight?.handlePointerHover(null, e.pagePosition)}
            style={[{ paddingHorizontal: 8, paddingTop: 6, paddingBottom: 4 }, props.style]}
        >
            <If when={typeof props.children === "string"} else={props.children as JSX.Element}>
                <Text
                    style={lucent.textStyle("label", {
                        color: lucent.theme().colors.inkTertiary,
                        numberOfLines: 1,
                    })}
                >
                    {props.children as string}
                </Text>
            </If>
        </View>
    );
}
