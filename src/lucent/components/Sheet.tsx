import {
    computed,
    shadersAvailable,
    signal,
    split,
    View,
    type JSX,
    type StyleProp,
    type ViewStyle,
} from "nsh";
import { Sheet as BaseSheet, type OpenChangeReason, type SheetDetent } from "nsh/base";
import {
    GlassDitherBackdrop,
    GlassDitherRim,
    GlassTransmitLayer,
    resolveGlassSurfaceStyle,
} from "../force";
import { ModalHeader } from "../internal/ModalHeader";
import { useLucent } from "../theme";

export type SheetSide = "right" | "left" | "bottom" | "top";

export interface SheetProps {
    open?: boolean | null;
    defaultOpen?: boolean;
    /** 抽屉滑入的屏幕边缘，默认 `"right"`。 */
    side?: SheetSide;
    /** 左右抽屉的宽度（默认 `240`）或上下抽屉的高度。 */
    size?: number;
    title?: string | JSX.Element;
    description?: string | JSX.Element;
    footer?: JSX.Element;
    /** 是否在标题栏显示关闭按钮，默认 `false`。 */
    showCloseButton?: boolean;
    /** 是否显示顶部拖拽握把；底部抽屉默认 `true`，其余方向默认 `false`。 */
    grabber?: boolean;
    grabberAccessibilityLabel?: string | null;
    closeOnEscape?: boolean;
    closeOnBackdropPress?: boolean;
    /** 是否允许滑动关闭；底部抽屉默认 `true`，其余方向默认 `false`。 */
    closeOnSwipe?: boolean;
    /** 打开时是否将焦点移到抽屉内第一个控件，默认 `true`。 */
    autoFocus?: boolean;
    detents?: SheetDetent[];
    detent?: SheetDetent | null;
    defaultDetent?: SheetDetent | null;
    onDetentChange?: (event: { detent: SheetDetent }) => void;
    onOpenChange?: (event: { open: boolean; reason: OpenChangeReason }) => void;
    onOpen?: () => void;
    onClose?: () => void;
    onCancel?: () => void;
    accessibilityLabel?: string | null;
    class?: string;
    style?: StyleProp<ViewStyle>;
    backdropClass?: string | null;
    backdropStyle?: StyleProp<ViewStyle>;
    testID?: string;
    children?: JSX.Element;
}

export function Sheet(props: SheetProps): JSX.Element {
    const lucent = useLucent();
    const [own, rest] = split(props, [
        "side",
        "size",
        "title",
        "description",
        "footer",
        "showCloseButton",
        "grabber",
        "closeOnSwipe",
        "accessibilityLabel",
        "onOpenChange",
        "onCancel",
        "class",
        "style",
        "backdropStyle",
        "testID",
        "children",
    ]);

    const hovering = signal(false);
    const pointer = signal({ x: 0, y: 0 });
    const tintShaderFailed = signal(false);

    const side = computed<SheetSide>(() => own.side ?? "right");
    const isHorizontal = computed<boolean>(() => side() === "left" || side() === "right");
    const showGrabber = computed<boolean>(() =>
        own.grabber !== undefined ? own.grabber : side() === "bottom",
    );
    // 只有不带顶部 grabber 的抽屉，内容区才会完整覆盖外壳，适合叠加 WGSL 物理像素 IGN 抖动底色膜与边缘高光环；
    // 带 grabber 时抖动底色膜无法包住外部 grabber 节点，会露出顶边色差断层，因此回退到常规玻璃着色。
    const useDitherTint = computed<boolean>(
        () =>
            !showGrabber() &&
            !lucent.theme().reducedTransparency &&
            shadersAvailable() &&
            !tintShaderFailed(),
    );

    const resolvedAccessibilityLabel = computed<string | null | undefined>(() => {
        if (own.accessibilityLabel !== undefined) return own.accessibilityLabel;
        return typeof own.title === "string" ? own.title : undefined;
    });

    // 只圆化朝向视口内侧的两个角，贴边侧保持直角避免边缘与屏幕边界之间出现漏缝。
    const sheetCornerRadii = computed<ViewStyle>(() => {
        const s = side();
        const r = lucent.theme().radii.xl;
        return s === "right"
            ? {
                  borderTopLeftRadius: r,
                  borderBottomLeftRadius: r,
                  borderTopRightRadius: 0,
                  borderBottomRightRadius: 0,
              }
            : s === "left"
              ? {
                    borderTopRightRadius: r,
                    borderBottomRightRadius: r,
                    borderTopLeftRadius: 0,
                    borderBottomLeftRadius: 0,
                }
              : s === "bottom"
                ? {
                      borderTopLeftRadius: r,
                      borderTopRightRadius: r,
                      borderBottomLeftRadius: 0,
                      borderBottomRightRadius: 0,
                  }
                : {
                      borderBottomLeftRadius: r,
                      borderBottomRightRadius: r,
                      borderTopLeftRadius: 0,
                      borderTopRightRadius: 0,
                  };
    });

    const resolvedGlass = computed(() =>
        resolveGlassSurfaceStyle(lucent.theme(), {
            variant: "glass-strong",
            elevation: "lg",
            dithered: useDitherTint(),
        }),
    );

    // 玻璃材质必须直接挂在 BaseSheet 的 popupStyle 外壳上，不能放到内容子节点里：
    // BaseSheet 会把 grabber 渲染在内容区上方，若材质下沉到内容区，grabber 会悬空透出背后的遮罩。
    const popupGlassStyle = computed<ViewStyle>(() => {
        const s = side();
        const dither = useDitherTint();
        const g = resolvedGlass();
        const sizing: ViewStyle =
            s === "left" || s === "right"
                ? {
                      width: own.size ?? 240,
                      maxWidth: "100%",
                      height: "100%",
                  }
                : {
                      width: "100%",
                      ...(own.size !== undefined ? { height: own.size } : {}),
                  };

        return {
            position: "relative",
            ...sizing,
            ...sheetCornerRadii(),
            ...(g.backgroundColor ? { backgroundColor: g.backgroundColor } : {}),
            borderWidth: 1,
            borderStyle: "solid",
            borderColor: dither ? "transparent" : g.borderColor,
            ...(g.boxShadow ? { boxShadow: g.boxShadow } : {}),
            ...(g.backdropFilter ? { backdropFilter: g.backdropFilter } : {}),
        };
    });

    const contentBodyStyle = computed<ViewStyle>(() => {
        const t = lucent.theme();
        return {
            position: "relative",
            width: "100%",
            flex: isHorizontal() || own.size !== undefined ? 1 : undefined,
            paddingTop: showGrabber() ? t.spacing[3] : t.spacing[6],
            paddingRight: t.spacing[6],
            paddingBottom: t.spacing[6],
            paddingLeft: t.spacing[6],
            gap: t.spacing[4],
            justifyContent: "space-between",
        };
    });

    const backdropStyle = computed<ViewStyle>(() => ({
        backgroundColor: lucent.theme().colors.scrim,
    }));

    function closeFromButton(): void {
        own.onCancel?.();
        own.onOpenChange?.({ open: false, reason: "cancel" });
    }

    const isTransmitEnabled = computed<boolean>(
        () => lucent.theme().mode === "dark" && !lucent.theme().reducedTransparency,
    );

    return (
        <BaseSheet
            {...rest}
            side={side()}
            closeOnSwipe={own.closeOnSwipe ?? side() === "bottom"}
            grabber={showGrabber()}
            grabberStyle={
                showGrabber()
                    ? {
                          alignItems: "center",
                          justifyContent: "center",
                          paddingTop: 8,
                          paddingBottom: 4,
                      }
                    : undefined
            }
            grabberContent={
                showGrabber() ? (
                    <View
                        style={{
                            width: 36,
                            height: 4,
                            borderRadius: 2,
                            backgroundColor: lucent.theme().colors.inkDisabled,
                        }}
                    />
                ) : undefined
            }
            accessibilityLabel={resolvedAccessibilityLabel()}
            backdropStyle={[backdropStyle(), own.backdropStyle]}
            popupClass={own.class}
            popupStyle={[popupGlassStyle(), own.style]}
            testID={own.testID}
            onCancel={own.onCancel}
            onOpenChange={own.onOpenChange}
        >
            <View
                style={contentBodyStyle()}
                onMouseEnter={(e) => {
                    if (isTransmitEnabled()) {
                        pointer.set({ x: e.position.x, y: e.position.y });
                        hovering.set(true);
                    }
                }}
                onMouseMove={(e) => {
                    if (isTransmitEnabled()) {
                        pointer.set({ x: e.position.x, y: e.position.y });
                        if (!hovering()) hovering.set(true);
                    }
                }}
                onMouseLeave={() => {
                    if (hovering()) hovering.set(false);
                }}
            >
                <If when={useDitherTint()}>
                    <GlassDitherBackdrop
                        tintColor={resolvedGlass().tintColor}
                        borderRadius={lucent.theme().radii.xl}
                        clipStyle={sheetCornerRadii()}
                        onError={() => tintShaderFailed.set(true)}
                        testID={own.testID}
                    />
                </If>
                <GlassTransmitLayer
                    hovering={hovering()}
                    pointer={pointer()}
                    borderRadius={lucent.theme().radii.xl}
                    clipStyle={sheetCornerRadii()}
                    testID={own.testID}
                />
                <If when={useDitherTint()}>
                    <GlassDitherRim
                        borderRadius={lucent.theme().radii.xl}
                        clipStyle={sheetCornerRadii()}
                    />
                </If>

                <View style={{ flex: isHorizontal() ? 1 : undefined, gap: 16 }}>
                    <ModalHeader
                        title={own.title}
                        description={own.description}
                        showCloseButton={own.showCloseButton}
                        closeLabel="Close sheet"
                        closeTestID={own.testID ? `${own.testID}-close` : undefined}
                        onClose={closeFromButton}
                    />

                    <If when={Boolean(own.children)}>
                        <View style={{ flex: isHorizontal() ? 1 : undefined, gap: 12 }}>
                            {own.children}
                        </View>
                    </If>
                </View>

                <If when={Boolean(own.footer)}>
                    <View
                        style={{
                            flexDirection: "row",
                            alignItems: "center",
                            justifyContent: "flex-end",
                            gap: 8,
                            paddingTop: 12,
                            borderTopWidth: 1,
                            borderTopColor: lucent.theme().colors.line,
                        }}
                    >
                        {own.footer}
                    </View>
                </If>
            </View>
        </BaseSheet>
    );
}
