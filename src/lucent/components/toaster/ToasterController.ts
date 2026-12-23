import { cleanup, computed, effect, signal } from "nsh";
import { ToastManager, type Anchor, type ToastMotion, type ToastTransitionStatus } from "nsh/base";
import { LUCENT_MOTION } from "../../theme";
import { toastStore } from "./toastApi";
import { type ToasterProps, type ToastItemData, type ToastManagerHandle } from "./toastTypes";

export class ToasterController {
    private static readonly POLL_INTERVAL_MS = 50;
    // 内层卡片 CSS 退场时长约 154ms，额外预留 70ms 让 Windows 合成器首帧对齐后完整落到 opacity 0 再卸载节点。
    private static readonly EXIT_BUFFER_MS = 70;

    private readonly props: ToasterProps;
    private readonly expandedSignal = signal(false);
    private readonly visibleIdsSignal = signal<string[]>([]);
    private readonly manager: ToastManager;
    private readonly handle: ToastManagerHandle;
    private readonly unregister: () => void;

    private readonly placementMemo;
    private readonly limitMemo;
    private readonly marginMemo;
    private readonly stackMotionMemo;
    private readonly visibleItemsMemo;

    private timer: number | undefined;

    constructor(props: ToasterProps) {
        this.props = props;

        this.placementMemo = computed<Anchor>(() => this.props.placement ?? "bottomRight");
        this.limitMemo = computed<number>(() => this.props.limit ?? 5);
        this.marginMemo = computed<number>(() => this.props.margin ?? 16);
        this.stackMotionMemo = computed<ToastMotion>(() => ({
            duration: LUCENT_MOTION.durationSlow,
            exitDuration:
                Math.round(LUCENT_MOTION.durationBase * 0.7) + ToasterController.EXIT_BUFFER_MS,
            collapsedPeek: 8,
            expandedGap: 8,
            collapsedScaleStep: 0.025,
            collapsedVisible: 3,
            ...this.props.motion,
        }));

        this.manager = new ToastManager(this.stackMotionMemo());

        this.handle = {
            push: (item) => {
                const timeout =
                    item.duration === 0 || !Number.isFinite(item.duration) ? null : item.duration;
                this.manager.push(item.id, { id: item.id }, { timeout });
                this.syncFromManager();
                this.ensureTimer();
            },
            dismiss: (id) => {
                if (this.manager.dismiss(id)) {
                    this.syncFromManager();
                    this.ensureTimer();
                } else {
                    toastStore.items.update((prev) => prev.filter((item) => item.id !== id));
                }
            },
            dismissAll: () => {
                const ids = this.manager.dismissAll();
                if (ids.length > 0) {
                    this.syncFromManager();
                    this.ensureTimer();
                }
            },
        };

        this.unregister = toastStore.register(this.handle);

        // 补推在 Toaster 挂载前已预先入队的通知项。
        effect(() => {
            const existing = toastStore.items();
            for (const item of existing) {
                if (this.manager.get(item.id) === null) {
                    this.handle.push(item);
                }
            }
        });

        this.visibleItemsMemo = computed<ToastItemData[]>(() => {
            const byId = new Map(toastStore.items().map((item) => [item.id, item]));
            const result: ToastItemData[] = [];
            for (const id of this.visibleIdsSignal()) {
                const item = byId.get(id);
                if (item) result.push(item);
            }
            return result;
        });

        cleanup(() => this.dispose());
    }

    get placement(): Anchor {
        return this.placementMemo();
    }

    get margin(): number {
        return this.marginMemo();
    }

    get stackMotion(): ToastMotion {
        return this.stackMotionMemo();
    }

    get visibleItems(): ToastItemData[] {
        return this.visibleItemsMemo();
    }

    statusOf(id: string): ToastTransitionStatus {
        return toastStore.statuses()[id] ?? "starting";
    }

    setExpanded(next: boolean): void {
        this.expandedSignal.set(next);
        this.syncFromManager();
    }

    dismiss(id: string): void {
        this.handle.dismiss(id);
    }

    dismissNewest(): void {
        const list = this.visibleItems;
        const newest = list[list.length - 1];
        if (newest) this.handle.dismiss(newest.id);
    }

    private stopTimer(): void {
        if (this.timer !== undefined) {
            clearInterval(this.timer);
            this.timer = undefined;
        }
    }

    private ensureTimer(): void {
        if (this.timer !== undefined || this.manager.isEmpty()) return;
        this.timer = setInterval(() => this.syncFromManager(), ToasterController.POLL_INTERVAL_MS);
    }

    private syncFromManager(): void {
        const res = this.manager.advance(this.expandedSignal());
        const entries = this.manager.visible(this.limitMemo());
        this.visibleIdsSignal.set(entries.map((entry) => entry.id));

        // 必须直接对照 manager.entries() 比对每项状态，不能只看 res.changed：
        // dismiss() / dismissAll() 改写队列后紧跟着调用 advance() 会返回 changed: false，
        // 若跳过状态刷新，卡片会错过 "ending" 退场过渡并在超时后生硬闪退。
        const currentStatuses = toastStore.statuses();
        const allEntries = this.manager.entries();
        let statusChanged = res.removed.length > 0;
        if (!statusChanged) {
            for (const entry of allEntries) {
                if (currentStatuses[entry.id] !== entry.status) {
                    statusChanged = true;
                    break;
                }
            }
        }
        if (statusChanged) {
            toastStore.statuses.update((prev) => {
                const next = { ...prev };
                for (const entry of allEntries) {
                    next[entry.id] = entry.status;
                }
                for (const removed of res.removed) {
                    delete next[removed.id];
                }
                return next;
            });
        }

        if (res.removed.length > 0) {
            const removedIds = new Set(res.removed.map((entry) => entry.id));
            toastStore.items.update((prev) => prev.filter((item) => !removedIds.has(item.id)));
        }

        if (this.manager.isEmpty()) {
            this.stopTimer();
        }
    }

    private dispose(): void {
        this.stopTimer();
        this.unregister();
        this.manager.dispose();
    }
}
