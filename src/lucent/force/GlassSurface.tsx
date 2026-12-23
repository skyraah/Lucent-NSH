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
    variant?: GlassVariant;
    /** 覆盖模糊半径预设（例如 `glass-strong` 底色配 20px `glass` 模糊）。 */
    blur?: GlassVariant;
    elevation?: GlassElevation;
    /** 显隐进度（`0..1`，默认 `1`）；联动缩放模糊半径与底色透明通道，避免给玻璃父级套 `opacity` 破坏模糊合成。 */
    fade?: number;
    bordered?: boolean;
    highlight?: boolean;
    /** 为 `true` 时底色与边框/内高光交由抖动叠层绘制，外容器只保留背景模糊与外阴影。 */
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
    // 抖动模式下内高光移到 GlassDitherRim 绘在底色膜和透光层之上，防止被叠层压暗或遮挡。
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

export function GlassDitherBackdrop(props: GlassDitherBackdropProps): JSX.Element {
    const layerStyle = computed<ViewStyle>(() => {
        // 外容器保留透明 1px 边框占位时，叠层需外扩 -1px 覆盖边框区域，避免边缘露出一圈未抖动的细缝。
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

export type GlassSurfaceProps = Omit<ViewProps, "style"> & {
    variant?: GlassVariant;
    /** 覆盖模糊半径预设（例如 `glass-strong` 底色配 20px `glass` 模糊）。 */
    blur?: GlassVariant;
    /** 显隐进度（`0..1`，默认 `1`），在不给父级套 `opacity` 的前提下同步缩放模糊半径与底色透明通道。 */
    fade?: number;
    elevation?: GlassElevation;
    radius?: LucentRadiusToken | number;
    /** 是否开启深色模式专属的 160px 指针跟随透光柔光，默认 `false`（仅浮层与工具面板显式开启）。 */
    transmit?: boolean;
    /** 覆盖透光与抖动层的裁切容器样式，供非对称圆角面板（如贴边抽屉）对齐边界。 */
    transmitClipStyle?: ViewStyle;
    bordered?: boolean;
    highlight?: boolean;
    style?: StyleProp<ViewStyle>;
    children?: JSX.Element;
};

export interface GlassTransmitLayerProps {
    hovering: boolean;
    pointer: { x: number; y: number };
    borderRadius: number;
    clipStyle?: ViewStyle;
    testID?: string;
}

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

// 玻璃渲染从底到顶拆为四层：
// 1. 外容器承担原生 backdropFilter 与外阴影；开启 WGSL 抖动时清空 backgroundColor 并把 borderColor 设为 transparent，
//    保留 1px 布局占位但不重复绘制未抖动的底色或边线。
// 2. GlassDitherBackdrop 在物理像素空间施加 ±1/255 抖动，消除深色高不透明玻璃在 Direct2D 下的偏粉色带。
// 3. GlassTransmitLayer 仅在深色且未关闭透明度时叠放 160px 指针跟随柔光。
// 4. GlassDitherRim 盖在底色膜和透光层之上画 1px 边框与内高光，避免悬停光斑把边缘洗脏。
// 若启用 reducedTransparency 或着色器初始化失败，自动退回实色/普通半透明底色路径。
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

    function handleMouseEnter(e: MouseEvent): void {
        if (isTransmitEnabled()) {
            pointer.set({ x: e.position.x, y: e.position.y });
            hovering.set(true);
        }
        own.onMouseEnter?.(e);
    }

    function handleMouseMove(e: MouseEvent): void {
        if (isTransmitEnabled()) {
            pointer.set({ x: e.position.x, y: e.position.y });
            if (!hovering()) hovering.set(true);
        }
        own.onMouseMove?.(e);
    }

    function handleMouseLeave(e: MouseEvent): void {
        if (hovering()) hovering.set(false);
        own.onMouseLeave?.(e);
    }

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
    borderRadius?: number;
    clipStyle?: ViewStyle;
    testID?: string;
}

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

    // 仅在 markStyle 处于激活或 900ms 淡出期（带有 backgroundImage）时挂载 Shader，静止态不占 GPU 纹理。
    const isMarkMounted = computed<boolean>(() => Boolean(props.style.backgroundImage));
    const useShader = computed<boolean>(
        () => isMarkMounted() && shadersAvailable() && !shaderFailed(),
    );

    // 受力幅度（深色 0.5 / 减少动态 0）经 uniforms.strength 在浮点阶段乘算后再施加抖动；
    // 这里把宿主节点的 opacity 归一成 0 或 1，防止合成器在抖动完成后再乘一次 0.5 而把抖动步长压半产生色带。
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
