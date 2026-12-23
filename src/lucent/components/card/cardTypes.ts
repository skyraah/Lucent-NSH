import { type JSX, type StyleProp, type ViewStyle } from "nsh";

export type CardVariant = "surface" | "subtle" | "glass";
export type CardRadius = "lg" | "xl";

export interface CardProps {
    variant?: CardVariant;
    /** 启用悬停抬升与受力按压反馈（缩放 `0.988`、1.5° 倾斜与 140px 压痕）；传入 `onPress` 时自动开启。 */
    interactive?: boolean;
    /** `"lg"` 为 12px（默认），`"xl"` 为 16px，适合大面积展示面。 */
    radius?: CardRadius;
    padding?: number;
    disabled?: boolean;
    accessibilityLabel?: string;
    onPress?: () => void;
    class?: string;
    style?: StyleProp<ViewStyle>;
    testID?: string;
    children?: JSX.Element;
}
