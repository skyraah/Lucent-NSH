import {
    colorScheme,
    computed,
    context,
    reduceMotion as systemReduceMotion,
    setColorScheme,
    setTheme,
    signal,
    type Accessor,
    type JSX,
    type TextStyle,
} from "nsh";
import { resolveFontWeight, type LucentMode } from "./fonts";
import {
    buildLucentTextStyle,
    buildLucentTheme,
    LUCENT_NSH_THEME,
    type LucentTheme,
    type LucentTypographyToken,
} from "./tokens";

export type LucentFocusStyle = "ring" | "glow" | "custom";

export interface LucentContextValue {
    readonly mode: Accessor<LucentMode>;
    setMode(mode: LucentMode): void;
    toggleMode(): void;
    readonly reducedMotion: Accessor<boolean>;
    setReducedMotion(value: boolean): void;
    readonly reducedTransparency: Accessor<boolean>;
    /** 为 `true` 时关闭背景模糊与半透明玻璃，退回实色面板。 */
    setReducedTransparency(value: boolean): void;
    /** 输入框与字段触发器的默认聚焦样式；单个组件显式传 `focusStyle` 时优先。 */
    readonly focusStyle: Accessor<LucentFocusStyle>;
    setFocusStyle(style: LucentFocusStyle): void;
    /** `focusStyle="custom"` 时的默认自定义聚焦色。 */
    readonly focusColor: Accessor<string | undefined>;
    setFocusColor(color: string | undefined): void;
    readonly theme: Accessor<LucentTheme>;
    /** 生成带昼夜字体栈切换与深色 -40 字重补偿的文字样式。 */
    textStyle(token: LucentTypographyToken, overrides?: TextStyle): TextStyle;
    /** 按当前明暗模式换算字重（深色模式自动减 40）。 */
    weight(baseWeight: number): number;
}

interface LucentStoreOptions {
    initialMode?: LucentMode;
    initialReducedMotion?: boolean;
    initialReducedTransparency?: boolean;
    initialFocusStyle?: LucentFocusStyle;
    initialFocusColor?: string;
    syncSystemTheme?: boolean;
}

function createLucentStore(options: LucentStoreOptions = {}): LucentContextValue {
    const modeOverride = signal<LucentMode | null>(options.initialMode ?? null);
    const reducedMotionOverride = signal<boolean | null>(
        options.initialReducedMotion !== undefined ? options.initialReducedMotion : null,
    );
    const reducedTransparencySig = signal<boolean>(options.initialReducedTransparency ?? false);
    const focusStyleSig = signal<LucentFocusStyle>(options.initialFocusStyle ?? "ring");
    const focusColorSig = signal<string | undefined>(options.initialFocusColor);

    const mode = computed<LucentMode>(() => modeOverride() ?? colorScheme());
    const reducedMotion = computed<boolean>(() => reducedMotionOverride() ?? systemReduceMotion());
    const theme = computed<LucentTheme>(() =>
        buildLucentTheme(mode(), {
            reducedMotion: reducedMotion(),
            reducedTransparency: reducedTransparencySig(),
        }),
    );

    const syncSystem = options.syncSystemTheme !== false;

    return {
        mode,
        setMode(next) {
            modeOverride.set(next);
            if (syncSystem) setColorScheme(next);
        },
        toggleMode() {
            const next: LucentMode = mode() === "dark" ? "light" : "dark";
            modeOverride.set(next);
            if (syncSystem) setColorScheme(next);
        },
        reducedMotion,
        setReducedMotion(value) {
            reducedMotionOverride.set(value);
        },
        reducedTransparency: reducedTransparencySig,
        setReducedTransparency(value) {
            reducedTransparencySig.set(value);
        },
        focusStyle: focusStyleSig,
        setFocusStyle(style) {
            focusStyleSig.set(style);
        },
        focusColor: focusColorSig,
        setFocusColor(color) {
            focusColorSig.set(color);
        },
        theme,
        textStyle(token, overrides) {
            return buildLucentTextStyle(token, mode(), overrides);
        },
        weight(baseWeight) {
            return resolveFontWeight(baseWeight, mode());
        },
    };
}

let defaultContext: LucentContextValue | null = null;

function getDefaultContext(): LucentContextValue {
    if (!defaultContext) {
        defaultContext = createLucentStore({ syncSystemTheme: true });
    }
    return defaultContext;
}

const LucentContext = context<LucentContextValue | null>(null);

/** 同一 Provider 内保证同时只显示一个 Tooltip，并在关闭后保留 300ms 连续悬停免延迟窗口。 */
export interface TooltipCoordinator {
    allocId(): number;
    /** 声明当前气泡为唯一激活项，并立刻打断其他激活或退场中的气泡。 */
    claim(id: number, onDisplace: () => void): void;
    /** 释放激活态进入退场阶段，同时开启 300ms 预热窗口。 */
    release(id: number): void;
    /** 退场卸载后清理引用，防止后续打开其他气泡时误调已卸载实例的回调。 */
    finishExit(id: number): void;
    isWarm(): boolean;
    markWarm(): void;
}

const TOOLTIP_WARMUP_MS = 300;

// 除 activeId 外单独追踪 exitingId：指针快速扫过相邻触发器时，上一个气泡可能仍在 150ms 淡出期，
// 新气泡 claim 时需要同时打断它，否则画面上会短暂并存两个气泡。
function createTooltipCoordinator(): TooltipCoordinator {
    let nextId = 1;
    let activeId: number | null = null;
    let activeDisplace: (() => void) | null = null;
    let exitingId: number | null = null;
    let exitingDisplace: (() => void) | null = null;
    let warmUntil = 0;

    return {
        allocId() {
            return nextId++;
        },
        claim(id, onDisplace) {
            if (activeId !== null && activeId !== id) {
                activeDisplace?.();
            }
            if (exitingId !== null && exitingId !== id) {
                const fn = exitingDisplace;
                exitingId = null;
                exitingDisplace = null;
                fn?.();
            }
            if (exitingId === id) {
                exitingId = null;
                exitingDisplace = null;
            }
            activeId = id;
            activeDisplace = onDisplace;
            warmUntil = Date.now() + TOOLTIP_WARMUP_MS;
        },
        release(id) {
            if (activeId === id) {
                exitingId = activeId;
                exitingDisplace = activeDisplace;
                activeId = null;
                activeDisplace = null;
                warmUntil = Date.now() + TOOLTIP_WARMUP_MS;
            }
        },
        finishExit(id) {
            if (exitingId === id) {
                exitingId = null;
                exitingDisplace = null;
            }
        },
        isWarm() {
            return activeId !== null || Date.now() < warmUntil;
        },
        markWarm() {
            warmUntil = Date.now() + TOOLTIP_WARMUP_MS;
        },
    };
}

let defaultTooltipCoordinator: TooltipCoordinator | null = null;

function getDefaultTooltipCoordinator(): TooltipCoordinator {
    if (!defaultTooltipCoordinator) {
        defaultTooltipCoordinator = createTooltipCoordinator();
    }
    return defaultTooltipCoordinator;
}

const TooltipCoordinatorContext = context<TooltipCoordinator | null>(null);

export interface LucentProviderProps {
    /** 初始明暗模式；省略时跟随系统 `colorScheme()`。 */
    initialMode?: LucentMode;
    /** 初始减少动态偏好；省略时跟随系统 `reduceMotion()`。 */
    initialReducedMotion?: boolean;
    initialReducedTransparency?: boolean;
    /** 字段输入框的默认聚焦样式，默认 `"ring"`。 */
    initialFocusStyle?: LucentFocusStyle;
    /** `initialFocusStyle="custom"` 时的默认自定义聚焦色。 */
    initialFocusColor?: string;
    /** 是否同步调用 NSH 的 `setTheme(LUCENT_NSH_THEME)` 与 `setColorScheme(mode)`，默认 `true`。 */
    syncSystemTheme?: boolean;
    children?: JSX.Element;
}

export function LucentProvider(props: LucentProviderProps): JSX.Element {
    const syncSystem = props.syncSystemTheme !== false;
    const value = createLucentStore({
        initialMode: props.initialMode,
        initialReducedMotion: props.initialReducedMotion,
        initialReducedTransparency: props.initialReducedTransparency,
        initialFocusStyle: props.initialFocusStyle,
        initialFocusColor: props.initialFocusColor,
        syncSystemTheme: syncSystem,
    });

    if (syncSystem) {
        setTheme(LUCENT_NSH_THEME);
        if (props.initialMode) {
            setColorScheme(props.initialMode);
        }
    }

    const tooltipCoordinator = createTooltipCoordinator();

    return (
        <LucentContext.Provider value={value}>
            <TooltipCoordinatorContext.Provider value={tooltipCoordinator}>
                {props.children}
            </TooltipCoordinatorContext.Provider>
        </LucentContext.Provider>
    );
}

/** 读取最近的 `<LucentProvider>` 上下文；未包裹时回退到与系统同步的默认上下文。 */
export function useLucent(): LucentContextValue {
    return LucentContext() ?? getDefaultContext();
}

export function useTooltipCoordinator(): TooltipCoordinator {
    return TooltipCoordinatorContext() ?? getDefaultTooltipCoordinator();
}
