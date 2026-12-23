import { ChevronDown } from "lucide";
import { signal, split, type JSX } from "nsh";
import { type LucideIconNode } from "../../icons";
import { Menu, MenuItem, MenuSeparator } from "../menu";
import { ButtonBase } from "./ButtonBase";
import { GroupPressTracker } from "./GroupPressTracker";
import { SegmentDivider, SegmentFrame, type ButtonGroupCommonProps } from "./SegmentFrame";

export interface SplitButtonItem {
    id: string;
    label: string;
    icon?: LucideIconNode;
    shortcut?: string;
    disabled?: boolean;
    /** 显示勾选图标，表示当前生效项。 */
    checked?: boolean;
    destructive?: boolean;
    testID?: string;
    /** 在此项上方插入一条分组分隔线。 */
    separatorBefore?: boolean;
}

export interface SplitButtonProps extends ButtonGroupCommonProps {
    children?: JSX.Element;
    icon?: LucideIconNode;
    onPress?: () => void;
    /** 箭头按钮的无障碍名称，说明菜单内容，如“更多启动方式”。 */
    menuLabel: string;
    items: SplitButtonItem[];
    onSelect?: (id: string) => void;
    /** 仅禁用箭头按钮，主动作仍可点击。 */
    menuDisabled?: boolean;
    /** 主按钮显示转圈；两侧都不响应点击，但保持正常外观和焦点。 */
    loading?: boolean;
}

export function SplitButton(props: SplitButtonProps): JSX.Element {
    const tracker = new GroupPressTracker();
    const [frameProps] = split(props, ["variant", "size", "disabled", "class", "style", "testID"]);
    const open = signal(false);
    const width = signal(0);
    let arrowFocused = false;

    function menuBlocked(): boolean {
        return Boolean(props.disabled) || Boolean(props.menuDisabled);
    }

    return (
        <SegmentFrame
            {...frameProps}
            pressed={() => tracker.pressed}
            onLayout={(e) => width.set(e.bounds.size.width)}
            onKeyDown={(e) => {
                if (e.key === "ArrowDown" && arrowFocused && !menuBlocked() && !props.loading)
                    open.set(true);
            }}
        >
            <ButtonBase
                variant={props.variant ?? "secondary"}
                size={props.size}
                segment="first"
                disabled={props.disabled}
                inert={props.loading}
                loading={props.loading}
                icon={props.icon}
                onPress={() => {
                    if (open()) open.set(false);
                    props.onPress?.();
                }}
                onPressedChange={tracker.trackSegment()}
                style={props.disabled ? { opacity: 1 } : undefined}
            >
                {props.children}
            </ButtonBase>
            <SegmentDivider variant={props.variant} />
            <Menu
                open={open()}
                placement="bottom"
                align="end"
                offset={4}
                style={{ minWidth: width() }}
                onOpenChange={(e) => {
                    if (e.open && (menuBlocked() || props.loading)) return;
                    open.set(e.open);
                }}
                trigger={
                    <ButtonBase
                        testID={props.testID ? `${props.testID}-arrow` : undefined}
                        shape="icon"
                        variant={props.variant ?? "secondary"}
                        size={props.size}
                        segment="last"
                        disabled={menuBlocked()}
                        inert={props.loading}
                        icon={ChevronDown}
                        accessibilityLabel={props.menuLabel}
                        hasPopup
                        expanded={open()}
                        onPressedChange={tracker.trackSegment()}
                        onFocusIn={() => {
                            arrowFocused = true;
                        }}
                        onFocusOut={() => {
                            arrowFocused = false;
                        }}
                        style={props.disabled ? { opacity: 1 } : undefined}
                    />
                }
            >
                <Each of={props.items}>
                    {(item) => (
                        <>
                            <If when={item().separatorBefore}>
                                <MenuSeparator />
                            </If>
                            <MenuItem
                                testID={item().testID}
                                icon={item().icon}
                                shortcut={item().shortcut}
                                checked={item().checked}
                                destructive={item().destructive}
                                disabled={item().disabled}
                                onSelect={() => props.onSelect?.(item().id)}
                            >
                                {item().label}
                            </MenuItem>
                        </>
                    )}
                </Each>
            </Menu>
        </SegmentFrame>
    );
}
