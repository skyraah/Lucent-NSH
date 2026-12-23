import { computed, signal, type ViewRef, type ViewStyle } from "nsh";
import { hoverStateTransition, transparentOf } from "../../force";
import { controlFieldBoxStyle } from "../../internal/FieldFrame";
import { useControllable } from "../../internal/useControllable";
import { useLucent } from "../../theme";
import {
    getSelectMetrics,
    type NormalizedSelectOption,
    type SelectMetrics,
    type SelectProps,
} from "./selectTypes";

export class SelectController {
    private static readonly DEFAULT_TRIGGER_WIDTH = 180;
    private static readonly MIN_POPUP_WIDTH = 140;

    readonly lucent = useLucent();

    private readonly props: SelectProps;
    private readonly valueState;
    private readonly openState;
    private readonly triggerHoveredSignal = signal(false);
    private readonly triggerFocusedSignal = signal(false);
    private readonly querySignal = signal("");
    private readonly triggerWidthSignal = signal(SelectController.DEFAULT_TRIGGER_WIDTH);

    private readonly hasErrorMemo;
    private readonly metricsMemo;
    private readonly normalizedItemsMemo;
    private readonly filteredItemsMemo;
    private readonly selectedTitleMemo;
    private readonly triggerBoxStyleMemo;
    private readonly triggerHoverOverlayStyleMemo;

    private triggerRef: ViewRef | undefined;

    constructor(props: SelectProps) {
        this.props = props;
        this.valueState = useControllable<string | null>({
            value: () => this.props.value,
            defaultValue: this.props.defaultValue ?? null,
        });
        this.openState = useControllable<boolean>({
            value: () => this.props.open,
            defaultValue: false,
        });

        this.hasErrorMemo = computed(() => Boolean(this.props.error));
        this.metricsMemo = computed(() => getSelectMetrics(this.props.size ?? "md"));

        this.normalizedItemsMemo = computed<NormalizedSelectOption[]>(() =>
            this.props.items.map((opt) => ({
                value: opt.value,
                title: opt.label ?? opt.title ?? opt.value,
                disabled: Boolean(opt.disabled),
                group: opt.group,
            })),
        );

        this.filteredItemsMemo = computed<NormalizedSelectOption[]>(() => {
            const q = this.querySignal().trim().toLowerCase();
            if (!this.props.searchable || q.length === 0) return this.normalizedItemsMemo();
            return this.normalizedItemsMemo().filter(
                (it) => it.title.toLowerCase().includes(q) || it.value.toLowerCase().includes(q),
            );
        });

        this.selectedTitleMemo = computed<string | null>(() => {
            const val = this.selectedValue;
            if (val === null) return null;
            const match = this.normalizedItemsMemo().find((it) => it.value === val);
            return match ? match.title : null;
        });

        this.triggerBoxStyleMemo = computed<ViewStyle>(() => {
            const m = this.metrics;
            return {
                position: "relative",
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
                height: m.height,
                paddingHorizontal: m.paddingHorizontal,
                ...controlFieldBoxStyle(this.lucent.theme(), {
                    lit: (this.isOpen || this.triggerFocusedSignal()) && !this.props.disabled,
                    error: this.hasErrorMemo(),
                    disabled: Boolean(this.props.disabled),
                    radius: m.radius,
                    focusStyle: this.props.focusStyle ?? this.lucent.focusStyle(),
                    focusColor: this.props.focusColor ?? this.lucent.focusColor(),
                    focusEffect: this.props.focusEffect,
                }),
            };
        });

        // 悬停提亮单独铺在内部覆盖层上，避免直接修改触发器底色打断焦点边框/光晕的过渡，
        // 透明起态使用 `transparentOf` 与悬停色保持同 RGB，防止淡入时闪暗边。
        this.triggerHoverOverlayStyleMemo = computed<ViewStyle>(() => {
            const t = this.lucent.theme();
            const over = this.triggerHoveredSignal() && !this.props.disabled;
            return {
                position: "absolute",
                top: 0,
                right: 0,
                bottom: 0,
                left: 0,
                borderRadius: this.metrics.radius - 1,
                backgroundColor: over ? t.colors.fillHover : transparentOf(t.colors.fillHover),
                pointerEvents: "none",
                ...hoverStateTransition(over, false, "background-color"),
            };
        });
    }

    get selectedValue(): string | null {
        return this.valueState.value();
    }

    get isOpen(): boolean {
        return this.openState.value();
    }

    get query(): string {
        return this.querySignal();
    }

    set query(next: string) {
        this.querySignal.set(next);
    }

    get popupMinWidth(): number {
        return Math.max(this.triggerWidthSignal(), SelectController.MIN_POPUP_WIDTH);
    }

    get metrics(): SelectMetrics {
        return this.metricsMemo();
    }

    get filteredItems(): NormalizedSelectOption[] {
        return this.filteredItemsMemo();
    }

    get selectedTitle(): string | null {
        return this.selectedTitleMemo();
    }

    get triggerBoxStyle(): ViewStyle {
        return this.triggerBoxStyleMemo();
    }

    get triggerHoverOverlayStyle(): ViewStyle {
        return this.triggerHoverOverlayStyleMemo();
    }

    getTriggerRef(): ViewRef | undefined {
        return this.triggerRef;
    }

    setTriggerRef(ref: ViewRef | undefined): void {
        this.triggerRef = ref;
    }

    // 触发器 `onLayout` 与浮层 `onAnchorMeasure` 双路同步宽度，防止首开时触发器尺寸变更导致弹层窄于触发器。
    syncTriggerWidth(width: number): void {
        if (width > 0) {
            this.triggerWidthSignal.set(width);
        }
    }

    setHovered(next: boolean): void {
        this.triggerHoveredSignal.set(next);
    }

    setFocused(next: boolean): void {
        this.triggerFocusedSignal.set(next);
    }

    setOpen(next: boolean): void {
        if (this.props.disabled && next) return;
        if (!next) this.querySignal.set("");
        this.openState.setValue(next);
        this.props.onOpenChange?.(next);
    }

    chooseValue(next: string | null): void {
        this.valueState.setValue(next);
        this.props.onChange?.(next);
    }
}
