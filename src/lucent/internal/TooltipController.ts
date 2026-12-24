import {
    cleanup,
    computed,
    effect,
    signal,
    untracked,
    windowSize,
    type JSX,
    type StyleProp,
    type ViewRef,
    type ViewStyle,
} from "nsh";
import type { Align, OpenChangeReason, Placement } from "nsh/base";
import { useControllable } from "./useControllable";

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

/** 同一 Provider 内保证同时只显示一个 Tooltip，并在关闭后保留 300ms 连续悬停免延迟窗口。 */
export interface TooltipCoordinator {
    allocId(): number;
    /** 声明当前气泡为唯一激活项，并立刻打断其他激活或退场中的气泡。 */
    claim(id: number, onDisplace: () => void): void;
    /** 释放激活态进入退场阶段，同时开启 300ms 预热窗口。 */
    release(id: number): void;
    /** 退场卸载后清理引用，防止后续打开其他气泡时误调已卸载实例的回调。 */
    finishExit(id: number): void;
    isWarm(): boolean;
    markWarm(): void;
}

export interface TooltipScope extends TooltipCoordinator {
    host: TooltipController | null;
}

export class TooltipController {
    private readonly scope: TooltipScope;
    private readonly id: number;
    readonly props: TooltipProps;
    private readonly openState;
    private readonly openMemo;
    private readonly layoutRevision = signal(0);
    private triggerRef: ViewRef | undefined;
    private openTimer: ReturnType<typeof setTimeout> | null = null;

    // Provider 可能在 Window 外，所以由本轮第一个触发器在窗口内挂载浮层。
    // 换位只更新宿主的目标，其他触发器无需随之重算布局。
    private readonly targetSignal = signal<TooltipController | null>(null);
    private entered = false;

    constructor(props: TooltipProps, scope: TooltipScope) {
        this.props = props;
        this.scope = scope;
        this.id = scope.allocId();
        this.openState = useControllable<boolean>({
            value: () => this.props.open ?? undefined,
            defaultValue: Boolean(props.defaultOpen),
        });
        this.openMemo = computed(() => !this.props.disabled && this.openState.value());

        effect(() => {
            const disabled = this.props.disabled;
            const open = this.isOpen;
            // 只跟踪自身开关。若订阅宿主的目标，旧触发器会在交接时重新抢占气泡。
            untracked(() => {
                if (open) {
                    this.show();
                    return;
                }
                if (disabled) {
                    this.clearOpenTimer();
                    this.openState.setValue(false);
                }
                const host = this.scope.host;
                if (host?.targetSignal() !== this) return;
                if (disabled) host.finishExit();
                else this.scope.release(host.id);
            });
        });
        cleanup(() => this.dispose());
    }

    get isOpen(): boolean {
        return this.openMemo();
    }

    get hosting(): boolean {
        return this.targetSignal() !== null;
    }

    get target(): TooltipController {
        return this.targetSignal() ?? this;
    }

    get hasEntered(): boolean {
        return this.entered;
    }

    setTriggerRef(ref: ViewRef): void {
        this.triggerRef = ref;
    }

    handleLayout(): void {
        if (this.isOpen) this.layoutRevision.update((n) => n + 1);
    }

    getAnchorRef(): ViewRef | undefined {
        // ref 本身不变，触发器移动或窗口缩放时也要通知浮层重新测量。
        this.layoutRevision();
        windowSize();
        return this.triggerRef;
    }

    private clearOpenTimer(): void {
        if (this.openTimer !== null) {
            clearTimeout(this.openTimer);
            this.openTimer = null;
        }
    }

    handleMouseEnter(): void {
        if (this.props.disabled) return;
        this.clearOpenTimer();
        const delay = this.props.delay ?? 500;
        if (delay <= 0 || this.scope.isWarm()) {
            this.openNow("hover");
            return;
        }
        this.openTimer = setTimeout(() => this.openNow("hover"), delay);
    }

    openNow(reason: OpenChangeReason): void {
        this.clearOpenTimer();
        if (this.props.disabled || this.isOpen) return;
        this.openState.setValue(true);
        this.props.onOpenChange?.({ open: true, reason });
    }

    closeNow(reason: OpenChangeReason): void {
        this.clearOpenTimer();
        if (!this.isOpen) return;
        this.openState.setValue(false);
        this.props.onOpenChange?.({ open: false, reason });
    }

    private show(): void {
        // 退场期间仍沿用宿主 id，claim 会撤销上一次 release，原浮层就能直接反向衔接。
        // 原生插槽使用独立 id，抢占时才需要立即卸载整个浮层。
        const host = this.scope.host ?? this;
        const previous = host.targetSignal();
        this.scope.host = host;
        this.scope.claim(host.id, () => {
            const displaced = host.targetSignal();
            host.finishExit();
            displaced?.closeNow("hover");
        });
        if (previous === this) return;
        host.targetSignal.set(this);
        if (!previous) return;
        previous.closeNow("hover");
        previous.props.onClose?.();
        if (host.entered) this.props.onOpen?.();
    }

    handleOpen(): void {
        if (this.entered) return;
        this.entered = true;
        this.target.props.onOpen?.();
    }

    finishExit(notify = true): void {
        if (this.scope.host !== this) return;
        const previous = this.targetSignal();
        this.scope.host = null;
        this.scope.release(this.id);
        this.scope.finishExit(this.id);
        this.entered = false;
        this.targetSignal.set(null);
        if (notify) previous?.props.onClose?.();
    }

    private dispose(): void {
        this.clearOpenTimer();
        const host = this.scope.host;
        const current = host?.targetSignal();
        if (!host || !current) return;
        if (current === this) {
            host.finishExit(false);
        } else if (host === this) {
            // 列表移除原宿主时，仍打开的目标接管浮层，避免重复派发 onOpen。
            host.finishExit(false);
            if (current.isOpen) {
                current.entered = true;
                current.show();
            }
        }
    }
}
