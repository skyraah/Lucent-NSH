import { computed, Scroll, signal, Text, View, type JSX, type ViewStyle } from "nsh";
import { Button as BaseButton } from "nsh/base";
import { PanelLeftClose, PanelLeftOpen } from "lucide";
import {
    bindBaseForcePress,
    hoverStateTransition,
    stateTransition,
    transparentOf,
    useForcePress,
} from "../../force";
import { Icon } from "../../icons";
import {
    DISABLED_OPACITY,
    focusRingStyle,
    LUCENT_MOTION,
    LUCENT_RADII,
    LUCENT_SIZES,
    LUCENT_SPACING,
} from "../../theme";
import { createLucentScrollbarTheme } from "../Scrollbar";
import { Tooltip } from "../tooltip";
import { SidebarController } from "./SidebarController";
import { type SidebarProps } from "./sidebarTypes";

export function Sidebar<T extends string = string>(props: SidebarProps<T>): JSX.Element {
    const ctrl = new SidebarController(props);

    return (
        <View
            ref={(r) => ctrl.setRailRef(r)}
            testID={props.testID}
            class={props.class}
            role="navigation"
            accessibilityLabel={props.accessibilityLabel ?? "Navigation"}
            style={[ctrl.railStyle, props.style]}
        >
            {/* 内部容器始终按展开宽度排版并由外层 `overflow: "hidden"` 裁剪，
                收起过程中文字只做淡出而不跟着宽度逐帧换行或挤压变形。 */}
            <View style={{ flex: 1, width: ctrl.expandedWidth }}>
                <If when={props.header !== undefined}>
                    <View>
                        <View style={{ padding: LUCENT_SPACING[2] }}>{props.header}</View>
                        <View
                            style={{
                                height: 1,
                                marginHorizontal: LUCENT_SPACING[2],
                                backgroundColor: ctrl.lucent.theme().colors.line,
                            }}
                        />
                    </View>
                </If>

                <Scroll
                    class="flex-1"
                    scrollbar={createLucentScrollbarTheme(
                        ctrl.lucent.mode(),
                        ctrl.lucent.theme().reducedMotion,
                    )}
                    contentStyle={{
                        padding: LUCENT_SPACING[2],
                        gap: LUCENT_SPACING[3],
                    }}
                >
                    <Each
                        of={props.sections}
                        key={(sec, idx) => sec.id ?? sec.title ?? String(idx)}
                    >
                        {(section) => (
                            <View style={{ gap: LUCENT_SPACING[1] }}>
                                {/* 分组标题区固定 28px 高：折叠时交叉淡出标题并淡入 16px 细线，避免下方导航项上下跳动。 */}
                                <If when={Boolean(section().title)}>
                                    <View
                                        style={{
                                            position: "relative",
                                            height: 28,
                                            justifyContent: "flex-end",
                                            paddingBottom: 4,
                                            paddingHorizontal: 8,
                                        }}
                                    >
                                        <View style={ctrl.labelFadeStyle}>
                                            <Text
                                                style={ctrl.lucent.textStyle("label", {
                                                    color: ctrl.lucent.theme().colors.inkTertiary,
                                                    numberOfLines: 1,
                                                })}
                                            >
                                                {section().title}
                                            </Text>
                                        </View>
                                        <View
                                            style={{
                                                position: "absolute",
                                                left: 8,
                                                top: 14,
                                                width: 16,
                                                height: 1,
                                                backgroundColor: ctrl.lucent.theme().colors.line,
                                                opacity: ctrl.isCollapsed ? 1 : 0,
                                                pointerEvents: "none",
                                                transitionProperty: "opacity",
                                                transitionDuration: ctrl.lucent.theme()
                                                    .reducedMotion
                                                    ? 0
                                                    : LUCENT_MOTION.durationFast,
                                                transitionTimingFunction:
                                                    LUCENT_MOTION.easeStandard,
                                            }}
                                        />
                                    </View>
                                </If>

                                <Each of={section().items} key={(it) => it.value}>
                                    {(item) => {
                                        const hovered = signal(false);
                                        const isSelected = computed(
                                            () => ctrl.activeValue === item().value,
                                        );
                                        const isDisabled = computed(() => Boolean(item().disabled));

                                        const force = useForcePress({
                                            kind: "tab",
                                            markRadius: null,
                                            disabled: isDisabled,
                                        });
                                        const pressBind = bindBaseForcePress(force, {
                                            onHoverChange: (next) => hovered.set(next),
                                        });

                                        const itemFg = computed(() => {
                                            const t = ctrl.lucent.theme();
                                            if (isSelected()) return t.colors.accentText;
                                            if (hovered() && !isDisabled()) return t.colors.ink;
                                            return t.colors.inkSecondary;
                                        });

                                        const rowStyle = computed<ViewStyle>(() => {
                                            const t = ctrl.lucent.theme();
                                            return {
                                                position: "relative",
                                                flexDirection: "row",
                                                alignItems: "center",
                                                height: 32,
                                                width: ctrl.isCollapsed ? 32 : "100%",
                                                paddingHorizontal: 0,
                                                borderRadius: LUCENT_RADII.md,
                                                backgroundColor: isSelected()
                                                    ? t.colors.accentSoft
                                                    : transparentOf(t.colors.accentSoft),
                                                opacity: isDisabled() ? DISABLED_OPACITY : 1,
                                                ...hoverStateTransition(
                                                    hovered() && !isDisabled(),
                                                    force.pressed(),
                                                    "background-color",
                                                ),
                                            };
                                        });

                                        // 悬停与按压色层独立叠在选中底色之上，确保当前已选条目悬停时仍能叠出 fillHover 反馈。
                                        const hoverOverlayStyle = computed<ViewStyle>(() => {
                                            const t = ctrl.lucent.theme();
                                            const down = force.pressed() && !isDisabled();
                                            const over = hovered() && !isDisabled();
                                            return {
                                                position: "absolute",
                                                top: 0,
                                                right: 0,
                                                bottom: 0,
                                                left: 0,
                                                borderRadius: LUCENT_RADII.md,
                                                pointerEvents: "none",
                                                backgroundColor: down
                                                    ? t.colors.fillPressed
                                                    : over
                                                      ? t.colors.fillHover
                                                      : transparentOf(t.colors.fillHover),
                                                ...hoverStateTransition(
                                                    over,
                                                    down,
                                                    "background-color",
                                                ),
                                            };
                                        });

                                        return (
                                            <Tooltip
                                                content={item().label}
                                                placement="right"
                                                offset={8}
                                                delay={300}
                                                disabled={!ctrl.isCollapsed}
                                                wrapperStyle={{
                                                    alignSelf: "stretch",
                                                    width: ctrl.isCollapsed ? 32 : "100%",
                                                }}
                                            >
                                                <View {...pressBind.capture}>
                                                    <BaseButton
                                                        testID={
                                                            props.testID
                                                                ? `${props.testID}-item-${item().value}`
                                                                : undefined
                                                        }
                                                        disabled={isDisabled()}
                                                        selected={isSelected()}
                                                        accessibilityLabel={item().label}
                                                        accessibilityState={{
                                                            current: isSelected()
                                                                ? "page"
                                                                : undefined,
                                                        }}
                                                        {...pressBind.events}
                                                        onPress={() => ctrl.selectItem(item())}
                                                        focusVisibleStyle={focusRingStyle(
                                                            ctrl.lucent.theme(),
                                                            LUCENT_RADII.md,
                                                        )}
                                                        style={rowStyle()}
                                                    >
                                                        <View style={hoverOverlayStyle()} />

                                                        <View
                                                            style={[
                                                                {
                                                                    flex: 1,
                                                                    flexDirection: "row",
                                                                    alignItems: "center",
                                                                    pointerEvents: "none",
                                                                },
                                                                force.scaleStyle(),
                                                            ]}
                                                        >
                                                            {/* 固定 32px 图标槽，在 48px 折叠栏中刚好左右各留 8px 居中。 */}
                                                            <View
                                                                style={{
                                                                    width: 32,
                                                                    height: 32,
                                                                    alignItems: "center",
                                                                    justifyContent: "center",
                                                                    flexShrink: 0,
                                                                }}
                                                            >
                                                                <If when={Boolean(item().icon)}>
                                                                    <Icon
                                                                        icon={item().icon!}
                                                                        size={LUCENT_SIZES.iconMd}
                                                                        color={itemFg()}
                                                                    />
                                                                </If>
                                                            </View>

                                                            <View
                                                                style={[
                                                                    {
                                                                        flex: 1,
                                                                        flexDirection: "row",
                                                                        alignItems: "center",
                                                                        justifyContent:
                                                                            "space-between",
                                                                        paddingRight:
                                                                            LUCENT_SPACING[2],
                                                                        gap: LUCENT_SPACING[2],
                                                                    },
                                                                    ctrl.labelFadeStyle,
                                                                ]}
                                                            >
                                                                <Text
                                                                    style={ctrl.lucent.textStyle(
                                                                        "ui",
                                                                        {
                                                                            color: itemFg(),
                                                                            fontWeight: 500,
                                                                            numberOfLines: 1,
                                                                            flex: 1,
                                                                            ...hoverStateTransition(
                                                                                hovered() &&
                                                                                    !isDisabled(),
                                                                                force.pressed(),
                                                                                "color",
                                                                            ),
                                                                        },
                                                                    )}
                                                                >
                                                                    {item().label}
                                                                </Text>

                                                                <If
                                                                    when={
                                                                        item().badge !== undefined
                                                                    }
                                                                >
                                                                    {item().badge}
                                                                </If>

                                                                <If
                                                                    when={
                                                                        item().badge ===
                                                                            undefined &&
                                                                        item().count !== undefined
                                                                    }
                                                                >
                                                                    <Text
                                                                        style={ctrl.lucent.textStyle(
                                                                            "caption",
                                                                            {
                                                                                color: ctrl.lucent.theme()
                                                                                    .colors
                                                                                    .inkTertiary,
                                                                                fontVariant: [
                                                                                    "tabular-nums",
                                                                                ],
                                                                            },
                                                                        )}
                                                                    >
                                                                        {String(item().count)}
                                                                    </Text>
                                                                </If>
                                                            </View>
                                                        </View>
                                                    </BaseButton>
                                                </View>
                                            </Tooltip>
                                        );
                                    }}
                                </Each>
                            </View>
                        )}
                    </Each>
                </Scroll>

                <If when={props.footer !== undefined || Boolean(props.collapsible)}>
                    <View>
                        <View
                            style={{
                                height: 1,
                                marginHorizontal: LUCENT_SPACING[2],
                                backgroundColor: ctrl.lucent.theme().colors.line,
                            }}
                        />
                        <View
                            style={{
                                padding: LUCENT_SPACING[2],
                                gap: LUCENT_SPACING[1],
                            }}
                        >
                            {props.footer}
                            <If when={Boolean(props.collapsible)}>
                                <Tooltip
                                    content="Expand sidebar"
                                    placement="right"
                                    offset={8}
                                    delay={300}
                                    disabled={!ctrl.isCollapsed}
                                    wrapperStyle={{
                                        alignSelf: "stretch",
                                        width: ctrl.isCollapsed ? 32 : "100%",
                                    }}
                                >
                                    <BaseButton
                                        testID={props.testID ? `${props.testID}-toggle` : undefined}
                                        expanded={!ctrl.isCollapsed}
                                        accessibilityLabel={
                                            ctrl.isCollapsed ? "Expand sidebar" : "Collapse sidebar"
                                        }
                                        onPress={() => ctrl.setCollapsed(!ctrl.isCollapsed)}
                                        hoverStyle={{
                                            backgroundColor: ctrl.lucent.theme().colors.fillHover,
                                        }}
                                        activeStyle={{
                                            backgroundColor: ctrl.lucent.theme().colors.fillPressed,
                                        }}
                                        focusVisibleStyle={focusRingStyle(
                                            ctrl.lucent.theme(),
                                            LUCENT_RADII.md,
                                        )}
                                        style={{
                                            flexDirection: "row",
                                            alignItems: "center",
                                            height: 32,
                                            width: ctrl.isCollapsed ? 32 : "100%",
                                            borderRadius: LUCENT_RADII.md,
                                            ...stateTransition("fast", "background-color"),
                                        }}
                                    >
                                        <View
                                            style={{
                                                width: 32,
                                                height: 32,
                                                alignItems: "center",
                                                justifyContent: "center",
                                                flexShrink: 0,
                                            }}
                                        >
                                            <Icon
                                                icon={
                                                    ctrl.isCollapsed
                                                        ? PanelLeftOpen
                                                        : PanelLeftClose
                                                }
                                                size={LUCENT_SIZES.iconMd}
                                                color={ctrl.lucent.theme().colors.inkSecondary}
                                            />
                                        </View>
                                        <View style={ctrl.labelFadeStyle}>
                                            <Text
                                                style={ctrl.lucent.textStyle("ui", {
                                                    color: ctrl.lucent.theme().colors.inkSecondary,
                                                    numberOfLines: 1,
                                                })}
                                            >
                                                Collapse
                                            </Text>
                                        </View>
                                    </BaseButton>
                                </Tooltip>
                            </If>
                        </View>
                    </View>
                </If>
            </View>
        </View>
    );
}
