import { Text, View, type JSX } from "nsh";
import { Toggle as BaseToggle } from "nsh/base";
import { ForceDensityMark } from "../../force";
import { Icon } from "../../icons";
import { DISABLED_OPACITY } from "../../theme";
import { Tooltip } from "../tooltip";
import { type ToggleProps } from "./toggleContext";
import { ToggleController } from "./ToggleController";

export function Toggle(props: ToggleProps): JSX.Element {
    const ctrl = new ToggleController(props);

    const button = (
        <View {...ctrl.pressBind.capture}>
            <BaseToggle
                testID={props.testID}
                class={props.class}
                pressed={ctrl.isSelected}
                disabled={ctrl.isDisabled}
                accessibilityLabel={props.accessibilityLabel ?? props.label}
                onChange={(e) => ctrl.handleToggle(e.pressed)}
                {...ctrl.pressBind.events}
                focusVisibleStyle={ctrl.focusVisibleStyle}
                style={[
                    {
                        borderRadius: ctrl.metrics.radius,
                        opacity: ctrl.isDisabled ? DISABLED_OPACITY : 1,
                    },
                    props.style,
                ]}
            >
                <View style={[ctrl.force.scaleStyle(), { pointerEvents: "none" }]}>
                    <View
                        testID={props.testID ? `${props.testID}-face` : undefined}
                        style={ctrl.faceStyle}
                    >
                        <View style={ctrl.overlayTintStyle} />
                        <ForceDensityMark
                            style={ctrl.force.markStyle()}
                            borderRadius={ctrl.metrics.radius}
                        />

                        <If when={Boolean(props.icon)}>
                            <Icon
                                icon={props.icon!}
                                size={ctrl.metrics.iconSize}
                                color={ctrl.contentColor}
                            />
                        </If>

                        <If when={Boolean(props.label)}>
                            <Text
                                style={ctrl.lucent.textStyle(
                                    ctrl.resolvedSize === "lg" ? "body" : "ui",
                                    {
                                        color: ctrl.contentColor,
                                        fontWeight: 500,
                                    },
                                )}
                            >
                                {props.label}
                            </Text>
                        </If>

                        {props.children}
                    </View>
                </View>
            </BaseToggle>
        </View>
    );

    if (ctrl.isIconOnly && props.accessibilityLabel) {
        return (
            <Tooltip
                content={props.accessibilityLabel}
                placement="top"
                delay={500}
                disabled={ctrl.isDisabled}
            >
                {button}
            </Tooltip>
        );
    }

    return button;
}
