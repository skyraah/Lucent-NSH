import { computed, signal, Text, View, type JSX, type ViewStyle } from "nsh";
import { Tab as BaseTab, Tabs as BaseTabs } from "nsh/base";
import { hoverStateTransition, pressTransition, springTransition } from "../../force";
import { Icon } from "../../icons";
import { DISABLED_OPACITY } from "../../theme";
import { SegmentedControlController } from "./SegmentedControlController";
import { type SegmentedControlProps } from "./segmentedTypes";

export function SegmentedControl<T extends string = string>(
    props: SegmentedControlProps<T>,
): JSX.Element {
    const ctrl = new SegmentedControlController(props);

    return (
        <View
            testID={props.testID}
            class={props.class}
            panActivation={{ activeOffsetX: 4, failOffsetY: 16 }}
            onTouchStartCapture={(e) => ctrl.handleTouchStart(e)}
            onTouchMoveCapture={(e) => ctrl.handleTouchMove(e)}
            onTouchEndCapture={() => ctrl.finishDrag(false)}
            onTouchCancelCapture={() => ctrl.finishDrag(true)}
            onPanStart={(e) => ctrl.handlePanStart(e)}
            onPanEnd={(e) => ctrl.handlePanEnd(e)}
            style={[
                {
                    position: "relative",
                    flexDirection: "row",
                    alignItems: "stretch",
                    alignSelf: props.block ? "stretch" : "flex-start",
                    height: ctrl.metrics.height,
                    padding: ctrl.hair,
                    borderRadius: ctrl.metrics.outerRadius,
                    backgroundColor: ctrl.lucent.theme().colors.track,
                    opacity: props.disabled ? DISABLED_OPACITY : 1,
                },
                props.style,
            ]}
        >
            <View
                ref={(r) => ctrl.setThumbRef(r)}
                testID={props.testID ? `${props.testID}-thumb` : undefined}
                style={ctrl.thumbStyle}
            />

            <BaseTabs
                orientation="horizontal"
                accessibilityLabel={props.accessibilityLabel}
                style={{
                    flexDirection: "row",
                    alignItems: "stretch",
                    flex: props.block ? 1 : undefined,
                }}
            >
                <Each of={props.items} key={(it) => it.value}>
                    {(item) => {
                        const hovered = signal(false);
                        const isSelected = computed(() => ctrl.litValue === item().value);
                        const isItemDisabled = computed(() =>
                            Boolean(props.disabled || item().disabled),
                        );
                        const isPressed = computed(() => ctrl.pressedValue === item().value);

                        const contentColor = computed(() => {
                            const c = ctrl.lucent.theme().colors;
                            if (isSelected() || (hovered() && !isItemDisabled())) return c.ink;
                            return c.inkSecondary;
                        });

                        const itemScaleStyle = computed<ViewStyle>(() => {
                            const t = ctrl.lucent.theme();
                            const pressScale =
                                isPressed() && !t.reducedMotion ? 1 - (1 - 0.96) * t.force : 1;
                            const transition = isPressed()
                                ? pressTransition("transform", t.reducedMotion)
                                : springTransition(t.mode, "transform", t.reducedMotion);
                            return {
                                flexDirection: "row",
                                alignItems: "center",
                                justifyContent: "center",
                                gap: 6,
                                pointerEvents: "none",
                                transform: t.reducedMotion ? undefined : [{ scale: pressScale }],
                                ...transition,
                            };
                        });

                        const itemStyle = computed<ViewStyle>(() => {
                            const m = ctrl.metrics;
                            return {
                                flex: props.block ? 1 : undefined,
                                flexDirection: "row",
                                alignItems: "center",
                                justifyContent: "center",
                                height: "100%",
                                paddingHorizontal: m.paddingHorizontal,
                                borderRadius: m.innerRadius,
                                opacity: item().disabled && !props.disabled ? DISABLED_OPACITY : 1,
                            };
                        });

                        return (
                            // 外层 View 负责测量每项相对容器的 bounds 并捕获按下坐标，避免直接缩 BaseTab 导致命中区与焦点框跟随缩小。
                            <View
                                onLayout={(e) => ctrl.recordLayout(item().value, e.bounds)}
                                onTouchStartCapture={(e) =>
                                    ctrl.handleItemTouchStart(item().value, isItemDisabled(), e)
                                }
                                onTouchEndCapture={() => ctrl.releaseItemPress()}
                                onTouchCancelCapture={() => ctrl.releaseItemPress()}
                                style={{
                                    flex: props.block ? 1 : undefined,
                                    height: "100%",
                                }}
                            >
                                <BaseTab
                                    testID={
                                        props.testID
                                            ? `${props.testID}-item-${item().value}`
                                            : undefined
                                    }
                                    selected={ctrl.selectedValue === item().value}
                                    disabled={isItemDisabled()}
                                    accessibilityLabel={item().label ?? item().value}
                                    focusVisibleStyle={ctrl.focusVisibleStyle}
                                    onMouseEnter={() => hovered.set(true)}
                                    onMouseLeave={() => {
                                        hovered.set(false);
                                        if (isPressed()) {
                                            ctrl.releaseItemPress();
                                        }
                                    }}
                                    onMouseUp={() => ctrl.releaseItemPress()}
                                    onPress={() =>
                                        ctrl.handleItemPress(item().value, isItemDisabled())
                                    }
                                    style={itemStyle()}
                                >
                                    <View style={itemScaleStyle()}>
                                        <If when={Boolean(item().icon)}>
                                            <Icon
                                                icon={item().icon!}
                                                size={ctrl.metrics.iconSize}
                                                color={contentColor()}
                                            />
                                        </If>
                                        <If when={Boolean(item().label)}>
                                            <Text
                                                style={ctrl.lucent.textStyle("ui", {
                                                    color: contentColor(),
                                                    ...hoverStateTransition(
                                                        hovered() && !isItemDisabled(),
                                                        isPressed(),
                                                        "color",
                                                    ),
                                                })}
                                            >
                                                {item().label}
                                            </Text>
                                        </If>
                                    </View>
                                </BaseTab>
                            </View>
                        );
                    }}
                </Each>
            </BaseTabs>
        </View>
    );
}
