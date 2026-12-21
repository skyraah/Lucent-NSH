// 仅含图标的方形按钮，强制提供名称用于无障碍播报与悬停 tooltip。

import { type JSX, type StyleProp, type ViewStyle } from "nsh";
import { type LucideIconNode } from "../icons";
import { ButtonBase, type ButtonSize, type ButtonVariant } from "./Button";
import { Tooltip, type TooltipProps } from "./Tooltip";

export interface IconButtonProps {
    icon: LucideIconNode;
    /** 必填：同时作为无障碍名称与悬停 tooltip 文案。 */
    label: string;
    variant?: ButtonVariant;
    size?: ButtonSize;
    disabled?: boolean;
    loading?: boolean;
    /** 是否悬停显示 `label` 提示框，默认开启。 */
    tooltip?: boolean;
    /** 悬停提示框的出现方向，默认 `"top"`。 */
    tooltipPlacement?: TooltipProps["placement"];
    hasPopup?: boolean;
    expanded?: boolean | null;
    onPress?: () => void;
    class?: string;
    style?: StyleProp<ViewStyle>;
    testID?: string;
}

/** 仅含图标的方形按钮，自动将必填 `label` 绑定为无障碍名称与悬停提示。 */
export function IconButton(props: IconButtonProps): JSX.Element {
    const button = (
        <ButtonBase
            shape="icon"
            variant={props.variant ?? "ghost"}
            size={props.size}
            disabled={props.disabled}
            loading={props.loading}
            icon={props.icon}
            hasPopup={props.hasPopup}
            expanded={props.expanded}
            accessibilityLabel={props.label}
            onPress={props.onPress}
            class={props.class}
            style={props.style}
            testID={props.testID}
        />
    );

    if (props.tooltip === false) {
        return button;
    }

    return (
        <Tooltip content={props.label} placement={props.tooltipPlacement} disabled={props.disabled}>
            {button}
        </Tooltip>
    );
}
