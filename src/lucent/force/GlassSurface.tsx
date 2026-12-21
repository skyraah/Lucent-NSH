// 提供 Lucent 浮动毛玻璃容器（含 WGSL 抖动底色膜、夜间指针透光与减少透明度降级）以及按压径向压痕浮层。

import {
    computed,
    Shader,
    shadersAvailable,
    signal,
    split,
    View,
    type JSX,
    type MouseEvent,
    type StyleProp,
    type ViewProps,
    type ViewStyle,
} from "nsh";
import {
    clamp,
    combineShadows,
    LUCENT_MOTION,
    LUCENT_RADII,
    scaleHexAlpha,
    useLucent,
    type LucentRadiusToken,
    type LucentTheme,
} from "../theme";
import { buildSoftRadialGradient } from "./press";
import { DITHERED_GLASS_TINT_WGSL, DITHERED_RADIAL_WGSL } from "./shaders";

export type GlassVariant = "glass" | "glass-strong" | "tooltip";
export type GlassElevation = "none" | "xs" | "sm" | "md" | "lg";

const GLASS_BLUR_RADIUS: Readonly<Record<GlassVariant, number>> = {
    glass: 20,
    "glass-strong": 32,
    tooltip: 8,
};

export interface ResolveGlassOptions {
    /** 底色透度与默认模糊预设（默认 `"glass"`）。 */
    variant?: GlassVariant;
    /** 覆盖模糊半径预设（例如 `glass-strong` 底色配 20px `glass` 模糊）。 */
    blur?: GlassVariant;
    /** 外阴影档位（默认 `"md"`）。 */
    elevation?: GlassElevation;
    /** 联动显隐进度（`0..1`，默认 `1`）。 */
    fade?: number;
    /** 是否绘制 1px `glass-line` 外边框（默认 `true`）。 */
    bordered?: boolean;
    /** 是否叠加 `glass-highlight` 内缘高光（默认 `true`）。 */
    highlight?: boolean;
    /** 为 `true` 时底色与边框/内高光交由抖动着色器叠层绘制，外容器只保留模糊与外阴影。 */
    dithered?: boolean;
}

export interface ResolvedGlassStyle {
    readonly tintColor: string;
    readonly backgroundColor: string | undefined;
    readonly borderColor: string;
    readonly backdropFilter: string | undefined;
    readonly outerShadow: string | undefined;
    readonly innerHighlight: string | undefined;
    readonly boxShadow: string | undefined;
    readonly fade: number;
    readonly fading: boolean;
}

/**
 * 计算玻璃表面在当前主题与联动淡入进度下的底色、边框、阴影与原生 `backdropFilter`。
 *
 * @param theme - 当前主题快照
 * @param options - 玻璃档位、模糊半径、阴影、淡入进度与抖动开关
 */
export function resolveGlassSurfaceStyle(
    theme: LucentTheme,
    options: ResolveGlassOptions = {},
): ResolvedGlassStyle {
    const variant: GlassVariant = options.variant ?? "glass";
    const blurVariant: GlassVariant = options.blur ?? variant;
    const elev: GlassElevation = options.elevation ?? "md";
    const fade = options.fade === undefined ? 1 : clamp(options.fade, 0, 1);
    const fading = fade < 0.999;
    const dithered = Boolean(options.dithered);

    const tintColor = theme.reducedTransparency
        ? theme.colors.glassFallback
        : variant === "glass"
          ? theme.colors.glass
          : theme.colors.glassStrong;

    const outerShadow =
        elev === "xs"
            ? theme.elevation.shadowXs
            : elev === "sm"
              ? theme.elevation.shadowSm
              : elev === "md"
                ? theme.elevation.shadowMd
                : elev === "lg"
                  ? theme.elevation.shadowLg
                  : undefined;

    const innerHighlight = options.highlight !== false ? theme.elevation.glassHighlight : undefined;
    const boxShadow =
        fade > 0.08
            ? dithered
                ? outerShadow
                : combineShadows(innerHighlight, outerShadow)
            : undefined;

    const backgroundColor = dithered
        ? undefined
        : fading
          ? scaleHexAlpha(tintColor, fade)
          : tintColor;

    let backdropFilter: string | undefined;
    if (!theme.reducedTransparency && fade > 0.001) {
        if (fading) {
            const scaledBlur = Math.max(0.5, GLASS_BLUR_RADIUS[blurVariant] * fade);
            backdropFilter = `blur(${scaledBlur.toFixed(1)}px) saturate(150%)`;
        } else {
            backdropFilter =
                blurVariant === "glass"
                    ? LUCENT_MOTION.backdrop.glass
                    : blurVariant === "tooltip"
                      ? LUCENT_MOTION.backdrop.tooltip
                      : LUCENT_MOTION.backdrop.glassStrong;
        }
    }

    const borderColor = fading
        ? scaleHexAlpha(theme.colors.glassLine, fade)
        : theme.colors.glassLine;

    return {
        tintColor,
        backgroundColor,
        borderColor,
        backdropFilter,
        outerShadow,
        innerHighlight,
        boxShadow,
        fade,
        fading,
    };
}

export interface GlassDitherBackdropProps {
    tintColor: string;
    fade?: number;
    borderRadius: number;
    bordered?: boolean;
    clipStyle?: ViewStyle;
    onError?: () => void;
    testID?: string;
}

/** 绘制叠在原生 `backdropFilter` 之上的 WGSL 物理像素抖动底色膜。 */
export function GlassDitherBackdrop(props: GlassDitherBackdropProps): JSX.Element {
    const layerStyle = computed<ViewStyle>(() => {
        const inset = props.bordered !== false ? -1 : 0;
        return {
            position: "absolute",
            top: inset,
            right: inset,
            bottom: inset,
            left: inset,
            borderRadius: props.borderRadius,
            pointerEvents: "none",
            ...props.clipStyle,
        };
    });

    const uniforms = computed(() => ({
        tint: props.tintColor,
        fade: props.fade === undefined ? 1 : clamp(props.fade, 0, 1),
    }));

    return (
        <Shader
            testID={props.testID ? `${props.testID}-flutter-tint-shader` : undefined}
            source={DITHERED_GLASS_TINT_WGSL}
            uniforms={uniforms()}
            onError={props.onError}
            style={layerStyle()}
        />
    );
}

export interface GlassDitherRimProps {
    fade?: number;
    borderRadius: number;
    bordered?: boolean;
    highlight?: boolean;
    clipStyle?: ViewStyle;
}

/** 盖在抖动底色膜与透光层之上的 1px 玻璃边框和内缘高光装饰框。 */
export function GlassDitherRim(props: GlassDitherRimProps): JSX.Element {
    const lucent = useLucent();

    const rimStyle = computed<ViewStyle>(() => {
        const t = lucent.theme();
        const fade = props.fade === undefined ? 1 : clamp(props.fade, 0, 1);
        const fading = fade < 0.999;
        const inset = props.bordered !== false ? -1 : 0;
        const innerHighlight = props.highlight !== false ? t.elevation.glassHighlight : undefined;
        const borderColor = fading ? scaleHexAlpha(t.colors.glassLine, fade) : t.colors.glassLine;
        return {
            position: "absolute",
            top: inset,
            right: inset,
            bottom: inset,
            left: inset,
            borderRadius: props.borderRadius,
            pointerEvents: "none",
            ...(props.bordered !== false
                ? {
                      borderWidth: 1,
                      borderStyle: "solid",
                      borderColor,
                  }
                : {}),
            ...(fade > 0.08 && innerHighlight ? { boxShadow: innerHighlight } : {}),
            ...props.clipStyle,
        };
    });

    return <View style={rimStyle()} />;
}

export interface GlassSurfaceProps extends Omit<ViewProps, "style"> {
    /** 玻璃透度与默认模糊预设：`"glass"`（72% + 20px）、`"glass-strong"`（90% + 32px）、`"tooltip"`（90% + 8px）。 */
    variant?: GlassVariant;
    /** 可选覆盖模糊半径预设（例如 `glass-strong` 底色配 20px `glass` 模糊）。 */
    blur?: GlassVariant;
    /** 玻璃显隐进度（`0..1`，默认 `1`），在不给父级套 `opacity` 的前提下同步缩放模糊半径与底色透明度。 */
    fade?: number;
    /** 外层阴影档位（默认 `"md"`）。 */
    elevation?: GlassElevation;
    /** 圆角 token 或点数（默认 `"lg"` = 12）。 */
    radius?: LucentRadiusToken | number;
    /** 是否开启深色模式专属的 160px 指针跟随 `transmit` 柔光，默认 `false`（仅浮层与工具面板显式开启）。 */
    transmit?: boolean;
    /** 覆盖透光裁切容器样式，供非对称圆角面板（如贴边抽屉）对齐边界。 */
    transmitClipStyle?: ViewStyle;
    /** 是否绘制 1px `glass-line` 外边框，默认 `true`。 */
    bordered?: boolean;
    /** 是否叠加 `glass-highlight` 内缘高光，默认 `true`。 */
    highlight?: boolean;
    style?: StyleProp<ViewStyle>;
    children?: JSX.Element;
}

export interface GlassTransmitLayerProps {
    /** 当前指针是否停留在玻璃表面内。 */
    hovering: boolean;
    /** 指针在玻璃表面内的局部坐标。 */
    pointer: { x: number; y: number };
    /** 与宿主玻璃容器一致的圆角半径。 */
    borderRadius: number;
    /** 可选裁切容器样式覆盖，用于非对称圆角场景。 */
    clipStyle?: ViewStyle;
    testID?: string;
}

/** 渲染深色模式玻璃专属的 160px 指针跟随 `transmit` 柔光，优先走 WGSL 抖动着色器。 */
export function GlassTransmitLayer(props: GlassTransmitLayerProps): JSX.Element {
    const lucent = useLucent();
    const shaderFailed = signal(false);

    const isTransmitActive = computed<boolean>(() => {
        const t = lucent.theme();
        return t.mode === "dark" && !t.reducedTransparency;
    });

    const useShader = computed<boolean>(() => shadersAvailable() && !shaderFailed());

    const clipStyle = computed<ViewStyle>(() => ({
        position: "absolute",
        top: 0,
        right: 0,
        bottom: 0,
        left: 0,
        borderRadius: props.borderRadius,
        overflow: "hidden",
        pointerEvents: "none",
        ...props.clipStyle,
    }));

    const boxStyle = computed<ViewStyle>(() => {
        const t = lucent.theme();
        const lit = isTransmitActive() && props.hovering;
        const r = LUCENT_MOTION.transmitRadius;
        return {
            position: "absolute",
            left: props.pointer.x - r,
            top: props.pointer.y - r,
            width: r * 2,
            height: r * 2,
            borderRadius: r,
            pointerEvents: "none",
            opacity: lit ? 1 : 0,
            transitionProperty: "opacity",
            transitionDuration: t.reducedMotion ? 0 : LUCENT_MOTION.durationSlow,
            transitionTimingFunction: LUCENT_MOTION.easeOut,
        };
    });

    const fallbackStyle = computed<ViewStyle>(() => ({
        ...boxStyle(),
        backgroundImage: buildSoftRadialGradient(lucent.theme().colors.transmit),
    }));

    const uniforms = computed(() => ({
        color: lucent.theme().colors.transmit,
        strength: 1,
    }));

    return (
        <If when={isTransmitActive()}>
            <View style={clipStyle()}>
                <If when={useShader()} else={<View style={fallbackStyle()} />}>
                    <Shader
                        testID={props.testID ? `${props.testID}-transmit-shader` : undefined}
                        source={DITHERED_RADIAL_WGSL}
                        uniforms={uniforms()}
                        onError={() => shaderFailed.set(true)}
                        style={boxStyle()}
                    />
                </If>
            </View>
        </If>
    );
}

/** Lucent 浮动毛玻璃容器，集成背景模糊、WGSL 抖动底色膜、夜间指针透光与减少透明度降级。 */
export function GlassSurface(props: GlassSurfaceProps): JSX.Element {
    const lucent = useLucent();
    const [own, rest] = split(props, [
        "variant",
        "blur",
        "fade",
        "elevation",
        "radius",
        "transmit",
        "transmitClipStyle",
        "bordered",
        "highlight",
        "style",
        "children",
        "onMouseEnter",
        "onMouseMove",
        "onMouseLeave",
    ]);

    const hovering = signal(false);
    const pointer = signal({ x: 0, y: 0 });
    const tintShaderFailed = signal(false);

    const resolvedRadius = computed<number>(() => {
        const r = own.radius ?? "lg";
        return typeof r === "number" ? r : LUCENT_RADII[r];
    });

    const resolvedFade = computed<number>(() =>
        own.fade === undefined ? 1 : clamp(own.fade, 0, 1),
    );

    const useDitherTint = computed<boolean>(() => {
        const t = lucent.theme();
        return (
            !t.reducedTransparency &&
            shadersAvailable() &&
            !tintShaderFailed() &&
            resolvedFade() > 0.001
        );
    });

    const isTransmitEnabled = computed<boolean>(() => {
        const t = lucent.theme();
        return (
            own.transmit === true &&
            t.mode === "dark" &&
            !t.reducedTransparency &&
            resolvedFade() > 0.001
        );
    });

    const resolvedGlass = computed<ResolvedGlassStyle>(() =>
        resolveGlassSurfaceStyle(lucent.theme(), {
            variant: own.variant,
            blur: own.blur,
            elevation: own.elevation,
            fade: resolvedFade(),
            bordered: own.bordered,
            highlight: own.highlight,
            dithered: useDitherTint(),
        }),
    );

    const surfaceStyle = computed<ViewStyle>(() => {
        const g = resolvedGlass();
        const dither = useDitherTint();
        return {
            position: "relative",
            ...(g.backgroundColor ? { backgroundColor: g.backgroundColor } : {}),
            borderRadius: resolvedRadius(),
            ...(own.bordered !== false
                ? {
                      borderWidth: 1,
                      borderStyle: "solid",
                      borderColor: dither ? "transparent" : g.borderColor,
                  }
                : {}),
            ...(g.boxShadow ? { boxShadow: g.boxShadow } : {}),
            ...(g.backdropFilter ? { backdropFilter: g.backdropFilter } : {}),
        };
    });

    const handleMouseEnter = (e: MouseEvent) => {
        if (isTransmitEnabled()) {
            pointer.set({ x: e.position.x, y: e.position.y });
            hovering.set(true);
        }
        own.onMouseEnter?.(e);
    };

    const handleMouseMove = (e: MouseEvent) => {
        if (isTransmitEnabled()) {
            pointer.set({ x: e.position.x, y: e.position.y });
            if (!hovering()) hovering.set(true);
        }
        own.onMouseMove?.(e);
    };

    const handleMouseLeave = (e: MouseEvent) => {
        if (hovering()) hovering.set(false);
        own.onMouseLeave?.(e);
    };

    return (
        <View
            {...rest}
            onMouseEnter={handleMouseEnter}
            onMouseMove={handleMouseMove}
            onMouseLeave={handleMouseLeave}
            style={[surfaceStyle(), own.style]}
        >
            <If when={useDitherTint()}>
                <GlassDitherBackdrop
                    tintColor={resolvedGlass().tintColor}
                    fade={resolvedFade()}
                    borderRadius={resolvedRadius()}
                    bordered={own.bordered}
                    clipStyle={own.transmitClipStyle}
                    onError={() => tintShaderFailed.set(true)}
                    testID={rest.testID}
                />
            </If>
            <If when={own.transmit === true}>
                <GlassTransmitLayer
                    hovering={hovering()}
                    pointer={pointer()}
                    borderRadius={resolvedRadius()}
                    clipStyle={own.transmitClipStyle}
                    testID={rest.testID}
                />
            </If>
            <If when={useDitherTint()}>
                <GlassDitherRim
                    fade={resolvedFade()}
                    borderRadius={resolvedRadius()}
                    bordered={own.bordered}
                    highlight={own.highlight}
                    clipStyle={own.transmitClipStyle}
                />
            </If>
            {own.children}
        </View>
    );
}

export interface ForceDensityMarkProps {
    style: ViewStyle;
    /** 与父容器一致的圆角半径，确保径向压痕被裁剪在圆角内部。 */
    borderRadius?: number;
    /** 可选外层裁剪容器样式，用于覆盖非对称圆角等场景。 */
    clipStyle?: ViewStyle;
    testID?: string;
}

/** 裁剪并渲染 `useForcePress` 生成的径向 `density` 压痕；支持 GPU 抖动时仅在按压与淡出期挂载着色器。 */
export function ForceDensityMark(props: ForceDensityMarkProps): JSX.Element {
    const lucent = useLucent();
    const shaderFailed = signal(false);

    const clipStyle = computed<ViewStyle>(() => ({
        position: "absolute",
        top: 0,
        right: 0,
        bottom: 0,
        left: 0,
        pointerEvents: "none",
        overflow: "hidden",
        ...(props.borderRadius !== undefined ? { borderRadius: props.borderRadius } : {}),
        ...props.clipStyle,
    }));

    // 仅在 `markStyle` 处于激活或 900ms 淡出阶段（带有 backgroundImage）时才挂载 Shader，闲置时不占 GPU 资源。
    const isMarkMounted = computed<boolean>(() => Boolean(props.style.backgroundImage));
    const useShader = computed<boolean>(
        () => isMarkMounted() && shadersAvailable() && !shaderFailed(),
    );

    // 将当前生效的受力幅度（减少动态时为 0）放进 uniform 在浮点阶段乘算后再抖动，避免夜间 0.5 压半抖动步长。
    const shaderStyle = computed<ViewStyle>(() => {
        const { backgroundImage: _ignored, opacity, ...rest } = props.style;
        const normalizedOpacity = typeof opacity === "number" ? (opacity > 0 ? 1 : 0) : opacity;
        return {
            ...rest,
            opacity: normalizedOpacity,
        };
    });

    const shaderUniforms = computed(() => ({
        color: lucent.theme().colors.density,
        strength: lucent.theme().force,
    }));

    return (
        <View testID={props.testID} style={clipStyle()}>
            <If when={useShader()} else={<View style={props.style} />}>
                <Shader
                    testID={props.testID ? `${props.testID}-shader` : undefined}
                    source={DITHERED_RADIAL_WGSL}
                    uniforms={shaderUniforms()}
                    onError={() => shaderFailed.set(true)}
                    style={shaderStyle()}
                />
            </If>
        </View>
    );
}
