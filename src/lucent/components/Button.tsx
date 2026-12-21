// Lucent 按钮组件与共用底层 `ButtonBase`，封装 `nsh/base` `Button` 并接入受力按压反馈。
// 图层从底到顶依次为：底色/阴影/玻璃面、`density` 压痕层、内容层。

import { Button as BaseButton } from "nsh/base";
import {
    computed,
    effect,
    signal,
    Text,
    View,
    type JSX,
    type StyleProp,
    type ViewStyle,
} from "nsh";
import {
    bindBaseForcePress,
    ForceDensityMark,
    hoverStateTransition,
    pressTransition,
    resolveGlassSurfaceStyle,
    springTransition,
    transparentOf,
    useForcePress,
    useOverlayTrigger,
} from "../force";
import { Icon, type LucideIconNode } from "../icons";
import {
    combineShadows,
    DISABLED_OPACITY,
    focusRingStyle,
    LUCENT_RADII,
    LUCENT_SIZES,
    LUCENT_SPACING,
    useLucent,
    type LucentTheme,
} from "../theme";
import { Spinner } from "./Spinner";

export { DISABLED_OPACITY };

export type ButtonVariant = "primary" | "secondary" | "ghost" | "glass" | "danger";
export type ButtonSize = "sm" | "md" | "lg";
/** 段落在 `ButtonGroup` / `SplitButton` 中的位置，用来决定哪几角保持圆角。 */
export type SegmentPosition = "first" | "middle" | "last";

interface ButtonMetrics {
    height: number;
    radius: number;
    paddingX: number;
    icon: number;
    /** 纯图标方形按钮（`shape="icon"`）的图标尺寸，对齐 32×32 默认 16px。 */
    squareIcon: number;
    fontSize: number | undefined;
    lineHeight: number | undefined;
    force: "button" | "largeButton";
}

export const BUTTON_METRICS: Readonly<Record<ButtonSize, ButtonMetrics>> = {
    sm: {
        height: LUCENT_SIZES.controlSm,
        radius: LUCENT_RADII.sm,
        paddingX: 10,
        icon: LUCENT_SIZES.iconSm,
        squareIcon: LUCENT_SIZES.iconSm,
        fontSize: undefined,
        lineHeight: undefined,
        force: "button",
    },
    md: {
        height: LUCENT_SIZES.controlMd,
        radius: LUCENT_RADII.md,
        paddingX: LUCENT_SPACING[3],
        icon: LUCENT_SIZES.iconSm,
        squareIcon: LUCENT_SIZES.iconMd,
        fontSize: undefined,
        lineHeight: undefined,
        force: "button",
    },
    lg: {
        height: LUCENT_SIZES.controlLg,
        radius: LUCENT_RADII.md,
        paddingX: LUCENT_SPACING[4],
        icon: LUCENT_SIZES.iconMd,
        squareIcon: LUCENT_SIZES.iconMd,
        fontSize: 14,
        lineHeight: 22,
        force: "largeButton",
    },
};

export interface ButtonLook {
    fill: string;
    fillHover: string;
    fillPressed: string | undefined;
    fg: string;
    fgHover: string;
    border: string | undefined;
    /** 按下时仍保留的内高光（实色按钮的 sheen 或玻璃按钮的 highlight）。 */
    inset: string | undefined;
    /** 外阴影 `shadow-xs`，按下时收掉。 */
    drop: string | undefined;
    backdropFilter: string | undefined;
}

/**
 * 解析五种按钮变体在当前主题下的颜色、边框与阴影配置。
 *
 * @param variant - 按钮视觉变体
 * @param theme - 当前主题快照
 */
export function buttonLook(variant: ButtonVariant, theme: LucentTheme): ButtonLook {
    const c = theme.colors;
    const e = theme.elevation;
    switch (variant) {
        case "primary":
            return {
                fill: c.accent,
                fillHover: c.accentHover,
                fillPressed: undefined,
                fg: c.onAccent,
                fgHover: c.onAccent,
                border: undefined,
                inset: e.sheen,
                drop: e.shadowXs,
                backdropFilter: undefined,
            };
        case "danger":
            return {
                fill: c.danger,
                fillHover: c.danger,
                fillPressed: undefined,
                fg: c.onDanger,
                fgHover: c.onDanger,
                border: undefined,
                inset: e.sheen,
                drop: e.shadowXs,
                backdropFilter: undefined,
            };
        case "ghost":
            return {
                fill: transparentOf(c.fillHover),
                fillHover: c.fillHover,
                fillPressed: c.fillPressed,
                fg: c.inkSecondary,
                fgHover: c.ink,
                border: undefined,
                inset: undefined,
                drop: undefined,
                backdropFilter: undefined,
            };
        case "glass": {
            // 小面积玻璃按钮走轻量原生 backdropFilter，不挂载额外 WGSL 着色器节点。
            const glass = resolveGlassSurfaceStyle(theme, {
                variant: "glass",
                elevation: "xs",
                dithered: false,
            });
            const fill = glass.backgroundColor ?? glass.tintColor;
            return {
                fill,
                fillHover: fill,
                fillPressed: undefined,
                fg: c.ink,
                fgHover: c.ink,
                border: glass.borderColor,
                inset: glass.innerHighlight,
                drop: glass.outerShadow,
                backdropFilter: glass.backdropFilter,
            };
        }
        default:
            return {
                fill: c.control,
                fillHover: c.controlHover,
                fillPressed: undefined,
                fg: c.ink,
                fgHover: c.ink,
                border: c.lineStrong,
                inset: undefined,
                drop: e.shadowXs,
                backdropFilter: undefined,
            };
    }
}

/**
 * 计算单个按钮或分组段落的四角圆角。
 *
 * @param radius - 基准圆角半径（pt）
 * @param segment - 按钮在分组中的位置，独立按钮传 `undefined`
 */
export function segmentRadii(radius: number, segment: SegmentPosition | undefined): ViewStyle {
    const left = segment === "middle" || segment === "last" ? 0 : radius;
    const right = segment === "middle" || segment === "first" ? 0 : radius;
    return {
        borderTopLeftRadius: left,
        borderBottomLeftRadius: left,
        borderTopRightRadius: right,
        borderBottomRightRadius: right,
    };
}

const FILL_ABSOLUTE: ViewStyle = {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
};

export interface ButtonBaseProps {
    variant?: ButtonVariant;
    size?: ButtonSize;
    /** `"icon"` 使控件保持正方形并仅显示 `icon`。 */
    shape?: "text" | "icon";
    disabled?: boolean;
    /** 在保留原布局宽度的文案上叠加转圈，维持外观与焦点，并忽略点击。 */
    loading?: boolean;
    /** 忽略点击与按压反馈，但保持正常外观与焦点（不显示转圈）。 */
    inert?: boolean;
    /** 由分组容器传入：按压时外表面保持静止，只让内容朝按压点缩小。 */
    segment?: SegmentPosition;
    /** 段落按压状态变化时回调，供分组外框同步收紧阴影。 */
    onPressedChange?: (pressed: boolean) => void;
    icon?: LucideIconNode;
    trailingIcon?: LucideIconNode;
    accessibilityLabel?: string;
    tooltip?: JSX.Element;
    expanded?: boolean | null;
    hasPopup?: boolean;
    onPress?: () => void;
    onLayout?: (e: {
        bounds: { origin: { x: number; y: number }; size: { width: number; height: number } };
    }) => void;
    onFocusIn?: () => void;
    onFocusOut?: () => void;
    class?: string;
    style?: StyleProp<ViewStyle>;
    testID?: string;
    children?: JSX.Element;
}

/** 按钮底层公共实现，封装 `nsh/base` `Button`、受力按压缩放、径向压痕与加载转圈。 */
export function ButtonBase(props: ButtonBaseProps): JSX.Element {
    const lucent = useLucent();
    const overlayTrigger = useOverlayTrigger();
    const hovered = signal(false);

    const variant = (): ButtonVariant => props.variant ?? "secondary";
    const metrics = (): ButtonMetrics => BUTTON_METRICS[props.size ?? "md"];
    const iconSize = (): number => (props.shape === "icon" ? metrics().squareIcon : metrics().icon);
    const grouped = (): boolean => props.segment !== undefined;
    const blocked = (): boolean =>
        Boolean(props.disabled) || Boolean(props.loading) || Boolean(props.inert);

    const force = useForcePress({ kind: metrics().force, disabled: blocked });
    const pressBind = bindBaseForcePress(force, {
        onHoverChange: (next) => hovered.set(next),
        onLayout: (e) => props.onLayout?.(e),
    });

    effect(() => {
        props.onPressedChange?.(force.pressed());
    });

    const look = computed(() => buttonLook(variant(), lucent.theme()));
    const radii = computed(() => segmentRadii(metrics().radius, props.segment));
    const active = computed(() => hovered() && !blocked());
    const fg = computed(() => (active() ? look().fgHover : look().fg));

    // 外层承载未变形命中区与静止焦点框，按压缩放交给内层视觉壳，防止边缘闪烁和焦点框跟着缩小。
    const outerStyle = computed<ViewStyle>(() => {
        const m = metrics();
        return {
            position: "relative",
            flexDirection: "row",
            flexShrink: 0,
            height: m.height,
            ...(props.shape === "icon" ? { width: m.height } : {}),
            opacity: props.disabled ? DISABLED_OPACITY : 1,
            ...radii(),
        };
    });

    const fillLayerStyle = computed<ViewStyle>(() => {
        const l = look();
        const pressed = force.pressed();
        const over = active();
        const fill =
            pressed && l.fillPressed !== undefined ? l.fillPressed : over ? l.fillHover : l.fill;
        return {
            ...FILL_ABSOLUTE,
            ...radii(),
            pointerEvents: "none",
            backgroundColor: fill,
            ...(l.backdropFilter ? { backdropFilter: l.backdropFilter } : {}),
            ...hoverStateTransition(over, pressed, "background-color"),
        };
    });

    // 阴影与边线独立放在压痕层之上，确保压痕不盖住内高光/边线且松手阴影按弹簧回弹。
    const shadowLayerStyle = computed<ViewStyle>(() => {
        const t = lucent.theme();
        const l = look();
        const pressed = force.pressed();
        const shadow = grouped() ? l.inset : pressed ? l.inset : combineShadows(l.inset, l.drop);
        const shadowTransition = pressed
            ? pressTransition("box-shadow", t.reducedMotion)
            : springTransition(t.mode, "box-shadow", t.reducedMotion);
        return {
            ...FILL_ABSOLUTE,
            ...radii(),
            pointerEvents: "none",
            ...(shadow ? { boxShadow: shadow } : {}),
            ...(l.border && !grouped() ? { borderWidth: 1, borderColor: l.border } : {}),
            ...shadowTransition,
        };
    });

    const contentLayerStyle = computed<ViewStyle>(() => ({
        flexGrow: 1,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        pointerEvents: "none",
        paddingHorizontal: props.shape === "icon" ? 0 : metrics().paddingX,
    }));

    const contentRowStyle = computed<ViewStyle>(() => ({
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        gap: 6,
        opacity: props.loading ? 0 : 1,
    }));

    const labelStyle = computed(() => {
        const m = metrics();
        return lucent.textStyle("ui", {
            color: fg(),
            numberOfLines: 1,
            ...(m.fontSize !== undefined ? { fontSize: m.fontSize } : {}),
            ...(m.lineHeight !== undefined ? { lineHeight: m.lineHeight } : {}),
            ...hoverStateTransition(active(), force.pressed(), "color"),
        });
    });

    const hasLabel = () => {
        const c = props.children;
        return c !== undefined && c !== null && c !== false && c !== "";
    };

    const visualBody = (
        <>
            <View style={fillLayerStyle()} />
            <ForceDensityMark style={force.markStyle()} clipStyle={radii()} />
            <View style={shadowLayerStyle()} />
            <View style={[contentLayerStyle(), grouped() ? force.scaleStyle() : undefined]}>
                <View style={contentRowStyle()}>
                    <If when={props.icon}>
                        {(icon) => <Icon icon={icon()} size={iconSize()} color={fg()} />}
                    </If>
                    <If when={hasLabel() && props.shape !== "icon"}>
                        <Text style={labelStyle()}>{props.children}</Text>
                    </If>
                    <If when={props.trailingIcon}>
                        {(icon) => <Icon icon={icon()} size={iconSize()} color={fg()} />}
                    </If>
                </View>
                <If when={props.loading}>
                    <View
                        style={[FILL_ABSOLUTE, { alignItems: "center", justifyContent: "center" }]}
                    >
                        <Spinner size={metrics().icon} color={fg()} />
                    </View>
                </If>
            </View>
        </>
    );

    return (
        <View {...pressBind.capture} style={{ flexDirection: "row", flexShrink: 0 }}>
            <BaseButton
                testID={props.testID}
                class={props.class}
                disabled={props.disabled}
                busy={props.loading}
                expanded={
                    props.expanded ?? (overlayTrigger ? overlayTrigger.expanded() : undefined)
                }
                hasPopup={props.hasPopup ?? overlayTrigger?.hasPopup}
                accessibilityLabel={props.accessibilityLabel}
                tooltip={props.tooltip}
                focusVisibleStyle={focusRingStyle(lucent.theme(), undefined, { zIndex: 1 })}
                style={[outerStyle(), props.style]}
                onFocusIn={props.onFocusIn}
                onFocusOut={props.onFocusOut}
                {...pressBind.events}
                onPress={() => {
                    if (!props.loading && !props.inert) {
                        props.onPress?.();
                        overlayTrigger?.onTriggerPress();
                    }
                }}
            >
                <If when={!grouped()} else={visualBody}>
                    <View
                        style={[
                            {
                                position: "relative",
                                flexGrow: 1,
                                flexDirection: "row",
                                alignSelf: "stretch",
                                pointerEvents: "none",
                            },
                            force.scaleStyle(),
                        ]}
                    >
                        {visualBody}
                    </View>
                </If>
            </BaseButton>
        </View>
    );
}

export interface ButtonProps {
    variant?: ButtonVariant;
    size?: ButtonSize;
    disabled?: boolean;
    /** 显示加载转圈、保持原宽度并忽略点击。 */
    loading?: boolean;
    icon?: LucideIconNode;
    trailingIcon?: LucideIconNode;
    /** 标记按钮会弹出菜单或浮层，配合 `expanded` 报告展开状态。 */
    hasPopup?: boolean;
    expanded?: boolean | null;
    accessibilityLabel?: string;
    onPress?: () => void;
    class?: string;
    style?: StyleProp<ViewStyle>;
    testID?: string;
    children?: JSX.Element;
}

/** Lucent 标准按钮组件，支持五种变体、三档尺寸、图标插槽、加载态与受力按压反馈。 */
export function Button(props: ButtonProps): JSX.Element {
    return (
        <ButtonBase
            variant={props.variant}
            size={props.size}
            disabled={props.disabled}
            loading={props.loading}
            icon={props.icon}
            trailingIcon={props.trailingIcon}
            hasPopup={props.hasPopup}
            expanded={props.expanded}
            accessibilityLabel={props.accessibilityLabel}
            onPress={props.onPress}
            class={props.class}
            style={props.style}
            testID={props.testID}
        >
            {props.children}
        </ButtonBase>
    );
}
