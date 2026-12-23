import { type StyleProp, type ViewStyle } from "nsh";
import { type SemanticStatusTone } from "../../internal/statusTone";

export type ProgressTone = "accent" | SemanticStatusTone;

export interface ProgressProps {
    /** 完成百分比（`0`–`100`，超出范围会自动钳制）；不确定模式下忽略。 */
    value?: number;
    /** 显示循环滑动的高亮段而非固定百分比。 */
    indeterminate?: boolean;
    /** 进度条语义色调，默认使用强调色 `"accent"`。 */
    tone?: ProgressTone;
    /** 仅供读屏软件播报的进度说明文本。 */
    label?: string;
    class?: string;
    style?: StyleProp<ViewStyle>;
    testID?: string;
}
