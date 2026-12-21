// 锚定浮层（Menu、Popover）共用的触发器包裹层，负责防重入微任务锁、锚点引用采集与上下文注入。

import { View, type Accessor, type JSX, type ViewRef } from "nsh";
import { OverlayTriggerContext } from "../force";

export interface AnchoredTriggerProps {
    trigger?: JSX.Element;
    expanded: Accessor<boolean>;
    onToggle: () => void;
    onRef: (ref: ViewRef) => void;
}

/** 锚定浮层触发器包裹层，负责锚点引用采集、微任务防重入锁与触发器上下文注入。 */
export function AnchoredTrigger(props: AnchoredTriggerProps): JSX.Element {
    let triggerGuard = false;

    // 外层 View 与内部 Button 可能在同一点击事件内先后触发，用微任务锁避免瞬间开关两次。
    const toggleGuarded = () => {
        if (triggerGuard) return;
        triggerGuard = true;
        queueMicrotask(() => {
            triggerGuard = false;
        });
        props.onToggle();
    };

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
