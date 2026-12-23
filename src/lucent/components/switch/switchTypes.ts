import { type StyleProp, type ViewStyle } from "nsh";
import { LUCENT_SPACING } from "../../theme";

export type SwitchSize = "sm" | "md";

export interface SwitchProps {
    checked?: boolean;
    defaultChecked?: boolean;
    /** 点击、键盘或拖动超过 50% 切换状态时触发。 */
    onChange?: (checked: boolean) => void;
    label?: string;
    description?: string;
    /** 尺寸预设：`sm`（28×16）或 `md`（36×20，默认）。 */
    size?: SwitchSize;
    disabled?: boolean;
    class?: string;
    style?: StyleProp<ViewStyle>;
    testID?: string;
    accessibilityLabel?: string;
}

export interface SwitchMetrics {
    width: number;
    height: number;
    hair: number;
    thumb: number;
    travel: number;
}

export function getSwitchMetrics(size: SwitchSize): SwitchMetrics {
    const hair = LUCENT_SPACING.hair;
    const width = size === "sm" ? 28 : 36;
    const height = size === "sm" ? 16 : 20;
    const thumb = height - hair * 2;
    return { width, height, hair, thumb, travel: width - hair * 2 - thumb };
}
