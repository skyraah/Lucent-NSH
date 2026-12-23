import {
    Animated,
    cleanup,
    computed,
    createAnimatedValue,
    effect,
    signal,
    type ViewStyle,
} from "nsh";
import { resolveSemanticStatus } from "../../internal/statusTone";
import { LUCENT_MOTION, useLucent, type LucentColors } from "../../theme";
import { type ProgressProps, type ProgressTone } from "./progressTypes";

export class ProgressController {
    private static readonly TRACK_HEIGHT = 4;
    private static readonly SEGMENT_FRACTION = 0.3;
    private static readonly INDETERMINATE_CYCLE_MS = 1400;

    private readonly props: ProgressProps;
    private readonly lucent = useLucent();
    private readonly trackWidthSignal = signal(0);
    private readonly indetProgress;
    private readonly fillProgress;
    private activeLoop: ReturnType<typeof Animated.loop> | null = null;
    private prevValue: number;
    private prevIndet: boolean;

    private readonly trackStyleMemo;
    private readonly indicatorStyleMemo;

    constructor(props: ProgressProps) {
        this.props = props;

        const initialValue = this.clampedValue;
        this.indetProgress = createAnimatedValue(0);
        this.fillProgress = createAnimatedValue(initialValue);
        this.prevValue = initialValue;
        this.prevIndet = this.isIndeterminate;

        // 不确定模式在关闭减少动态效果时循环驱动 indetProgress；
        // 开启减少动态效果时停掉循环并将高亮段固定在轨道中央，避免停在最左侧被误认为 0%。
        effect(() => {
            const indet = this.isIndeterminate;
            const reduced = this.lucent.theme().reducedMotion;
            this.stopLoop();
            if (indet && !reduced) {
                this.indetProgress.set(0);
                const anim = Animated.loop(
                    Animated.timing(this.indetProgress, {
                        toValue: 1,
                        duration: ProgressController.INDETERMINATE_CYCLE_MS,
                        easing: [...LUCENT_MOTION.bezierStandard],
                    }),
                );
                this.activeLoop = anim;
                void anim.start();
            } else {
                this.indetProgress.set(0.5);
            }
        });

        // 确定模式用 UI 线程 timing 驱动进度变化；
        // 依靠 prevValue 与 prevIndet 守卫，防止主题切换或从不确定态切回时误播或拖尾扫过旧百分比。
        effect(() => {
            const indet = this.isIndeterminate;
            const nextValue = this.clampedValue;
            const reduced = this.lucent.theme().reducedMotion;

            if (indet) {
                this.prevIndet = true;
                this.prevValue = nextValue;
                void this.fillProgress.stop();
                return;
            }

            const wasIndet = this.prevIndet;
            this.prevIndet = false;

            if (wasIndet || reduced) {
                this.prevValue = nextValue;
                this.fillProgress.set(nextValue);
                return;
            }

            if (nextValue === this.prevValue) return;
            this.prevValue = nextValue;

            void this.fillProgress.timing(nextValue, {
                duration: LUCENT_MOTION.durationBase,
                easing: [...LUCENT_MOTION.bezierStandard],
            });
        });

        cleanup(() => {
            this.stopLoop();
            void this.fillProgress.stop();
        });

        this.trackStyleMemo = computed<ViewStyle>(() => {
            const t = this.lucent.theme();
            return {
                height: ProgressController.TRACK_HEIGHT,
                width: "100%",
                borderRadius: t.radii.full,
                backgroundColor: t.colors.track,
                overflow: "hidden",
            };
        });

        this.indicatorStyleMemo = computed<ViewStyle>(() => {
            const t = this.lucent.theme();
            const fill = ProgressController.toneColor(this.props.tone ?? "accent", t.colors);
            const r = t.radii.full;
            const w = this.trackWidthSignal();

            if (this.isIndeterminate) {
                const segW = w > 0 ? w * ProgressController.SEGMENT_FRACTION : 0;
                if (t.reducedMotion) {
                    return {
                        position: "absolute",
                        top: 0,
                        bottom: 0,
                        left: w > 0 ? (w - segW) / 2 : "35%",
                        width: w > 0 ? segW : "30%",
                        borderRadius: r,
                        backgroundColor: fill,
                    };
                }
                const startX = -segW;
                const endX = w > 0 ? w : 100;
                const translateX = this.indetProgress.interpolate({
                    inputRange: [0, 1],
                    outputRange: [startX, endX],
                });
                return {
                    height: ProgressController.TRACK_HEIGHT,
                    width: w > 0 ? segW : "30%",
                    borderRadius: r,
                    backgroundColor: fill,
                    transform: [{ translateX }],
                };
            }

            // 轨道宽度就绪后用满宽指示条配合 translateX([-w, 0]) 驱动进度：
            // 一是规避 width 属性过渡限制与布局重排，二是让右端胶囊圆角在任意百分比下都保持完整不变形。
            if (w > 0) {
                const translateX = this.fillProgress.interpolate({
                    inputRange: [0, 100],
                    outputRange: [-w, 0],
                });
                return {
                    height: ProgressController.TRACK_HEIGHT,
                    width: w,
                    borderRadius: r,
                    backgroundColor: fill,
                    transform: [{ translateX }],
                };
            }

            return {
                height: ProgressController.TRACK_HEIGHT,
                borderRadius: r,
                backgroundColor: fill,
            };
        });
    }

    private static toneColor(tone: ProgressTone, c: LucentColors): string {
        return tone === "accent" ? c.trackActive : resolveSemanticStatus(tone, c).color;
    }

    private stopLoop(): void {
        if (this.activeLoop) {
            this.activeLoop.stop();
            this.activeLoop = null;
        }
    }

    get isIndeterminate(): boolean {
        return Boolean(this.props.indeterminate);
    }

    get clampedValue(): number {
        const v = this.props.value ?? 0;
        return v < 0 ? 0 : v > 100 ? 100 : v;
    }

    get trackStyle(): ViewStyle {
        return this.trackStyleMemo();
    }

    get indicatorStyle(): ViewStyle {
        return this.indicatorStyleMemo();
    }

    handleLayout(width: number): void {
        this.trackWidthSignal.set(width);
    }
}
