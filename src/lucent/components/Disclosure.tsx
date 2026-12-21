/** Lucent 折叠展开面板，基于 `nsh/base` `Collapsible` 薄封装，带弹簧展开与旋转箭头。 */

import { computed, signal, Text, View, type JSX, type StyleProp, type ViewStyle } from "nsh";
import { Button as BaseButton, Collapsible as BaseCollapsible } from "nsh/base";
import { ChevronRight } from "lucide";
import { hoverStateTransition, transparentOf } from "../force";
import { Icon, type LucideIconNode } from "../icons";
import { useControllable } from "../internal/useControllable";
import {
    focusRingStyle,
    LUCENT_MOTION,
    LUCENT_RADII,
    LUCENT_SIZES,
    LUCENT_SPACING,
    useLucent,
} from "../theme";

export interface DisclosureProps {
    title?: string | JSX.Element;
    /** `title` 别名。 */
    label?: string;
    description?: string;
    /** 位于旋转箭头之后的前导 Lucide 图标。 */
    icon?: LucideIconNode;
    open?: boolean;
    defaultOpen?: boolean;
    onOpenChange?: (open: boolean) => void;
    /** 是否使用 1px `line` 边框与卡片背景包裹（默认 `false`，保持透明无框行）。 */
    bordered?: boolean;
    disabled?: boolean;
    class?: string;
    style?: StyleProp<ViewStyle>;
    contentClass?: string;
    contentStyle?: StyleProp<ViewStyle>;
    testID?: string;
    accessibilityLabel?: string;
    children?: JSX.Element;
}

/**
 * Lucent 折叠展开面板，支持弹簧内容展开与旋转箭头指示。
 *
 * 基于 `nsh/base` 的 `Collapsible` 薄封装，使用主题弹簧平滑展开内容，
 * 并配合旋转的 `chevron-right` 箭头图标。
 */
export function Disclosure(props: DisclosureProps): JSX.Element {
    const lucent = useLucent();
    const openState = useControllable<boolean>({
        value: () => (props.open === undefined ? undefined : Boolean(props.open)),
        defaultValue: Boolean(props.defaultOpen),
    });
    const hovered = signal(false);
    const pressed = signal(false);

    const isOpen = openState.value;
    const isDisabled = computed(() => Boolean(props.disabled));
    const isBordered = computed(() => Boolean(props.bordered));

    const toggle = () => {
        if (isDisabled()) return;
        const next = !isOpen();
        openState.setValue(next);
        props.onOpenChange?.(next);
    };

    const headingTitle = computed(() => props.title ?? props.label);

    const chevronStyle = computed<ViewStyle>(() => {
        const t = lucent.theme();
        const open = isOpen();
        return {
            transform: [{ rotate: open ? "90deg" : "0deg" }],
            transitionProperty: t.reducedMotion ? "none" : "transform",
            transitionDuration: t.reducedMotion
                ? 0
                : open
                  ? LUCENT_MOTION.durationSlow
                  : Math.round(LUCENT_MOTION.durationSlow * 0.7),
            transitionTimingFunction: open ? LUCENT_MOTION.easeOut : LUCENT_MOTION.easeIn,
        };
    });

    const triggerStyle = computed<ViewStyle>(() => {
        const t = lucent.theme();
        const over = hovered() && !isDisabled();
        const down = pressed() && !isDisabled();
        return {
            position: "relative",
            flexDirection: "row",
            alignItems: "center",
            gap: LUCENT_SPACING[2],
            minHeight: 36,
            paddingHorizontal: isBordered() ? LUCENT_SPACING[3] : LUCENT_SPACING[2],
            paddingVertical: props.description ? 6 : 0,
            borderRadius: isBordered() ? LUCENT_RADII.lg - 1 : LUCENT_RADII.md,
            backgroundColor: down
                ? t.colors.fillPressed
                : over
                  ? t.colors.fillHover
                  : transparentOf(t.colors.fillHover),
            ...hoverStateTransition(over, down, "background-color"),
        };
    });

    const rootStyle = computed<ViewStyle>(() => {
        const t = lucent.theme();
        return isBordered()
            ? {
                  backgroundColor: t.colors.surface,
                  borderWidth: 1,
                  borderStyle: "solid",
                  borderColor: t.colors.line,
                  borderRadius: LUCENT_RADII.lg,
              }
            : {};
    });

    return (
        <BaseCollapsible
            testID={props.testID}
            class={props.class}
            style={[rootStyle(), props.style]}
            open={isOpen()}
            reveal={!lucent.theme().reducedMotion}
            revealSpring={{
                stiffness: lucent.theme().motion.springStiffness,
                damping: lucent.theme().springDamping,
                mass: 1,
            }}
            content={
                <View
                    testID={props.testID ? `${props.testID}-content` : undefined}
                    class={props.contentClass}
                    style={[
                        isBordered()
                            ? {
                                  paddingHorizontal: LUCENT_SPACING[3],
                                  paddingTop: LUCENT_SPACING[2],
                                  paddingBottom: LUCENT_SPACING[3],
                                  borderTopWidth: 1,
                                  borderStyle: "solid",
                                  borderTopColor: lucent.theme().colors.line,
                              }
                            : {},
                        props.contentStyle,
                    ]}
                >
                    {props.children}
                </View>
            }
        >
            <BaseButton
                testID={props.testID ? `${props.testID}-trigger` : undefined}
                disabled={isDisabled()}
                expanded={isOpen()}
                accessibilityLabel={
                    props.accessibilityLabel ??
                    (typeof headingTitle() === "string"
                        ? (headingTitle() as string)
                        : "Toggle section")
                }
                onPressDown={() => {
                    if (!isDisabled()) pressed.set(true);
                }}
                onPressUp={() => pressed.set(false)}
                onPress={toggle}
                onMouseEnter={() => hovered.set(true)}
                onMouseLeave={() => {
                    hovered.set(false);
                    pressed.set(false);
                }}
                focusVisibleStyle={focusRingStyle(
                    lucent.theme(),
                    isBordered() ? LUCENT_RADII.lg - 1 : LUCENT_RADII.md,
                )}
                style={triggerStyle()}
            >
                <View style={chevronStyle()}>
                    <Icon
                        icon={ChevronRight}
                        size={LUCENT_SIZES.iconMd}
                        color={
                            isDisabled()
                                ? lucent.theme().colors.inkDisabled
                                : lucent.theme().colors.inkSecondary
                        }
                    />
                </View>

                <If when={Boolean(props.icon)}>
                    <Icon
                        icon={props.icon!}
                        size={LUCENT_SIZES.iconMd}
                        color={
                            isDisabled()
                                ? lucent.theme().colors.inkDisabled
                                : lucent.theme().colors.inkSecondary
                        }
                    />
                </If>

                <View style={{ flex: 1, gap: 2 }}>
                    <If
                        when={typeof headingTitle() === "string"}
                        else={headingTitle() as JSX.Element}
                    >
                        <Text
                            style={lucent.textStyle("ui", {
                                color: isDisabled()
                                    ? lucent.theme().colors.inkDisabled
                                    : lucent.theme().colors.ink,
                                fontWeight: 500,
                            })}
                        >
                            {headingTitle() as string}
                        </Text>
                    </If>

                    <If when={Boolean(props.description)}>
                        <Text
                            style={lucent.textStyle("caption", {
                                color: isDisabled()
                                    ? lucent.theme().colors.inkDisabled
                                    : lucent.theme().colors.inkSecondary,
                            })}
                        >
                            {props.description}
                        </Text>
                    </If>
                </View>
            </BaseButton>
        </BaseCollapsible>
    );
}
