import { Overlay, type JSX, type ViewStyle } from "nsh";
import { ToastStack, type Anchor } from "nsh/base";
import { Toast } from "./Toast";
import { ToasterController } from "./ToasterController";
import { type ToasterProps } from "./toastTypes";

function overlayPositionForAnchor(anchor: Anchor, margin: number): ViewStyle {
    const isTop = anchor.startsWith("top");
    const isBottom = anchor.startsWith("bottom");
    const isLeft = anchor.endsWith("Left") || anchor === "leftCenter";
    const isRight = anchor.endsWith("Right") || anchor === "rightCenter";

    return {
        position: "absolute",
        top: isTop ? margin : isBottom ? undefined : 0,
        bottom: isBottom ? margin : isTop ? undefined : 0,
        left: isLeft ? margin : isRight ? undefined : 0,
        right: isRight ? margin : isLeft ? undefined : 0,
        alignItems: isLeft ? "flex-start" : isRight ? "flex-end" : "center",
        justifyContent: isTop ? "flex-start" : isBottom ? "flex-end" : "center",
        pointerEvents: "box-none",
    };
}

export function Toaster(props: ToasterProps): JSX.Element {
    const ctrl = new ToasterController(props);

    return (
        <If when={ctrl.visibleItems.length > 0}>
            {/* 仅外层定位 Overlay 使用 box-none 透传空白区域点击。 */}
            <Overlay
                style={overlayPositionForAnchor(ctrl.placement, ctrl.margin)}
                testID={props.testID}
            >
                {/* ToastStack 必须保持默认指针命中，不能设 box-none：悬停展开后卡片之间存在
                    expandedGap 缝隙，若穿透则会误触发收起导致堆叠在移动中反复抖动。 */}
                <ToastStack
                    placement={ctrl.placement}
                    motion={ctrl.stackMotion}
                    closeOnEscape={true}
                    testID={props.testID ? `${props.testID}-stack` : undefined}
                    class={props.class}
                    style={[{ width: 360, maxWidth: "100%" }, props.style]}
                    onExpandedChange={(e) => ctrl.setExpanded(e.expanded)}
                    onCancel={() => ctrl.dismissNewest()}
                >
                    <Each of={ctrl.visibleItems} key={(item) => item.id}>
                        {(item) => (
                            <Toast
                                testID={`toast-${item().id}`}
                                title={item().title}
                                description={item().description}
                                tone={item().tone}
                                action={item().action}
                                icon={item().icon}
                                status={ctrl.statusOf(item().id)}
                                onDismiss={() => ctrl.dismiss(item().id)}
                            />
                        )}
                    </Each>
                </ToastStack>
            </Overlay>
        </If>
    );
}
