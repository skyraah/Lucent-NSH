import { context, Overlay, View, type Accessor, type JSX } from "nsh";
import {
    AnchoredOverlayController,
    type AnchoredOverlayProps,
    type OverlayTreeContextValue,
} from "./AnchoredOverlayController";

export {
    computeAnchoredPosition,
    originForPlacement,
    shiftVectorForPlacement,
    type AnchoredPositionResult,
    type RectBox,
} from "./anchoredPosition";
export { type AnchoredOverlayProps };

export interface OverlayTriggerContextValue {
    /** 供触发器插槽内的按钮等控件转发点击以切换浮层开关。 */
    onTriggerPress(): void;
    readonly expanded: Accessor<boolean>;
    readonly hasPopup: boolean;
}

const OverlayTreeContext = context<OverlayTreeContextValue | null>(null);
export const OverlayTriggerContext = context<OverlayTriggerContextValue | null>(null);

export function useOverlayTrigger(): OverlayTriggerContextValue | null {
    return OverlayTriggerContext();
}

// 刻意使用不传 anchor 的 <Overlay>，让浮层留在主窗口合成树内；
// 这样才能完整保留 Windows Direct2D 对 backdropFilter 毛玻璃的实时采样，避免落到独立弹窗窗口失去模糊。
export function AnchoredOverlay(props: AnchoredOverlayProps): JSX.Element {
    const ctrl = new AnchoredOverlayController(props, OverlayTreeContext());

    return (
        <If when={ctrl.mounted}>
            <Overlay
                closing={ctrl.closing}
                onPressOutside={
                    props.interactive === false ? undefined : (e) => ctrl.handlePressOutside(e)
                }
                onCancel={props.interactive === false ? undefined : () => ctrl.handleCancel()}
                style={ctrl.overlayStyle}
            >
                <OverlayTreeContext.Provider value={ctrl.treeCtx}>
                    <View
                        ref={props.popupRef}
                        testID={props.testID}
                        class={props.popupClass ?? undefined}
                        onLayout={(e) => ctrl.handlePopupLayout(e)}
                        style={[ctrl.motionStyle, props.popupStyle]}
                    >
                        {props.children}
                    </View>
                </OverlayTreeContext.Provider>
            </Overlay>
        </If>
    );
}
