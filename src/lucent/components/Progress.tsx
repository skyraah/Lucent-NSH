/**
 * 基于 `nsh/base` `Progress` 封装的 4px 线性进度条，支持确定进度与不确定滑动模式。
 * 开启减少动态效果时不确定模式改为居中静止显示，避免停在开头被误读为 0%。
 */

import { Progress as BaseProgress } from "nsh/base";
import {
    Animated,
    cleanup,
    computed,
    createAnimatedValue,
    effect,
    signal,
    type JSX,
    type StyleProp,
    type ViewStyle,
} from "nsh";
import { resolveSemanticStatus, type SemanticStatusTone } from "../internal/statusTone";
import { LUCENT_MOTION, useLucent, type LucentColors } from "../theme";

export type ProgressTone = "accent" | SemanticStatusTone;

export interface ProgressProps {
    /** 完成百分比（`0`–`100`，自动钳制）；不确定模式下忽略。 */
    value?: number;
    /** 显示循环滑动的高亮段而非固定百分比。 */
    indeterminate?: boolean;
    /** 进度条语义色调，默认取强调色 `"accent"`。 */
    tone?: ProgressTone;
    /** 仅供无障碍读屏使用的进度说明文本。 */
    label?: string;
    class?: string;
    style?: StyleProp<ViewStyle>;
    testID?: string;
}

const TRACK_HEIGHT = 4;
const SEGMENT_FRACTION = 0.3;
const INDETERMINATE_CYCLE_MS = 1400;

/**
 * 根据进度条语义色调从主题色板中解析对应的指示条填充色值。
 *
 * @param tone - 进度条色调标识（`"accent"` 或语义状态色调）
 * @param c - 当前主题色板
 */
function toneColor(tone: ProgressTone, c: LucentColors): string {
    return tone === "accent" ? c.trackActive : resolveSemanticStatus(tone, c).color;
}

/**
 * 渲染 4px 高的线性进度条，支持确定百分比与循环滑动不确定模式。
 * 开启减少动态效果时，不确定模式改为居中静止显示以避免被误读为 0%。
 */
export function Progress(props: ProgressProps): JSX.Element {
    const lucent = useLucent();
    const trackWidth = signal(0);
    const progress = createAnimatedValue(0);
    let activeLoop: ReturnType<typeof Animated.loop> | null = null;

    const isIndeterminate = () => Boolean(props.indeterminate);
    const clampedValue = () => {
        const v = props.value ?? 0;
        return v < 0 ? 0 : v > 100 ? 100 : v;
    };

    const stopLoop = () => {
        if (activeLoop) {
            activeLoop.stop();
            activeLoop = null;
        }
    };

    effect(() => {
        const indet = isIndeterminate();
        const reduced = lucent.theme().reducedMotion;
        stopLoop();
        if (indet && !reduced) {
            progress.set(0);
            const anim = Animated.loop(
                Animated.timing(progress, {
                    toValue: 1,
                    duration: INDETERMINATE_CYCLE_MS,
                    easing: [...LUCENT_MOTION.bezierStandard],
                }),
            );
            activeLoop = anim;
            void anim.start();
        } else {
            progress.set(0.5);
        }
    });

    cleanup(stopLoop);

    const trackStyle = computed<ViewStyle>(() => {
        const t = lucent.theme();
        return {
            height: TRACK_HEIGHT,
            width: "100%",
            borderRadius: t.radii.full,
            backgroundColor: t.colors.track,
            overflow: "hidden",
        };
    });

    const indicatorStyle = computed<ViewStyle>(() => {
        const t = lucent.theme();
        const fill = toneColor(props.tone ?? "accent", t.colors);
        const r = t.radii.full;

        if (isIndeterminate()) {
            const w = trackWidth();
            const segW = w > 0 ? w * SEGMENT_FRACTION : 0;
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
            const translateX = progress.interpolate({
                inputRange: [0, 1],
                outputRange: [startX, endX],
            });
            return {
                height: TRACK_HEIGHT,
                width: w > 0 ? segW : "30%",
                borderRadius: r,
                backgroundColor: fill,
                transform: [{ translateX }],
            };
        }

        return {
            height: TRACK_HEIGHT,
            borderRadius: r,
            backgroundColor: fill,
        };
    });

    return (
        <BaseProgress
            testID={props.testID}
            class={props.class}
            style={[{ width: "100%" }, props.style]}
            value={isIndeterminate() ? undefined : clampedValue()}
            indeterminate={isIndeterminate()}
            accessibilityLabel={props.label}
            trackStyle={trackStyle()}
            indicatorStyle={indicatorStyle()}
            onLayout={(e) => {
                trackWidth.set(e.bounds.size.width);
            }}
        />
    );
}
