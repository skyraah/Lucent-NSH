import { context, type Accessor, type JSX, type StyleProp, type ViewStyle } from "nsh";
import { type LucideIconNode } from "../../icons";
import { LUCENT_RADII, LUCENT_SIZES } from "../../theme";

export type ToggleSize = "sm" | "md" | "lg";

export interface ToggleGroupContextValue {
    type: "multiple" | "single";
    isPressed: (value: string) => boolean;
    toggle: (value: string) => void;
    size: Accessor<ToggleSize>;
    disabled: Accessor<boolean>;
}

export const ToggleGroupContext = context<ToggleGroupContextValue | null>(null);

export interface ToggleProps {
    /** 在 `ToggleGroup` 中标识当前按钮的值。 */
    value?: string;
    pressed?: boolean;
    defaultPressed?: boolean;
    onChange?: (pressed: boolean) => void;
    /** 尺寸预设：`sm`（28px）、`md`（32px，默认）、`lg`（40px）。 */
    size?: ToggleSize;
    icon?: LucideIconNode;
    label?: string;
    disabled?: boolean;
    class?: string;
    style?: StyleProp<ViewStyle>;
    testID?: string;
    accessibilityLabel?: string;
    children?: JSX.Element;
}

export interface ToggleGroupItem {
    value: string;
    label?: string;
    icon?: LucideIconNode;
    disabled?: boolean;
    accessibilityLabel?: string;
}

export interface ToggleGroupProps {
    /** 选择模式：`"multiple"`（默认多选）或 `"single"`（单选）。 */
    type?: "multiple" | "single";
    /** 受控选中值：多选为 `string[]`，单选为 `string | null`。 */
    value?: string | string[] | null;
    defaultValue?: string | string[] | null;
    onChange?: (value: string | string[] | null) => void;
    /** 组内所有 Toggle 共享的按钮尺寸。 */
    size?: ToggleSize;
    orientation?: "horizontal" | "vertical";
    disabled?: boolean;
    /** 数据驱动选项列表，可替代手写 `<Toggle>` 子节点。 */
    items?: readonly ToggleGroupItem[];
    class?: string;
    style?: StyleProp<ViewStyle>;
    testID?: string;
    accessibilityLabel?: string;
    children?: JSX.Element;
}

export interface ToggleMetrics {
    height: number;
    radius: number;
    paddingHorizontal: number;
    iconSize: number;
}

export function getToggleMetrics(size: ToggleSize): ToggleMetrics {
    if (size === "sm") {
        return {
            height: LUCENT_SIZES.controlSm,
            radius: LUCENT_RADII.sm,
            paddingHorizontal: 10,
            iconSize: LUCENT_SIZES.iconSm,
        };
    }
    if (size === "lg") {
        return {
            height: LUCENT_SIZES.controlLg,
            radius: LUCENT_RADII.md,
            paddingHorizontal: 16,
            iconSize: LUCENT_SIZES.iconMd,
        };
    }
    return {
        height: LUCENT_SIZES.controlMd,
        radius: LUCENT_RADII.md,
        paddingHorizontal: 12,
        iconSize: LUCENT_SIZES.iconMd,
    };
}

export function normalizeToggleMulti(v: string | string[] | null | undefined): string[] {
    if (Array.isArray(v)) return v;
    if (typeof v === "string" && v.length > 0) return [v];
    return [];
}
