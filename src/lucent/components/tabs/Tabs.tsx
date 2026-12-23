import { computed, signal, Text, View, type JSX, type ViewStyle } from "nsh";
import { Tab as BaseTab, Tabs as BaseTabs } from "nsh/base";
import { hoverStateTransition, transparentOf, useForcePress } from "../../force";
import { Icon } from "../../icons";
import { DISABLED_OPACITY, LUCENT_SIZES, LUCENT_SPACING } from "../../theme";
import { TabsController } from "./TabsController";
import { type TabsProps } from "./tabsTypes";

export function Tabs<T extends string = string>(props: TabsProps<T>): JSX.Element {
    const ctrl = new TabsController(props);

    return (
        <View
            testID={props.testID ? `${props.testID}-root` : undefined}
            class={props.class}
            style={[
                {
                    position: "relative",
                    height: ctrl.isPill ? 28 : 40,
                    borderBottomWidth: ctrl.isPill ? 0 : 1,
                    borderStyle: "solid",
                    borderBottomColor: ctrl.lucent.theme().colors.line,
                },
                props.style,
            ]}
        >
            {/* 指示条与 BaseTabs 共享内层定位容器，外部传入 paddingHorizontal 时底线仍通栏且指示条不会偏移。 */}
            <View style={{ position: "relative", height: "100%" }}>
                <View
                    ref={(r) => ctrl.setIndicatorRef(r)}
                    testID={props.testID ? `${props.testID}-indicator` : undefined}
                    style={ctrl.indicatorStyle}
                />

                <BaseTabs
                    testID={props.testID}
                    orientation="horizontal"
                    accessibilityLabel={props.accessibilityLabel}
                    style={{
                        flexDirection: "row",
                        alignItems: "center",
                        height: "100%",
                        gap: ctrl.isPill ? LUCENT_SPACING.hair : LUCENT_SPACING[1],
                    }}
                >
                    <Each of={props.items} key={(it) => it.value}>
                        {(item) => {
                            const hovered = signal(false);
                            const isSelected = computed(() => ctrl.activeValue === item().value);
                            const isDisabled = computed(() => Boolean(item().disabled));

                            const force = useForcePress({
                                kind: "tab",
                                markRadius: null,
                                disabled: isDisabled,
                            });

                            const tabTextColor = computed(() => {
                                const t = ctrl.lucent.theme();
                                if (isSelected() || (hovered() && !isDisabled()))
                                    return t.colors.ink;
                                return t.colors.inkSecondary;
                            });

                            // underline 变体悬停只提亮文字不画底色；pill 变体仅在未选项悬停时填充 fillHover，
                            // 起态使用 transparentOf 与悬停色保持同 RGB 以免过渡经过暗边。
                            const tabFaceStyle = computed<ViewStyle>(() => {
                                const t = ctrl.lucent.theme();
                                const over = hovered() && !isSelected() && !isDisabled();
                                return {
                                    position: "relative",
                                    flexDirection: "row",
                                    alignItems: "center",
                                    justifyContent: "center",
                                    gap: 6,
                                    height: ctrl.isPill ? 28 : 40,
                                    paddingHorizontal: LUCENT_SPACING[3],
                                    borderRadius: ctrl.tabRadius,
                                    backgroundColor:
                                        ctrl.isPill && over
                                            ? t.colors.fillHover
                                            : transparentOf(t.colors.fillHover),
                                    pointerEvents: "none",
                                    ...hoverStateTransition(
                                        over,
                                        force.pressed(),
                                        "background-color",
                                    ),
                                };
                            });

                            return (
                                <View
                                    onLayout={(e) => {
                                        ctrl.recordTabLayout(item().value, e.bounds);
                                        force.handlers.onLayout(e);
                                    }}
                                    onTouchStartCapture={(e) =>
                                        force.pressDown({ x: e.locationX, y: e.locationY })
                                    }
                                    onTouchEndCapture={() => force.release()}
                                    onTouchCancelCapture={() => force.release()}
                                >
                                    <BaseTab
                                        testID={
                                            props.testID
                                                ? `${props.testID}-tab-${item().value}`
                                                : undefined
                                        }
                                        selected={isSelected()}
                                        disabled={isDisabled()}
                                        accessibilityLabel={item().label}
                                        onPress={() => ctrl.selectTab(item().value)}
                                        onMouseEnter={() => hovered.set(true)}
                                        onMouseMove={force.handlers.onMouseMove}
                                        onMouseLeave={() => {
                                            hovered.set(false);
                                            force.release();
                                        }}
                                        onMouseUp={() => force.release()}
                                        focusVisibleStyle={ctrl.focusVisibleStyle}
                                        style={{
                                            borderRadius: ctrl.tabRadius,
                                            opacity: isDisabled() ? DISABLED_OPACITY : 1,
                                        }}
                                    >
                                        <View
                                            style={[force.scaleStyle(), { pointerEvents: "none" }]}
                                        >
                                            <View style={tabFaceStyle()}>
                                                <If when={Boolean(item().icon)}>
                                                    <Icon
                                                        icon={item().icon!}
                                                        size={LUCENT_SIZES.iconMd}
                                                        color={tabTextColor()}
                                                    />
                                                </If>
                                                <Text
                                                    style={ctrl.lucent.textStyle("ui", {
                                                        color: tabTextColor(),
                                                        fontWeight: 500,
                                                        ...hoverStateTransition(
                                                            hovered() && !isDisabled(),
                                                            force.pressed(),
                                                            "color",
                                                        ),
                                                    })}
                                                >
                                                    {item().label}
                                                </Text>
                                                <If when={item().count !== undefined}>
                                                    <Text
                                                        style={ctrl.lucent.textStyle("caption", {
                                                            color: ctrl.lucent.theme().colors
                                                                .inkTertiary,
                                                            fontVariant: ["tabular-nums"],
                                                        })}
                                                    >
                                                        {String(item().count)}
                                                    </Text>
                                                </If>
                                            </View>
                                        </View>
                                    </BaseTab>
                                </View>
                            );
                        }}
                    </Each>
                </BaseTabs>
            </View>
        </View>
    );
}
