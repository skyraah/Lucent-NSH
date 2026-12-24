import {
    cleanup,
    createAnimatedValue,
    effect,
    type TimingConfig,
    type ViewRef,
    type ViewStyle,
} from "nsh";
import { shiftVectorForPlacement, type AnchoredOverlayProps } from "../../force";
import type { TooltipController } from "../../internal/TooltipController";
import { LUCENT_MOTION, useLucent } from "../../theme";

type Position = Parameters<NonNullable<AnchoredOverlayProps["onPosition"]>>[0];

export class TooltipMotionController {
    static readonly TEXT_MS = 80;
    private static readonly SLIDE: TimingConfig = {
        duration: 120,
        easing: [...LUCENT_MOTION.bezierStandard],
    };
    private static readonly REVEAL: TimingConfig = {
        duration: 80,
        easing: [...LUCENT_MOTION.bezierOut],
    };
    private static readonly FADE: TimingConfig = { duration: 40, easing: "easeIn" };

    private readonly lucent = useLucent();
    private readonly host: TooltipController;
    private popupRef: ViewRef | undefined;
    private visibleSide: Position["placement"] | undefined;
    private pending: Position | undefined;

    // 布局先落到终点，合成器用当前画面坐标减去布局坐标作为偏移。
    // 连续切换时只需改动画终点，气泡就会从屏幕上的当前位置接着走。
    private readonly x = createAnimatedValue(0);
    private readonly y = createAnimatedValue(0);
    private readonly left = createAnimatedValue(0);
    private readonly top = createAnimatedValue(0);
    private readonly opacity = createAnimatedValue(1);
    readonly positionStyle: Pick<ViewStyle, "transform" | "opacity"> = {
        opacity: this.opacity,
        transform: [{ translateX: this.x.sub(this.left) }, { translateY: this.y.sub(this.top) }],
    };

    constructor(host: TooltipController) {
        this.host = host;
        effect(() => {
            // 两项都影响气泡宽度，内容原地更新时同样要在下次布局前启用尺寸过渡。
            const props = this.host.target.props;
            void props.content;
            void props.shortcut;
            if (!this.host.hasEntered || this.lucent.reducedMotion()) return;
            this.popupRef?.animateLayout({
                type: "bezier",
                bezier: [...LUCENT_MOTION.bezierStandard],
                duration: TooltipMotionController.SLIDE.duration,
            });
        });
        cleanup(() => {
            this.pending = undefined;
        });
    }

    setPopupRef(ref: ViewRef): void {
        this.popupRef = ref;
    }

    handlePosition(next: Position): void {
        if (!next.anchor) return;
        const { origin } = next.bounds;
        this.left.set(origin.x);
        this.top.set(origin.y);
        if (!this.visibleSide || !this.host.hasEntered || this.lucent.reducedMotion()) {
            this.pending = undefined;
            this.visibleSide = next.placement;
            this.opacity.set(1);
            this.x.set(origin.x);
            this.y.set(origin.y);
            return;
        }
        if (this.visibleSide === next.placement) {
            if (this.pending) {
                this.pending = undefined;
                void this.opacity.timing(1, TooltipMotionController.REVEAL);
            }
            void this.x.timing(origin.x, TooltipMotionController.SLIDE);
            void this.y.timing(origin.y, TooltipMotionController.SLIDE);
            return;
        }

        // 换边时只在透明帧跳到新位置。淡出期间的测量修正或再次换边只更新终点。
        const fading = Boolean(this.pending);
        this.pending = next;
        if (fading) return;
        void this.opacity.timing(0, TooltipMotionController.FADE).then(({ finished }) => {
            if (finished) this.revealAtDestination();
        });
    }

    private revealAtDestination(): void {
        if (!this.pending) return;
        const { placement, bounds } = this.pending;
        this.pending = undefined;
        this.visibleSide = placement;
        const shift = shiftVectorForPlacement(placement);
        this.x.set(bounds.origin.x + shift.x);
        this.y.set(bounds.origin.y + shift.y);
        void this.x.timing(bounds.origin.x, TooltipMotionController.REVEAL);
        void this.y.timing(bounds.origin.y, TooltipMotionController.REVEAL);
        void this.opacity.timing(1, TooltipMotionController.REVEAL);
    }
}
