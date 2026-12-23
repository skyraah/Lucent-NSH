import { type JSX, type StyleProp, type ViewStyle } from "nsh";
import { type LucideIconNode } from "../../icons";
import { type BadgeTone } from "../Badge";

export interface TagProps {
    children?: JSX.Element;
    /** 复用 `Badge` 色调表（状态色表达状态，`glow` / `sky` / `neutral` 仅作分类）。 */
    tone?: BadgeTone;
    icon?: LucideIconNode;
    /** 传入后转为切换筛选标签：未选中带发丝线边框，选中为淡底填充。 */
    selected?: boolean;
    onSelectedChange?: (selected: boolean) => void;
    /** 传入后在右侧显示关闭按钮，并支持按 Backspace / Delete 移除。 */
    onRemove?: () => void;
    /** 移除按钮的无障碍标签，默认为 `"Remove"`。 */
    removeLabel?: string;
    disabled?: boolean;
    class?: string;
    style?: StyleProp<ViewStyle>;
    testID?: string;
}
