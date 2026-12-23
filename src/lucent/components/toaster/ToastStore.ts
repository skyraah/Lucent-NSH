import { signal } from "nsh";
import { type ToastTransitionStatus } from "nsh/base";
import { type ToastItemData, type ToastManagerHandle, type ToastOptions } from "./toastTypes";

export class ToastStore {
    private nextSeq = 0;
    private readonly activeManagers = new Set<ToastManagerHandle>();

    readonly items = signal<ToastItemData[]>([]);
    readonly statuses = signal<Record<string, ToastTransitionStatus>>({});

    private createId(explicit?: string): string {
        return explicit ?? `lucent-toast-${++this.nextSeq}`;
    }

    register(handle: ToastManagerHandle): () => void {
        this.activeManagers.add(handle);
        return () => {
            this.activeManagers.delete(handle);
        };
    }

    push(options: ToastOptions): string {
        const id = this.createId(options.id);
        const item: ToastItemData = {
            ...options,
            id,
            tone: options.tone ?? "neutral",
            duration: options.duration ?? 5000,
        };

        this.items.update((prev) => {
            const filtered = prev.filter((entry) => entry.id !== id);
            return [...filtered, item];
        });
        this.statuses.update((prev) => ({ ...prev, [id]: "starting" }));

        for (const mgr of this.activeManagers) {
            mgr.push(item);
        }
        return id;
    }

    dismiss(id: string): void {
        if (this.activeManagers.size === 0) {
            this.items.update((prev) => prev.filter((item) => item.id !== id));
            this.statuses.update((prev) => {
                const next = { ...prev };
                delete next[id];
                return next;
            });
            return;
        }
        for (const mgr of this.activeManagers) {
            mgr.dismiss(id);
        }
    }

    dismissAll(): void {
        if (this.activeManagers.size === 0) {
            this.items.set([]);
            this.statuses.set({});
            return;
        }
        for (const mgr of this.activeManagers) {
            mgr.dismissAll();
        }
    }
}
