import {
    computed,
    signal,
    Text,
    View,
    type GestureResponderEvent,
    type JSX,
    type StyleProp,
    type ViewStyle,
} from "nsh";
import { Slider as BaseSlider, type SliderRef, type SliderValue } from "nsh/base";
import { springTransition, stateTransition, useDragStretch } from "../force";
import { useControllable } from "../internal/useControllable";
import {
    DISABLED_OPACITY,
    focusRingStyle,
    LUCENT_RADII,
    LUCENT_SPACING,
    useLucent,
} from "../theme";

export interface SliderProps {
    value?: number;
    defaultValue?: number;
    min?: number;
    max?: number;
    /** 步长，默认 `1`；设为 `0` 表示连续取值。 */
    step?: number;
    orientation?: "horizontal" | "vertical";
    onChange?: (value: number) => void;
    /** 拖动松手或按键步进结束时触发一次。 */
    onChangeEnd?: (value: number) => void;
    label?: string;
    /** 在标签右侧实时展示当前数值；传入 `label` 时默认开启。 */
    showValue?: boolean;
    /** 自定义数值展示格式，默认取整后转字符串。 */
    formatValue?: (value: number) => string;
    disabled?: boolean;
    /** 透传给底层 `nsh/base` `Slider` 的 ref。 */
    sliderRef?: SliderRef | ((ref: SliderRef) => void);
    class?: string;
    style?: StyleProp<ViewStyle>;
    testID?: string;
    accessibilityLabel?: string;
}

export function Slider(props: SliderProps): JSX.Element {
    const lucent = useLucent();
    function minVal(): number {
        return props.min ?? 0;
    }

    function maxVal(): number {
        return props.max ?? 100;
    }
    const axis = props.orientation ?? "horizontal";

    const valueState = useControllable<number>({
        value: () => props.value,
        defaultValue: props.defaultValue ?? minVal(),
    });
    const grabbed = signal(false);
    const trackLength = signal(200);
    const dragStretch = useDragStretch({ axis: axis === "vertical" ? "y" : "x" });

    let lastValueTime = 0;
    let lastValue = props.value ?? props.defaultValue ?? minVal();

    const currentValue = valueState.value;

    // 速度拉伸同时接受两条输入：外层触摸事件直接喂入指针坐标，
    // 桌面鼠标或键盘步进触发 `BaseSlider.onChange` 时则按 trackLength 将值增量折算为像素/秒，
    // 保证任意输入路径下快速拖动滑块都能产生一致的沿轴拉伸。垂直轴向上值增大，因此速度取负。
    function handleSliderChange(raw: SliderValue): void {
        const next = Array.isArray(raw) ? raw[1] : raw;
        valueState.setValue(next);
        grabbed.set(true);

        const now = performance.now();
        const span = Math.max(1e-6, maxVal() - minVal());
        const px = ((next - minVal()) / span) * Math.max(40, trackLength());
        if (lastValueTime > 0 && now - lastValueTime > 1) {
            const prevPx = ((lastValue - minVal()) / span) * Math.max(40, trackLength());
            const vPx = ((px - prevPx) / (now - lastValueTime)) * 1000;
            if (axis === "vertical") {
                dragStretch.updateVelocity(0, -vPx);
            } else {
                dragStretch.updateVelocity(vPx, 0);
            }
        }
        lastValue = next;
        lastValueTime = now;

        props.onChange?.(next);
    }

    function handleSliderChangeEnd(raw: SliderValue): void {
        const next = Array.isArray(raw) ? raw[1] : raw;
        grabbed.set(false);
        lastValueTime = 0;
        dragStretch.release();
        props.onChangeEnd?.(next);
    }

    function handleTouchStart(e: GestureResponderEvent): void {
        if (props.disabled) return;
        grabbed.set(true);
        dragStretch.reset();
        dragStretch.updatePosition(e.pageX, e.pageY, e.timestamp);
    }

    function handleTouchMove(e: GestureResponderEvent): void {
        if (props.disabled || !grabbed()) return;
        dragStretch.updatePosition(e.pageX, e.pageY, e.timestamp);
    }

    function handleTouchEnd(): void {
        grabbed.set(false);
        lastValueTime = 0;
        dragStretch.release();
    }

    const indicatorStyle = computed<ViewStyle>(() => ({
        height: axis === "horizontal" ? 4 : "100%",
        width: axis === "vertical" ? 4 : "100%",
        borderRadius: LUCENT_RADII.full,
        backgroundColor: lucent.theme().colors.track,
    }));

    const rangeStyle = computed<ViewStyle>(() => ({
        borderRadius: LUCENT_RADII.full,
        backgroundColor: lucent.theme().colors.trackActive,
    }));

    // 抓取放大（1 + 0.2 × force）与速度拉伸直接乘在同一个 scaleX/scaleY 步骤上，避免 transform 步骤数变化导致过渡跳帧；
    // 抓住期间走 fast 曲线保持跟手响应，松手后切回主题弹簧让光晕与形变一起回弹。
    const thumbStyle = computed<ViewStyle>(() => {
        const t = lucent.theme();
        const isGrabbed = grabbed() && !props.disabled;
        const stretch = dragStretch.state();
        const grabScale = isGrabbed && !t.reducedMotion ? 1 + 0.2 * t.force : 1;

        const transitionStyle = isGrabbed
            ? stateTransition("fast", "transform, box-shadow")
            : springTransition(t.mode, "transform, box-shadow", t.reducedMotion);

        return {
            width: 16,
            height: 16,
            borderRadius: LUCENT_RADII.full,
            backgroundColor: t.colors.thumb,
            boxShadow: isGrabbed
                ? `0 0 0 4px ${t.colors.focusHalo}, ${t.elevation.shadowSm}`
                : t.elevation.shadowSm,
            transformOrigin: "50% 50%",
            transform: t.reducedMotion
                ? undefined
                : [{ scaleX: grabScale * stretch.scaleX }, { scaleY: grabScale * stretch.scaleY }],
            ...transitionStyle,
        };
    });

    const formattedValue = computed(() => {
        const v = currentValue();
        return props.formatValue ? props.formatValue(v) : String(Math.round(v));
    });

    const shouldShowValue = computed(() =>
        props.showValue !== undefined ? props.showValue : Boolean(props.label),
    );

    const focusVisibleStyle = computed<ViewStyle>(() =>
        focusRingStyle(lucent.theme(), LUCENT_RADII.full),
    );

    return (
        <View
            testID={props.testID ? `${props.testID}-field` : undefined}
            class={props.class}
            style={[
                {
                    gap: 0,
                    opacity: props.disabled ? DISABLED_OPACITY : 1,
                },
                props.style,
            ]}
            onTouchStart={handleTouchStart}
            onTouchMove={handleTouchMove}
            onTouchEnd={handleTouchEnd}
            onTouchCancel={handleTouchEnd}
        >
            <If when={Boolean(props.label || shouldShowValue())}>
                <View
                    style={{
                        height: 20,
                        flexDirection: "row",
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: LUCENT_SPACING[2],
                    }}
                >
                    <If when={Boolean(props.label)}>
                        <Text style={lucent.textStyle("ui", { color: lucent.theme().colors.ink })}>
                            {props.label}
                        </Text>
                    </If>
                    <If when={shouldShowValue()}>
                        <Text
                            testID={props.testID ? `${props.testID}-value` : undefined}
                            style={lucent.textStyle("ui", {
                                color: lucent.theme().colors.inkSecondary,
                                fontVariant: ["tabular-nums"],
                            })}
                        >
                            {formattedValue()}
                        </Text>
                    </If>
                </View>
            </If>

            <BaseSlider
                ref={props.sliderRef}
                testID={props.testID}
                value={currentValue()}
                min={minVal()}
                max={maxVal()}
                step={props.step ?? 1}
                axis={axis}
                disabled={props.disabled}
                accessibilityLabel={props.accessibilityLabel ?? props.label}
                focusVisibleStyle={focusVisibleStyle()}
                onChange={(e) => handleSliderChange(e.value)}
                onChangeEnd={(e) => handleSliderChangeEnd(e.value)}
                onLayout={(e) => {
                    const len = axis === "vertical" ? e.bounds.size.height : e.bounds.size.width;
                    if (len > 0) trackLength.set(len);
                }}
                trackStyle={{
                    height: axis === "horizontal" ? 28 : "100%",
                    width: axis === "vertical" ? 28 : "100%",
                    justifyContent: "center",
                    alignItems: "center",
                }}
                indicatorStyle={indicatorStyle()}
                rangeStyle={rangeStyle()}
                thumbStyle={thumbStyle()}
            />
        </View>
    );
}
