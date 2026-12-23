import {
    computed,
    effect,
    signal,
    type Bounds,
    type GestureResponderEvent,
    type PanEvent,
    type ViewRef,
    type ViewStyle,
} from "nsh";
import { pressTransition, springTransition, useDragStretch, useForcePress } from "../../force";
import { useControllable } from "../../internal/useControllable";
import { clamp, focusRingStyle, LUCENT_SPACING, useLucent } from "../../theme";
import {
    getSegmentedMetrics,
    type SegmentedControlProps,
    type SegmentedItem,
    type SegmentedMetrics,
    type SegmentRect,
} from "./segmentedTypes";

export class SegmentedControlController<T extends string = string> {
    private static readonly DRAG_THRESHOLD_PX = 4;
    private static readonly LAYOUT_EPSILON = 0.25;

    readonly hair = LUCENT_SPACING.hair;
    readonly lucent = useLucent();
    readonly thumbPress;

    private readonly props: SegmentedControlProps<T>;
    private readonly valueState;
    private readonly rectsSignal = signal<Record<string, SegmentRect>>({});
    private readonly draggingSignal = signal(false);
    private readonly dragLeftSignal = signal<number | null>(null);
    private readonly dragWidthSignal = signal<number | null>(null);
    private readonly pressedValueSignal = signal<T | null>(null);
    private readonly dragStretch = useDragStretch({ axis: "x" });

    private readonly metricsMemo;
    private readonly orderedRectsMemo;
    private readonly activeRectMemo;
    private readonly litValueMemo;
    private readonly thumbStyleMemo;

    private dragStartPageX = 0;
    private dragStartThumbLeft = 0;
    private suppressNextPress = false;
    private thumbRef: ViewRef | undefined;
    private thumbInitialized = false;

    constructor(props: SegmentedControlProps<T>) {
        this.props = props;
        this.valueState = useControllable<T>({
            value: () => this.props.value,
            defaultValue: (this.props.defaultValue ?? this.props.items[0]?.value ?? "") as T,
        });
        this.thumbPress = useForcePress({
            kind: "segment",
            markRadius: null,
            disabled: () => Boolean(this.props.disabled),
        });

        this.metricsMemo = computed(() => getSegmentedMetrics(this.props.size ?? "md"));

        this.orderedRectsMemo = computed(() => {
            const map = this.rectsSignal();
            return this.props.items
                .map((item) => ({ item, rect: map[item.value] }))
                .filter((entry): entry is { item: SegmentedItem<T>; rect: SegmentRect } =>
                    Boolean(entry.rect),
                );
        });

        this.activeRectMemo = computed<SegmentRect | null>(() => {
            const map = this.rectsSignal();
            return map[this.selectedValue] ?? null;
        });

        // 拖拽途中用滑块当前中心实时查找最近分段并高亮其文字，
        // 直到松手才真正提交 `valueState` 和触发 `onChange`，避免滑动时反复向外派发中间值。
        this.litValueMemo = computed<T>(() => {
            if (this.draggingSignal()) {
                const dl = this.dragLeftSignal();
                const dw = this.dragWidthSignal();
                if (dl !== null && dw !== null) {
                    const near = this.nearestItemAt(dl, dw);
                    if (near) return near.value;
                }
            }
            return this.selectedValue;
        });

        // 选中项变化时用 `animateLayout` 弹簧过渡滑块的 left/width；
        // 首次渲染跳过以免从 0 飞入，拖拽过程中也跳过避免弹簧抢占实时跟手坐标。
        effect(() => {
            const _v = this.selectedValue;
            const t = this.lucent.theme();
            if (!this.thumbInitialized) {
                this.thumbInitialized = true;
                return;
            }
            if (!this.draggingSignal() && !t.reducedMotion) {
                this.thumbRef?.animateLayout({
                    type: "spring",
                    stiffness: t.motion.springStiffness,
                    damping: t.springDamping,
                    mass: 1,
                });
            }
        });

        // 滑块使用外圆角 8px 与 2px（hair）内边距嵌套出的同心 6px 内圆角；
        // 拖拽时关闭 CSS transition 保持跟手，按住时走 pressTransition 收紧阴影，松手后用弹簧恢复。
        this.thumbStyleMemo = computed<ViewStyle>(() => {
            const t = this.lucent.theme();
            const m = this.metrics;
            const r = this.activeRect;
            const isDragging = this.draggingSignal();
            const left = isDragging ? (this.dragLeftSignal() ?? r?.left ?? 0) : (r?.left ?? 0);
            const width = isDragging ? (this.dragWidthSignal() ?? r?.width ?? 0) : (r?.width ?? 0);
            const stretch = this.dragStretch.state();
            const isGripped = this.thumbPress.pressed() || isDragging;
            const s = this.thumbPress.scale();

            const transition = isDragging
                ? { transitionProperty: "none", transitionDuration: 0 }
                : this.thumbPress.pressed()
                  ? pressTransition("transform, box-shadow", t.reducedMotion)
                  : springTransition(t.mode, "transform, box-shadow", t.reducedMotion);

            return {
                position: "absolute",
                top: this.hair,
                bottom: this.hair,
                left: this.hair + left,
                width,
                borderRadius: m.innerRadius,
                backgroundColor: t.colors.raised,
                borderWidth: 1,
                borderStyle: "solid",
                borderColor: t.colors.line,
                boxShadow: isGripped ? t.elevation.shadowXs : t.elevation.shadowSm,
                opacity: width > 0 ? 1 : 0,
                pointerEvents: "none",
                transformOrigin: this.thumbPress.transformOrigin(),
                transform: t.reducedMotion
                    ? undefined
                    : [{ scaleX: s * stretch.scaleX }, { scaleY: s * stretch.scaleY }],
                ...transition,
            };
        });
    }

    get selectedValue(): T {
        return this.valueState.value();
    }

    get metrics(): SegmentedMetrics {
        return this.metricsMemo();
    }

    get activeRect(): SegmentRect | null {
        return this.activeRectMemo();
    }

    get litValue(): T {
        return this.litValueMemo();
    }

    get pressedValue(): T | null {
        return this.pressedValueSignal();
    }

    get thumbStyle(): ViewStyle {
        return this.thumbStyleMemo();
    }

    get focusVisibleStyle(): ViewStyle {
        return focusRingStyle(this.lucent.theme(), this.metrics.innerRadius);
    }

    setThumbRef(ref: ViewRef | undefined): void {
        this.thumbRef = ref;
    }

    recordLayout(value: T, bounds: Bounds): void {
        const prev = this.rectsSignal()[value];
        if (
            prev &&
            Math.abs(prev.left - bounds.origin.x) < SegmentedControlController.LAYOUT_EPSILON &&
            Math.abs(prev.width - bounds.size.width) < SegmentedControlController.LAYOUT_EPSILON
        ) {
            return;
        }
        this.rectsSignal.update((map) => ({
            ...map,
            [value]: { left: bounds.origin.x, width: bounds.size.width },
        }));
    }

    commitValue(next: T): void {
        if (this.props.disabled) return;
        const item = this.props.items.find((it) => it.value === next);
        if (!item || item.disabled) return;
        const prev = this.selectedValue;
        this.valueState.setValue(next);
        if (next !== prev) {
            this.props.onChange?.(next);
        }
    }

    handleTouchStart(e: GestureResponderEvent): void {
        if (this.props.disabled) return;
        const r = this.activeRect;
        if (!r) return;
        this.dragStartPageX = e.pageX;
        this.dragStartThumbLeft = r.left;
        this.dragStretch.reset();
        this.dragStretch.updatePosition(e.pageX, 0, e.timestamp);
    }

    handleTouchMove(e: GestureResponderEvent): void {
        if (this.props.disabled) return;
        const dx = e.pageX - this.dragStartPageX;
        if (
            !this.draggingSignal() &&
            Math.abs(dx) >= SegmentedControlController.DRAG_THRESHOLD_PX
        ) {
            this.draggingSignal.set(true);
        }
        if (this.draggingSignal()) {
            this.updateDragFromDelta(dx);
            this.dragStretch.updatePosition(e.pageX, 0, e.timestamp);
        }
    }

    handlePanStart(e: PanEvent): void {
        if (this.props.disabled) return;
        const r = this.activeRect;
        if (!r) return;
        this.dragStartPageX = e.origin.x;
        this.dragStartThumbLeft = r.left;
        this.draggingSignal.set(true);
        this.updateDragFromDelta(e.translation.x);
        this.dragStretch.updateVelocity(e.velocity.x, 0);
    }

    handlePanEnd(e: PanEvent): void {
        if (!this.draggingSignal()) return;
        this.updateDragFromDelta(e.translation.x);
        this.finishDrag(e.cancelled);
    }

    handleItemTouchStart(value: T, isItemDisabled: boolean, e: GestureResponderEvent): void {
        if (isItemDisabled) return;
        this.pressedValueSignal.set(value);
        if (value === this.selectedValue) {
            this.thumbPress.pressDown({ x: e.locationX, y: e.locationY });
        }
    }

    releaseItemPress(): void {
        this.pressedValueSignal.set(null);
        this.thumbPress.release();
    }

    handleItemPress(value: T, isItemDisabled: boolean): void {
        if (this.suppressNextPress || this.draggingSignal() || isItemDisabled) return;
        this.commitValue(value);
    }

    // 拖拽结束后在当前微任务内屏蔽一次 `BaseTab.onPress`，防止松手时补发的点击事件
    // 用指针落下的旧项覆盖掉刚刚按滑块中心吸附提交的新项。
    finishDrag(cancelled: boolean): void {
        const wasDragging = this.draggingSignal();
        const dl = this.dragLeftSignal();
        const dw = this.dragWidthSignal();
        this.draggingSignal.set(false);
        this.dragLeftSignal.set(null);
        this.dragWidthSignal.set(null);
        this.dragStretch.release();
        this.thumbPress.release();
        this.pressedValueSignal.set(null);

        if (wasDragging && dl !== null && dw !== null) {
            this.suppressNextPress = true;
            queueMicrotask(() => {
                this.suppressNextPress = false;
            });
            if (!cancelled) {
                const nearest = this.nearestItemAt(dl, dw);
                if (nearest) {
                    this.commitValue(nearest.value);
                }
            }
        }
    }

    // 不同分段文案长度可能不等，拖动滑块时按相邻两项的 left 区间线性插值宽度，避免跨项时宽度突然跳变。
    private widthAtLeft(x: number): number {
        const list = this.orderedRectsMemo();
        if (list.length === 0) return 0;
        for (let i = 0; i < list.length - 1; i++) {
            const a = list[i].rect;
            const b = list[i + 1].rect;
            if (x <= b.left) {
                const span = b.left - a.left;
                const t = span > 0 ? clamp((x - a.left) / span, 0, 1) : 0;
                return a.width + (b.width - a.width) * t;
            }
        }
        return list[list.length - 1].rect.width;
    }

    private nearestItemAt(left: number, width: number): SegmentedItem<T> | undefined {
        const list = this.orderedRectsMemo().filter((e) => !e.item.disabled);
        if (list.length === 0) return undefined;
        const center = left + width / 2;
        let best = list[0];
        let bestDist = Infinity;
        for (const entry of list) {
            const dist = Math.abs(entry.rect.left + entry.rect.width / 2 - center);
            if (dist < bestDist) {
                bestDist = dist;
                best = entry;
            }
        }
        return best.item;
    }

    private updateDragFromDelta(dx: number): void {
        const list = this.orderedRectsMemo();
        if (list.length === 0) return;
        const minX = list[0].rect.left;
        const maxX = list[list.length - 1].rect.left;
        const nextLeft = clamp(this.dragStartThumbLeft + dx, minX, maxX);
        this.dragLeftSignal.set(nextLeft);
        this.dragWidthSignal.set(this.widthAtLeft(nextLeft));
    }
}
