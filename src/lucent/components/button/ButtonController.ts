import { computed, effect, signal, type ViewStyle } from "nsh";
import {
    bindBaseForcePress,
    hoverStateTransition,
    pressTransition,
    springTransition,
    useForcePress,
    useOverlayTrigger,
} from "../../force";
import { combineShadows, DISABLED_OPACITY, focusRingStyle, useLucent } from "../../theme";
import {
    BUTTON_METRICS,
    buttonLook,
    segmentRadii,
    type ButtonBaseProps,
    type ButtonLook,
    type ButtonMetrics,
    type ButtonVariant,
} from "./buttonStyle";

export class ButtonController {
    private static readonly FILL_ABSOLUTE: ViewStyle = {
        position: "absolute",
        top: 0,
        right: 0,
        bottom: 0,
        left: 0,
    };

    private readonly props: ButtonBaseProps;
    private readonly lucent = useLucent();
    private readonly overlayTrigger = useOverlayTrigger();
    private readonly hoveredSignal = signal(false);

    readonly force;
    readonly pressBind;

    private readonly lookMemo;
    private readonly radiiMemo;
    private readonly activeMemo;
    private readonly fgMemo;
    private readonly outerStyleMemo;
    private readonly fillLayerStyleMemo;
    private readonly shadowLayerStyleMemo;
    private readonly contentLayerStyleMemo;
    private readonly contentRowStyleMemo;
    private readonly labelStyleMemo;

    constructor(props: ButtonBaseProps) {
        this.props = props;

        this.force = useForcePress({
            kind: this.metrics.force,
            disabled: () => this.blocked,
        });
        this.pressBind = bindBaseForcePress(this.force, {
            onHoverChange: (next) => {
                this.hovered = next;
            },
            onLayout: (e) => this.props.onLayout?.(e),
        });

        effect(() => {
            this.props.onPressedChange?.(this.force.pressed());
        });

        this.lookMemo = computed(() => buttonLook(this.variant, this.lucent.theme()));
        this.radiiMemo = computed(() => segmentRadii(this.metrics.radius, this.props.segment));
        this.activeMemo = computed(() => this.hovered && !this.blocked);
        this.fgMemo = computed(() => (this.active ? this.look.fgHover : this.look.fg));

        // 命中区与缩放层必须拆开：
        // 1. `<BaseButton>` 负责未变形的命中区与静止焦点框；如果直接缩它，指针落在边缘时按压会把边缘缩离鼠标，
        //    导致 hover/press 反复抖动，键盘焦点框也会跟着缩小。
        // 2. 独立按钮（`!grouped`）把 `force.scaleStyle()` 挂在 `<BaseButton>` 内层的视觉壳上，让整块表面一起朝按压点缩小；
        //    分组段落（`grouped`）去掉外层缩放壳、只缩 `contentLayer`，保证段落边线和相邻按钮严丝合缝，外框阴影交给父容器借 `onPressedChange` 统一收紧。
        this.outerStyleMemo = computed<ViewStyle>(() => {
            const m = this.metrics;
            return {
                position: "relative",
                flexDirection: "row",
                flexShrink: 0,
                height: m.height,
                ...(this.props.shape === "icon" ? { width: m.height } : {}),
                opacity: this.props.disabled ? DISABLED_OPACITY : 1,
                ...this.radii,
            };
        });

        this.fillLayerStyleMemo = computed<ViewStyle>(() => {
            const l = this.look;
            const pressed = this.force.pressed();
            const over = this.active;
            const fill =
                pressed && l.fillPressed !== undefined
                    ? l.fillPressed
                    : over
                      ? l.fillHover
                      : l.fill;
            return {
                ...ButtonController.FILL_ABSOLUTE,
                ...this.radii,
                pointerEvents: "none",
                backgroundColor: fill,
                ...(l.backdropFilter ? { backdropFilter: l.backdropFilter } : {}),
                ...hoverStateTransition(over, pressed, "background-color"),
            };
        });

        // 视觉壳内部从底到顶拆为四层：fillLayer -> ForceDensityMark -> shadowLayer -> contentLayer。
        // shadowLayer 必须独立放在压痕层之上，原因有二：
        // 1. 防止半透明径向压痕盖在内高光（inset）和 1px 边线上把边缘压脏。
        // 2. 阴影与底色走不同过渡时序：fillLayer 的背景色走非对称 hoverStateTransition（按下 90ms / 悬停 150ms / 退回 220ms），
        //    而 shadowLayer 按下时收掉外阴影（90ms 即时过渡）、松手时按弹簧曲线回弹（springTransition）；合并在同一节点上会互相覆盖 transitionProperty。
        // 分组模式下外阴影与边框由分组容器统一绘制，这里只保留内高光 inset。
        this.shadowLayerStyleMemo = computed<ViewStyle>(() => {
            const t = this.lucent.theme();
            const l = this.look;
            const pressed = this.force.pressed();

            const shadow = this.grouped
                ? l.inset
                : pressed
                  ? l.inset
                  : combineShadows(l.inset, l.drop);
            const shadowTransition = pressed
                ? pressTransition("box-shadow", t.reducedMotion)
                : springTransition(t.mode, "box-shadow", t.reducedMotion);

            return {
                ...ButtonController.FILL_ABSOLUTE,
                ...this.radii,
                pointerEvents: "none",
                ...(shadow ? { boxShadow: shadow } : {}),
                ...(l.border && !this.grouped ? { borderWidth: 1, borderColor: l.border } : {}),
                ...shadowTransition,
            };
        });

        this.contentLayerStyleMemo = computed<ViewStyle>(() => ({
            flexGrow: 1,
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "center",
            pointerEvents: "none",
            paddingHorizontal: this.props.shape === "icon" ? 0 : this.metrics.paddingX,
        }));

        // loading 时不卸载文案节点，而是把整行透明度置 0 继续占位，再在同层绝对居中叠放 Spinner，避免切换加载态时按钮宽度跳动。
        this.contentRowStyleMemo = computed<ViewStyle>(() => ({
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "center",
            gap: 6,
            opacity: this.props.loading ? 0 : 1,
        }));

        this.labelStyleMemo = computed(() => {
            const m = this.metrics;
            return this.lucent.textStyle("ui", {
                color: this.fg,
                numberOfLines: 1,
                ...(m.fontSize !== undefined ? { fontSize: m.fontSize } : {}),
                ...(m.lineHeight !== undefined ? { lineHeight: m.lineHeight } : {}),
                ...hoverStateTransition(this.active, this.force.pressed(), "color"),
            });
        });
    }

    get hovered(): boolean {
        return this.hoveredSignal();
    }

    set hovered(next: boolean) {
        this.hoveredSignal.set(next);
    }

    get variant(): ButtonVariant {
        return this.props.variant ?? "secondary";
    }

    get metrics(): ButtonMetrics {
        return BUTTON_METRICS[this.props.size ?? "md"];
    }

    get iconSize(): number {
        return this.props.shape === "icon" ? this.metrics.squareIcon : this.metrics.icon;
    }

    get grouped(): boolean {
        return this.props.segment !== undefined;
    }

    get blocked(): boolean {
        return (
            Boolean(this.props.disabled) || Boolean(this.props.loading) || Boolean(this.props.inert)
        );
    }

    get hasLabel(): boolean {
        const c = this.props.children;
        return c !== undefined && c !== null && c !== false && c !== "";
    }

    get expanded(): boolean | null | undefined {
        return (
            this.props.expanded ??
            (this.overlayTrigger ? this.overlayTrigger.expanded() : undefined)
        );
    }

    get hasPopup(): boolean | undefined {
        return this.props.hasPopup ?? this.overlayTrigger?.hasPopup;
    }

    get look(): ButtonLook {
        return this.lookMemo();
    }

    get radii(): ViewStyle {
        return this.radiiMemo();
    }

    get active(): boolean {
        return this.activeMemo();
    }

    get fg(): string {
        return this.fgMemo();
    }

    get outerStyle(): ViewStyle {
        return this.outerStyleMemo();
    }

    get fillLayerStyle(): ViewStyle {
        return this.fillLayerStyleMemo();
    }

    get shadowLayerStyle(): ViewStyle {
        return this.shadowLayerStyleMemo();
    }

    get contentLayerStyle(): ViewStyle {
        return this.contentLayerStyleMemo();
    }

    get contentRowStyle(): ViewStyle {
        return this.contentRowStyleMemo();
    }

    get labelStyle() {
        return this.labelStyleMemo();
    }

    get focusVisibleStyle(): ViewStyle {
        return focusRingStyle(this.lucent.theme(), undefined, { zIndex: 1 });
    }

    handlePress(): void {
        if (!this.props.loading && !this.props.inert) {
            this.props.onPress?.();
            this.overlayTrigger?.onTriggerPress();
        }
    }
}
