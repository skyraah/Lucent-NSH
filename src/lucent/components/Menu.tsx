/** 浮动下拉与级联菜单：基于同窗口 AnchoredOverlay 渲染 glass-strong 表面，在同心圆角内共享滑动高亮条。 */

import {
    cleanup,
    computed,
    context,
    signal,
    split,
    Text,
    View,
    type AccessibilityRole,
    type Bounds,
    type JSX,
    type Size,
    type StyleProp,
    type ViewRef,
    type ViewStyle,
} from "nsh";
import type { Align, MenuPresentation, OpenChangeReason, Placement } from "nsh/base";
import { Check, ChevronRight } from "lucide";
import { AnchoredOverlay, GlassSurface } from "../force";
import { Icon, isLucideIconNode, type LucideIconNode } from "../icons";
import { AnchoredTrigger } from "../internal/AnchoredTrigger";
import { useControllable } from "../internal/useControllable";
import { LUCENT_MOTION, useLucent } from "../theme";

interface HighlightRect {
    x: number;
    y: number;
    width: number;
    height: number;
}

interface MenuHighlightContextValue {
    activeId: () => string | null;
    pressed: () => boolean;
    hasLeading: () => boolean;
    wasVisible: () => boolean;
    setActive: (id: string | null) => void;
    setPressed: (pressed: boolean) => void;
    registerLeading: (id: string, present: boolean) => void;
    setRect: (id: string, rect: HighlightRect) => void;
    rect: () => HighlightRect | null;
    lastRect: () => HighlightRect | null;
}

interface MenuControllerContextValue {
    closeMenu: (reason: OpenChangeReason) => void;
}

const MenuHighlightContext = context<MenuHighlightContextValue | null>(null);
const MenuControllerContext = context<MenuControllerContextValue | null>(null);

let nextItemId = 0;

/** 创建菜单项共享的滑动高亮状态控制器，管理激活项与布局矩形。 */
function useCreateMenuHighlight(): MenuHighlightContextValue {
    const activeId = signal<string | null>(null);
    const pressed = signal(false);
    const wasVisible = signal(false);
    const rects = signal<Record<string, HighlightRect>>({});
    const lastRect = signal<HighlightRect | null>(null);
    const leadingIds = signal<Record<string, boolean>>({});

    return {
        activeId,
        pressed,
        wasVisible,
        hasLeading: computed(() => Object.values(leadingIds()).some(Boolean)),
        setActive(id) {
            const prev = activeId();
            // 从隐藏态首次移入时标记 wasVisible=false，使高亮条直接就位再淡入而不从顶部飞入。
            wasVisible.set(prev !== null && id !== null);
            activeId.set(id);
            if (id !== null) {
                const r = rects()[id];
                if (r) lastRect.set(r);
            } else {
                pressed.set(false);
            }
        },
        setPressed(next) {
            pressed.set(next);
        },
        registerLeading(id, present) {
            leadingIds.update((prev) => {
                if (Boolean(prev[id]) === present) return prev;
                return { ...prev, [id]: present };
            });
        },
        setRect(id, rect) {
            rects.update((prev) => ({ ...prev, [id]: rect }));
            if (activeId() === id) {
                lastRect.set(rect);
            }
        },
        rect: computed(() => {
            const id = activeId();
            if (!id) return null;
            return rects()[id] ?? null;
        }),
        lastRect,
    };
}

/** 承载菜单项与共享滑动高亮层的玻璃面板表面组件。 */
function MenuSurface(props: {
    class?: string;
    style?: StyleProp<ViewStyle>;
    highlight: MenuHighlightContextValue;
    children?: JSX.Element;
}): JSX.Element {
    const lucent = useLucent();

    // 离开菜单时保留在 lastRect 位置原地淡出；首次进入时跳过位移动画直接原地淡入。
    const highlightStyle = computed<ViewStyle>(() => {
        const t = lucent.theme();
        const activeRect = props.highlight.rect();
        const r = activeRect ?? props.highlight.lastRect();
        const visible = activeRect !== null;
        const isPressed = visible && props.highlight.pressed();

        if (!r) {
            return {
                position: "absolute",
                top: 0,
                left: 0,
                right: 0,
                height: 32,
                borderRadius: t.radii.md,
                opacity: 0,
                pointerEvents: "none",
            };
        }

        const slideTransform = visible && props.highlight.wasVisible() && !t.reducedMotion;
        return {
            position: "absolute",
            top: 0,
            left: r.x,
            width: r.width,
            height: r.height,
            borderRadius: t.radii.md,
            backgroundColor: isPressed ? t.colors.fillPressed : t.colors.fillHover,
            opacity: visible ? 1 : 0,
            transform: [{ translateY: r.y }],
            pointerEvents: "none",
            transitionProperty: slideTransform
                ? "transform, opacity, background-color"
                : "opacity, background-color",
            transitionDuration: isPressed
                ? LUCENT_MOTION.durationInstant
                : LUCENT_MOTION.durationFast,
            transitionTimingFunction: LUCENT_MOTION.easeStandard,
        };
    });

    return (
        <GlassSurface
            variant="glass-strong"
            elevation="md"
            radius="lg"
            transmit
            role="menu"
            class={props.class}
            style={[{ padding: 4, minWidth: 180 }, props.style]}
            onMouseLeave={() => props.highlight.setActive(null)}
        >
            <MenuHighlightContext.Provider value={props.highlight}>
                <View style={{ position: "relative" }}>
                    <View style={highlightStyle()} />
                    <View style={{ position: "relative" }}>{props.children}</View>
                </View>
            </MenuHighlightContext.Provider>
        </GlassSurface>
    );
}

export interface MenuProps {
    open?: boolean | null;
    defaultOpen?: boolean;
    presentation?: MenuPresentation;
    placement?: Placement;
    align?: Align;
    offset?: number;
    margin?: number;
    closeOnPressOutside?: boolean;
    trigger?: JSX.Element;
    children?: JSX.Element;
    onOpenChange?: (event: { open: boolean; reason: OpenChangeReason }) => void;
    onOpen?: () => void;
    onClose?: () => void;
    onCancel?: () => void;
    onPosition?: (event: { placement: Placement; bounds: Bounds; available: Size }) => void;
    class?: string;
    style?: StyleProp<ViewStyle>;
    popupClass?: string | null;
    popupStyle?: StyleProp<ViewStyle>;
    backdropClass?: string | null;
    backdropStyle?: StyleProp<ViewStyle>;
    testID?: string;
}

/** 浮动下拉/右键菜单，菜单项共享一条 GPU 滑动高亮条。 */
export function Menu(props: MenuProps): JSX.Element {
    const [own] = split(props, [
        "open",
        "defaultOpen",
        "placement",
        "align",
        "offset",
        "margin",
        "closeOnPressOutside",
        "trigger",
        "children",
        "onOpenChange",
        "onOpen",
        "onClose",
        "onCancel",
        "onPosition",
        "class",
        "style",
        "popupClass",
        "popupStyle",
        "testID",
    ]);

    const highlight = useCreateMenuHighlight();
    const openState = useControllable<boolean>({
        value: () => (own.open === undefined || own.open === null ? undefined : Boolean(own.open)),
        defaultValue: Boolean(own.defaultOpen),
        nullAsUncontrolled: true,
    });
    let triggerRef: ViewRef | undefined;

    const setOpen = (next: boolean, reason: OpenChangeReason) => {
        if (!next) {
            highlight.setActive(null);
        }
        openState.setValue(next);
        own.onOpenChange?.({ open: next, reason });
    };

    const controller: MenuControllerContextValue = {
        closeMenu(reason) {
            setOpen(false, reason);
        },
    };

    return (
        <>
            <AnchoredTrigger
                trigger={own.trigger}
                expanded={openState.value}
                onRef={(r) => {
                    triggerRef = r;
                }}
                onToggle={() => setOpen(!openState.value(), "triggerPress")}
            />

            <AnchoredOverlay
                open={openState.value()}
                getAnchorRef={() => triggerRef}
                placement={own.placement ?? "bottom"}
                align={own.align ?? "start"}
                offset={own.offset ?? 4}
                margin={own.margin ?? 8}
                closeOnPressOutside={own.closeOnPressOutside ?? true}
                closeOnEscape={true}
                popupClass={own.popupClass}
                popupStyle={own.popupStyle}
                testID={own.testID}
                onOpen={own.onOpen}
                onClose={() => {
                    highlight.setActive(null);
                    own.onClose?.();
                }}
                onPosition={own.onPosition}
                onRequestClose={(reason) => {
                    if (reason === "cancel") own.onCancel?.();
                    setOpen(false, reason);
                }}
            >
                <MenuControllerContext.Provider value={controller}>
                    <MenuSurface class={own.class} style={own.style} highlight={highlight}>
                        {own.children}
                    </MenuSurface>
                </MenuControllerContext.Provider>
            </AnchoredOverlay>
        </>
    );
}

export interface MenuItemProps {
    icon?: LucideIconNode | JSX.Element;
    /** 右侧快捷键提示，使用 `kbd` 等宽字阶渲染。 */
    shortcut?: string;
    /** 传入布尔值时作为可勾选项，`true` 显示前置对勾。 */
    checked?: boolean | null;
    /** 危险操作样式（`danger` 文案与图标，悬停高亮为淡红底色）。 */
    destructive?: boolean;
    disabled?: boolean;
    /** 显式行高，默认 `32`px。 */
    height?: number;
    /** 选中菜单项后是否自动关闭所属菜单，默认 `true`。 */
    closeOnSelect?: boolean;
    role?: AccessibilityRole | null;
    accessibilityLabel?: string | null;
    accessibilityDescription?: string | null;
    onSelect?: () => void;
    class?: string;
    style?: StyleProp<ViewStyle>;
    testID?: string;
    children?: JSX.Element;
}

/** 菜单操作行；采用同心 `md`（8px）圆角并向父菜单上报高亮几何。 */
export function MenuItem(props: MenuItemProps): JSX.Element {
    const lucent = useLucent();
    const highlight = MenuHighlightContext();
    const controller = MenuControllerContext();
    const itemId = `lucent-menu-item-${++nextItemId}`;

    const [own] = split(props, [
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
    highlight?.registerLeading(itemId, hasOwnLeading());
    cleanup(() => highlight?.registerLeading(itemId, false));

    const showLeadingSlot = computed<boolean>(
        () => hasOwnLeading() || Boolean(highlight?.hasLeading()),
    );
    const isHighlighted = computed<boolean>(() =>
        highlight ? highlight.activeId() === itemId : hovered(),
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

    const handleSelect = () => {
        if (own.disabled) return;
        own.onSelect?.();
        if (own.closeOnSelect !== false) {
            controller?.closeMenu("select");
        }
    };

    const resolvedRole = computed<AccessibilityRole>(() => {
        if (own.role) return own.role;
        if (own.checked !== undefined && own.checked !== null) return "menuitemcheckbox";
        return "menuitem";
    });

    const isCheckable = () => own.checked !== undefined && own.checked !== null;

    return (
        <View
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
            onMouseEnter={() => {
                hovered.set(true);
                if (!own.disabled) highlight?.setActive(itemId);
            }}
            onMouseLeave={() => {
                hovered.set(false);
                localPressed.set(false);
                if (highlight?.activeId() === itemId) highlight.setPressed(false);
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
            onPress={own.disabled ? undefined : handleSelect}
            onKeyDown={(e) => {
                if (!own.disabled && (e.key === "Enter" || e.key === " ")) {
                    handleSelect();
                }
            }}
        >
            {/* 同一菜单任意项含图标或勾选时，全部菜单项共享 16px 前导槽位对齐文字。 */}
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

export interface MenuSeparatorProps {
    class?: string;
    style?: StyleProp<ViewStyle>;
    testID?: string;
}

/** 用于分隔菜单逻辑分组的 1px 横向发丝分隔线。 */
export function MenuSeparator(props: MenuSeparatorProps): JSX.Element {
    const lucent = useLucent();
    return (
        <View
            class={props.class}
            testID={props.testID}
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

/** 菜单内的不可交互分组标题（`label` 字阶）。 */
export function MenuLabel(props: MenuLabelProps): JSX.Element {
    const lucent = useLucent();
    return (
        <View
            class={props.class}
            testID={props.testID}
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

export interface SubmenuProps {
    label: string;
    icon?: LucideIconNode | JSX.Element;
    disabled?: boolean;
    open?: boolean | null;
    offset?: number;
    onOpenChange?: (event: { open: boolean; reason: OpenChangeReason }) => void;
    class?: string;
    style?: StyleProp<ViewStyle>;
    children?: JSX.Element;
}

/** 级联子菜单，内部维护独立的滑动高亮条并复用同窗口玻璃浮层。 */
export function Submenu(props: SubmenuProps): JSX.Element {
    const lucent = useLucent();
    const parentController = MenuControllerContext();
    const subHighlight = useCreateMenuHighlight();

    const [own] = split(props, [
        "label",
        "icon",
        "disabled",
        "open",
        "offset",
        "onOpenChange",
        "class",
        "style",
        "children",
    ]);

    const internalOpen = signal(false);
    let triggerRef: ViewRef | undefined;
    let closeTimer: ReturnType<typeof setTimeout> | null = null;

    const isControlled = () => own.open !== undefined && own.open !== null;
    const isOpen = computed<boolean>(() => (isControlled() ? Boolean(own.open) : internalOpen()));

    const clearCloseTimer = () => {
        if (closeTimer !== null) {
            clearTimeout(closeTimer);
            closeTimer = null;
        }
    };

    const setSubOpen = (next: boolean, reason: OpenChangeReason) => {
        if (!next) subHighlight.setActive(null);
        if (!isControlled()) {
            internalOpen.set(next);
        }
        own.onOpenChange?.({ open: next, reason });
    };

    const scheduleClose = () => {
        clearCloseTimer();
        closeTimer = setTimeout(() => {
            closeTimer = null;
            setSubOpen(false, "hover");
        }, 120);
    };

    cleanup(() => clearCloseTimer());

    const subController: MenuControllerContextValue = {
        closeMenu(reason) {
            setSubOpen(false, reason);
            parentController?.closeMenu(reason);
        },
    };

    return (
        <View
            ref={(r) => {
                triggerRef = r;
            }}
            onMouseEnter={() => {
                if (own.disabled) return;
                clearCloseTimer();
                setSubOpen(true, "hover");
            }}
            onMouseLeave={() => {
                if (!own.disabled && !isControlled()) {
                    scheduleClose();
                }
            }}
        >
            <MenuItem
                icon={own.icon}
                disabled={own.disabled}
                closeOnSelect={false}
                onSelect={() => {
                    if (!own.disabled) setSubOpen(!isOpen(), "triggerPress");
                }}
            >
                <View
                    style={{
                        flex: 1,
                        flexDirection: "row",
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: 16,
                    }}
                >
                    <Text
                        style={lucent.textStyle("ui", {
                            color: own.disabled
                                ? lucent.theme().colors.inkDisabled
                                : lucent.theme().colors.ink,
                            numberOfLines: 1,
                        })}
                    >
                        {own.label}
                    </Text>
                    <Icon
                        icon={ChevronRight}
                        size="sm"
                        color={
                            own.disabled
                                ? lucent.theme().colors.inkDisabled
                                : lucent.theme().colors.inkTertiary
                        }
                    />
                </View>
            </MenuItem>

            <AnchoredOverlay
                open={isOpen()}
                getAnchorRef={() => triggerRef}
                placement="right"
                align="start"
                offset={own.offset ?? 4}
                margin={8}
                closeOnEscape={true}
                closeOnPressOutside={true}
                onRequestClose={(reason) => setSubOpen(false, reason)}
            >
                <View
                    onMouseEnter={() => clearCloseTimer()}
                    onMouseLeave={() => {
                        if (!isControlled()) scheduleClose();
                    }}
                >
                    <MenuControllerContext.Provider value={subController}>
                        <MenuSurface class={own.class} style={own.style} highlight={subHighlight}>
                            {own.children}
                        </MenuSurface>
                    </MenuControllerContext.Provider>
                </View>
            </AnchoredOverlay>
        </View>
    );
}
