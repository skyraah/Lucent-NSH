import { cleanup, computed, View, type JSX, type StyleProp, type ViewStyle } from "nsh";
import { GlassSurface } from "../../force";
import { LUCENT_MOTION, useLucent } from "../../theme";
import { MenuHighlightContext } from "./menuContext";
import type { MenuHighlightController } from "./MenuHighlightController";

export interface MenuSurfaceProps {
    class?: string;
    style?: StyleProp<ViewStyle>;
    highlight: MenuHighlightController;
    highlightTestID?: string;
    children?: JSX.Element;
}

export function MenuSurface(props: MenuSurfaceProps): JSX.Element {
    const lucent = useLucent();
    cleanup(() => props.highlight.dispose());

    // 高亮条位置由两段状态协同：
    // 1. 离开菜单时 activeRect 变空，继续沿用 lastRect 的坐标原地淡出，避免退场瞬间跳回顶部。
    // 2. 首次从外部移入菜单时 wasVisible 为 false，剔除 transform 过渡让高亮条直接就位后淡入；
    //    在菜单项之间滑动切换时才开启 transform 过渡。
    const highlightStyle = computed<ViewStyle>(() => {
        const t = lucent.theme();
        const activeRect = props.highlight.rect;
        const r = activeRect ?? props.highlight.lastRect;
        const visible = activeRect !== null;
        const isPressed = visible && props.highlight.pressed;

        if (!r) {
            return {
                position: "absolute",
                top: 0,
                left: 0,
                right: 0,
                height: 32,
                borderRadius: t.radii.md,
                opacity: 0,
                pointerEvents: "none",
            };
        }

        const slideTransform = visible && props.highlight.wasVisible && !t.reducedMotion;
        return {
            position: "absolute",
            top: 0,
            left: r.x,
            width: r.width,
            height: r.height,
            borderRadius: t.radii.md,
            backgroundColor: isPressed ? t.colors.fillPressed : t.colors.fillHover,
            opacity: visible ? 1 : 0,
            transform: [{ translateY: r.y }],
            pointerEvents: "none",
            transitionProperty: slideTransform
                ? "transform, opacity, background-color"
                : "opacity, background-color",
            transitionDuration: isPressed
                ? LUCENT_MOTION.durationInstant
                : LUCENT_MOTION.durationFast,
            transitionTimingFunction: LUCENT_MOTION.easeStandard,
        };
    });

    return (
        <GlassSurface
            variant="glass-strong"
            elevation="md"
            radius="lg"
            transmit
            role="menu"
            class={props.class}
            style={[{ padding: 4, minWidth: 180 }, props.style]}
            onMouseEnter={(e) => props.highlight.recordPointer(e.pagePosition)}
            onMouseMove={(e) => props.highlight.recordPointer(e.pagePosition)}
            onMouseLeave={() => props.highlight.handleSurfaceLeave()}
        >
            <MenuHighlightContext.Provider value={props.highlight}>
                <View style={{ position: "relative" }}>
                    <View testID={props.highlightTestID} style={highlightStyle()} />
                    <View style={{ position: "relative" }}>{props.children}</View>
                </View>
            </MenuHighlightContext.Provider>
        </GlassSurface>
    );
}
