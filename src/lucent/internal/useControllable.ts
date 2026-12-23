import { computed, signal, type Accessor } from "nsh";

export interface ControllableOptions<T> {
    /** 读取外部受控值；传入 `() => props.value` 以保持响应式追踪。 */
    value: () => T | undefined;
    defaultValue: T;
    /** 为 `true` 时把 `null` 也视作非受控（适配 `open?: boolean | null` 浮层接口）。 */
    nullAsUncontrolled?: boolean;
}

export interface ControllableState<T> {
    readonly value: Accessor<T>;
    readonly isControlled: () => boolean;
    /** 仅在非受控模式下写入内部状态；外部变更回调由调用方自行触发。 */
    setValue(next: T): void;
}

export function useControllable<T>(options: ControllableOptions<T>): ControllableState<T> {
    const internal = signal<T>(options.defaultValue);

    function isControlled(): boolean {
        const v = options.value();
        return options.nullAsUncontrolled ? v !== undefined && v !== null : v !== undefined;
    }

    const value = computed<T>(() => (isControlled() ? (options.value() as T) : internal()));

    return {
        value,
        isControlled,
        setValue(next: T) {
            if (!isControlled()) {
                internal.set(next);
            }
        },
    };
}
