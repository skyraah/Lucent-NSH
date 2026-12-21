/** 24px 高的标签片，支持纯展示、基于 `nsh/base` `Toggle` 的可切换筛选，以及基于 `Button` 的可移除模式。 */

import { Button as BaseButton, Toggle as BaseToggle } from "nsh/base";
import { X } from "lucide";
import { computed, signal, Text, View, type JSX, type StyleProp, type ViewStyle } from "nsh";
import { bindBaseForcePress, hoverStateTransition, transparentOf, useForcePress } from "../force";
import { Icon, type LucideIconNode } from "../icons";
import { DISABLED_OPACITY, focusRingStyle, useLucent } from "../theme";
import { badgeToneLook, type BadgeTone } from "./Badge";

export interface TagProps {
    children?: JSX.Element;
    /** 复用 `Badge` 色调表（状态色表达状态，`glow` / `sky` / `neutral` 仅作分类）。 */
    tone?: BadgeTone;
    icon?: LucideIconNode;
    /** 传入后变为切换筛选标签：未选中为发丝线边框，选中为淡底。 */
    selected?: boolean;
    onSelectedChange?: (selected: boolean) => void;
    /** 传入后显示关闭按钮，并支持 Backspace / Delete 移除。 */
    onRemove?: () => void;
    /** 移除按钮的无障碍标签，默认使用 `"Remove"`。 */
    removeLabel?: string;
    disabled?: boolean;
    class?: string;
    style?: StyleProp<ViewStyle>;
    testID?: string;
}

/** 渲染 24px 高的标签片，支持纯展示、切换筛选与可移除三种模式。 */
export function Tag(props: TagProps): JSX.Element {
    const lucent = useLucent();
    const hovered = signal(false);
    const removeHovered = signal(false);
    const removePressed = signal(false);

    const isToggle = () => props.selected !== undefined;
    const blocked = () => Boolean(props.disabled);
    const isRemovable = () => props.onRemove !== undefined && !blocked();
    const toggleEnabled = () => isToggle() && !blocked() && props.onSelectedChange !== undefined;

    const force = useForcePress({
        kind: "tab",
        markRadius: null,
        disabled: () => !toggleEnabled(),
    });
    const pressBind = bindBaseForcePress(force, {
        onHoverChange: (next) => hovered.set(next),
    });

    const look = computed(() => badgeToneLook(props.tone ?? "neutral", lucent.theme().colors));
    const unselected = () => isToggle() && !props.selected;

    const fgColor = computed(() => {
        const c = lucent.theme().colors;
        if (unselected()) {
            return hovered() && toggleEnabled() ? c.ink : c.inkSecondary;
        }
        return look().softText;
    });

    const containerStyle = computed<ViewStyle>(() => {
        const t = lucent.theme();
        const c = t.colors;
        const isUnselected = unselected();
        const pressed = toggleEnabled() && force.pressed();
        const over = hovered() && toggleEnabled();

        const bg = isUnselected
            ? pressed
                ? c.fillPressed
                : over
                  ? c.fillHover
                  : transparentOf(c.fillHover)
            : look().softFill;

        return {
            height: 24,
            flexDirection: "row",
            alignItems: "center",
            gap: 4,
            paddingLeft: 8,
            paddingRight: isRemovable() ? 3 : 8,
            borderRadius: t.radii.sm,
            backgroundColor: bg,
            ...(isUnselected ? { borderWidth: 1, borderColor: c.lineStrong } : {}),
            ...(props.disabled ? { opacity: DISABLED_OPACITY } : {}),
            ...hoverStateTransition(over, pressed, "background-color, border-color, color"),
        };
    });

    const removeButtonStyle = computed<ViewStyle>(() => {
        const c = lucent.theme().colors;
        const over = removeHovered();
        const down = removePressed();
        return {
            width: 18,
            height: 18,
            alignItems: "center",
            justifyContent: "center",
            borderRadius: lucent.theme().radii.xs,
            backgroundColor: down ? c.fillPressed : over ? c.fillHover : transparentOf(c.fillHover),
            ...hoverStateTransition(over, down, "background-color"),
        };
    });

    const textStyle = computed(() =>
        lucent.textStyle("caption", {
            color: fgColor(),
            numberOfLines: 1,
            ...hoverStateTransition(hovered() && toggleEnabled(), force.pressed(), "color"),
        }),
    );

    const focusVisibleStyle = computed<ViewStyle>(() =>
        focusRingStyle(lucent.theme(), lucent.theme().radii.sm),
    );

    const renderContent = () => (
        <>
            <If when={props.icon}>
                {(icon) => <Icon icon={icon()} size="sm" color={fgColor()} />}
            </If>
            <Text style={textStyle()}>{props.children}</Text>
            <If when={isRemovable()}>
                <BaseButton
                    focusable={false}
                    disabled={blocked()}
                    accessibilityLabel={props.removeLabel ?? "Remove"}
                    testID={props.testID ? `${props.testID}-remove` : undefined}
                    style={removeButtonStyle()}
                    onMouseEnter={() => removeHovered.set(true)}
                    onMouseLeave={() => {
                        removeHovered.set(false);
                        removePressed.set(false);
                    }}
                    onPressDown={() => removePressed.set(true)}
                    onPressUp={() => removePressed.set(false)}
                    onPress={() => {
                        if (!blocked()) props.onRemove?.();
                    }}
                >
                    <Icon icon={X} size="sm" color={fgColor()} />
                </BaseButton>
            </If>
        </>
    );

    return (
        <If
            when={isToggle()}
            else={
                <View
                    testID={props.testID}
                    class={props.class}
                    focusable={isRemovable()}
                    focusVisibleStyle={isRemovable() ? focusVisibleStyle() : undefined}
                    onMouseEnter={() => hovered.set(true)}
                    onMouseLeave={() => hovered.set(false)}
                    onKeyDown={(e) => {
                        if (isRemovable() && (e.key === "Backspace" || e.key === "Delete")) {
                            props.onRemove?.();
                        }
                    }}
                    style={[containerStyle(), props.style]}
                >
                    {renderContent()}
                </View>
            }
        >
            <View
                {...pressBind.capture}
                onKeyDown={(e) => {
                    if (isRemovable() && (e.key === "Backspace" || e.key === "Delete")) {
                        props.onRemove?.();
                    }
                }}
            >
                <BaseToggle
                    testID={props.testID}
                    class={props.class}
                    pressed={Boolean(props.selected)}
                    disabled={!toggleEnabled()}
                    focusVisibleStyle={toggleEnabled() ? focusVisibleStyle() : undefined}
                    {...pressBind.events}
                    onChange={(e) => {
                        if (toggleEnabled()) {
                            props.onSelectedChange?.(e.pressed);
                        }
                    }}
                    style={[{ borderRadius: lucent.theme().radii.sm }, props.style]}
                >
                    <View style={toggleEnabled() ? force.scaleStyle() : undefined}>
                        <View style={containerStyle()}>{renderContent()}</View>
                    </View>
                </BaseToggle>
            </View>
        </If>
    );
}
