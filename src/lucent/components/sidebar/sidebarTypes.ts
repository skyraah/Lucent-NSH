import { type JSX, type StyleProp, type ViewStyle } from "nsh";
import { type LucideIconNode } from "../../icons";

export interface SidebarItem<T extends string = string> {
    value: T;
    label: string;
    icon?: LucideIconNode;
    count?: number;
    badge?: JSX.Element;
    disabled?: boolean;
}

export interface SidebarSection<T extends string = string> {
    id?: string;
    title?: string;
    items: readonly SidebarItem<T>[];
}

export interface SidebarProps<T extends string = string> {
    sections: readonly SidebarSection<T>[];
    value?: T | null;
    defaultValue?: T | null;
    onChange?: (value: T) => void;
    /** 受控折叠状态：`true` 为 48px 图标栏，`false` 为 240px 展开栏。 */
    collapsed?: boolean;
    defaultCollapsed?: boolean;
    onCollapsedChange?: (collapsed: boolean) => void;
    /** 在底部显示内置折叠/展开切换按钮。 */
    collapsible?: boolean;
    /** 固定在可滚动导航区上方的头部插槽。 */
    header?: JSX.Element;
    /** 固定在可滚动导航区下方的底部插槽。 */
    footer?: JSX.Element;
    /** 展开态宽度，单位 pt（默认 `240`）。 */
    expandedWidth?: number;
    /** 折叠态宽度，单位 pt（默认 `48`）。 */
    collapsedWidth?: number;
    class?: string;
    style?: StyleProp<ViewStyle>;
    testID?: string;
    accessibilityLabel?: string;
}
