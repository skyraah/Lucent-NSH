/** Lucent 滚动条、全局滚动条主题辅助函数与预置主题的 `ScrollArea` 容器。 */

import {
    computed,
    Scroll,
    type JSX,
    type ScrollProps,
    type ScrollRef,
    type StyleProp,
    type ViewRef,
    type ViewStyle,
} from "nsh";
import {
    Scrollbar as BaseScrollbar,
    type ScrollbarMode,
    type ScrollbarMotion,
    type ScrollbarTheme,
} from "nsh/base";
import { stateTransition } from "../force";
import {
    LUCENT_COLORS_DARK,
    LUCENT_COLORS_LIGHT,
    LUCENT_MOTION,
    LUCENT_RADII,
    useLucent,
    type LucentMode,
} from "../theme";

export interface ScrollbarProps {
    /** 关联的 `<Scroll>` 或 `<List>` 的 ref。 */
    scroll?: ViewRef;
    axis?: "vertical" | "horizontal";
    /** 显示策略：`"scrolling"`（滚动时）、`"hover"`（悬停时，默认）或 `"always"`（常驻）。 */
    mode?: ScrollbarMode;
    motion?: ScrollbarMotion;
    /** 滑块最小长度，单位 pt（默认 `24`）。 */
    minThumbLength?: number;
    class?: string;
    style?: StyleProp<ViewStyle>;
    thumbClass?: string;
    thumbStyle?: StyleProp<ViewStyle>;
    testID?: string;
    accessibilityLabel?: string;
}

const VERTICAL_TRACK_STYLE: ViewStyle = {
    position: "absolute",
    top: 0,
    bottom: 0,
    right: 0,
    width: 12,
    padding: 2,
    alignItems: "flex-end",
    backgroundColor: "transparent",
};

const HORIZONTAL_TRACK_STYLE: ViewStyle = {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    height: 12,
    padding: 2,
    justifyContent: "flex-end",
    backgroundColor: "transparent",
};

/**
 * 生成 Lucent 风格的滚动条主题配置供局部或全局使用。
 *
 * 返回的 `ScrollbarTheme` 可传入 `<Scroll scrollbar={...}>` 或全局 `Scrollbar.setTheme(...)`。
 *
 * @param mode - 主题明暗模式（`"light"` 或 `"dark"`，默认 `"light"`）。
 * @param reducedMotion - 是否开启减弱动态效果模式，开启时省略过渡动效（默认 `false`）。
 * @param visibilityMode - 滚动条可见性策略（默认 `"hover"`）。
 */
export function createLucentScrollbarTheme(
    mode: LucentMode = "light",
    reducedMotion = false,
    visibilityMode: ScrollbarMode = "hover",
): ScrollbarTheme {
    const colors = mode === "dark" ? LUCENT_COLORS_DARK : LUCENT_COLORS_LIGHT;
    const thumbStyle: ViewStyle = {
        borderRadius: LUCENT_RADII.full,
        backgroundColor: colors.inkDisabled,
        ...(reducedMotion ? {} : stateTransition("fast", "all")),
    };

    return {
        mode: visibilityMode,
        minThumbLength: 24,
        motion: reducedMotion
            ? { idle: 800, enter: 0, exit: 0, entrance: "fade" }
            : {
                  idle: 800,
                  enter: LUCENT_MOTION.durationFast,
                  exit: LUCENT_MOTION.durationSlow,
                  entrance: "fade",
                  thumbHoverEntrance: "fade",
              },
        vertical: {
            style: VERTICAL_TRACK_STYLE,
            thumbClass: "w-[6px] hover:w-[8px] active:w-[8px]",
            thumbStyle,
            accessibilityLabel: "Vertical scrollbar",
        },
        horizontal: {
            style: HORIZONTAL_TRACK_STYLE,
            thumbClass: "h-[6px] hover:h-[8px] active:h-[8px]",
            thumbStyle,
            accessibilityLabel: "Horizontal scrollbar",
        },
    };
}

/**
 * 将 Lucent 滚动条主题全局应用到所有滚动与列表视图。
 *
 * 通过 `nsh/base` 的 `Scrollbar.setTheme` 注入主题；传入 `null` 可恢复平台默认滚动条。
 *
 * @param mode - 主题明暗模式，传 `null` 恢复平台默认样式（默认 `"light"`）。
 * @param reducedMotion - 是否开启减弱动态效果模式（默认 `false`）。
 * @param visibilityMode - 滚动条可见性策略（默认 `"hover"`）。
 */
export function applyLucentScrollbarTheme(
    mode: LucentMode | null = "light",
    reducedMotion = false,
    visibilityMode: ScrollbarMode = "hover",
): void {
    if (mode === null) {
        BaseScrollbar.setTheme(null);
        return;
    }
    BaseScrollbar.setTheme(createLucentScrollbarTheme(mode, reducedMotion, visibilityMode));
}

/** 响应当前主题明暗与动效设置的基础滚动条渲染组件。 */
function LucentScrollbarBase(props: ScrollbarProps): JSX.Element {
    const lucent = useLucent();
    const axis = props.axis ?? "vertical";

    const resolvedTheme = computed(() =>
        createLucentScrollbarTheme(
            lucent.mode(),
            lucent.theme().reducedMotion,
            props.mode ?? "hover",
        ),
    );
    const axisConfig = computed(() =>
        axis === "vertical" ? resolvedTheme().vertical! : resolvedTheme().horizontal!,
    );
    const thumbClass = computed(() => {
        const base = axisConfig().thumbClass ?? "";
        return props.thumbClass ? `${base} ${props.thumbClass}` : base;
    });

    return (
        <BaseScrollbar
            testID={props.testID}
            scroll={props.scroll}
            axis={axis}
            mode={props.mode ?? "hover"}
            motion={props.motion ?? resolvedTheme().motion}
            minThumbLength={props.minThumbLength ?? resolvedTheme().minThumbLength}
            class={props.class}
            style={[axisConfig().style, props.style]}
            thumbClass={thumbClass()}
            thumbStyle={[axisConfig().thumbStyle, props.thumbStyle]}
            accessibilityLabel={props.accessibilityLabel}
        />
    );
}

/**
 * Lucent 风格滚动条，基于 `nsh/base` 的 `Scrollbar` 薄封装并挂载静态设置入口。
 */
export const Scrollbar: ((props: ScrollbarProps) => JSX.Element) & {
    /**
     * 设置全局滚动条主题，传入 `null` 或省略则恢复平台默认。
     *
     * @param theme - 要全局应用的滚动条主题对象，传 `null` 清除覆盖。
     */
    setTheme: (theme?: ScrollbarTheme | null) => void;
} = Object.assign(LucentScrollbarBase, {
    /**
     * 设置全局滚动条主题，传入 `null` 或省略则恢复平台默认。
     *
     * @param theme - 要全局应用的滚动条主题对象，传 `null` 清除覆盖。
     */
    setTheme: (theme?: ScrollbarTheme | null) => BaseScrollbar.setTheme(theme),
});

export interface ScrollAreaProps extends Omit<ScrollProps, "scrollbar" | "ref"> {
    /** 滚动条显示策略（默认 `"hover"`）。 */
    scrollbarMode?: ScrollbarMode;
    /** 透传给底层 `<Scroll>` 的 ref。 */
    scrollRef?: ScrollRef | ((ref: ScrollRef) => void);
}

/** 预置响应式 Lucent 滚动条主题的 `<Scroll>` 便捷容器。 */
export function ScrollArea(props: ScrollAreaProps): JSX.Element {
    const lucent = useLucent();
    const theme = computed(() =>
        createLucentScrollbarTheme(
            lucent.mode(),
            lucent.theme().reducedMotion,
            props.scrollbarMode ?? "hover",
        ),
    );

    return (
        <Scroll
            ref={props.scrollRef}
            testID={props.testID}
            class={props.class}
            style={props.style}
            contentClass={props.contentClass}
            contentStyle={props.contentStyle}
            horizontal={props.horizontal}
            scrollbar={theme()}
            onScroll={props.onScroll}
            onLayout={props.onLayout}
        >
            {props.children}
        </Scroll>
    );
}
