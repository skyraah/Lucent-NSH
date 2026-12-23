import { computed, signal, type ViewStyle } from "nsh";
import {
    bindBaseForcePress,
    hoverStateTransition,
    pressTransition,
    springTransition,
    useForcePress,
} from "../../force";
import { DISABLED_OPACITY, focusRingStyle, LUCENT_RADII, useLucent } from "../../theme";
import { type CardProps, type CardVariant } from "./cardTypes";

export class CardController {
    private static readonly DEFAULT_PADDING = 16;

    private readonly props: CardProps;
    private readonly lucent = useLucent();
    private readonly hoveredSignal = signal(false);
    private readonly wasPressedSignal = signal(false);

    readonly force;
    readonly pressBind;

    private readonly surfaceStyleMemo;
    private readonly glassOverrideStyleMemo;
    private readonly glassElevationMemo;
    private readonly focusVisibleStyleMemo;

    constructor(props: CardProps) {
        this.props = props;

        this.force = useForcePress({
            kind: "card",
            tilt: true,
            disabled: () => !this.isInteractive || this.blocked,
        });
        this.pressBind = bindBaseForcePress(this.force, {
            onHoverChange: (over) => {
                // 重新悬停进入时清掉按压标记，避免把悬停边框与阴影抬升误走成松手弹簧曲线。
                if (over) this.wasPressedSignal.set(false);
                this.hoveredSignal.set(over);
            },
            onPressDown: () => this.wasPressedSignal.set(true),
        });

        this.surfaceStyleMemo = computed<ViewStyle>(() => {
            const t = this.lucent.theme();
            const c = t.colors;
            const e = t.elevation;
            const v = this.variant;
            const active = this.isInteractive && !this.blocked;
            const pressed = active && this.force.pressed();
            const over = active && this.hoveredSignal();

            const baseBg = v === "subtle" ? c.surfaceSubtle : c.surface;
            const borderColor = over ? c.lineStrong : c.line;
            const shadow =
                v === "subtle" ? undefined : pressed ? e.shadowXs : over ? e.shadowMd : e.shadowSm;

            // 阴影与边框按交互阶段分三条时序：
            // 1. 按下阶段用 pressTransition 快速压低阴影；
            // 2. 松手回弹阶段保留 wasPressed 标记，让阴影沿 springTransition 弹回；
            // 3. 普通悬停进出走 hoverStateTransition（150ms 进入 / 220ms 退回）。
            const transition = pressed
                ? pressTransition("box-shadow, border-color", t.reducedMotion)
                : this.wasPressedSignal()
                  ? springTransition(t.mode, "box-shadow", t.reducedMotion)
                  : hoverStateTransition(over, false, "border-color, box-shadow, background-color");

            return {
                position: "relative",
                padding: this.props.padding ?? CardController.DEFAULT_PADDING,
                borderRadius: this.radiusPx,
                backgroundColor: baseBg,
                borderWidth: 1,
                borderColor,
                ...(shadow ? { boxShadow: shadow } : {}),
                ...(this.props.disabled ? { opacity: DISABLED_OPACITY } : {}),
                ...transition,
            };
        });

        // 玻璃卡片静止时保持 shadowMd，悬停不抬升外阴影；按下时收起外阴影只留内高光，并关闭聚光灯透射（transmit）。
        this.glassOverrideStyleMemo = computed<ViewStyle>(() => {
            const t = this.lucent.theme();
            const active = this.isInteractive && !this.blocked;
            const pressed = active && this.force.pressed();

            const transition = pressed
                ? pressTransition("box-shadow", t.reducedMotion)
                : springTransition(t.mode, "box-shadow", t.reducedMotion);

            return {
                padding: this.props.padding ?? CardController.DEFAULT_PADDING,
                ...(this.props.disabled ? { opacity: DISABLED_OPACITY } : {}),
                ...transition,
            };
        });

        this.glassElevationMemo = computed<"none" | "md">(() => {
            const active = this.isInteractive && !this.blocked;
            return active && this.force.pressed() ? "none" : "md";
        });

        this.focusVisibleStyleMemo = computed<ViewStyle>(() =>
            focusRingStyle(this.lucent.theme(), this.radiusPx),
        );
    }

    get variant(): CardVariant {
        return this.props.variant ?? "surface";
    }

    get isInteractive(): boolean {
        return Boolean(this.props.interactive || this.props.onPress);
    }

    get blocked(): boolean {
        return Boolean(this.props.disabled);
    }

    get radiusPx(): number {
        return LUCENT_RADII[this.props.radius ?? "lg"];
    }

    get surfaceStyle(): ViewStyle {
        return this.surfaceStyleMemo();
    }

    get glassOverrideStyle(): ViewStyle {
        return this.glassOverrideStyleMemo();
    }

    get glassElevation(): "none" | "md" {
        return this.glassElevationMemo();
    }

    get focusVisibleStyle(): ViewStyle {
        return this.focusVisibleStyleMemo();
    }

    handlePress(): void {
        if (!this.blocked) this.props.onPress?.();
    }
}
