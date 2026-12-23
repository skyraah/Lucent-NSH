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
    /** 提示内容；传入时包裹 `children` 作为触发器，省略时直接渲染气泡供原生 `tooltip={...}` 插槽使用。 */
    content?: string | JSX.Element;
    shortcut?: string;
    open?: boolean | null;
    defaultOpen?: boolean;
    placement?: Placement;
    align?: Align;
    offset?: number;
    margin?: number;
    /** 悬停延迟毫秒数，默认 `500`；上一气泡刚关闭的 300ms 预热窗口内免延迟。 */
    delay?: number;
    disabled?: boolean;
    onOpenChange?: (event: { open: boolean; reason: OpenChangeReason }) => void;
    onOpen?: () => void;
    onClose?: () => void;
    class?: string;
    style?: StyleProp<ViewStyle>;
    /** 触发器外层包裹容器样式；默认按内容宽度收缩，侧边栏等占满列宽的场景可在此覆盖。 */
    wrapperStyle?: StyleProp<ViewStyle>;
    testID?: string;
    children?: JSX.Element | string;
}

function enterTransform(placement: Placement): ViewStyle["transform"] {
    const vec = shiftVectorForPlacement(placement);
    if (vec.x !== 0) return [{ translateX: vec.x }, { scale: 0.96 }];
    return [{ translateY: vec.y }, { scale: 0.96 }];
}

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

    function renderBubbleSurface(
        body: JSX.Element | string | undefined,
        hidden = false,
    ): JSX.Element {
        return (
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
    }

    // 包裹模式：用同窗口 AnchoredOverlay 渲染，保证 Windows Direct2D 下 8px 背景模糊完整生效。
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

        function clearOpenTimer(): void {
            if (openTimer !== null) {
                clearTimeout(openTimer);
                openTimer = null;
            }
        }

        // 跨触发器切换时由 coordinator 协调打断旧气泡并防重叠：
        // - 移出旧触发器时 release 只把旧实例从 active 移入 exiting，保留 150ms 淡出并续期 300ms 预热窗口；
        // - 新触发器在预热期内免延迟调用 claim，协调器会同步触发旧实例（包括正在淡出的实例）的 onDisplace；
        // - onDisplace 将 animateExit 设为 false，AnchoredOverlay 会立即中止淡出并卸载节点，避免两只气泡叠在一起。
        //   若旧实例已处于淡出态（stillOpen 为 false），不再重复派发 onOpenChange({ open: false })。
        function openNow(reason: OpenChangeReason): void {
            clearOpenTimer();
            if (own.disabled) return;
            animateExit.set(true);
            coordinator.claim(myId, () => {
                clearOpenTimer();
                const stillOpen = isOpen();
                animateExit.set(false);
                if (!stillOpen) return;
                openState.setValue(false);
                own.onOpenChange?.({ open: false, reason: "hover" });
            });
            openState.setValue(true);
            own.onOpenChange?.({ open: true, reason });
        }

        function closeNow(reason: OpenChangeReason, instant = false): void {
            clearOpenTimer();
            const wasOpen = isOpen();
            animateExit.set(!instant);
            coordinator.release(myId);
            if (!wasOpen) return;
            coordinator.markWarm();
            openState.setValue(false);
            own.onOpenChange?.({ open: false, reason });
        }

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

        function handleMouseEnter(): void {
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
        }

        function handleMouseLeave(): void {
            closeNow("hover", false);
        }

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
                        // 仅在键盘导航聚焦时弹出，避免鼠标点击触发器获得焦点时误触发提示。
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

    // 插槽兼容模式：委托 nsh/base 的 Tooltip，供外部直接传给原生 tooltip={...} 属性。
    // 被其他 Tooltip 抢占时通过 visibility: "hidden" 隐藏气泡，避免强行卸载打乱宿主插槽状态。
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
            {renderBubbleSurface(own.children, displaced())}
        </BaseTooltip>
    );
}
