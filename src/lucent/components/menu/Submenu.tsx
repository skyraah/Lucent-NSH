import {
    cleanup,
    computed,
    effect,
    signal,
    split,
    Text,
    View,
    type JSX,
    type StyleProp,
    type ViewRef,
    type ViewStyle,
} from "nsh";
import type { OpenChangeReason } from "nsh/base";
import { ChevronRight } from "lucide";
import { AnchoredOverlay } from "../../force";
import { Icon, type LucideIconNode } from "../../icons";
import { useLucent } from "../../theme";
import {
    MenuControllerContext,
    MenuHighlightContext,
    type MenuControllerContextValue,
} from "./menuContext";
import { MenuHighlightController } from "./MenuHighlightController";
import { MenuItem } from "./MenuItem";
import { MenuSurface } from "./MenuSurface";
import type { SubmenuRect } from "./submenuAim";

let nextSubmenuId = 0;

export interface SubmenuProps {
    label: string;
    icon?: LucideIconNode | JSX.Element;
    disabled?: boolean;
    open?: boolean | null;
    offset?: number;
    onOpenChange?: (event: { open: boolean; reason: OpenChangeReason }) => void;
    class?: string;
    style?: StyleProp<ViewStyle>;
    testID?: string;
    children?: JSX.Element;
}

export function Submenu(props: SubmenuProps): JSX.Element {
    const lucent = useLucent();
    const parentController = MenuControllerContext();
    const parentHighlight = MenuHighlightContext();
    // 子菜单必须维护独立的高亮控制器：若与父菜单共享，子项上报的相对布局坐标会与父菜单项混在一起。
    const subHighlight = new MenuHighlightController();
    const triggerItemId = `lucent-submenu-item-${++nextSubmenuId}`;

    const [own] = split(props, [
        "label",
        "icon",
        "disabled",
        "open",
        "offset",
        "onOpenChange",
        "class",
        "style",
        "testID",
        "children",
    ]);

    const internalOpen = signal(false);
    let triggerRef: ViewRef | undefined;
    let lastSubmenuRect: SubmenuRect | null = null;

    function isControlled(): boolean {
        return own.open !== undefined && own.open !== null;
    }

    const isOpen = computed<boolean>(() => (isControlled() ? Boolean(own.open) : internalOpen()));

    function setSubOpen(next: boolean, reason: OpenChangeReason): void {
        if (!next) {
            subHighlight.setActive(null);
            parentHighlight?.clearOpenSubmenu(triggerItemId);
        }
        if (!isControlled()) {
            internalOpen.set(next);
        }
        own.onOpenChange?.({ open: next, reason });
    }

    // 子菜单展开期间把触发行与面板矩形登记到父菜单高亮控制器，
    // 由父菜单统一执行预测锥判定与宽限切换，避免指针斜向移入子菜单时被中途行抢走高亮或误关闭。
    effect(() => {
        if (isOpen()) {
            parentHighlight?.setOpenSubmenu(triggerItemId, lastSubmenuRect, () => {
                if (!isControlled()) {
                    setSubOpen(false, "hover");
                }
            });
        } else {
            parentHighlight?.clearOpenSubmenu(triggerItemId);
        }
    });

    cleanup(() => {
        parentHighlight?.clearOpenSubmenu(triggerItemId);
        subHighlight.dispose();
    });

    // 选中叶子菜单项时先收起当前子菜单，再逐级通知父菜单一起关闭。
    const subController: MenuControllerContextValue = {
        closeMenu(reason) {
            setSubOpen(false, reason);
            parentController?.closeMenu(reason);
        },
    };

    // 触发行必须作为 MenuSurface 的直接子节点渲染，避免多套一层 View 导致 onLayout 上报相对于包裹层的 (0, 0) 坐标，
    // 从而让高亮条在悬停子菜单入口时错误跳到菜单第一项的位置。
    return (
        <>
            <MenuItem
                itemId={triggerItemId}
                ref={(r) => {
                    triggerRef = r;
                }}
                testID={own.testID}
                icon={own.icon}
                disabled={own.disabled}
                closeOnSelect={false}
                onMouseEnter={() => {
                    if (own.disabled) return;
                    setSubOpen(true, "hover");
                }}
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

            {/* AnchoredOverlay 会将子菜单矩形注册到父级浮层树，确保点击子菜单内部不会误触发父菜单 pressOutside 关闭。 */}
            <AnchoredOverlay
                open={isOpen()}
                getAnchorRef={() => triggerRef}
                placement="right"
                align="start"
                offset={own.offset ?? 4}
                margin={8}
                closeOnEscape={true}
                closeOnPressOutside={true}
                onPosition={({ bounds }) => {
                    const rect: SubmenuRect = {
                        x: bounds.origin.x,
                        y: bounds.origin.y,
                        width: bounds.size.width,
                        height: bounds.size.height,
                    };
                    lastSubmenuRect = rect;
                    parentHighlight?.updateOpenSubmenuRect(triggerItemId, rect);
                }}
                onRequestClose={(reason) => setSubOpen(false, reason)}
            >
                <View
                    onMouseEnter={() => parentHighlight?.setPointerInSubmenu(triggerItemId, true)}
                    onMouseLeave={() => {
                        if (!isControlled()) {
                            parentHighlight?.setPointerInSubmenu(triggerItemId, false);
                        }
                    }}
                >
                    <MenuControllerContext.Provider value={subController}>
                        <MenuSurface class={own.class} style={own.style} highlight={subHighlight}>
                            {own.children}
                        </MenuSurface>
                    </MenuControllerContext.Provider>
                </View>
            </AnchoredOverlay>
        </>
    );
}
