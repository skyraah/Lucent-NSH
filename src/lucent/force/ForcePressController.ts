import {
    cleanup,
    computed,
    signal,
    type Accessor,
    type Bounds,
    type GestureResponderEvent,
    type MouseEvent,
    type PressEvent,
    type TransformStep,
    type ViewStyle,
} from "nsh";
import { clamp, LUCENT_MOTION, useLucent } from "../theme";
import {
    buildSoftRadialGradient,
    pressTransition,
    springTransition,
    type ForcePressKind,
} from "./transitions";

export interface ForcePressOptions {
    /** 预设受力档位，决定默认缩放比、是否倾斜和压痕半径；默认 `"button"`。 */
    kind?: ForcePressKind;
    /** 覆盖白天模式下的目标按压缩放比（例如按钮 `0.95`、卡片 `0.988`）。 */
    targetScale?: number;
    /** 是否开启朝按压点倾斜的 3D 效果（`"card"` 默认开启，其余默认关闭）。 */
    tilt?: boolean;
    /** 白天模式下的最大倾斜角度（单位：度，默认 `1.5`）。 */
    tiltMaxDeg?: number;
    /** 径向压痕半径（点数；按钮 `44`、卡片 `140`，`null` 表示不绘制压痕）。 */
    markRadius?: number | null;
    disabled?: boolean | Accessor<boolean>;
    onPress?: (e: PressEvent) => void;
    onPressDown?: (e: PressEvent) => void;
    onPressUp?: (e: PressEvent) => void;
    onLongPress?: (e: PressEvent) => void;
    onLayout?: (e: { bounds: Bounds }) => void;
}

export interface ForcePressHandlers {
    onLayout: (e: { bounds: Bounds }) => void;
    onPressDown: (e: PressEvent) => void;
    onPressUp: (e: PressEvent) => void;
    onPress: (e: PressEvent) => void;
    onLongPress?: (e: PressEvent) => void;
    onMouseMove: (e: MouseEvent) => void;
    onTouchCancel: (e: GestureResponderEvent) => void;
}

export interface ForcePressResult {
    readonly pressed: Accessor<boolean>;
    /** 按下期间为 `true`，提示外层收紧阴影（例如按钮收掉 `shadow-xs`，卡片降到 `shadow-xs`）。 */
    readonly shadowTightened: Accessor<boolean>;
    readonly scale: Accessor<number>;
    /** 锚定到按压点的 `transformOrigin`，键盘触发时固定居中 `"50% 50%"`。 */
    readonly transformOrigin: Accessor<string>;
    readonly tiltAngles: Accessor<{ rotateX: number; rotateY: number }>;
    /** 径向压痕是否挂载（含松开后 900ms 的淡出阶段）。 */
    readonly markVisible: Accessor<boolean>;
    readonly style: Accessor<ViewStyle>;
    /** 仅含按压点缩放的 `transform`，与 `tiltStyle` 分层挂载以免倾斜绕角落旋转。 */
    readonly scaleStyle: Accessor<ViewStyle>;
    /** 仅含绕中心 3D 倾斜的 `transform`，供大面积卡片外层倾斜容器使用。 */
    readonly tiltStyle: Accessor<ViewStyle>;
    readonly markStyle: Accessor<ViewStyle>;
    readonly handlers: ForcePressHandlers;
    /** @param point - 元素内部局部坐标，省略时视为键盘居中按压 */
    pressDown(point?: { x: number; y: number }): void;
    release(): void;
}

export class ForcePressController {
    // 卸载压痕定时器比 900ms 视觉淡出多留 60ms 余量，避免帧对齐导致压痕尚未完全透明就被摘掉。
    private static readonly RELAX_UNMOUNT_BUFFER_MS = 60;

    private readonly options: ForcePressOptions;
    private readonly lucent = useLucent();
    private readonly kind: ForcePressKind;
    private readonly targetScale: number;
    private readonly tiltEnabled: boolean;
    private readonly tiltMaxDeg: number;
    private readonly markRadius: number | null;

    private readonly pressedSignal = signal(false);
    private readonly fromPointer = signal(false);
    private readonly boxSize = signal({ width: 0, height: 0 });
    private readonly localPoint = signal<{ x: number; y: number } | null>(null);
    private readonly normPoint = signal({ x: 0.5, y: 0.5 });
    private readonly markVisibleSignal = signal(false);
    private readonly markActive = signal(false);

    private relaxTimer: number | undefined;
    private fadeInTimer: number | undefined;

    readonly pressed: Accessor<boolean>;
    readonly shadowTightened: Accessor<boolean>;
    readonly scale: Accessor<number>;
    readonly transformOrigin: Accessor<string>;
    readonly tiltAngles: Accessor<{ rotateX: number; rotateY: number }>;
    readonly markVisible: Accessor<boolean>;
    readonly style: Accessor<ViewStyle>;
    readonly scaleStyle: Accessor<ViewStyle>;
    readonly tiltStyle: Accessor<ViewStyle>;
    readonly markStyle: Accessor<ViewStyle>;
    readonly handlers: ForcePressHandlers;

    constructor(options: ForcePressOptions = {}) {
        this.options = options;
        this.kind = options.kind ?? "button";
        this.targetScale = options.targetScale ?? LUCENT_MOTION.pressScale[this.kind];
        this.tiltEnabled = options.tilt ?? this.kind === "card";
        this.tiltMaxDeg = options.tiltMaxDeg ?? LUCENT_MOTION.pressTiltDeg;
        this.markRadius =
            options.markRadius !== undefined
                ? options.markRadius
                : LUCENT_MOTION.markRadius[this.kind];

        this.pressed = this.pressedSignal;
        this.shadowTightened = this.pressedSignal;
        this.markVisible = this.markVisibleSignal;

        this.scale = computed<number>(() => {
            const t = this.lucent.theme();
            if (!this.pressedSignal() || t.reducedMotion) return 1;
            return 1 - (1 - this.targetScale) * t.force;
        });

        this.transformOrigin = computed<string>(() => {
            if (!this.fromPointer()) return "50% 50%";
            const { x, y } = this.normPoint();
            return `${(x * 100).toFixed(1)}% ${(y * 100).toFixed(1)}%`;
        });

        this.tiltAngles = computed<{ rotateX: number; rotateY: number }>(() => {
            const t = this.lucent.theme();
            if (
                !this.tiltEnabled ||
                !this.pressedSignal() ||
                !this.fromPointer() ||
                t.reducedMotion
            ) {
                return { rotateX: 0, rotateY: 0 };
            }
            const { x, y } = this.normPoint();
            const ax = x * 2 - 1;
            const ay = y * 2 - 1;
            const angle = this.tiltMaxDeg * t.force;
            return {
                rotateX: -ay * angle,
                rotateY: ax * angle,
            };
        });

        const transformTransition = computed<ViewStyle>(() => {
            const t = this.lucent.theme();
            if (t.reducedMotion) {
                return { transitionProperty: "none", transitionDuration: 0 };
            }
            return this.pressedSignal()
                ? pressTransition("transform", false)
                : springTransition(t.mode, "transform", false);
        });

        // 缩放与 3D 倾斜拆分到两个样式对象，让卡片外层绕几何中心倾斜，内层朝按压点缩放；
        // 合并在同一 transform 上会迫使倾斜也绕按压点旋转，边缘会大幅甩出。
        this.scaleStyle = computed<ViewStyle>(() => {
            const t = this.lucent.theme();
            if (t.reducedMotion) return {};
            return {
                ...transformTransition(),
                transformOrigin: this.transformOrigin(),
                transform: [{ scale: this.scale() }],
            };
        });

        this.tiltStyle = computed<ViewStyle>(() => {
            const t = this.lucent.theme();
            if (!this.tiltEnabled || t.reducedMotion) return {};
            const { rotateX, rotateY } = this.tiltAngles();
            return {
                ...transformTransition(),
                transformOrigin: "50% 50%",
                transform: [
                    { perspective: 1000 },
                    { rotateX: `${rotateX.toFixed(3)}deg` },
                    { rotateY: `${rotateY.toFixed(3)}deg` },
                ],
            };
        });

        this.style = computed<ViewStyle>(() => {
            const t = this.lucent.theme();
            if (t.reducedMotion) {
                return {};
            }

            const s = this.scale();
            const { rotateX, rotateY } = this.tiltAngles();
            const transform: TransformStep[] = this.tiltEnabled
                ? [
                      { perspective: 1000 },
                      { rotateX: `${rotateX.toFixed(3)}deg` },
                      { rotateY: `${rotateY.toFixed(3)}deg` },
                      { scale: s },
                  ]
                : [{ scale: s }];

            return {
                ...transformTransition(),
                transformOrigin: this.tiltEnabled ? "50% 50%" : this.transformOrigin(),
                transform,
            };
        });

        this.markStyle = computed<ViewStyle>(() => {
            const r = this.markRadius ?? 0;
            const base: ViewStyle = {
                position: "absolute",
                top: 0,
                left: 0,
                width: r * 2,
                height: r * 2,
                borderRadius: r,
                pointerEvents: "none",
            };

            const t = this.lucent.theme();
            if (r <= 0 || !this.markVisibleSignal() || t.force <= 0) {
                return { ...base, opacity: 0 };
            }

            const active = this.markActive();
            const pt = this.localPoint();
            const { width, height } = this.boxSize();
            const cx = pt ? pt.x : width > 0 ? width / 2 : r;
            const cy = pt ? pt.y : height > 0 ? height / 2 : r;

            return {
                ...base,
                left: cx - r,
                top: cy - r,
                opacity: active ? t.force : 0,
                backgroundImage: buildSoftRadialGradient(t.colors.density),
                transitionProperty: "opacity",
                transitionDuration: active
                    ? LUCENT_MOTION.durationInstant
                    : LUCENT_MOTION.durationRelax,
                transitionTimingFunction: active
                    ? LUCENT_MOTION.easeStandard
                    : LUCENT_MOTION.easeIn,
            };
        });

        this.handlers = {
            onLayout: (e) => {
                this.boxSize.set({ width: e.bounds.size.width, height: e.bounds.size.height });
                this.options.onLayout?.(e);
            },
            onPressDown: (e) => {
                if (this.isDisabled()) return;
                if (e.clickCount === 0) {
                    this.pressDown();
                } else {
                    this.pressDown(e.position);
                }
                this.options.onPressDown?.(e);
            },
            onPressUp: (e) => {
                this.release();
                this.options.onPressUp?.(e);
            },
            onPress: (e) => {
                if (this.isDisabled()) return;
                this.options.onPress?.(e);
            },
            ...(options.onLongPress ? { onLongPress: options.onLongPress } : {}),
            onMouseMove: (e) => {
                if (this.pressedSignal() && this.fromPointer() && e.pressedButton === "left") {
                    this.updatePoint(e.position.x, e.position.y);
                }
            },
            onTouchCancel: () => {
                this.release();
            },
        };

        cleanup(() => {
            this.clearRelaxTimer();
            this.clearFadeInTimer();
        });
    }

    pressDown(point?: { x: number; y: number }): void {
        if (this.isDisabled()) return;
        this.clearRelaxTimer();
        this.clearFadeInTimer();
        if (point) {
            this.fromPointer.set(true);
            this.updatePoint(point.x, point.y);
        } else {
            this.fromPointer.set(false);
            const { width, height } = this.boxSize();
            this.localPoint.set(width > 0 && height > 0 ? { x: width / 2, y: height / 2 } : null);
            this.normPoint.set({ x: 0.5, y: 0.5 });
        }
        this.pressedSignal.set(true);

        if (this.markRadius !== null && this.markRadius > 0 && this.lucent.theme().force > 0) {
            const wasVisible = this.markVisibleSignal();
            this.markVisibleSignal.set(true);
            if (wasVisible) {
                // 上一次按压的压痕仍在 900ms 淡出期时直接切回激活态，从当前透明度无缝拉升。
                this.markActive.set(true);
            } else {
                // 新挂载压痕时必须先以 opacity: 0 落一帧，下一拍再切到激活态；
                // 否则挂载当帧就是目标透明度，会直接跳过 90ms 淡入。
                this.markActive.set(false);
                this.fadeInTimer = setTimeout(() => {
                    this.fadeInTimer = undefined;
                    if (this.pressedSignal() && this.lucent.theme().force > 0) {
                        this.markActive.set(true);
                    }
                }, 0);
            }
        }
    }

    release(): void {
        if (!this.pressedSignal()) return;
        this.clearFadeInTimer();
        this.pressedSignal.set(false);
        if (this.markRadius !== null && this.markRadius > 0 && this.markVisibleSignal()) {
            this.markActive.set(false);
            this.clearRelaxTimer();
            this.relaxTimer = setTimeout(() => {
                this.relaxTimer = undefined;
                if (!this.pressedSignal()) {
                    this.markVisibleSignal.set(false);
                }
            }, LUCENT_MOTION.durationRelax + ForcePressController.RELAX_UNMOUNT_BUFFER_MS);
        }
    }

    private isDisabled(): boolean {
        const d = this.options.disabled;
        return typeof d === "function" ? d() : Boolean(d);
    }

    private updatePoint(x: number, y: number): void {
        const { width, height } = this.boxSize();
        if (width > 0 && height > 0) {
            const cx = clamp(x, 0, width);
            const cy = clamp(y, 0, height);
            this.localPoint.set({ x: cx, y: cy });
            this.normPoint.set({ x: cx / width, y: cy / height });
        } else {
            this.localPoint.set({ x, y });
            this.normPoint.set({ x: 0.5, y: 0.5 });
        }
    }

    private clearRelaxTimer(): void {
        if (this.relaxTimer !== undefined) {
            clearTimeout(this.relaxTimer);
            this.relaxTimer = undefined;
        }
    }

    private clearFadeInTimer(): void {
        if (this.fadeInTimer !== undefined) {
            clearTimeout(this.fadeInTimer);
            this.fadeInTimer = undefined;
        }
    }
}
