import { Toolbar as BaseToolbar } from "nsh/base";
import {
    computed,
    split,
    View,
    type JSX,
    type KeyEvent,
    type StyleProp,
    type ViewStyle,
} from "nsh";
import { pressTransition, springTransition } from "../../force";
import { DISABLED_OPACITY, useLucent, withHexAlpha } from "../../theme";
import { BUTTON_METRICS, type ButtonSize } from "./buttonStyle";

/** 按钮组仅支持实底变体：`ghost` 无法拼成整块，`glass` 在接缝处会露出模糊边界。 */
export type GroupVariant = "primary" | "secondary" | "danger";

const SOLID_DIVIDER_OPACITY = 0.35;

export interface ButtonGroupCommonProps {
    variant?: GroupVariant;
    size?: ButtonSize;
    /** 禁用整组，外框与分隔线同步淡化至 45% 不透明。 */
    disabled?: boolean;
    class?: string;
    style?: StyleProp<ViewStyle>;
    testID?: string;
}

export interface SegmentFrameProps extends ButtonGroupCommonProps {
    accessibilityLabel?: string;
    pressed: () => boolean;
    onLayout?: (e: { bounds: { size: { width: number } } }) => void;
    onKeyDown?: (e: KeyEvent) => void;
    children?: JSX.Element;
}

export function SegmentFrame(props: SegmentFrameProps): JSX.Element {
    const lucent = useLucent();
    const [toolbarProps] = split(props, [
        "disabled",
        "accessibilityLabel",
        "testID",
        "class",
        "onLayout",
    ]);

    function radius(): number {
        return BUTTON_METRICS[props.size ?? "md"].radius;
    }

    const frameStyle = computed<ViewStyle>(() => {
        const t = lucent.theme();
        const isPressed = props.pressed();
        const shadowTransition = isPressed
            ? pressTransition("box-shadow", t.reducedMotion)
            : springTransition(t.mode, "box-shadow", t.reducedMotion);
        return {
            position: "relative",
            flexDirection: "row",
            flexShrink: 0,
            borderRadius: radius(),
            opacity: props.disabled ? DISABLED_OPACITY : 1,
            ...(isPressed ? {} : { boxShadow: t.elevation.shadowXs }),
            ...shadowTransition,
        };
    });

    // `secondary` 的 1px 外框不能分摊到每个按钮上（相邻接缝会叠成 2px 粗线），
    // 所以统一画在整组最外层并用 zIndex 压在所有段落之上。
    const outlineStyle = computed<ViewStyle>(() => ({
        position: "absolute",
        top: 0,
        right: 0,
        bottom: 0,
        left: 0,
        borderRadius: radius(),
        borderWidth: 1,
        borderColor: lucent.theme().colors.lineStrong,
        pointerEvents: "none",
        zIndex: 2,
    }));

    const toolbar = (
        <BaseToolbar axis="horizontal" {...toolbarProps} style={[frameStyle(), props.style]}>
            {props.children}
            <If when={(props.variant ?? "secondary") === "secondary"}>
                <View style={outlineStyle()} />
            </If>
        </BaseToolbar>
    );
    return props.onKeyDown ? <View onKeyDown={props.onKeyDown}>{toolbar}</View> : toolbar;
}

export function SegmentDivider(props: { variant: GroupVariant | undefined }): JSX.Element {
    const lucent = useLucent();

    function variant(): GroupVariant {
        return props.variant ?? "secondary";
    }

    const color = computed(() => {
        const c = lucent.theme().colors;
        switch (variant()) {
            case "primary":
                return withHexAlpha(c.onAccent, SOLID_DIVIDER_OPACITY);
            case "danger":
                return withHexAlpha(c.onDanger, SOLID_DIVIDER_OPACITY);
            default:
                return c.lineStrong;
        }
    });

    // `secondary` 外框本身带半透明 1px 边线，分隔线上下各缩 1px 避免和外框交点双倍叠加发深。
    return (
        <View
            style={{
                width: 1,
                alignSelf: "stretch",
                flexShrink: 0,
                backgroundColor: color(),
                ...(variant() === "secondary" ? { marginVertical: 1 } : {}),
            }}
        />
    );
}
