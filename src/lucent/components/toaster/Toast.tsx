import { computed, split, Text, View, type JSX, type ViewStyle } from "nsh";
import { Toast as BaseToast } from "nsh/base";
import { X } from "lucide";
import { GlassSurface, useDragStretch } from "../../force";
import { Icon, type LucideIconNode } from "../../icons";
import { resolveSemanticStatus } from "../../internal/statusTone";
import { LUCENT_MOTION, useLucent } from "../../theme";
import { Button, IconButton } from "../button";
import { type ToastProps, type ToastTone } from "./toastTypes";

export function Toast(props: ToastProps): JSX.Element {
    const lucent = useLucent();
    const stretch = useDragStretch({ axis: "x" });
    const [own] = split(props, [
        "title",
        "description",
        "tone",
        "action",
        "icon",
        "status",
        "onDismiss",
        "swipeable",
        "class",
        "style",
        "testID",
    ]);

    const tone = computed<ToastTone>(() => own.tone ?? "neutral");
    const statusLook = computed(() => {
        const current = tone();
        return current === "neutral" ? null : resolveSemanticStatus(current, lucent.theme().colors);
    });
    const iconNode = computed<LucideIconNode | null>(() => {
        if (own.icon !== undefined) return own.icon;
        return statusLook()?.icon ?? null;
    });
    const toneColor = computed<string>(
        () => statusLook()?.color ?? lucent.theme().colors.inkSecondary,
    );

    // 保持静态 Tailwind 类名以便编译器提取；拖拽期间通过 swipingClass="transition-none"
    // 关闭过渡，避免手势跟手时产生滞后感。
    const baseClass = computed<string>(() =>
        lucent.theme().reducedMotion
            ? "transition-opacity duration-[220ms] ease-out"
            : "transition-all duration-[220ms] ease-out",
    );

    const startingClass = computed<string>(() =>
        lucent.theme().reducedMotion ? "opacity-0" : "opacity-0 translate-y-4",
    );

    // 退场过渡必须拆到 BaseToast 内层独立 <View> 上：nsh/base 的 Toast 接管了拖拽手势的 transform，
    // 会跳过自身 endingClass 的位移动画导致退场瞬移；入场继续沿用原生 startingClass。
    const exitMotionStyle = computed<ViewStyle>(() => {
        const t = lucent.theme();
        const isEnding = own.status === "ending";
        if (t.reducedMotion) {
            return {
                width: "100%",
                opacity: isEnding ? 0 : 1,
                transitionProperty: "opacity",
                transitionDuration: LUCENT_MOTION.durationFast,
                transitionTimingFunction: LUCENT_MOTION.easeIn,
            };
        }
        return {
            width: "100%",
            opacity: isEnding ? 0 : 1,
            transform: isEnding ? [{ translateY: 16 }] : [{ translateY: 0 }],
            transitionProperty: "opacity, transform",
            transitionDuration: Math.round(LUCENT_MOTION.durationBase * 0.7),
            transitionTimingFunction: LUCENT_MOTION.easeIn,
        };
    });

    const accessibilityLabel = computed<string>(() =>
        own.description ? `${own.title}. ${own.description}` : own.title,
    );

    return (
        <BaseToast
            transitionStatus={own.status ?? "present"}
            swipeDirection={own.swipeable === false ? null : "right"}
            swipeThreshold={144}
            accessibilityLabel={accessibilityLabel()}
            role={statusLook()?.role ?? "status"}
            testID={own.testID}
            class={baseClass()}
            style={{ width: 360, maxWidth: "100%" }}
            startingClass={startingClass()}
            swipingClass="transition-none"
            onDismissRequest={() => {
                stretch.release();
                own.onDismiss?.();
            }}
        >
            <View
                testID={own.testID ? `${own.testID}-motion` : undefined}
                style={exitMotionStyle()}
            >
                <View
                    onMouseMove={(e) => {
                        if (e.pressedButton === "left") {
                            stretch.updatePosition(e.pagePosition.x, e.pagePosition.y);
                        }
                    }}
                    onMouseUp={() => stretch.release()}
                    onMouseLeave={() => stretch.release()}
                    onTouchMove={(e) => {
                        stretch.updatePosition(e.pageX, e.pageY);
                    }}
                    onTouchEnd={() => stretch.release()}
                    onTouchCancel={() => stretch.release()}
                    style={stretch.style()}
                >
                    <GlassSurface
                        variant="glass-strong"
                        blur="glass"
                        elevation="lg"
                        radius="lg"
                        transmit
                        class={own.class}
                        style={[
                            {
                                width: "100%",
                                paddingTop: 12,
                                paddingRight: 12,
                                paddingBottom: 12,
                                paddingLeft: 14,
                                flexDirection: "row",
                                alignItems: "flex-start",
                                gap: 12,
                            },
                            own.style,
                        ]}
                    >
                        <If when={iconNode() !== null}>
                            <View style={{ paddingTop: 4, flexShrink: 0 }}>
                                <Icon
                                    icon={iconNode() as LucideIconNode}
                                    size="md"
                                    color={toneColor()}
                                />
                            </View>
                        </If>

                        <View style={{ flex: 1, gap: 2 }}>
                            <Text
                                style={lucent.textStyle("title3", {
                                    color: lucent.theme().colors.ink,
                                })}
                            >
                                {own.title}
                            </Text>
                            <If when={Boolean(own.description)}>
                                <Text
                                    style={lucent.textStyle("body", {
                                        color: lucent.theme().colors.inkSecondary,
                                    })}
                                >
                                    {own.description as string}
                                </Text>
                            </If>
                        </View>

                        <If when={Boolean(own.action)}>
                            <Button
                                testID={own.testID ? `${own.testID}-action` : undefined}
                                variant="ghost"
                                size="sm"
                                onPress={() => {
                                    own.action?.onPress();
                                    own.onDismiss?.();
                                }}
                            >
                                {own.action!.label}
                            </Button>
                        </If>

                        <If when={Boolean(own.onDismiss)}>
                            <IconButton
                                icon={X}
                                label="Dismiss notification"
                                size="md"
                                variant="ghost"
                                testID={own.testID ? `${own.testID}-dismiss` : undefined}
                                onPress={() => own.onDismiss?.()}
                            />
                        </If>
                    </GlassSurface>
                </View>
            </View>
        </BaseToast>
    );
}
