/** 居中模态对话框：基于 nsh/base Dialog 实现焦点陷阱与关闭交互，表面采用 glass-strong 材质。 */

import {
    computed,
    createAnimatedValue,
    effect,
    split,
    View,
    type Easing,
    type JSX,
    type StyleProp,
    type ViewStyle,
} from "nsh";
import { Dialog as BaseDialog, type DialogChangeReason } from "nsh/base";
import { GlassSurface } from "../force";
import { type LucideIconNode } from "../icons";
import { ModalHeader } from "../internal/ModalHeader";
import { LUCENT_MOTION, useLucent } from "../theme";
import { ScrollArea } from "./Scrollbar";

export type DialogSize = "sm" | "md" | "lg";
export type DialogTone = "neutral" | "danger";

const EASE_OUT: Easing = [...LUCENT_MOTION.bezierOut];
const EASE_IN: Easing = [...LUCENT_MOTION.bezierIn];
const EASE_STANDARD: Easing = [...LUCENT_MOTION.bezierStandard];

const DIALOG_WIDTH_BY_SIZE: Record<DialogSize, number> = {
    sm: 360,
    md: 440,
    lg: 560,
};

export interface DialogProps {
    open?: boolean;
    onOpenChange?: (event: { open: boolean; reason: DialogChangeReason }) => void;
    onOpen?: () => void;
    onClose?: () => void;
    /** 用户尝试关闭对话框时触发，不受 `closeOn*` 开关限制。 */
    onCancel?: () => void;
    title?: string | JSX.Element;
    description?: string | JSX.Element;
    /** 标题左侧可选图标（20px）。 */
    icon?: LucideIconNode;
    /** 语义色调，`"danger"` 将前导图标染成 `danger`。 */
    tone?: DialogTone;
    footer?: JSX.Element;
    children?: JSX.Element;
    /** 预设最大宽度（`"sm"` 360 / `"md"` 440 / `"lg"` 560）或自定义数值（pt），默认 `"md"`。 */
    size?: DialogSize | number;
    /** 是否允许 Escape / 返回键关闭，默认 `true`。 */
    closeOnEscape?: boolean;
    /** 是否允许点击 scrim 遮罩关闭，默认 `true`。 */
    closeOnBackdropPress?: boolean;
    /** 触控平台上是否允许下滑关闭。 */
    closeOnSwipe?: boolean;
    /** 打开时是否将焦点移到对话框内第一个控件，默认 `true`。 */
    autoFocus?: boolean;
    /** 是否在标题栏右上角显示关闭图标按钮，默认 `false`。 */
    showCloseButton?: boolean;
    role?: "dialog" | "alertdialog";
    accessibilityLabel?: string;
    accessibilityDescription?: string;
    class?: string;
    style?: StyleProp<ViewStyle>;
    /** 附加到纯压暗 scrim 遮罩（无模糊）的 Tailwind 类名。 */
    backdropClass?: string;
    /** 附加到 scrim 遮罩的内联样式覆盖。 */
    backdropStyle?: StyleProp<ViewStyle>;
    testID?: string;
    backdropTestID?: string;
}

/**
 * 居中模态对话框，提供焦点陷阱、遮罩压暗与平滑缩放动效。
 *
 * 基于 `nsh/base` `Dialog` 与 Lucent `glass-strong` 表面渲染。
 */
export function Dialog(props: DialogProps): JSX.Element {
    const lucent = useLucent();
    const [own, rest] = split(props, [
        "open",
        "onOpenChange",
        "onOpen",
        "onClose",
        "onCancel",
        "title",
        "description",
        "icon",
        "tone",
        "footer",
        "children",
        "size",
        "showCloseButton",
        "accessibilityLabel",
        "accessibilityDescription",
        "class",
        "style",
        "backdropClass",
        "backdropStyle",
        "testID",
        "backdropTestID",
    ]);

    // 单一原生 UI 线程进度值（0 隐藏偏移态 → 1 居中展开态），使弹窗首帧即可平滑入场与离场。
    const progress = createAnimatedValue(0);
    const animTranslateY = progress.interpolate({ inputRange: [0, 1], outputRange: [8, 0] });
    const animScale = progress.interpolate({ inputRange: [0, 1], outputRange: [0.96, 1] });

    let prevOpen = false;

    effect(() => {
        const isOpen = own.open !== false;
        if (isOpen === prevOpen) return;
        prevOpen = isOpen;
        const reduced = lucent.theme().reducedMotion;
        if (isOpen) {
            progress.set(0);
            void progress.timing(1, {
                duration: LUCENT_MOTION.durationSlow,
                easing: reduced ? EASE_STANDARD : EASE_OUT,
            });
            return;
        }
        void progress.timing(0, {
            duration: Math.round(LUCENT_MOTION.durationSlow * 0.7),
            easing: reduced ? EASE_STANDARD : EASE_IN,
        });
    });

    const maxWidth = computed<number>(() => {
        const s = own.size ?? "md";
        return typeof s === "number" ? s : DIALOG_WIDTH_BY_SIZE[s];
    });

    const resolvedAccessibilityLabel = computed<string | undefined>(() => {
        if (own.accessibilityLabel) return own.accessibilityLabel;
        return typeof own.title === "string" ? own.title : undefined;
    });

    const resolvedAccessibilityDescription = computed<string | undefined>(() => {
        if (own.accessibilityDescription) return own.accessibilityDescription;
        return typeof own.description === "string" ? own.description : undefined;
    });

    const backdropStyle = computed<ViewStyle>(() => ({
        backgroundColor: lucent.theme().colors.scrim,
    }));

    // 外层容器铺满宿主层并设 box-none：居中并四边留 24px 视口安全边距，同时卡片外点击穿透到遮罩。
    const outerPopupStyle = computed<ViewStyle>(() => ({
        width: "100%",
        height: "100%",
        alignItems: "center",
        justifyContent: "center",
        padding: lucent.theme().spacing[6],
        backgroundColor: "transparent",
        borderWidth: 0,
        pointerEvents: "box-none",
    }));

    const surfaceMotionStyle = computed<ViewStyle>(() => {
        const t = lucent.theme();
        if (t.reducedMotion) {
            return {
                width: "100%",
                maxWidth: maxWidth(),
                maxHeight: "100%",
                padding: t.spacing[6],
                gap: t.spacing[4],
                opacity: progress,
            };
        }

        return {
            width: "100%",
            maxWidth: maxWidth(),
            maxHeight: "100%",
            padding: t.spacing[6],
            gap: t.spacing[4],
            opacity: progress,
            transformOrigin: "50% 50%",
            transform: [{ translateY: animTranslateY }, { scale: animScale }],
        };
    });

    const closeFromButton = () => {
        own.onCancel?.();
        own.onOpenChange?.({ open: false, reason: "cancel" });
    };

    return (
        <BaseDialog
            {...rest}
            open={own.open}
            animation="fade"
            accessibilityLabel={resolvedAccessibilityLabel()}
            accessibilityDescription={resolvedAccessibilityDescription()}
            testID={own.testID}
            backdropTestID={own.backdropTestID}
            backdropClass={own.backdropClass}
            backdropStyle={[backdropStyle(), own.backdropStyle]}
            style={outerPopupStyle()}
            onOpen={own.onOpen}
            onClose={own.onClose}
            onCancel={own.onCancel}
            onOpenChange={own.onOpenChange}
        >
            <GlassSurface
                variant="glass-strong"
                elevation="lg"
                radius="xl"
                transmit
                class={own.class}
                style={[surfaceMotionStyle(), own.style]}
            >
                <ModalHeader
                    title={own.title}
                    description={own.description}
                    icon={own.icon}
                    iconColor={
                        own.tone === "danger"
                            ? lucent.theme().colors.danger
                            : lucent.theme().colors.inkSecondary
                    }
                    showCloseButton={own.showCloseButton}
                    closeLabel="Close dialog"
                    closeTestID={own.testID ? `${own.testID}-close` : undefined}
                    onClose={closeFromButton}
                />

                <If when={Boolean(own.children)}>
                    <ScrollArea style={{ flexShrink: 1 }} contentStyle={{ gap: 12 }}>
                        {own.children}
                    </ScrollArea>
                </If>

                <If when={Boolean(own.footer)}>
                    <View
                        style={{
                            flexDirection: "row",
                            alignItems: "center",
                            justifyContent: "flex-end",
                            gap: 8,
                        }}
                    >
                        {own.footer}
                    </View>
                </If>
            </GlassSurface>
        </BaseDialog>
    );
}
