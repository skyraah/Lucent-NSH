// 提供 Lucent 响应式主题上下文，管理明暗模式、减少动态与减少透明度偏好并同步 NSH 系统外观。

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

export interface LucentContextValue {
    /** 当前生效的明暗模式信号。 */
    readonly mode: Accessor<LucentMode>;
    /**
     * 手动切换明暗模式并按配置同步系统外观。
     *
     * @param mode - 目标明暗模式
     */
    setMode(mode: LucentMode): void;
    /** 在浅色与深色模式之间来回切换。 */
    toggleMode(): void;
    /** 当前生效的减少动态偏好信号。 */
    readonly reducedMotion: Accessor<boolean>;
    /**
     * 显式覆盖减少动态偏好。
     *
     * @param value - 为 `true` 时关闭弹性缩放与位移动效
     */
    setReducedMotion(value: boolean): void;
    /** 当前生效的减少透明度偏好信号。 */
    readonly reducedTransparency: Accessor<boolean>;
    /**
     * 显式切换减少透明度偏好，开启后玻璃退化为实色面板。
     *
     * @param value - 为 `true` 时关闭背景模糊与半透明玻璃
     */
    setReducedTransparency(value: boolean): void;
    /** 当前计算好的完整主题快照信号。 */
    readonly theme: Accessor<LucentTheme>;
    /**
     * 生成带字体回退与深色 -40 减重补偿的文字样式。
     *
     * @param token - 排版等级 token
     * @param overrides - 需要叠加的局部文字样式覆盖
     */
    textStyle(token: LucentTypographyToken, overrides?: TextStyle): TextStyle;
    /**
     * 按当前明暗模式换算字重（深色模式自动减 40）。
     *
     * @param baseWeight - 浅色基准字重
     */
    weight(baseWeight: number): number;
}

interface LucentStoreOptions {
    initialMode?: LucentMode;
    initialReducedMotion?: boolean;
    initialReducedTransparency?: boolean;
    syncSystemTheme?: boolean;
}

/**
 * 创建一套独立的 Lucent 响应式主题状态仓库。
 *
 * @param options - 初始偏好与系统同步选项
 */
function createLucentStore(options: LucentStoreOptions = {}): LucentContextValue {
    const modeOverride = signal<LucentMode | null>(options.initialMode ?? null);
    const reducedMotionOverride = signal<boolean | null>(
        options.initialReducedMotion !== undefined ? options.initialReducedMotion : null,
    );
    const reducedTransparencySig = signal<boolean>(options.initialReducedTransparency ?? false);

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
/** 懒创建未包裹 `<LucentProvider>` 时的默认主题上下文。 */
function getDefaultContext(): LucentContextValue {
    if (!defaultContext) {
        defaultContext = createLucentStore({ syncSystemTheme: true });
    }
    return defaultContext;
}

const LucentContext = context<LucentContextValue | null>(null);

/** 同一个 Provider 内用于保证同一时刻只显示一个 Tooltip 气泡并维护 300ms 预热窗口的轻量协调器。 */
export interface TooltipCoordinator {
    /** 分配一个在当前协调器内唯一的 Tooltip 实例编号。 */
    allocId(): number;
    /**
     * 声明当前气泡为唯一激活项，并立刻打断其他激活或退场中的气泡。
     *
     * @param id - 当前气泡实例编号
     * @param onDisplace - 被新气泡抢占时触发的立即关闭回调
     */
    claim(id: number, onDisplace: () => void): void;
    /**
     * 释放激活态进入退场阶段，并开启 300ms 连续悬停免延迟窗口。
     *
     * @param id - 当前气泡实例编号
     */
    release(id: number): void;
    /**
     * 退场动画彻底结束卸载后清理残留的退场引用，避免后续打开别的气泡时误触发旧回调。
     *
     * @param id - 已卸载的气泡实例编号
     */
    finishExit(id: number): void;
    /** 当前已有气泡显示，或上一气泡刚关闭未超过预热期时返回 `true`。 */
    isWarm(): boolean;
    /** 记录气泡关闭时间，用于开启 300ms 连续悬停免延迟窗口。 */
    markWarm(): void;
}

const TOOLTIP_WARMUP_MS = 300;

/** 创建单实例 Tooltip 协调器，负责气泡抢占互斥与 300ms 预热计时。 */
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
/** 懒创建未包裹 `<LucentProvider>` 时的默认 Tooltip 协调器。 */
function getDefaultTooltipCoordinator(): TooltipCoordinator {
    if (!defaultTooltipCoordinator) {
        defaultTooltipCoordinator = createTooltipCoordinator();
    }
    return defaultTooltipCoordinator;
}

const TooltipCoordinatorContext = context<TooltipCoordinator | null>(null);

export interface LucentProviderProps {
    /** 初始明暗模式；省略时默认跟随 NSH 的 `colorScheme()`。 */
    initialMode?: LucentMode;
    /** 初始减少动态偏好；省略时默认跟随 NSH 的 `reduceMotion()`。 */
    initialReducedMotion?: boolean;
    /** 初始减少透明度偏好（默认 `false`）。 */
    initialReducedTransparency?: boolean;
    /** 是否同步调用 NSH 的 `setTheme(LUCENT_NSH_THEME)` 与 `setColorScheme(mode)`（默认 `true`）。 */
    syncSystemTheme?: boolean;
    children?: JSX.Element;
}

/** Lucent 主题根容器，向下提供响应式明暗主题与单实例 Tooltip 协调上下文。 */
export function LucentProvider(props: LucentProviderProps): JSX.Element {
    const syncSystem = props.syncSystemTheme !== false;
    const value = createLucentStore({
        initialMode: props.initialMode,
        initialReducedMotion: props.initialReducedMotion,
        initialReducedTransparency: props.initialReducedTransparency,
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

/** 读取最近的 `<LucentProvider>` 上下文；未包裹 Provider 时回退到与系统同步的默认上下文。 */
export function useLucent(): LucentContextValue {
    return LucentContext() ?? getDefaultContext();
}

/** 读取最近的 `<LucentProvider>` 内的单实例 Tooltip 协调器。 */
export function useTooltipCoordinator(): TooltipCoordinator {
    return TooltipCoordinatorContext() ?? getDefaultTooltipCoordinator();
}
