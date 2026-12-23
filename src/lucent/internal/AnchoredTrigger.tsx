import { View, type Accessor, type JSX, type ViewRef } from "nsh";
import { OverlayTriggerContext } from "../force";

export interface AnchoredTriggerProps {
    trigger?: JSX.Element;
    expanded: Accessor<boolean>;
    onToggle: () => void;
    onRef: (ref: ViewRef) => void;
}

export function AnchoredTrigger(props: AnchoredTriggerProps): JSX.Element {
    let triggerGuard = false;

    // 外层 View 与触发器插槽内的 Button 可能在同一点击事件内先后触发，
    // 用微任务锁去重，避免浮层在单次点击里瞬间开关两次。
    function toggleGuarded(): void {
        if (triggerGuard) return;
        triggerGuard = true;
        queueMicrotask(() => {
            triggerGuard = false;
        });
        props.onToggle();
    }

    return (
        <If when={Boolean(props.trigger)}>
            <View
                ref={props.onRef}
                onPress={toggleGuarded}
                style={{ flexDirection: "row", alignItems: "center" }}
            >
                <OverlayTriggerContext.Provider
                    value={{
                        onTriggerPress: toggleGuarded,
                        expanded: props.expanded,
                        hasPopup: true,
                    }}
                >
                    {props.trigger}
                </OverlayTriggerContext.Provider>
            </View>
        </If>
    );
}
