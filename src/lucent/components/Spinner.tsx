/**
 * 加载转圈组件：圆头 3/4 圆弧原地匀速旋转。
 * 开启减少动态效果时仍保持旋转，避免静止弧线被误读为任务卡住。
 */

import { Canvas, computed, Path2D, View, type JSX, type StyleProp, type ViewStyle } from "nsh";
import { LUCENT_SIZES, useLucent } from "../theme";

export type SpinnerSize = "sm" | "md" | "lg";

export interface SpinnerProps {
    /** 预设 `"sm"` 14 / `"md"` 16（默认）/ `"lg"` 20，或直接传点数尺寸。 */
    size?: SpinnerSize | number;
    /** 描边颜色，默认取 `ink`；按钮内部会传入文字色。 */
    color?: string;
    /** 无障碍加载说明；未传时从无障碍树隐藏。 */
    label?: string;
    class?: string;
    style?: StyleProp<ViewStyle>;
    testID?: string;
}

export const SPINNER_TURN_MS = 800;
const STROKE_WIDTH = 1.5;
const SWEEP = 0.75;

/**
 * 将预设尺寸名称或数值尺寸解析为画布像素边长。
 *
 * @param size - 预设尺寸档位或显式传入的点数尺寸
 */
function resolveSize(size: SpinnerSize | number | undefined): number {
    if (typeof size === "number") return size;
    if (size === "sm") return LUCENT_SIZES.iconSm;
    if (size === "lg") return LUCENT_SIZES.iconLg;
    return LUCENT_SIZES.iconMd;
}

/**
 * 渲染原地匀速旋转的圆头 3/4 圆弧加载指示器。
 * 开启减少动态效果时仍保持旋转，避免静止弧线被误读为任务卡住。
 */
export function Spinner(props: SpinnerProps): JSX.Element {
    const lucent = useLucent();
    const px = computed(() => resolveSize(props.size));

    return (
        <View
            testID={props.testID}
            class={props.class}
            role={props.label ? "progressbar" : "none"}
            accessibilityLabel={props.label}
            importantForAccessibility={props.label ? "yes" : "no"}
            style={[
                {
                    width: px(),
                    height: px(),
                    flexShrink: 0,
                    animationName: "spin",
                    animationDuration: SPINNER_TURN_MS,
                    animationTimingFunction: "linear",
                    animationIterationCount: "infinite",
                },
                props.style,
            ]}
        >
            <Canvas
                style={{ width: px(), height: px() }}
                draw={(cx, size) => {
                    const color = props.color ?? lucent.theme().colors.ink;
                    const side = Math.min(size.width, size.height);
                    // 向内缩半个描边宽度，防止圆头端点被画布边缘裁切。
                    const radius = (side - STROKE_WIDTH) / 2;
                    const start = -Math.PI / 2;
                    const arc = new Path2D();
                    arc.arc(
                        size.width / 2,
                        size.height / 2,
                        radius,
                        start,
                        start + SWEEP * Math.PI * 2,
                    );
                    cx.strokeStyle = color;
                    cx.lineWidth = STROKE_WIDTH;
                    cx.lineCap = "round";
                    cx.stroke(arc);
                }}
            />
        </View>
    );
}
