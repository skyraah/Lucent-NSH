import { computed, signal, type JSX } from "nsh";
import { ToggleGroup as BaseToggleGroup } from "nsh/base";
import { LUCENT_SPACING } from "../../theme";
import { Toggle } from "./Toggle";
import {
    normalizeToggleMulti,
    ToggleGroupContext,
    type ToggleGroupProps,
    type ToggleSize,
} from "./toggleContext";

export function ToggleGroup(props: ToggleGroupProps): JSX.Element {
    const mode: "multiple" | "single" = props.type ?? "multiple";
    const axis = props.orientation ?? "horizontal";

    const internalMulti = signal<string[]>(normalizeToggleMulti(props.defaultValue));
    const internalSingle = signal<string | null>(
        typeof props.defaultValue === "string" ? props.defaultValue : null,
    );

    function isControlled(): boolean {
        return props.value !== undefined;
    }

    function isPressed(itemValue: string): boolean {
        if (mode === "single") {
            const cur = isControlled()
                ? typeof props.value === "string"
                    ? props.value
                    : null
                : internalSingle();
            return cur === itemValue;
        }
        const list = isControlled() ? normalizeToggleMulti(props.value) : internalMulti();
        return list.includes(itemValue);
    }

    function toggle(itemValue: string): void {
        if (props.disabled) return;
        if (mode === "single") {
            const cur = isControlled()
                ? typeof props.value === "string"
                    ? props.value
                    : null
                : internalSingle();
            const next = cur === itemValue ? null : itemValue;
            if (!isControlled()) internalSingle.set(next);
            props.onChange?.(next);
        } else {
            const cur = isControlled() ? normalizeToggleMulti(props.value) : internalMulti();
            const next = cur.includes(itemValue)
                ? cur.filter((v) => v !== itemValue)
                : [...cur, itemValue];
            if (!isControlled()) internalMulti.set(next);
            props.onChange?.(next);
        }
    }

    const groupSize = computed<ToggleSize>(() => props.size ?? "md");
    const groupDisabled = computed(() => Boolean(props.disabled));

    return (
        <ToggleGroupContext.Provider
            value={{
                type: mode,
                isPressed,
                toggle,
                size: groupSize,
                disabled: groupDisabled,
            }}
        >
            <BaseToggleGroup
                testID={props.testID}
                class={props.class}
                axis={axis}
                disabled={props.disabled}
                accessibilityLabel={props.accessibilityLabel}
                style={[
                    {
                        flexDirection: axis === "vertical" ? "column" : "row",
                        flexWrap: axis === "horizontal" ? "wrap" : "nowrap",
                        gap: LUCENT_SPACING[1],
                        alignItems: "center",
                    },
                    props.style,
                ]}
            >
                <If when={Boolean(props.items && props.items.length > 0)}>
                    <Each of={props.items ?? []} key={(it) => it.value}>
                        {(item) => (
                            <Toggle
                                testID={
                                    props.testID ? `${props.testID}-${item().value}` : undefined
                                }
                                value={item().value}
                                label={item().label}
                                icon={item().icon}
                                disabled={item().disabled}
                                accessibilityLabel={item().accessibilityLabel ?? item().label}
                            />
                        )}
                    </Each>
                </If>
                {props.children}
            </BaseToggleGroup>
        </ToggleGroupContext.Provider>
    );
}
