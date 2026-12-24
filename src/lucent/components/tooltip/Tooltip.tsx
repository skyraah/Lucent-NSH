import {
    cleanup,
    computed,
    effect,
    inputModality,
    signal,
    split,
    View,
    type JSX,
    type ViewStyle,
} from "nsh";
import { Tooltip as BaseTooltip, type Placement } from "nsh/base";
import {
    enterTransition,
    exitTransition,
    originForPlacement,
    shiftVectorForPlacement,
} from "../../force";
import { TooltipController, type TooltipProps } from "../../internal/TooltipController";
import { useLucent } from "../../theme";
import { useTooltipScope } from "../../theme/LucentProvider";
import { BubbleSurface, TooltipBubble } from "./TooltipBubble";

function enterTransform(placement: Placement): ViewStyle["transform"] {
    const vec = shiftVectorForPlacement(placement);
    if (vec.x !== 0) return [{ translateX: vec.x }, { scale: 0.96 }];
    return [{ translateY: vec.y }, { scale: 0.96 }];
}

export function Tooltip(props: TooltipProps): JSX.Element {
    const coordinator = useTooltipScope();
    const [own, rest] = split(props, [
        "content",
        "shortcut",
        "open",
        "defaultOpen",
        "placement",
        "align",
        "offset",
        "margin",
        "delay",
        "disabled",
        "onOpenChange",
        "onOpen",
        "onClose",
        "class",
        "style",
        "wrapperStyle",
        "testID",
        "children",
    ]);

    // 包裹模式：用同窗口 AnchoredOverlay 渲染，保证 Windows Direct2D 下 8px 背景模糊完整生效。
    if (own.content !== undefined) {
        const ctrl = new TooltipController(own, coordinator);
        return (
            <>
                <View
                    ref={(ref) => ctrl.setTriggerRef(ref)}
                    style={[{ alignSelf: "flex-start" }, own.wrapperStyle]}
                    onLayout={() => ctrl.handleLayout()}
                    onMouseEnter={() => ctrl.handleMouseEnter()}
                    onMouseLeave={() => ctrl.closeNow("hover")}
                    onFocusIn={() => {
                        // 仅在键盘导航聚焦时弹出，避免鼠标点击触发器获得焦点时误触发提示。
                        if (inputModality() === "keyboard") ctrl.openNow("focus");
                    }}
                    onFocusOut={() => ctrl.closeNow("focus")}
                >
                    {own.children}
                </View>
                <If when={ctrl.hosting}>
                    <TooltipBubble host={ctrl} />
                </If>
            </>
        );
    }

    // 插槽兼容模式：委托 nsh/base 的 Tooltip，供外部直接传给原生 tooltip={...} 属性。
    // 被其他 Tooltip 抢占时通过 visibility: "hidden" 隐藏气泡，避免强行卸载打乱宿主插槽状态。
    const lucent = useLucent();
    const myId = coordinator.allocId();
    const placement = computed<Placement>(() => own.placement ?? "top");
    const displaced = signal(false);

    function claimActive(): void {
        displaced.set(false);
        coordinator.claim(myId, () => displaced.set(true));
    }

    if (own.defaultOpen || own.open === true) {
        claimActive();
    }

    effect(() => {
        if (own.open === true) {
            claimActive();
        }
    });

    cleanup(() => {
        coordinator.release(myId);
        coordinator.finishExit(myId);
    });

    const bubbleMotionStyle = computed<ViewStyle>(() => {
        const reduced = lucent.theme().reducedMotion;
        return {
            ...enterTransition("small", "opacity, transform", reduced),
            transformOrigin: originForPlacement(placement(), "center"),
            backgroundColor: "transparent",
            borderWidth: 0,
            padding: 0,
        };
    });

    // 起止两态均通过 enterTransform 保持相同的 transform 步骤序列（translate + scale），避免退场跳帧。
    const startingStyle = computed<ViewStyle>(() => {
        const t = lucent.theme();
        if (t.reducedMotion) return { opacity: 0 };
        return { opacity: 0, transform: enterTransform(placement()) };
    });

    const endingStyle = computed<ViewStyle>(() => {
        const t = lucent.theme();
        const exit = exitTransition("opacity, transform", t.reducedMotion);
        if (t.reducedMotion) return { ...exit, opacity: 0 };
        return { ...exit, opacity: 0, transform: enterTransform(placement()) };
    });

    return (
        <BaseTooltip
            {...rest}
            open={own.open}
            defaultOpen={own.defaultOpen}
            disabled={own.disabled}
            testID={own.testID}
            placement={placement()}
            align={own.align ?? "center"}
            offset={own.offset ?? 4}
            margin={own.margin ?? 8}
            delay={own.delay ?? 500}
            onOpenChange={(event) => {
                if (event.open) claimActive();
                own.onOpenChange?.(event);
            }}
            onOpen={() => {
                claimActive();
                own.onOpen?.();
            }}
            onClose={() => {
                coordinator.release(myId);
                coordinator.finishExit(myId);
                displaced.set(false);
                own.onClose?.();
            }}
            style={bubbleMotionStyle()}
            startingStyle={startingStyle()}
            endingStyle={endingStyle()}
        >
            <BubbleSurface source={own} body={own.children} hidden={displaced()} />
        </BaseTooltip>
    );
}
