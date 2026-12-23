import { type StyleProp, type ViewStyle } from "nsh";
import { type LucideIconNode } from "../../icons";

export type TabsVariant = "underline" | "pill";

export interface TabItem<T extends string = string> {
    value: T;
    label: string;
    icon?: LucideIconNode;
    count?: number;
    disabled?: boolean;
}

export interface TabsProps<T extends string = string> {
    items: readonly TabItem<T>[];
    value?: T;
    defaultValue?: T;
    onChange?: (value: T) => void;
    /** 外观变体：`"underline"`（默认，2px 流动底线）或 `"pill"`（胶囊高亮）。 */
    variant?: TabsVariant;
    class?: string;
    style?: StyleProp<ViewStyle>;
    testID?: string;
    accessibilityLabel?: string;
}

export interface TabBounds {
    left: number;
    right: number;
}
