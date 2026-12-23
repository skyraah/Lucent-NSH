import { split, type JSX } from "nsh";
import { type LucideIconNode } from "../../icons";
import { Tooltip, type TooltipProps } from "../Tooltip";
import { ButtonBase } from "./ButtonBase";
import { type ButtonProps } from "./buttonStyle";

export type IconButtonProps = Pick<
    ButtonProps,
    | "variant"
    | "size"
    | "disabled"
    | "loading"
    | "hasPopup"
    | "expanded"
    | "onPress"
    | "class"
    | "style"
    | "testID"
> & {
    icon: LucideIconNode;
    /** 必填：同时作为无障碍名称与悬停 tooltip 文案。 */
    label: string;
    /** 是否悬停显示 `label` 提示框，默认开启。 */
    tooltip?: boolean;
    /** 悬停提示框的出现方向，默认 `"top"`。 */
    tooltipPlacement?: TooltipProps["placement"];
};

export function IconButton(props: IconButtonProps): JSX.Element {
    const [own, rest] = split(props, ["label", "tooltip", "tooltipPlacement", "variant"]);
    const button = (
        <ButtonBase
            {...rest}
            shape="icon"
            variant={own.variant ?? "ghost"}
            accessibilityLabel={own.label}
        />
    );

    if (own.tooltip === false) {
        return button;
    }

    return (
        <Tooltip content={own.label} placement={own.tooltipPlacement} disabled={rest.disabled}>
            {button}
        </Tooltip>
    );
}
