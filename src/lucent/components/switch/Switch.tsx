import { View, type JSX } from "nsh";
import { Switch as BaseSwitch } from "nsh/base";
import { ChoiceLabel } from "../../internal/ChoiceLabel";
import { DISABLED_OPACITY, LUCENT_RADII, LUCENT_SPACING } from "../../theme";
import { SwitchController } from "./SwitchController";
import { type SwitchProps } from "./switchTypes";

export function Switch(props: SwitchProps): JSX.Element {
    const ctrl = new SwitchController(props);

    return (
        <View
            ref={(r) => ctrl.setTrackWrapRef(r)}
            testID={props.testID ? `${props.testID}-wrap` : undefined}
            class={props.class}
            style={[
                {
                    flexDirection: "row",
                    alignItems: props.description ? "flex-start" : "center",
                    gap: LUCENT_SPACING[2],
                    opacity: props.disabled ? DISABLED_OPACITY : 1,
                },
                props.style,
            ]}
            panActivation={{ activeOffsetX: 3, failOffsetY: 16 }}
            onTouchStartCapture={(e) => ctrl.handleTouchStart(e)}
            onTouchMoveCapture={(e) => ctrl.handleTouchMove(e)}
            onTouchEndCapture={() => ctrl.handleTouchEnd(false)}
            onTouchCancelCapture={() => ctrl.handleTouchEnd(true)}
            onPanStart={(e) => ctrl.handlePanStart(e)}
            onPanEnd={(e) => ctrl.handlePanEnd(e)}
            onMouseLeave={() => ctrl.handleMouseLeave()}
        >
            <BaseSwitch
                testID={props.testID}
                checked={ctrl.checked}
                disabled={props.disabled}
                hitSlop={6}
                accessibilityLabel={props.accessibilityLabel ?? props.label}
                onChange={(e) => ctrl.handleBaseChange(e.checked)}
                focusVisibleStyle={ctrl.focusVisibleStyle}
                style={{
                    borderRadius: LUCENT_RADII.full,
                    flexShrink: 0,
                    marginTop: props.description ? 2 : 0,
                }}
                trackStyle={ctrl.trackStyle}
                thumbStyle={ctrl.thumbStyle}
            />

            <ChoiceLabel
                label={props.label}
                description={props.description}
                onPress={() => ctrl.handleLabelPress()}
            />
        </View>
    );
}
