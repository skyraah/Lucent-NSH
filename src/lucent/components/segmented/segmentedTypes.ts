import { type StyleProp, type ViewStyle } from "nsh";
import { type LucideIconNode } from "../../icons";
import { getControlFieldHeight, type ControlFieldSize } from "../../internal/FieldFrame";
import { LUCENT_RADII, LUCENT_SIZES, LUCENT_SPACING } from "../../theme";

export type SegmentedControlSize = ControlFieldSize;

export interface SegmentedItem<T extends string = string> {
    value: T;
    label?: string;
    icon?: LucideIconNode;
    disabled?: boolean;
}

export interface SegmentedControlProps<T extends string = string> {
    /** 互斥分段选项列表（通常为 2–5 项）。 */
    items: readonly SegmentedItem<T>[];
    value?: T;
    defaultValue?: T;
    onChange?: (value: T) => void;
    /** 高度预设：`sm`（28px）、`md`（32px，默认）、`lg`（40px）。 */
    size?: SegmentedControlSize;
    /** 撑满父容器宽度，使各分段等宽排布。 */
    block?: boolean;
    disabled?: boolean;
    class?: string;
    style?: StyleProp<ViewStyle>;
    testID?: string;
    accessibilityLabel?: string;
}

export interface SegmentRect {
    left: number;
    width: number;
}

export interface SegmentedMetrics {
    height: number;
    outerRadius: number;
    innerRadius: number;
    paddingHorizontal: number;
    iconSize: number;
}

export function getSegmentedMetrics(size: SegmentedControlSize): SegmentedMetrics {
    return {
        height: getControlFieldHeight(size),
        outerRadius: LUCENT_RADII.md,
        innerRadius: LUCENT_RADII.sm,
        paddingHorizontal: LUCENT_SPACING[3],
        iconSize: LUCENT_SIZES.iconMd,
    };
}
