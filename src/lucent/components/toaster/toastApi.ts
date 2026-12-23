import { ToastStore } from "./ToastStore";
import { type ToastFn, type ToastOptions, type ToastPresetOptions } from "./toastTypes";

export const toastStore = new ToastStore();

function pushToast(options: ToastOptions): string {
    return toastStore.push(options);
}

function dismissToast(id: string): void {
    toastStore.dismiss(id);
}

function dismissAllToasts(): void {
    toastStore.dismissAll();
}

export const toast: ToastFn = Object.assign(pushToast, {
    success(title: string, options?: ToastPresetOptions): string {
        return pushToast({ ...options, title, tone: "success" });
    },
    info(title: string, options?: ToastPresetOptions): string {
        return pushToast({ ...options, title, tone: "info" });
    },
    warning(title: string, options?: ToastPresetOptions): string {
        return pushToast({ ...options, title, tone: "warning" });
    },
    danger(title: string, options?: ToastPresetOptions): string {
        return pushToast({ ...options, title, tone: "danger" });
    },
    dismiss: dismissToast,
    dismissAll: dismissAllToasts,
});

export function useToast() {
    return {
        toast,
        dismiss: dismissToast,
        dismissAll: dismissAllToasts,
        toasts: toastStore.items,
    };
}
