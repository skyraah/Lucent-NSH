import {
    cleanup,
    computed,
    signal,
    split,
    Text,
    View,
    type AccessibilityRole,
    type JSX,
    type MouseEvent,
    type StyleProp,
    type ViewRef,
    type ViewStyle,
} from "nsh";
import { Check } from "lucide";
import { Icon, isLucideIconNode, type LucideIconNode } from "../../icons";
import { useLucent } from "../../theme";
import { MenuControllerContext, MenuHighlightContext } from "./menuContext";

let nextItemId = 0;

export interface MenuItemProps {
    icon?: LucideIconNode | JSX.Element;
    shortcut?: string;
    /** 传入布尔值时作为可勾选项，`true` 显示前置对勾。 */
    checked?: boolean | null;
    /** 危险操作样式，将文案与图标染成危险色。 */
    destructive?: boolean;
    disabled?: boolean;
    /** 最小行高（pt），默认 `32`。 */
    height?: number;
    /** 选中后是否自动关闭所属菜单链，默认 `true`。 */
    closeOnSelect?: boolean;
    role?: AccessibilityRole | null;
    accessibilityLabel?: string | null;
    accessibilityDescription?: string | null;
    /** 内部高亮协调标识；未传时自动分配。 */
    itemId?: string;
    onSelect?: () => void;
    onMouseEnter?: (event: MouseEvent) => void;
    onMouseMove?: (event: MouseEvent) => void;
    onMouseLeave?: (event: MouseEvent) => void;
    ref?: (ref: ViewRef) => void;
    class?: string;
    style?: StyleProp<ViewStyle>;
    testID?: string;
    children?: JSX.Element;
}

export function MenuItem(props: MenuItemProps): JSX.Element {
    const lucent = useLucent();
    const highlight = MenuHighlightContext();
    const controller = MenuControllerContext();
    const itemId = props.itemId ?? `lucent-menu-item-${++nextItemId}`;

    const [own] = split(props, [
        "itemId",
        "icon",
        "shortcut",
        "checked",
        "destructive",
        "disabled",
        "height",
        "closeOnSelect",
        "role",
        "accessibilityLabel",
        "accessibilityDescription",
        "onSelect",
        "onMouseEnter",
        "onMouseMove",
        "onMouseLeave",
        "ref",
        "class",
        "style",
        "testID",
        "children",
    ]);

    const hovered = signal(false);
    const localPressed = signal(false);
    const hasOwnLeading = computed<boolean>(
        () => Boolean(own.icon) || (own.checked !== undefined && own.checked !== null),
    );

    // 同一菜单作用域内只要任意一项带有图标或勾选态，所有兄弟项都会预留 16px 前导槽位对齐文案；
    // 卸载时注销登记，防止动态移除带图标项后整列仍留出空白。
    highlight?.registerLeading(itemId, hasOwnLeading());
    cleanup(() => {
        highlight?.clearActive(itemId);
        highlight?.registerLeading(itemId, false);
        highlight?.unregisterRect(itemId);
    });

    const showLeadingSlot = computed<boolean>(
        () => hasOwnLeading() || Boolean(highlight?.hasLeading),
    );
    const isHighlighted = computed<boolean>(() =>
        highlight ? highlight.activeId === itemId : hovered(),
    );

    const textColor = computed<string>(() => {
        const t = lucent.theme();
        if (own.disabled) return t.colors.inkDisabled;
        if (own.destructive) return t.colors.danger;
        return t.colors.ink;
    });

    const iconColor = computed<string>(() => {
        const t = lucent.theme();
        if (own.disabled) return t.colors.inkDisabled;
        if (own.destructive) return t.colors.danger;
        return isHighlighted() ? t.colors.ink : t.colors.inkSecondary;
    });

    const itemStyle = computed<ViewStyle>(() => {
        const t = lucent.theme();
        // 在 MenuSurface 内背景由共享高亮条绘制，自身保持透明；独立渲染时回退到自身背景色。
        const fallbackBg =
            !highlight && !own.disabled
                ? localPressed()
                    ? t.colors.fillPressed
                    : hovered()
                      ? t.colors.fillHover
                      : "transparent"
                : "transparent";
        return {
            minHeight: own.height ?? 32,
            paddingHorizontal: 8,
            paddingVertical: 4,
            borderRadius: t.radii.md,
            flexDirection: "row",
            alignItems: "center",
            gap: 8,
            backgroundColor: fallbackBg,
        };
    });

    function handleSelect(): void {
        if (own.disabled) return;
        own.onSelect?.();
        if (own.closeOnSelect !== false) {
            controller?.closeMenu("select");
        }
    }

    const resolvedRole = computed<AccessibilityRole>(() => {
        if (own.role) return own.role;
        if (own.checked !== undefined && own.checked !== null) return "menuitemcheckbox";
        return "menuitem";
    });

    function isCheckable(): boolean {
        return own.checked !== undefined && own.checked !== null;
    }

    return (
        <View
            ref={own.ref}
            testID={own.testID}
            class={own.class}
            role={resolvedRole()}
            accessible
            focusable={!own.disabled}
            accessibilityLabel={own.accessibilityLabel ?? undefined}
            accessibilityDescription={own.accessibilityDescription ?? undefined}
            accessibilityState={{
                disabled: own.disabled || undefined,
                checked: isCheckable() ? Boolean(own.checked) : undefined,
            }}
            style={[itemStyle(), own.style]}
            onLayout={(e) => {
                highlight?.setRect(itemId, {
                    x: e.bounds.origin.x,
                    y: e.bounds.origin.y,
                    width: e.bounds.size.width,
                    height: e.bounds.size.height,
                });
            }}
            onMouseEnter={(e) => {
                hovered.set(true);
                highlight?.handlePointerHover(own.disabled ? null : itemId, e.pagePosition);
                own.onMouseEnter?.(e);
            }}
            onMouseMove={(e) => {
                highlight?.handlePointerHover(own.disabled ? null : itemId, e.pagePosition);
                own.onMouseMove?.(e);
            }}
            onMouseLeave={(e) => {
                hovered.set(false);
                localPressed.set(false);
                highlight?.clearActive(itemId);
                own.onMouseLeave?.(e);
            }}
            onPressDown={() => {
                if (own.disabled) return;
                localPressed.set(true);
                highlight?.setPressed(true);
            }}
            onPressUp={() => {
                localPressed.set(false);
                highlight?.setPressed(false);
            }}
            onFocusIn={() => {
                if (!own.disabled) highlight?.setActive(itemId);
            }}
            onFocusOut={() => {
                highlight?.clearActive(itemId);
            }}
            onPress={own.disabled ? undefined : handleSelect}
            onKeyDown={(e) => {
                if (!own.disabled && (e.key === "Enter" || e.key === " ")) {
                    handleSelect();
                }
            }}
        >
            <If when={showLeadingSlot()}>
                <View
                    style={{
                        width: 16,
                        height: 16,
                        alignItems: "center",
                        justifyContent: "center",
                        flexShrink: 0,
                        pointerEvents: "none",
                    }}
                >
                    <If
                        when={Boolean(own.checked)}
                        else={
                            <If when={Boolean(own.icon)}>
                                <If
                                    when={isLucideIconNode(own.icon)}
                                    else={own.icon as JSX.Element}
                                >
                                    <Icon
                                        icon={own.icon as LucideIconNode}
                                        size="md"
                                        color={iconColor()}
                                    />
                                </If>
                            </If>
                        }
                    >
                        <Icon
                            icon={Check}
                            size="sm"
                            color={
                                own.disabled
                                    ? lucent.theme().colors.inkDisabled
                                    : own.destructive
                                      ? lucent.theme().colors.danger
                                      : lucent.theme().colors.ink
                            }
                        />
                    </If>
                </View>
            </If>

            <View
                style={{
                    flex: 1,
                    flexDirection: "row",
                    alignItems: "center",
                    pointerEvents: "none",
                }}
            >
                <If when={typeof own.children === "string"} else={own.children as JSX.Element}>
                    <Text style={lucent.textStyle("ui", { color: textColor(), numberOfLines: 1 })}>
                        {own.children as string}
                    </Text>
                </If>
            </View>

            <If when={Boolean(own.shortcut)}>
                <Text
                    style={[
                        lucent.textStyle("caption", {
                            color: own.disabled
                                ? lucent.theme().colors.inkDisabled
                                : lucent.theme().colors.inkTertiary,
                            numberOfLines: 1,
                        }),
                        { marginLeft: 16, pointerEvents: "none" },
                    ]}
                >
                    {own.shortcut as string}
                </Text>
            </If>
        </View>
    );
}
