// 按钮组与拆分按钮组件，基于 `nsh/base` `Toolbar` 复用焦点与方向键导航，并共用同心外框与统一阴影收紧。

import { Toolbar as BaseToolbar } from "nsh/base";
import { ChevronDown } from "lucide";
import {
    computed,
    signal,
    View,
    type JSX,
    type KeyEvent,
    type StyleProp,
    type ViewStyle,
} from "nsh";
import { pressTransition, springTransition } from "../force";
import { type LucideIconNode } from "../icons";
import { DISABLED_OPACITY, useLucent, withHexAlpha } from "../theme";
import { BUTTON_METRICS, ButtonBase, type ButtonSize, type SegmentPosition } from "./Button";
import { Menu, MenuItem, MenuSeparator } from "./Menu";

/** 按钮组仅支持实底变体：`ghost` 无法拼成整块，`glass` 在接缝处会露出模糊边界。 */
export type GroupVariant = "primary" | "secondary" | "danger";

const SOLID_DIVIDER_OPACITY = 0.35;

export interface ButtonGroupItem {
    label?: string;
    icon?: LucideIconNode;
    accessibilityLabel?: string;
    disabled?: boolean;
    /** 显示转圈、保持外观与焦点并忽略点击。 */
    loading?: boolean;
    onPress?: () => void;
    testID?: string;
}

export interface ButtonGroupProps {
    items: ButtonGroupItem[];
    variant?: GroupVariant;
    size?: ButtonSize;
    /** 禁用整组，外框与分隔线同步淡化至 45% 不透明。 */
    disabled?: boolean;
    accessibilityLabel?: string;
    class?: string;
    style?: StyleProp<ViewStyle>;
    testID?: string;
}

/**
 * 计算按钮在分组中的段落位置，用于决定哪些角保留圆角。
 *
 * @param index - 当前项从 0 开始的索引
 * @param count - 分组内总项数
 */
function groupPosition(index: number, count: number): SegmentPosition | undefined {
    if (count <= 1) return undefined;
    if (index === 0) return "first";
    return index === count - 1 ? "last" : "middle";
}

/** 按钮组与拆分按钮共用的同心外框容器，承载方向键导航、整体阴影收紧与 `secondary` 外边框。 */
function SegmentFrame(props: {
    variant: GroupVariant | undefined;
    size: ButtonSize | undefined;
    disabled: boolean | undefined;
    accessibilityLabel?: string;
    pressed: () => boolean;
    class?: string;
    style?: StyleProp<ViewStyle>;
    testID?: string;
    onLayout?: (e: { bounds: { size: { width: number } } }) => void;
    onKeyDown?: (e: KeyEvent) => void;
    children?: JSX.Element;
}): JSX.Element {
    const lucent = useLucent();
    const radius = () => BUTTON_METRICS[props.size ?? "md"].radius;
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
    // `secondary` 组的 1px `line-strong` 外框统一画在整组最外层。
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
        <BaseToolbar
            axis="horizontal"
            disabled={props.disabled}
            accessibilityLabel={props.accessibilityLabel}
            testID={props.testID}
            class={props.class}
            style={[frameStyle(), props.style]}
            onLayout={props.onLayout}
        >
            {props.children}
            <If when={(props.variant ?? "secondary") === "secondary"}>
                <View style={outlineStyle()} />
            </If>
        </BaseToolbar>
    );
    return props.onKeyDown ? <View onKeyDown={props.onKeyDown}>{toolbar}</View> : toolbar;
}

/** 渲染按钮组相邻段落之间的 1px 分隔线。 */
function Divider(props: { variant: GroupVariant | undefined }): JSX.Element {
    const lucent = useLucent();
    const variant = () => props.variant ?? "secondary";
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
    // `secondary` 外框本身带半透明 1px 边线，分隔线上下各缩 1px 避免交点双倍叠加。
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

/** 统计当前处于按下状态的段落数，供分组外框统一收紧阴影。 */
function createPressTracker() {
    const count = signal(0);
    return {
        pressed: () => count() > 0,
        segment() {
            let last = false;
            return (pressed: boolean) => {
                if (pressed === last) return;
                last = pressed;
                count.update((n) => n + (pressed ? 1 : -1));
            };
        },
    };
}

/** 实底分段按钮组，共享同心外框、统一阴影收紧与左右方向键焦点导航。 */
export function ButtonGroup(props: ButtonGroupProps): JSX.Element {
    const tracker = createPressTracker();
    const allDisabled = computed(
        () =>
            Boolean(props.disabled) ||
            (props.items.length > 0 && props.items.every((item) => Boolean(item.disabled))),
    );
    return (
        <SegmentFrame
            variant={props.variant}
            size={props.size}
            disabled={allDisabled()}
            accessibilityLabel={props.accessibilityLabel}
            pressed={tracker.pressed}
            class={props.class}
            style={props.style}
            testID={props.testID}
        >
            <Each of={props.items}>
                {(item, index) => {
                    const onPressedChange = tracker.segment();
                    return (
                        <>
                            <If when={index() > 0}>
                                <Divider variant={props.variant} />
                            </If>
                            <ButtonBase
                                variant={props.variant ?? "secondary"}
                                size={props.size}
                                segment={groupPosition(index(), props.items.length)}
                                disabled={allDisabled() || item().disabled}
                                loading={item().loading}
                                icon={item().icon}
                                accessibilityLabel={item().accessibilityLabel}
                                testID={item().testID}
                                onPress={item().onPress}
                                onPressedChange={onPressedChange}
                                style={allDisabled() ? { opacity: 1 } : undefined}
                            >
                                {item().label}
                            </ButtonBase>
                        </>
                    );
                }}
            </Each>
        </SegmentFrame>
    );
}

export interface SplitButtonItem {
    id: string;
    label: string;
    icon?: LucideIconNode;
    shortcut?: string;
    disabled?: boolean;
    /** 显示勾选图标，表示当前生效项。 */
    checked?: boolean;
    destructive?: boolean;
    testID?: string;
    /** 在此项上方插入一条分组分隔线。 */
    separatorBefore?: boolean;
}

export interface SplitButtonProps {
    children?: JSX.Element;
    icon?: LucideIconNode;
    onPress?: () => void;
    /** 箭头按钮的无障碍名称，说明菜单内容，如“更多启动方式”。 */
    menuLabel: string;
    items: SplitButtonItem[];
    onSelect?: (id: string) => void;
    variant?: GroupVariant;
    size?: ButtonSize;
    disabled?: boolean;
    /** 仅禁用箭头按钮，主动作仍可点击。 */
    menuDisabled?: boolean;
    /** 主按钮显示转圈；两侧都不响应点击，但保持正常外观与焦点。 */
    loading?: boolean;
    class?: string;
    style?: StyleProp<ViewStyle>;
    testID?: string;
}

/** 拆分按钮组件，左侧执行主动作、右侧下拉箭头弹出配套毛玻璃菜单。 */
export function SplitButton(props: SplitButtonProps): JSX.Element {
    const tracker = createPressTracker();
    const open = signal(false);
    const width = signal(0);
    let arrowFocused = false;

    const menuBlocked = () => Boolean(props.disabled) || Boolean(props.menuDisabled);

    return (
        <SegmentFrame
            variant={props.variant}
            size={props.size}
            disabled={props.disabled}
            pressed={tracker.pressed}
            class={props.class}
            style={props.style}
            testID={props.testID}
            onLayout={(e) => width.set(e.bounds.size.width)}
            onKeyDown={(e) => {
                if (e.key === "ArrowDown" && arrowFocused && !menuBlocked() && !props.loading)
                    open.set(true);
            }}
        >
            <ButtonBase
                variant={props.variant ?? "secondary"}
                size={props.size}
                segment="first"
                disabled={props.disabled}
                inert={props.loading}
                loading={props.loading}
                icon={props.icon}
                onPress={() => {
                    if (open()) open.set(false);
                    props.onPress?.();
                }}
                onPressedChange={tracker.segment()}
                style={props.disabled ? { opacity: 1 } : undefined}
            >
                {props.children}
            </ButtonBase>
            <Divider variant={props.variant} />
            <Menu
                open={open()}
                placement="bottom"
                align="end"
                offset={4}
                style={{ minWidth: width() }}
                onOpenChange={(e) => {
                    if (e.open && (menuBlocked() || props.loading)) return;
                    open.set(e.open);
                }}
                trigger={
                    <ButtonBase
                        testID={props.testID ? `${props.testID}-arrow` : undefined}
                        shape="icon"
                        variant={props.variant ?? "secondary"}
                        size={props.size}
                        segment="last"
                        disabled={menuBlocked()}
                        inert={props.loading}
                        icon={ChevronDown}
                        accessibilityLabel={props.menuLabel}
                        hasPopup
                        expanded={open()}
                        onPressedChange={tracker.segment()}
                        onFocusIn={() => {
                            arrowFocused = true;
                        }}
                        onFocusOut={() => {
                            arrowFocused = false;
                        }}
                        style={props.disabled ? { opacity: 1 } : undefined}
                    />
                }
            >
                <Each of={props.items}>
                    {(item) => (
                        <>
                            <If when={item().separatorBefore}>
                                <MenuSeparator />
                            </If>
                            <MenuItem
                                testID={item().testID}
                                icon={item().icon}
                                shortcut={item().shortcut}
                                checked={item().checked}
                                destructive={item().destructive}
                                disabled={item().disabled}
                                onSelect={() => props.onSelect?.(item().id)}
                            >
                                {item().label}
                            </MenuItem>
                        </>
                    )}
                </Each>
            </Menu>
        </SegmentFrame>
    );
}
