// Lucent 卡片组件，支持实体、凹陷底和玻璃三种材质，可交互态基于 `nsh/base` `Button` 提供键盘激活与受力倾斜反馈。

import { Button as BaseButton } from "nsh/base";
import { computed, signal, View, type JSX, type StyleProp, type ViewStyle } from "nsh";
import {
    bindBaseForcePress,
    ForceDensityMark,
    GlassSurface,
    hoverStateTransition,
    pressTransition,
    springTransition,
    useForcePress,
} from "../force";
import { DISABLED_OPACITY, focusRingStyle, LUCENT_RADII, useLucent } from "../theme";

export type CardVariant = "surface" | "subtle" | "glass";
export type CardRadius = "lg" | "xl";

export interface CardProps {
    variant?: CardVariant;
    /** 启用悬停抬升与受力按压（缩放 `0.988`、1.5° 倾斜、140px 压痕）；传入 `onPress` 时自动开启。 */
    interactive?: boolean;
    /** `"lg"` 12px（默认）或用于大展示面的 `"xl"` 16px。 */
    radius?: CardRadius;
    padding?: number;
    disabled?: boolean;
    accessibilityLabel?: string;
    onPress?: () => void;
    class?: string;
    style?: StyleProp<ViewStyle>;
    testID?: string;
    children?: JSX.Element;
}

/** Lucent 卡片容器，支持实体、凹陷底与玻璃材质，交互态带悬停抬升与受力 3D 倾斜反馈。 */
export function Card(props: CardProps): JSX.Element {
    const lucent = useLucent();
    const hovered = signal(false);
    const wasPressed = signal(false);

    const variant = (): CardVariant => props.variant ?? "surface";
    const isInteractive = () => Boolean(props.interactive || props.onPress);
    const blocked = () => Boolean(props.disabled);
    const radiusPx = () => LUCENT_RADII[props.radius ?? "lg"];

    const force = useForcePress({
        kind: "card",
        tilt: true,
        disabled: () => !isInteractive() || blocked(),
    });
    const pressBind = bindBaseForcePress(force, {
        onHoverChange: (over) => {
            if (over) wasPressed.set(false);
            hovered.set(over);
        },
        onPressDown: () => wasPressed.set(true),
    });

    const surfaceStyle = computed<ViewStyle>(() => {
        const t = lucent.theme();
        const c = t.colors;
        const e = t.elevation;
        const v = variant();
        const r = radiusPx();
        const interactive = isInteractive() && !blocked();
        const pressed = interactive && force.pressed();
        const over = interactive && hovered();

        const baseBg = v === "subtle" ? c.surfaceSubtle : c.surface;
        const borderColor = over ? c.lineStrong : c.line;
        const shadow =
            v === "subtle" ? undefined : pressed ? e.shadowXs : over ? e.shadowMd : e.shadowSm;

        // 按下/松手阴影跟随受力时序，其余悬停边框与抬升使用 150ms 进 / 220ms 出。
        const transition = pressed
            ? pressTransition("box-shadow, border-color", t.reducedMotion)
            : wasPressed()
              ? springTransition(t.mode, "box-shadow", t.reducedMotion)
              : hoverStateTransition(over, false, "border-color, box-shadow, background-color");

        return {
            position: "relative",
            padding: props.padding ?? 16,
            borderRadius: r,
            backgroundColor: baseBg,
            borderWidth: 1,
            borderColor,
            ...(shadow ? { boxShadow: shadow } : {}),
            ...(props.disabled ? { opacity: DISABLED_OPACITY } : {}),
            ...transition,
        };
    });

    // 玻璃卡片静止使用 shadowMd，悬停不升阴影，按下收掉外阴影仅保留内高光（且默认不开启 transmit 聚光灯）。
    const glassOverrideStyle = computed<ViewStyle>(() => {
        const t = lucent.theme();
        const interactive = isInteractive() && !blocked();
        const pressed = interactive && force.pressed();

        const transition = pressed
            ? pressTransition("box-shadow", t.reducedMotion)
            : springTransition(t.mode, "box-shadow", t.reducedMotion);

        return {
            padding: props.padding ?? 16,
            ...(props.disabled ? { opacity: DISABLED_OPACITY } : {}),
            ...transition,
        };
    });

    const glassElevation = computed<"none" | "md">(() => {
        const interactive = isInteractive() && !blocked();
        return interactive && force.pressed() ? "none" : "md";
    });

    const focusVisibleStyle = computed<ViewStyle>(() => focusRingStyle(lucent.theme(), radiusPx()));

    return (
        <If
            when={isInteractive()}
            else={
                <If
                    when={variant() === "glass"}
                    else={
                        <View
                            testID={props.testID}
                            class={props.class}
                            accessibilityLabel={props.accessibilityLabel}
                            style={[surfaceStyle(), props.style]}
                        >
                            {props.children}
                        </View>
                    }
                >
                    <GlassSurface
                        testID={props.testID}
                        class={props.class}
                        variant="glass"
                        elevation="md"
                        radius={radiusPx()}
                        transmit={false}
                        accessibilityLabel={props.accessibilityLabel}
                        style={[glassOverrideStyle(), props.style]}
                    >
                        {props.children}
                    </GlassSurface>
                </If>
            }
        >
            {/* 外层保留未变形命中框与静止焦点框，中层绕中心 3D 倾斜，内层绕按压点缩陷并承载表面阴影/边框过渡。 */}
            <View {...pressBind.capture} style={props.style}>
                <BaseButton
                    class={props.class}
                    disabled={blocked()}
                    accessibilityLabel={props.accessibilityLabel}
                    focusVisibleStyle={focusVisibleStyle()}
                    {...pressBind.events}
                    onPress={() => {
                        if (!blocked()) props.onPress?.();
                    }}
                    style={{ borderRadius: radiusPx(), flexGrow: 1, alignSelf: "stretch" }}
                >
                    <View style={[{ flexGrow: 1, alignSelf: "stretch" }, force.tiltStyle()]}>
                        <View style={[{ flexGrow: 1, alignSelf: "stretch" }, force.scaleStyle()]}>
                            <If
                                when={variant() === "glass"}
                                else={
                                    <View testID={props.testID} style={surfaceStyle()}>
                                        <ForceDensityMark
                                            style={force.markStyle()}
                                            borderRadius={radiusPx()}
                                        />
                                        {props.children}
                                    </View>
                                }
                            >
                                <GlassSurface
                                    testID={props.testID}
                                    variant="glass"
                                    elevation={glassElevation()}
                                    radius={radiusPx()}
                                    transmit={false}
                                    style={glassOverrideStyle()}
                                >
                                    <ForceDensityMark
                                        style={force.markStyle()}
                                        borderRadius={radiusPx()}
                                    />
                                    {props.children}
                                </GlassSurface>
                            </If>
                        </View>
                    </View>
                </BaseButton>
            </View>
        </If>
    );
}
