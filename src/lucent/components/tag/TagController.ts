import { computed, signal, type ViewStyle } from "nsh";
import {
    bindBaseForcePress,
    hoverStateTransition,
    transparentOf,
    useForcePress,
} from "../../force";
import { DISABLED_OPACITY, focusRingStyle, useLucent } from "../../theme";
import { badgeToneLook } from "../Badge";
import { type TagProps } from "./tagTypes";

export class TagController {
    private static readonly CHIP_HEIGHT = 24;
    private static readonly REMOVE_SIZE = 18;

    private readonly props: TagProps;
    private readonly lucent = useLucent();
    private readonly hoveredSignal = signal(false);
    private readonly removeHoveredSignal = signal(false);
    private readonly removePressedSignal = signal(false);

    readonly force;
    readonly pressBind;

    private readonly lookMemo;
    private readonly fgColorMemo;
    private readonly containerStyleMemo;
    private readonly removeButtonStyleMemo;
    private readonly textStyleMemo;
    private readonly focusVisibleStyleMemo;

    constructor(props: TagProps) {
        this.props = props;

        this.force = useForcePress({
            kind: "tab",
            markRadius: null,
            disabled: () => !this.toggleEnabled,
        });
        this.pressBind = bindBaseForcePress(this.force, {
            onHoverChange: (next) => {
                this.hoveredSignal.set(next);
            },
        });

        this.lookMemo = computed(() =>
            badgeToneLook(this.props.tone ?? "neutral", this.lucent.theme().colors),
        );

        this.fgColorMemo = computed(() => {
            const c = this.lucent.theme().colors;
            if (this.unselected) {
                return this.hoveredSignal() && this.toggleEnabled ? c.ink : c.inkSecondary;
            }
            return this.lookMemo().softText;
        });

        this.containerStyleMemo = computed<ViewStyle>(() => {
            const t = this.lucent.theme();
            const c = t.colors;
            const isUnselected = this.unselected;
            const pressed = this.toggleEnabled && this.force.pressed();
            const over = this.hoveredSignal() && this.toggleEnabled;

            // 未选中态透明底使用 transparentOf(c.fillHover)，防止悬停/按压淡入时经过黑底产生暗边。
            const bg = isUnselected
                ? pressed
                    ? c.fillPressed
                    : over
                      ? c.fillHover
                      : transparentOf(c.fillHover)
                : this.lookMemo().softFill;

            return {
                height: TagController.CHIP_HEIGHT,
                flexDirection: "row",
                alignItems: "center",
                gap: 4,
                paddingLeft: 8,
                // 带关闭按钮时右边距收至 3px，让 18px 方形按钮在 24px 高度内保持上下右等距。
                paddingRight: this.isRemovable ? 3 : 8,
                borderRadius: t.radii.sm,
                backgroundColor: bg,
                ...(isUnselected ? { borderWidth: 1, borderColor: c.lineStrong } : {}),
                ...(this.props.disabled ? { opacity: DISABLED_OPACITY } : {}),
                ...hoverStateTransition(over, pressed, "background-color, border-color, color"),
            };
        });

        this.removeButtonStyleMemo = computed<ViewStyle>(() => {
            const c = this.lucent.theme().colors;
            const over = this.removeHoveredSignal();
            const down = this.removePressedSignal();
            return {
                width: TagController.REMOVE_SIZE,
                height: TagController.REMOVE_SIZE,
                alignItems: "center",
                justifyContent: "center",
                borderRadius: this.lucent.theme().radii.xs,
                backgroundColor: down
                    ? c.fillPressed
                    : over
                      ? c.fillHover
                      : transparentOf(c.fillHover),
                ...hoverStateTransition(over, down, "background-color"),
            };
        });

        this.textStyleMemo = computed(() =>
            this.lucent.textStyle("caption", {
                color: this.fgColorMemo(),
                numberOfLines: 1,
                ...hoverStateTransition(
                    this.hoveredSignal() && this.toggleEnabled,
                    this.force.pressed(),
                    "color",
                ),
            }),
        );

        this.focusVisibleStyleMemo = computed<ViewStyle>(() =>
            focusRingStyle(this.lucent.theme(), this.lucent.theme().radii.sm),
        );
    }

    get isToggle(): boolean {
        return this.props.selected !== undefined;
    }

    get blocked(): boolean {
        return Boolean(this.props.disabled);
    }

    get isRemovable(): boolean {
        return this.props.onRemove !== undefined && !this.blocked;
    }

    get toggleEnabled(): boolean {
        return this.isToggle && !this.blocked && this.props.onSelectedChange !== undefined;
    }

    get unselected(): boolean {
        return this.isToggle && !this.props.selected;
    }

    get radiusSm(): number {
        return this.lucent.theme().radii.sm;
    }

    get removeLabel(): string {
        return this.props.removeLabel ?? "Remove";
    }

    get removeTestID(): string | undefined {
        return this.props.testID ? `${this.props.testID}-remove` : undefined;
    }

    get fgColor(): string {
        return this.fgColorMemo();
    }

    get containerStyle(): ViewStyle {
        return this.containerStyleMemo();
    }

    get removeButtonStyle(): ViewStyle {
        return this.removeButtonStyleMemo();
    }

    get textStyle() {
        return this.textStyleMemo();
    }

    get focusVisibleStyle(): ViewStyle {
        return this.focusVisibleStyleMemo();
    }

    handleHoverChange(over: boolean): void {
        this.hoveredSignal.set(over);
    }

    handleKeyDown(key: string): void {
        if (this.isRemovable && (key === "Backspace" || key === "Delete")) {
            this.props.onRemove?.();
        }
    }

    handleToggleChange(pressed: boolean): void {
        if (this.toggleEnabled) {
            this.props.onSelectedChange?.(pressed);
        }
    }

    handleRemoveMouseEnter(): void {
        this.removeHoveredSignal.set(true);
    }

    handleRemoveMouseLeave(): void {
        this.removeHoveredSignal.set(false);
        this.removePressedSignal.set(false);
    }

    handleRemovePressDown(): void {
        this.removePressedSignal.set(true);
    }

    handleRemovePressUp(): void {
        this.removePressedSignal.set(false);
    }

    handleRemovePress(): void {
        if (!this.blocked) this.props.onRemove?.();
    }
}
