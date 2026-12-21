/** 全局通知宿主与卡片：基于 nsh/base ToastStack/ToastManager 管理堆叠、悬停暂停与右滑关闭。 */

import {
    cleanup,
    computed,
    effect,
    Overlay,
    signal,
    split,
    Text,
    View,
    type JSX,
    type StyleProp,
    type ViewStyle,
} from "nsh";
import {
    Toast as BaseToast,
    ToastManager,
    ToastStack,
    type Anchor,
    type ToastMotion,
    type ToastTransitionStatus,
} from "nsh/base";
import { X } from "lucide";
import { GlassSurface, useDragStretch } from "../force";
import { Icon, type LucideIconNode } from "../icons";
import { resolveSemanticStatus, type SemanticStatusTone } from "../internal/statusTone";
import { LUCENT_MOTION, useLucent } from "../theme";
import { Button } from "./Button";
import { IconButton } from "./IconButton";

export type ToastTone = "neutral" | SemanticStatusTone;

export interface ToastAction {
    label: string;
    onPress: () => void;
}

export interface ToastOptions {
    /** 可选稳定 ID；传入相同 ID 时替换已有 Toast。 */
    id?: string;
    title: string;
    description?: string;
    tone?: ToastTone;
    action?: ToastAction;
    /** 自动关闭时长（毫秒）；传 `Infinity` 或 `0` 表示常驻，默认 `5000`。 */
    duration?: number;
    /** 覆盖前置图标；传 `null` 隐藏状态图标。 */
    icon?: LucideIconNode | null;
}

export interface ToastItemData extends ToastOptions {
    id: string;
    tone: ToastTone;
    duration: number;
}

let nextToastSeq = 0;
const toastItems = signal<ToastItemData[]>([]);
const toastStatuses = signal<Record<string, ToastTransitionStatus>>({});

const activeManagers = new Set<{
    push: (item: ToastItemData) => void;
    dismiss: (id: string) => void;
    dismissAll: () => void;
}>();

/**
 * 生成通知项的唯一标识，若指定显式 ID 则直接复用。
 *
 * @param explicit - 可选的外部指定通知 ID。
 */
function createToastId(explicit?: string): string {
    return explicit ?? `lucent-toast-${++nextToastSeq}`;
}

/** 命令式通知推送与管理函数接口。 */
export interface ToastFn {
    /**
     * 推送一条自定义配置通知并返回通知 ID。
     *
     * @param options - 通知内容、色调与自动关闭时长配置。
     */
    (options: ToastOptions): string;
    /**
     * 推送一条成功语义的绿色通知并返回通知 ID。
     *
     * @param title - 通知主标题文案。
     * @param options - 可选的描述、操作按钮与持续时长等附加配置。
     */
    success: (title: string, options?: Omit<ToastOptions, "title" | "tone">) => string;
    /**
     * 推送一条信息提示语义的通知并返回通知 ID。
     *
     * @param title - 通知主标题文案。
     * @param options - 可选的描述、操作按钮与持续时长等附加配置。
     */
    info: (title: string, options?: Omit<ToastOptions, "title" | "tone">) => string;
    /**
     * 推送一条警告语义的琥珀色通知并返回通知 ID。
     *
     * @param title - 通知主标题文案。
     * @param options - 可选的描述、操作按钮与持续时长等附加配置。
     */
    warning: (title: string, options?: Omit<ToastOptions, "title" | "tone">) => string;
    /**
     * 推送一条危险或错误语义的红色通知并返回通知 ID。
     *
     * @param title - 通知主标题文案。
     * @param options - 可选的描述、操作按钮与持续时长等附加配置。
     */
    danger: (title: string, options?: Omit<ToastOptions, "title" | "tone">) => string;
    /**
     * 根据通知 ID 关闭并移除指定通知。
     *
     * @param id - 要关闭的目标通知 ID。
     */
    dismiss: (id: string) => void;
    /** 立即关闭当前队列中的所有通知。 */
    dismissAll: () => void;
}

/**
 * 创建或替换通知项并分发至所有已挂载的宿主管理器。
 *
 * @param options - 通知内容、可选 ID、色调与自动关闭时长配置。
 */
function pushToast(options: ToastOptions): string {
    const id = createToastId(options.id);
    const item: ToastItemData = {
        ...options,
        id,
        tone: options.tone ?? "neutral",
        duration: options.duration ?? 5000,
    };

    toastItems.update((prev) => {
        const filtered = prev.filter((t) => t.id !== id);
        return [...filtered, item];
    });
    toastStatuses.update((prev) => ({ ...prev, [id]: "starting" }));

    for (const mgr of activeManagers) {
        mgr.push(item);
    }
    return id;
}

/**
 * 按 ID 关闭指定通知，无活跃宿主时直接清理全局状态队列。
 *
 * @param id - 要关闭的目标通知 ID。
 */
function dismissToast(id: string): void {
    if (activeManagers.size === 0) {
        toastItems.update((prev) => prev.filter((t) => t.id !== id));
        toastStatuses.update((prev) => {
            const next = { ...prev };
            delete next[id];
            return next;
        });
        return;
    }
    for (const mgr of activeManagers) {
        mgr.dismiss(id);
    }
}

/** 关闭全部通知，无活跃宿主时直接清空全局状态队列。 */
function dismissAllToasts(): void {
    if (activeManagers.size === 0) {
        toastItems.set([]);
        toastStatuses.set({});
        return;
    }
    for (const mgr of activeManagers) {
        mgr.dismissAll();
    }
}

/** 命令式通知推送入口，向挂载的 `<Toaster />` 派发通知。 */
export const toast: ToastFn = Object.assign(pushToast, {
    /**
     * 推送一条成功语义的绿色通知并返回通知 ID。
     *
     * @param title - 通知主标题文案。
     * @param options - 可选的描述、操作按钮与持续时长等附加配置。
     */
    success: (title: string, options?: Omit<ToastOptions, "title" | "tone">) =>
        pushToast({ ...options, title, tone: "success" }),
    /**
     * 推送一条信息提示语义的通知并返回通知 ID。
     *
     * @param title - 通知主标题文案。
     * @param options - 可选的描述、操作按钮与持续时长等附加配置。
     */
    info: (title: string, options?: Omit<ToastOptions, "title" | "tone">) =>
        pushToast({ ...options, title, tone: "info" }),
    /**
     * 推送一条警告语义的琥珀色通知并返回通知 ID。
     *
     * @param title - 通知主标题文案。
     * @param options - 可选的描述、操作按钮与持续时长等附加配置。
     */
    warning: (title: string, options?: Omit<ToastOptions, "title" | "tone">) =>
        pushToast({ ...options, title, tone: "warning" }),
    /**
     * 推送一条危险或错误语义的红色通知并返回通知 ID。
     *
     * @param title - 通知主标题文案。
     * @param options - 可选的描述、操作按钮与持续时长等附加配置。
     */
    danger: (title: string, options?: Omit<ToastOptions, "title" | "tone">) =>
        pushToast({ ...options, title, tone: "danger" }),
    /**
     * 根据通知 ID 关闭并移除指定通知。
     *
     * @param id - 要关闭的目标通知 ID。
     */
    dismiss: dismissToast,
    /** 立即关闭当前队列中的所有通知。 */
    dismissAll: dismissAllToasts,
});

/** 获取命令式通知操作句柄与当前响应式通知列表信号。 */
export function useToast() {
    return {
        toast,
        dismiss: dismissToast,
        dismissAll: dismissAllToasts,
        toasts: toastItems,
    };
}

export interface ToastProps {
    title: string;
    description?: string;
    tone?: ToastTone;
    action?: ToastAction;
    icon?: LucideIconNode | null;
    /** 通知卡片当前过渡状态，由宿主的管理器驱动。 */
    status?: ToastTransitionStatus;
    onDismiss?: () => void;
    /** 是否启用右滑关闭，默认 `true`。 */
    swipeable?: boolean;
    class?: string;
    style?: StyleProp<ViewStyle>;
    testID?: string;
}

/**
 * Lucent 毛玻璃通知卡片，支持右滑关闭与横向拖拽拉伸反馈。
 *
 * 固定 `360px` 最大宽度，采用 `glass-strong` 表面材质与语义状态图标。
 */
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

    // BaseToast 需要通过 swipingClass="transition-none" 覆盖此处过渡类，保持静态 Tailwind 类名以便静态提取。
    const baseClass = computed<string>(() =>
        lucent.theme().reducedMotion
            ? "transition-opacity duration-[220ms] ease-out"
            : "transition-all duration-[220ms] ease-out",
    );

    const startingClass = computed<string>(() =>
        lucent.theme().reducedMotion ? "opacity-0" : "opacity-0 translate-y-4",
    );

    // 退场过渡放在 BaseToast 内层视图，避免被 BaseToast 手势 transform 覆盖导致位移动画瞬移。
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
                    {/* 通知卡片使用 glass-strong 底色、20px 模糊、shadowLg 与夜间 transmit 透光。 */}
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

export interface ToasterProps {
    /** 堆叠锚定的视口边缘或角落，默认 `"bottomRight"`。 */
    placement?: Anchor;
    /** 最多同时显示的非退场通知数，默认 `5`。 */
    limit?: number;
    /** 距离窗口边缘的安全留白（pt），默认 `16`。 */
    margin?: number;
    motion?: ToastMotion;
    class?: string;
    style?: StyleProp<ViewStyle>;
    testID?: string;
}

/**
 * 根据停靠方位与安全边距计算全屏覆层定位样式。
 *
 * @param anchor - 通知堆叠锚定的窗口边缘或角落方位。
 * @param margin - 距离窗口边缘的安全留白（pt）。
 */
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

/** 全局 Toast 宿主容器；悬停时展开堆叠并暂停自动关闭计时。 */
export function Toaster(props: ToasterProps): JSX.Element {
    const placement = computed<Anchor>(() => props.placement ?? "bottomRight");
    const limit = computed<number>(() => props.limit ?? 5);
    const margin = computed<number>(() => props.margin ?? 16);

    const stackMotion = computed<ToastMotion>(() => ({
        duration: LUCENT_MOTION.durationSlow,
        // 比视觉退场时长（154ms）多留约 70ms 余量，确保合成器淡出完全落到 0 后再卸载节点。
        exitDuration: Math.round(LUCENT_MOTION.durationBase * 0.7) + 70,
        collapsedPeek: 8,
        expandedGap: 8,
        collapsedScaleStep: 0.025,
        collapsedVisible: 3,
        ...props.motion,
    }));

    const manager = new ToastManager(stackMotion());
    const expanded = signal(false);
    const visibleIds = signal<string[]>([]);

    let timer: number | undefined;

    const stopTimer = () => {
        if (timer !== undefined) {
            clearInterval(timer);
            timer = undefined;
        }
    };

    const syncFromManager = () => {
        const res = manager.advance(expanded());
        const entries = manager.visible(limit());
        visibleIds.set(entries.map((e) => e.id));

        // 每次同步都以 manager.entries() 为准比对状态，避免 dismiss/dismissAll 后 advance 返回 changed=false 漏掉 ending 过渡。
        const currentStatuses = toastStatuses();
        const allEntries = manager.entries();
        let statusChanged = res.removed.length > 0;
        if (!statusChanged) {
            for (const e of allEntries) {
                if (currentStatuses[e.id] !== e.status) {
                    statusChanged = true;
                    break;
                }
            }
        }
        if (statusChanged) {
            toastStatuses.update((prev) => {
                const next = { ...prev };
                for (const e of allEntries) {
                    next[e.id] = e.status;
                }
                for (const r of res.removed) {
                    delete next[r.id];
                }
                return next;
            });
        }

        if (res.removed.length > 0) {
            const removedIds = new Set(res.removed.map((r) => r.id));
            toastItems.update((prev) => prev.filter((item) => !removedIds.has(item.id)));
        }

        if (manager.isEmpty()) {
            stopTimer();
        }
    };

    const ensureTimer = () => {
        if (timer !== undefined || manager.isEmpty()) return;
        timer = setInterval(syncFromManager, 50);
    };

    const handle = {
        push(item: ToastItemData) {
            const timeout =
                item.duration === 0 || !Number.isFinite(item.duration) ? null : item.duration;
            manager.push(item.id, { id: item.id }, { timeout });
            syncFromManager();
            ensureTimer();
        },
        dismiss(id: string) {
            if (manager.dismiss(id)) {
                syncFromManager();
                ensureTimer();
            } else {
                toastItems.update((prev) => prev.filter((item) => item.id !== id));
            }
        },
        dismissAll() {
            const ids = manager.dismissAll();
            if (ids.length > 0) {
                syncFromManager();
                ensureTimer();
            }
        },
    };

    activeManagers.add(handle);

    // 同步在 Toaster 挂载前已预先入队的通知项。
    effect(() => {
        const existing = toastItems();
        for (const item of existing) {
            if (manager.get(item.id) === null) {
                handle.push(item);
            }
        }
    });

    cleanup(() => {
        stopTimer();
        activeManagers.delete(handle);
        manager.dispose();
    });

    const visibleItems = computed<ToastItemData[]>(() => {
        const byId = new Map(toastItems().map((item) => [item.id, item]));
        const result: ToastItemData[] = [];
        for (const id of visibleIds()) {
            const item = byId.get(id);
            if (item) result.push(item);
        }
        return result;
    });

    return (
        <If when={visibleItems().length > 0}>
            <Overlay style={overlayPositionForAnchor(placement(), margin())} testID={props.testID}>
                {/* ToastStack 保持默认指针命中，覆盖展开后卡片间的 expandedGap 缝隙，避免鼠标经过夹缝时触发收起。 */}
                <ToastStack
                    placement={placement()}
                    motion={stackMotion()}
                    closeOnEscape={true}
                    testID={props.testID ? `${props.testID}-stack` : undefined}
                    class={props.class}
                    style={[{ width: 360, maxWidth: "100%" }, props.style]}
                    onExpandedChange={(e) => {
                        expanded.set(e.expanded);
                        syncFromManager();
                    }}
                    onCancel={() => {
                        const list = visibleItems();
                        const newest = list[list.length - 1];
                        if (newest) handle.dismiss(newest.id);
                    }}
                >
                    <Each of={visibleItems()} key={(item) => item.id}>
                        {(item) => (
                            <Toast
                                testID={`toast-${item().id}`}
                                title={item().title}
                                description={item().description}
                                tone={item().tone}
                                action={item().action}
                                icon={item().icon}
                                status={toastStatuses()[item().id] ?? "starting"}
                                onDismiss={() => handle.dismiss(item().id)}
                            />
                        )}
                    </Each>
                </ToastStack>
            </Overlay>
        </If>
    );
}
