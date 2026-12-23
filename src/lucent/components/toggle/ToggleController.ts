import { computed, signal, type ViewStyle } from "nsh";
import {
    bindBaseForcePress,
    hoverStateTransition,
    transparentOf,
    useForcePress,
} from "../../force";
import { focusRingStyle, useLucent } from "../../theme";
import {
    getToggleMetrics,
    ToggleGroupContext,
    type ToggleMetrics,
    type ToggleProps,
    type ToggleSize,
} from "./toggleContext";

export class ToggleController {
    readonly lucent = useLucent();
    readonly force;
    readonly pressBind;

    private readonly props: ToggleProps;
    private readonly group = ToggleGroupContext();
    private readonly internalPressedSignal;
    private readonly hoveredSignal = signal(false);

    private readonly resolvedSizeMemo;
    private readonly metricsMemo;
    private readonly isDisabledMemo;
    private readonly isSelectedMemo;
    private readonly isIconOnlyMemo;
    private readonly activeHoverMemo;
    private readonly faceStyleMemo;
    private readonly overlayTintStyleMemo;
    private readonly contentColorMemo;

    constructor(props: ToggleProps) {
        this.props = props;
        this.internalPressedSignal = signal(Boolean(this.props.defaultPressed));

        this.resolvedSizeMemo = computed<ToggleSize>(
            () => this.props.size ?? this.group?.size() ?? "md",
        );
        this.metricsMemo = computed(() => getToggleMetrics(this.resolvedSize));
        this.isDisabledMemo = computed(
            () => Boolean(this.props.disabled) || Boolean(this.group?.disabled()),
        );

        this.isSelectedMemo = computed(() => {
            if (this.props.pressed !== undefined) return this.props.pressed;
            if (this.group && this.props.value !== undefined) {
                return this.group.isPressed(this.props.value);
            }
            return this.internalPressedSignal();
        });

        this.isIconOnlyMemo = computed(
            () =>
                Boolean(this.props.icon) && !this.props.label && this.props.children === undefined,
        );

        this.force = useForcePress({
            kind: this.resolvedSize === "lg" ? "largeButton" : "button",
            disabled: () => this.isDisabled,
        });
        this.pressBind = bindBaseForcePress(this.force, {
            onHoverChange: (next) => this.hoveredSignal.set(next),
        });

        this.activeHoverMemo = computed(() => this.hoveredSignal() && !this.isDisabled);

        // 选中态需要 2px focus 边框，这里固定保持 1px 外框并用 `inset 0 0 0 1px` 补足内环，
        // 避免切换选中态时 borderWidth 从 1px 变 2px 引起按钮宽度与周围排版抖动；同时收起外阴影。
        this.faceStyleMemo = computed<ViewStyle>(() => {
            const t = this.lucent.theme();
            const m = this.metrics;
            const selected = this.isSelected;
            const isPressedDown = this.force.pressed();
            const isHover = this.activeHoverMemo();

            const backgroundColor = selected
                ? t.colors.accentSoft
                : isHover || isPressedDown
                  ? t.colors.controlHover
                  : t.colors.control;

            const borderColor = selected ? t.colors.focus : t.colors.lineStrong;

            const boxShadow = selected
                ? `inset 0 0 0 1px ${t.colors.focus}`
                : isPressedDown
                  ? undefined
                  : t.elevation.shadowXs;

            return {
                position: "relative",
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "center",
                gap: 6,
                height: m.height,
                ...(this.isIconOnly
                    ? { width: m.height, paddingHorizontal: 0 }
                    : { paddingHorizontal: m.paddingHorizontal }),
                borderRadius: m.radius,
                borderWidth: 1,
                borderStyle: "solid",
                borderColor,
                backgroundColor,
                ...(boxShadow ? { boxShadow } : {}),
                ...hoverStateTransition(
                    isHover,
                    isPressedDown,
                    "background-color, border-color, box-shadow",
                ),
            };
        });

        // 已选中底色是 accentSoft，悬停与按压反馈单独叠在上方覆盖层里，
        // 透明起态使用 `transparentOf` 与填充色同 RGB，防止淡入时出现暗边。
        this.overlayTintStyleMemo = computed<ViewStyle>(() => {
            const t = this.lucent.theme();
            const selected = this.isSelected;
            const pressed = selected && this.force.pressed();
            const over = selected && this.activeHoverMemo();
            const fill = pressed
                ? t.colors.fillPressed
                : over
                  ? t.colors.fillHover
                  : transparentOf(t.colors.fillHover);
            return {
                position: "absolute",
                top: 0,
                right: 0,
                bottom: 0,
                left: 0,
                borderRadius: this.metrics.radius - 1,
                backgroundColor: fill,
                pointerEvents: "none",
                ...hoverStateTransition(over, pressed, "background-color"),
            };
        });

        this.contentColorMemo = computed(() => {
            const t = this.lucent.theme();
            return this.isSelected ? t.colors.accentText : t.colors.ink;
        });
    }

    get resolvedSize(): ToggleSize {
        return this.resolvedSizeMemo();
    }

    get metrics(): ToggleMetrics {
        return this.metricsMemo();
    }

    get isDisabled(): boolean {
        return this.isDisabledMemo();
    }

    get isSelected(): boolean {
        return this.isSelectedMemo();
    }

    get isIconOnly(): boolean {
        return this.isIconOnlyMemo();
    }

    get faceStyle(): ViewStyle {
        return this.faceStyleMemo();
    }

    get overlayTintStyle(): ViewStyle {
        return this.overlayTintStyleMemo();
    }

    get contentColor(): string {
        return this.contentColorMemo();
    }

    get focusVisibleStyle(): ViewStyle {
        return focusRingStyle(this.lucent.theme(), this.metrics.radius);
    }

    handleToggle(next: boolean): void {
        if (this.isDisabled) return;
        if (this.group && this.props.value !== undefined) {
            this.group.toggle(this.props.value);
        } else if (this.props.pressed === undefined) {
            this.internalPressedSignal.set(next);
        }
        this.props.onChange?.(next);
    }
}
