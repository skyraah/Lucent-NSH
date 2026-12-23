import { computed, effect, type ViewRef, type ViewStyle } from "nsh";
import { useControllable } from "../../internal/useControllable";
import { LUCENT_MOTION, useLucent } from "../../theme";
import { type SidebarItem, type SidebarProps } from "./sidebarTypes";

export class SidebarController<T extends string = string> {
    private static readonly DEFAULT_EXPANDED_WIDTH = 240;
    private static readonly DEFAULT_COLLAPSED_WIDTH = 48;

    readonly lucent = useLucent();

    private readonly props: SidebarProps<T>;
    private readonly valueState;
    private readonly collapsedState;

    private readonly expandedWidthMemo;
    private readonly railStyleMemo;
    private readonly labelFadeStyleMemo;

    private railRef: ViewRef | undefined;
    private railInitialized = false;

    constructor(props: SidebarProps<T>) {
        this.props = props;
        this.valueState = useControllable<T | null>({
            value: () => this.props.value,
            defaultValue: this.props.defaultValue ?? null,
        });
        this.collapsedState = useControllable<boolean>({
            value: () =>
                this.props.collapsed === undefined ? undefined : Boolean(this.props.collapsed),
            defaultValue: Boolean(this.props.defaultCollapsed),
        });

        this.expandedWidthMemo = computed(
            () => this.props.expandedWidth ?? SidebarController.DEFAULT_EXPANDED_WIDTH,
        );

        // 折叠/展开用 `animateLayout` 驱动外层宽度过渡，而不是 CSS `transitionProperty: "width"`：
        // 收起时用 durationBase + bezierIn 干脆收拢，展开时用 durationSlow + bezierOut 留出文字淡入缓冲；
        // 首次挂载跳过以免侧栏从初始默认宽度闪动。
        effect(() => {
            const collapsed = this.isCollapsed;
            const t = this.lucent.theme();
            if (!this.railInitialized) {
                this.railInitialized = true;
                return;
            }
            if (!t.reducedMotion) {
                this.railRef?.animateLayout({
                    type: "bezier",
                    duration: collapsed ? LUCENT_MOTION.durationBase : LUCENT_MOTION.durationSlow,
                    bezier: collapsed ? [...LUCENT_MOTION.bezierIn] : [...LUCENT_MOTION.bezierOut],
                });
            }
        });

        this.railStyleMemo = computed<ViewStyle>(() => {
            const t = this.lucent.theme();
            const collapsed = this.isCollapsed;
            return {
                width: collapsed
                    ? (this.props.collapsedWidth ?? SidebarController.DEFAULT_COLLAPSED_WIDTH)
                    : this.expandedWidth,
                flexShrink: 0,
                backgroundColor: t.colors.canvas,
                overflow: "hidden",
            };
        });

        this.labelFadeStyleMemo = computed<ViewStyle>(() => {
            const t = this.lucent.theme();
            const collapsed = this.isCollapsed;
            return {
                opacity: collapsed ? 0 : 1,
                transitionProperty: "opacity",
                transitionDuration: t.reducedMotion ? 0 : LUCENT_MOTION.durationFast,
                transitionTimingFunction: LUCENT_MOTION.easeStandard,
                pointerEvents: collapsed ? "none" : "auto",
            };
        });
    }

    get activeValue(): T | null {
        return this.valueState.value();
    }

    get isCollapsed(): boolean {
        return this.collapsedState.value();
    }

    get expandedWidth(): number {
        return this.expandedWidthMemo();
    }

    get railStyle(): ViewStyle {
        return this.railStyleMemo();
    }

    get labelFadeStyle(): ViewStyle {
        return this.labelFadeStyleMemo();
    }

    setRailRef(ref: ViewRef | undefined): void {
        this.railRef = ref;
    }

    setCollapsed(next: boolean): void {
        this.collapsedState.setValue(next);
        this.props.onCollapsedChange?.(next);
    }

    selectItem(item: SidebarItem<T>): void {
        if (item.disabled) return;
        this.valueState.setValue(item.value);
        this.props.onChange?.(item.value);
    }
}
