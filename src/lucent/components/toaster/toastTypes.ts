import { type StyleProp, type ViewStyle } from "nsh";
import { type Anchor, type ToastMotion, type ToastTransitionStatus } from "nsh/base";
import { type LucideIconNode } from "../../icons";
import { type SemanticStatusTone } from "../../internal/statusTone";

export type ToastTone = "neutral" | SemanticStatusTone;

export interface ToastAction {
    label: string;
    onPress: () => void;
}

export interface ToastOptions {
    /** 稳定标识；传入相同 ID 时替换已有通知。 */
    id?: string;
    title: string;
    description?: string;
    tone?: ToastTone;
    action?: ToastAction;
    /** 自动关闭时长（毫秒）；传 `Infinity` 或 `0` 表示常驻，默认 `5000`。 */
    duration?: number;
    /** 覆盖前置图标；传 `null` 隐藏状态图标。 */
    icon?: LucideIconNode | null;
}

export type ToastPresetOptions = Pick<
    ToastOptions,
    "id" | "description" | "action" | "duration" | "icon"
>;

export interface ToastItemData extends ToastOptions {
    id: string;
    tone: ToastTone;
    duration: number;
}

export interface ToastManagerHandle {
    push: (item: ToastItemData) => void;
    dismiss: (id: string) => void;
    dismissAll: () => void;
}

export interface ToastFn {
    (options: ToastOptions): string;
    success: (title: string, options?: ToastPresetOptions) => string;
    info: (title: string, options?: ToastPresetOptions) => string;
    warning: (title: string, options?: ToastPresetOptions) => string;
    danger: (title: string, options?: ToastPresetOptions) => string;
    dismiss: (id: string) => void;
    dismissAll: () => void;
}

export interface ToastProps {
    title: string;
    description?: string;
    tone?: ToastTone;
    action?: ToastAction;
    icon?: LucideIconNode | null;
    /** 当前过渡状态，由宿主管理器驱动。 */
    status?: ToastTransitionStatus;
    onDismiss?: () => void;
    /** 是否启用右滑关闭，默认 `true`。 */
    swipeable?: boolean;
    class?: string;
    style?: StyleProp<ViewStyle>;
    testID?: string;
}

export interface ToasterProps {
    /** 堆叠锚定的视口边缘或角落，默认 `"bottomRight"`。 */
    placement?: Anchor;
    /** 最多同时显示的非退场通知数，默认 `5`。 */
    limit?: number;
    /** 距离窗口边缘的安全留白（pt），默认 `16`。 */
    margin?: number;
    motion?: ToastMotion;
    class?: string;
    style?: StyleProp<ViewStyle>;
    testID?: string;
}
