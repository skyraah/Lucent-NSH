import { Button as BaseButton, Toggle as BaseToggle } from "nsh/base";
import { X } from "lucide";
import { split, Text, View, type JSX } from "nsh";
import { Icon } from "../../icons";
import { TagController } from "./TagController";
import { type TagProps } from "./tagTypes";

export function Tag(props: TagProps): JSX.Element {
    const ctrl = new TagController(props);
    const [hostProps] = split(props, ["testID", "class"]);

    function renderContent(): JSX.Element {
        return (
            <>
                <If when={props.icon}>
                    {(icon) => <Icon icon={icon()} size="sm" color={ctrl.fgColor} />}
                </If>
                <Text style={ctrl.textStyle}>{props.children}</Text>
                <If when={ctrl.isRemovable}>
                    {/* 关闭按钮不参与 Tab 顺序，键盘用户聚焦标签后直接按 Backspace / Delete 移除。 */}
                    <BaseButton
                        focusable={false}
                        disabled={ctrl.blocked}
                        accessibilityLabel={ctrl.removeLabel}
                        testID={ctrl.removeTestID}
                        style={ctrl.removeButtonStyle}
                        onMouseEnter={() => ctrl.handleRemoveMouseEnter()}
                        onMouseLeave={() => ctrl.handleRemoveMouseLeave()}
                        onPressDown={() => ctrl.handleRemovePressDown()}
                        onPressUp={() => ctrl.handleRemovePressUp()}
                        onPress={() => ctrl.handleRemovePress()}
                    >
                        <Icon icon={X} size="sm" color={ctrl.fgColor} />
                    </BaseButton>
                </If>
            </>
        );
    }

    return (
        <If
            when={ctrl.isToggle}
            else={
                <View
                    {...hostProps}
                    focusable={ctrl.isRemovable}
                    focusVisibleStyle={ctrl.isRemovable ? ctrl.focusVisibleStyle : undefined}
                    onMouseEnter={() => ctrl.handleHoverChange(true)}
                    onMouseLeave={() => ctrl.handleHoverChange(false)}
                    onKeyDown={(e) => ctrl.handleKeyDown(e.key)}
                    style={[ctrl.containerStyle, props.style]}
                >
                    {renderContent()}
                </View>
            }
        >
            {/* BaseToggle 负责未变形命中框与静止焦点框，按压缩放放在内层 View 上，防止边缘点击反复触发进出悬停。 */}
            <View {...ctrl.pressBind.capture} onKeyDown={(e) => ctrl.handleKeyDown(e.key)}>
                <BaseToggle
                    {...hostProps}
                    pressed={Boolean(props.selected)}
                    disabled={!ctrl.toggleEnabled}
                    focusVisibleStyle={ctrl.toggleEnabled ? ctrl.focusVisibleStyle : undefined}
                    {...ctrl.pressBind.events}
                    onChange={(e) => ctrl.handleToggleChange(e.pressed)}
                    style={[{ borderRadius: ctrl.radiusSm }, props.style]}
                >
                    <View style={ctrl.toggleEnabled ? ctrl.force.scaleStyle() : undefined}>
                        <View style={ctrl.containerStyle}>{renderContent()}</View>
                    </View>
                </BaseToggle>
            </View>
        </If>
    );
}
