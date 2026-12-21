// 统一的受控与非受控状态辅助函数，区分“仅 undefined 视为非受控”与“null 也视为非受控”两种契约。

import { computed, signal, type Accessor } from "nsh";

export interface ControllableOptions<T> {
    /** 读取外部受控值；传入 `() => props.value` 保持响应式追踪。 */
    value: () => T | undefined;
    /** 非受控模式下的初始值。 */
    defaultValue: T;
    /** 为 `true` 时将 `null` 也视作非受控（适配 `open?: boolean | null` 浮层接口）。 */
    nullAsUncontrolled?: boolean;
}

export interface ControllableState<T> {
    /** 当前生效值（受控时读取外部，非受控时读取内部状态）。 */
    readonly value: Accessor<T>;
    /** 判断当前是否处于受控模式。 */
    readonly isControlled: () => boolean;
    /**
     * 仅在非受控模式下更新内部状态，外部变更回调由调用方自行触发。
     *
     * @param next - 新的目标值
     */
    setValue(next: T): void;
}

/**
 * 统一管理受控与非受控状态，区分仅 `undefined` 或连同 `null` 视作非受控的契约。
 *
 * @param options - 外部值访问器、非受控初始值及 `null` 处理策略
 */
export function useControllable<T>(options: ControllableOptions<T>): ControllableState<T> {
    const internal = signal<T>(options.defaultValue);

    const isControlled = (): boolean => {
        const v = options.value();
        return options.nullAsUncontrolled ? v !== undefined && v !== null : v !== undefined;
    };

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
