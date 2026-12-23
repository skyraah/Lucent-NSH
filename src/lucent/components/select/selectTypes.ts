import { type StyleProp, type ViewStyle } from "nsh";
import { getControlFieldHeight, type ControlFieldSize } from "../../internal/FieldFrame";
import { LUCENT_RADII, LUCENT_SIZES, type LucentFocusStyle } from "../../theme";

export type SelectSize = ControlFieldSize;

export interface SelectOption {
    value: string;
    label?: string;
    /** `label` 别名，兼容常用选项数据结构。 */
    title?: string;
    disabled?: boolean;
    group?: string;
}

export interface SelectProps {
    items: readonly SelectOption[];
    value?: string | null;
    defaultValue?: string | null;
    onChange?: (value: string | null) => void;
    open?: boolean;
    onOpenChange?: (open: boolean) => void;
    placeholder?: string;
    label?: string;
    description?: string;
    /** 设为 `true` 仅标红边框与光晕，传字符串时在下方替换说明文字。 */
    error?: string | boolean;
    /** 触发器高度预设：`sm`（28px）、`md`（32px，默认）、`lg`（40px）。 */
    size?: SelectSize;
    /** 聚焦与展开时的视觉样式；省略时继承 `LucentProvider` 的 `focusStyle`。 */
    focusStyle?: LucentFocusStyle;
    /** `focusStyle="custom"` 时的自定义聚焦色；省略时继承 `LucentProvider` 的 `focusColor`。 */
    focusColor?: string;
    /** 设为 `false` 时关闭聚焦边框与发光效果，默认 `true`。 */
    focusEffect?: boolean;
    /** 在下拉面板顶部启用过滤搜索框。 */
    searchable?: boolean;
    searchPlaceholder?: string;
    /** 已选状态下显示清空按钮。 */
    cleanable?: boolean;
    disabled?: boolean;
    class?: string;
    style?: StyleProp<ViewStyle>;
    triggerStyle?: StyleProp<ViewStyle>;
    testID?: string;
    accessibilityLabel?: string;
}

export interface NormalizedSelectOption {
    value: string;
    title: string;
    disabled: boolean;
    group?: string;
}

export interface SelectMetrics {
    height: number;
    radius: number;
    paddingHorizontal: number;
    iconSize: number;
}

export function getSelectMetrics(size: SelectSize): SelectMetrics {
    return {
        height: getControlFieldHeight(size),
        radius: LUCENT_RADII.md,
        paddingHorizontal: 10,
        iconSize: LUCENT_SIZES.iconSm,
    };
}
