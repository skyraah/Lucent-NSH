import { Button as BaseButton } from "nsh/base";
import { split, Text, View, type JSX, type ViewStyle } from "nsh";
import { ForceDensityMark } from "../../force";
import { Icon } from "../../icons";
import { Spinner } from "../Spinner";
import { ButtonController } from "./ButtonController";
import { type ButtonBaseProps } from "./buttonStyle";

const FILL_ABSOLUTE: ViewStyle = {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
};

export function ButtonBase(props: ButtonBaseProps): JSX.Element {
    const ctrl = new ButtonController(props);
    const [baseProps] = split(props, [
        "testID",
        "class",
        "disabled",
        "accessibilityLabel",
        "tooltip",
        "onFocusIn",
        "onFocusOut",
    ]);

    const visualBody = (
        <>
            <View style={ctrl.fillLayerStyle} />
            <ForceDensityMark style={ctrl.force.markStyle()} clipStyle={ctrl.radii} />
            <View style={ctrl.shadowLayerStyle} />
            <View
                style={[ctrl.contentLayerStyle, ctrl.grouped ? ctrl.force.scaleStyle() : undefined]}
            >
                <View style={ctrl.contentRowStyle}>
                    <If when={props.icon}>
                        {(icon) => <Icon icon={icon()} size={ctrl.iconSize} color={ctrl.fg} />}
                    </If>
                    <If when={ctrl.hasLabel && props.shape !== "icon"}>
                        <Text style={ctrl.labelStyle}>{props.children}</Text>
                    </If>
                    <If when={props.trailingIcon}>
                        {(icon) => <Icon icon={icon()} size={ctrl.iconSize} color={ctrl.fg} />}
                    </If>
                </View>
                <If when={props.loading}>
                    <View
                        style={[FILL_ABSOLUTE, { alignItems: "center", justifyContent: "center" }]}
                    >
                        <Spinner size={ctrl.metrics.icon} color={ctrl.fg} />
                    </View>
                </If>
            </View>
        </>
    );

    return (
        <View {...ctrl.pressBind.capture} style={{ flexDirection: "row", flexShrink: 0 }}>
            <BaseButton
                {...baseProps}
                {...ctrl.pressBind.events}
                busy={props.loading}
                expanded={ctrl.expanded}
                hasPopup={ctrl.hasPopup}
                focusVisibleStyle={ctrl.focusVisibleStyle}
                style={[ctrl.outerStyle, props.style]}
                onPress={() => ctrl.handlePress()}
            >
                <If when={!ctrl.grouped} else={visualBody}>
                    <View
                        style={[
                            {
                                position: "relative",
                                flexGrow: 1,
                                flexDirection: "row",
                                alignSelf: "stretch",
                                pointerEvents: "none",
                            },
                            ctrl.force.scaleStyle(),
                        ]}
                    >
                        {visualBody}
                    </View>
                </If>
            </BaseButton>
        </View>
    );
}
