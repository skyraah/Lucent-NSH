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
    icon?: LucideIconNode;
    /** 设为 `"danger"` 时将标题前导图标染成危险色。 */
    tone?: DialogTone;
    footer?: JSX.Element;
    children?: JSX.Element;
    /** 预设最大宽度（`sm` 360 / `md` 440 / `lg` 560）或自定义数值（pt），默认 `"md"`。 */
    size?: DialogSize | number;
    /** 是否允许 Escape / 返回键关闭，默认 `true`。 */
    closeOnEscape?: boolean;
    /** 是否允许点击遮罩关闭，默认 `true`。 */
    closeOnBackdropPress?: boolean;
    /** 触控平台上是否允许下滑关闭。 */
    closeOnSwipe?: boolean;
    /** 打开时是否将焦点移到对话框内第一个控件，默认 `true`。 */
    autoFocus?: boolean;
    /** 是否在标题栏右上角显示关闭按钮，默认 `false`。 */
    showCloseButton?: boolean;
    role?: "dialog" | "alertdialog";
    accessibilityLabel?: string;
    accessibilityDescription?: string;
    class?: string;
    style?: StyleProp<ViewStyle>;
    backdropClass?: string;
    backdropStyle?: StyleProp<ViewStyle>;
    testID?: string;
    backdropTestID?: string;
}

export function Dialog(props: DialogProps): JSX.Element {
    const lucent = useLucent();
    const [own, rest] = split(props, [
        "open",
        "onOpenChange",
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
        "backdropStyle",
        "testID",
    ]);

    // 新挂载的弹窗禁止用 CSS transition + requestAnimationFrame 驱动入场：Windows Direct2D
    // 在首帧切换 transitionProperty 会跳过动画导致内容闪现。这里改用单个原生 UI 线程动画值
    // 同步插值 opacity、translateY 与 scale，确保打开和关闭首帧都能平滑过渡。
    const progress = createAnimatedValue(0);
    const animTranslateY = progress.interpolate({ inputRange: [0, 1], outputRange: [8, 0] });
    const animScale = progress.interpolate({ inputRange: [0, 1], outputRange: [0.96, 1] });

    // 用 prevOpen 守卫开关边沿，防止主题切换或文案更新引发 effect 重跑时重复播放入退场动画。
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

    // 外层弹窗容器铺满视口并留 24px 安全边距；必须设 pointerEvents: "box-none"，
    // 否则卡片外的透明留白会截获点击事件，导致点击空白区无法穿透到 scrim 遮罩触发关闭。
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

    function closeFromButton(): void {
        own.onCancel?.();
        own.onOpenChange?.({ open: false, reason: "cancel" });
    }

    return (
        <BaseDialog
            {...rest}
            open={own.open}
            animation="fade"
            accessibilityLabel={resolvedAccessibilityLabel()}
            accessibilityDescription={resolvedAccessibilityDescription()}
            testID={own.testID}
            backdropStyle={[backdropStyle(), own.backdropStyle]}
            style={outerPopupStyle()}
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
