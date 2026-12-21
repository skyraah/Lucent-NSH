/** 紧凑型提示气泡：包裹模式基于同窗口 AnchoredOverlay 渲染 8px 模糊的 glass-strong 表面，支持 500ms 延迟、300ms 预热与单实例互斥。 */

import {
    cleanup,
    computed,
    effect,
    inputModality,
    signal,
    split,
    Text,
    View,
    type JSX,
    type StyleProp,
    type ViewRef,
    type ViewStyle,
} from "nsh";
import {
    Tooltip as BaseTooltip,
    type Align,
    type OpenChangeReason,
    type Placement,
} from "nsh/base";
import {
    AnchoredOverlay,
    enterTransition,
    exitTransition,
    GlassSurface,
    originForPlacement,
    shiftVectorForPlacement,
} from "../force";
import { useControllable } from "../internal/useControllable";
import { useLucent, useTooltipCoordinator } from "../theme";

export interface TooltipProps {
    /** 提示内容；传入时包裹 `children` 作触发器，省略时直接渲染气泡供原生 `tooltip={...}` 插槽使用。 */
    content?: string | JSX.Element;
    /** 提示文案旁的可选快捷键提示（`kbd` 等宽字阶）。 */
    shortcut?: string;
    open?: boolean | null;
    defaultOpen?: boolean;
    placement?: Placement;
    align?: Align;
    offset?: number;
    margin?: number;
    /** 悬停延迟毫秒数（默认 `500`，连续悬停 300ms 内预热免延迟）。 */
    delay?: number;
    disabled?: boolean;
    onOpenChange?: (event: { open: boolean; reason: OpenChangeReason }) => void;
    onOpen?: () => void;
    onClose?: () => void;
    class?: string;
    style?: StyleProp<ViewStyle>;
    /** 包裹触发器外层容器的样式覆盖（默认按内容自适应宽度，侧边栏等占满列宽场景可覆盖）。 */
    wrapperStyle?: StyleProp<ViewStyle>;
    testID?: string;
    children?: JSX.Element | string;
}

/**
 * 根据提示气泡弹出方位计算入场与退场位移缩放变换。
 *
 * @param placement - 气泡相对触发器的弹出方位。
 */
function enterTransform(placement: Placement): ViewStyle["transform"] {
    const vec = shiftVectorForPlacement(placement);
    if (vec.x !== 0) return [{ translateX: vec.x }, { scale: 0.96 }];
    return [{ translateY: vec.y }, { scale: 0.96 }];
}

/**
 * Lucent 紧凑型提示气泡，支持触发器包裹与原生插槽模式。
 *
 * 包裹模式基于同窗口 `AnchoredOverlay` 渲染 8px 模糊玻璃表面，
 * 支持 500ms 悬停延迟、300ms 预热与全局单实例互斥。
 */
export function Tooltip(props: TooltipProps): JSX.Element {
    const lucent = useLucent();
    const coordinator = useTooltipCoordinator();
    const myId = coordinator.allocId();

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

    const placement = computed<Placement>(() => own.placement ?? "top");

    const renderBubbleSurface = (body: JSX.Element | string | undefined, hidden = false) => (
        <GlassSurface
            variant="tooltip"
            elevation="md"
            radius="sm"
            transmit={false}
            class={own.class}
            style={[
                {
                    flexDirection: "row",
                    alignItems: "center",
                    gap: 6,
                    paddingHorizontal: 8,
                    paddingVertical: 4,
                },
                own.style,
                hidden ? { visibility: "hidden" } : undefined,
            ]}
        >
            <If when={typeof body === "string"} else={body as JSX.Element}>
                <Text
                    style={lucent.textStyle("caption", {
                        color: lucent.theme().colors.ink,
                        numberOfLines: 1,
                    })}
                >
                    {body as string}
                </Text>
            </If>
            <If when={Boolean(own.shortcut)}>
                <Text
                    style={lucent.textStyle("kbd", {
                        color: lucent.theme().colors.inkTertiary,
                        numberOfLines: 1,
                    })}
                >
                    {own.shortcut as string}
                </Text>
            </If>
        </GlassSurface>
    );

    // 包裹模式：通过同窗口 AnchoredOverlay 渲染，保证 Windows Direct2D 下 8px 背景模糊完整生效。
    if (own.content !== undefined) {
        const openState = useControllable<boolean>({
            value: () =>
                own.open === undefined || own.open === null ? undefined : Boolean(own.open),
            defaultValue: Boolean(own.defaultOpen),
            nullAsUncontrolled: true,
        });
        const animateExit = signal(true);
        let triggerRef: ViewRef | undefined;
        let openTimer: ReturnType<typeof setTimeout> | null = null;

        const isOpen = computed<boolean>(() => (own.disabled ? false : openState.value()));

        const clearOpenTimer = () => {
            if (openTimer !== null) {
                clearTimeout(openTimer);
                openTimer = null;
            }
        };

        const openNow = (reason: OpenChangeReason) => {
            clearOpenTimer();
            if (own.disabled) return;
            animateExit.set(true);
            coordinator.claim(myId, () => {
                // 被相邻 Tooltip 抢占时立即打断退场或关闭，避免屏幕上同时出现两个气泡；已关闭仅在淡出时不重复派发 onOpenChange。
                clearOpenTimer();
                const stillOpen = isOpen();
                animateExit.set(false);
                if (!stillOpen) return;
                openState.setValue(false);
                own.onOpenChange?.({ open: false, reason: "hover" });
            });
            openState.setValue(true);
            own.onOpenChange?.({ open: true, reason });
        };

        const closeNow = (reason: OpenChangeReason, instant = false) => {
            clearOpenTimer();
            const wasOpen = isOpen();
            animateExit.set(!instant);
            coordinator.release(myId);
            if (!wasOpen) return;
            coordinator.markWarm();
            openState.setValue(false);
            own.onOpenChange?.({ open: false, reason });
        };

        effect(() => {
            if (own.disabled) {
                clearOpenTimer();
                coordinator.release(myId);
                if (!openState.isControlled() && openState.value()) {
                    animateExit.set(false);
                    openState.setValue(false);
                }
                return;
            }
            if (openState.isControlled() && own.open === true) {
                animateExit.set(true);
                coordinator.claim(myId, () => {
                    const stillOpen = isOpen();
                    animateExit.set(false);
                    if (stillOpen) {
                        own.onOpenChange?.({ open: false, reason: "hover" });
                    }
                });
            } else if (openState.isControlled() && own.open === false) {
                coordinator.release(myId);
            }
        });

        cleanup(() => {
            clearOpenTimer();
            coordinator.release(myId);
            coordinator.finishExit(myId);
        });

        const handleMouseEnter = () => {
            if (own.disabled) return;
            clearOpenTimer();
            const delayMs = own.delay ?? 500;
            if (delayMs <= 0 || coordinator.isWarm()) {
                openNow("hover");
                return;
            }
            openTimer = setTimeout(() => {
                openTimer = null;
                openNow("hover");
            }, delayMs);
        };

        const handleMouseLeave = () => {
            closeNow("hover", false);
        };

        return (
            <>
                <View
                    ref={(r) => {
                        triggerRef = r;
                    }}
                    style={[{ alignSelf: "flex-start" }, own.wrapperStyle]}
                    onMouseEnter={handleMouseEnter}
                    onMouseLeave={handleMouseLeave}
                    onFocusIn={() => {
                        // 仅在键盘导航聚焦时显示提示，避免鼠标点击触发器获得焦点时误弹出。
                        if (!own.disabled && inputModality() === "keyboard") openNow("focus");
                    }}
                    onFocusOut={() => closeNow("focus", false)}
                >
                    {own.children}
                </View>

                <AnchoredOverlay
                    open={isOpen()}
                    getAnchorRef={() => triggerRef}
                    placement={placement()}
                    align={own.align ?? "center"}
                    offset={own.offset ?? 4}
                    margin={own.margin ?? 8}
                    interactive={false}
                    animateExit={animateExit()}
                    closeOnEscape={false}
                    closeOnPressOutside={false}
                    testID={own.testID}
                    onOpen={own.onOpen}
                    onClose={() => {
                        coordinator.release(myId);
                        coordinator.finishExit(myId);
                        own.onClose?.();
                    }}
                >
                    {renderBubbleSurface(own.content)}
                </AnchoredOverlay>
            </>
        );
    }

    // 插槽兼容模式：供外部直接传给原生 `tooltip={...}` 属性时使用。
    const displaced = signal(false);

    const claimActive = () => {
        displaced.set(false);
        coordinator.claim(myId, () => displaced.set(true));
    };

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
            {renderBubbleSurface(own.children, displaced())}
        </BaseTooltip>
    );
}
