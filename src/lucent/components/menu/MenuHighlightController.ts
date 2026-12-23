import { computed, signal } from "nsh";
import { LUCENT_MOTION } from "../../theme";
import { aimsAtSubmenu, type AimPoint, type SubmenuRect } from "./submenuAim";

export interface HighlightRect {
    x: number;
    y: number;
    width: number;
    height: number;
}

interface OpenSubmenuEntry {
    readonly itemId: string;
    rect: SubmenuRect | null;
    readonly close: () => void;
    pointerInside: boolean;
}

interface TimedPointer extends AimPoint {
    readonly at: number;
}

export class MenuHighlightController {
    // 相邻菜单项切换会先触发旧项 onMouseLeave 再触发新项 onMouseEnter，
    // 在短时间窗内保留滑动衔接状态，避免同菜单内移动时丢失纵移过渡。
    private static readonly SLIDE_CONTINUITY_MS = 120;
    // 指针位于子菜单预测锥内或穿过菜单与子菜单缝隙时的宽限时长，对齐 durationFast (150ms)。
    private static readonly SUBMENU_GRACE_MS = LUCENT_MOTION.durationFast;
    // 抗手抖起点回溯窗口与最小位移阈值：单帧位移小于 4px 时回溯 80ms 内较早锚点，避免 1–2px 微抖误关子菜单。
    private static readonly AIM_HISTORY_MS = 80;
    private static readonly AIM_JITTER_SQ = 4 * 4;
    private static readonly AIM_HISTORY_LIMIT = 8;

    private readonly activeIdSignal = signal<string | null>(null);
    private readonly pressedSignal = signal(false);
    private readonly wasVisibleSignal = signal(false);
    private readonly rectsSignal = signal<Record<string, HighlightRect>>({});
    private readonly lastRectSignal = signal<HighlightRect | null>(null);
    private readonly leadingIdsSignal = signal<Record<string, boolean>>({});
    private lastDeactivatedAt = 0;
    private pointerHistory: TimedPointer[] = [];
    private openSubmenu: OpenSubmenuEntry | null = null;
    private graceTimer: ReturnType<typeof setTimeout> | null = null;

    private readonly hasLeadingMemo = computed(() =>
        Object.values(this.leadingIdsSignal()).some(Boolean),
    );
    private readonly rectMemo = computed<HighlightRect | null>(() => {
        const id = this.activeIdSignal();
        if (!id) return null;
        return this.rectsSignal()[id] ?? null;
    });

    get activeId(): string | null {
        return this.activeIdSignal();
    }

    get pressed(): boolean {
        return this.pressedSignal();
    }

    get wasVisible(): boolean {
        return this.wasVisibleSignal();
    }

    get hasLeading(): boolean {
        return this.hasLeadingMemo();
    }

    get rect(): HighlightRect | null {
        return this.rectMemo();
    }

    get lastRect(): HighlightRect | null {
        return this.lastRectSignal();
    }

    private clearGraceTimer(): void {
        if (this.graceTimer !== null) {
            clearTimeout(this.graceTimer);
            this.graceTimer = null;
        }
    }

    private closeOpenSubmenuIfOther(targetId: string | null): void {
        const sub = this.openSubmenu;
        if (!sub || sub.itemId === targetId) return;
        this.openSubmenu = null;
        sub.close();
    }

    setActive(id: string | null): void {
        const prev = this.activeIdSignal();
        if (id === null) {
            this.clearGraceTimer();
            this.pointerHistory = [];
            // 彻底离开菜单或关闭菜单时清空衔接时间戳，确保下次从外部进入直接就位淡入而非从旧位置飞滑。
            this.lastDeactivatedAt = 0;
            this.wasVisibleSignal.set(false);
            this.activeIdSignal.set(null);
            this.pressedSignal.set(false);
            return;
        }
        const withinContinuity =
            this.lastRectSignal() !== null &&
            this.lastDeactivatedAt > 0 &&
            Date.now() - this.lastDeactivatedAt < MenuHighlightController.SLIDE_CONTINUITY_MS;
        // 从无激活态首次移入时将 wasVisible 置 false，让高亮条直接定位到目标项再淡入，
        // 避免从菜单顶部飞滑过来；项与项之间切换时置 true 才启用纵向位移动画。
        this.wasVisibleSignal.set(prev !== null || withinContinuity);
        this.lastDeactivatedAt = 0;
        this.activeIdSignal.set(id);
        const current = this.rectsSignal()[id];
        if (current) this.lastRectSignal.set(current);
    }

    /** 指针离开单个可交互项或进入菜单内不可交互区时熄灭高亮，保留短窗口以衔接相邻项滑动。 */
    clearActive(id?: string): void {
        const active = this.activeIdSignal();
        if (active === null) return;
        if (id !== undefined && active !== id) return;
        // 已展开子菜单的触发行在指针斜向移入子菜单期间需要保持高亮，直到子菜单真正关闭或被其他行接管。
        if (this.openSubmenu && this.openSubmenu.itemId === active) return;
        this.lastDeactivatedAt = Date.now();
        this.wasVisibleSignal.set(false);
        this.activeIdSignal.set(null);
        this.pressedSignal.set(false);
    }

    private pushPointer(point: AimPoint, now: number): void {
        const last = this.pointerHistory[this.pointerHistory.length - 1];
        if (last && last.x === point.x && last.y === point.y) {
            return;
        }
        const cutoff = now - MenuHighlightController.AIM_HISTORY_MS;
        let keepFrom = 0;
        // 至少保留最近一个历史点，避免停顿后再移动的第一帧丢失参考起点。
        while (
            keepFrom < this.pointerHistory.length - 1 &&
            this.pointerHistory[keepFrom]!.at < cutoff
        ) {
            keepFrom++;
        }
        if (keepFrom > 0) {
            this.pointerHistory = this.pointerHistory.slice(keepFrom);
        }
        this.pointerHistory.push({ x: point.x, y: point.y, at: now });
        if (this.pointerHistory.length > MenuHighlightController.AIM_HISTORY_LIMIT) {
            this.pointerHistory.shift();
        }
    }

    /**
     * 为当前点 `to` 选择预测锥顶点：
     * 常规移动直接取上一采样点，确保明确转向或折返时零延迟切走；
     * 若单步位移小于 4px（微抖动），则向 80ms 历史窗口内回溯最近一个距离 >= 4px 的稳定锚点。
     */
    private resolveAimOrigin(to: AimPoint, now: number): AimPoint | null {
        const len = this.pointerHistory.length;
        if (len === 0) return null;
        // 跳过与当前点完全相同的尾部记录（应对同一事件在容器与子项间冒泡）。
        let idx = len - 1;
        if (this.pointerHistory[idx]!.x === to.x && this.pointerHistory[idx]!.y === to.y) {
            idx--;
        }
        if (idx < 0) return null;

        const immediate = this.pointerHistory[idx]!;
        const dx = to.x - immediate.x;
        const dy = to.y - immediate.y;
        if (dx * dx + dy * dy >= MenuHighlightController.AIM_JITTER_SQ) {
            return immediate;
        }

        const cutoff = now - MenuHighlightController.AIM_HISTORY_MS;
        for (let i = idx - 1; i >= 0; i--) {
            const candidate = this.pointerHistory[i]!;
            if (candidate.at < cutoff) break;
            const cdx = to.x - candidate.x;
            const cdy = to.y - candidate.y;
            if (cdx * cdx + cdy * cdy >= MenuHighlightController.AIM_JITTER_SQ) {
                return candidate;
            }
        }
        return immediate;
    }

    recordPointer(point: AimPoint): void {
        this.pushPointer(point, Date.now());
    }

    /**
     * 统一处理父菜单内的指针悬停与移动：
     * 当存在已展开的子菜单且指针落入其预测锥时，暂缓切换到目标行并刷新宽限计时器；
     * 一旦指针偏离预测锥或停顿超过宽限时长，立刻关闭旧子菜单并切换高亮（`null` 表示移入不可交互区）。
     */
    handlePointerHover(targetId: string | null, pagePosition?: AimPoint): void {
        const now = Date.now();
        const from = pagePosition ? this.resolveAimOrigin(pagePosition, now) : null;
        if (pagePosition) {
            this.pushPointer(pagePosition, now);
        }

        const sub = this.openSubmenu;
        if (
            sub &&
            sub.itemId !== targetId &&
            from !== null &&
            pagePosition !== undefined &&
            sub.rect !== null &&
            aimsAtSubmenu(from, pagePosition, sub.rect)
        ) {
            this.clearGraceTimer();
            this.graceTimer = setTimeout(() => {
                this.graceTimer = null;
                this.applyHoverNow(targetId);
            }, MenuHighlightController.SUBMENU_GRACE_MS);
            return;
        }

        this.applyHoverNow(targetId);
    }

    private applyHoverNow(targetId: string | null): void {
        this.clearGraceTimer();
        this.closeOpenSubmenuIfOther(targetId);
        if (targetId === null) {
            this.clearActive();
            return;
        }
        if (this.activeIdSignal() !== targetId) {
            this.setActive(targetId);
        }
    }

    /** 指针离开整个父菜单表面时调用：若有子菜单正展开则给一次宽限以跨过缝隙，否则立即熄灭高亮。 */
    handleSurfaceLeave(): void {
        this.pointerHistory = [];
        const sub = this.openSubmenu;
        if (!sub) {
            this.setActive(null);
            return;
        }
        if (sub.pointerInside) return;
        this.clearGraceTimer();
        this.graceTimer = setTimeout(() => {
            this.graceTimer = null;
            const current = this.openSubmenu;
            if (!current || current.pointerInside) return;
            this.openSubmenu = null;
            current.close();
            this.setActive(null);
        }, MenuHighlightController.SUBMENU_GRACE_MS);
    }

    setOpenSubmenu(itemId: string, rect: SubmenuRect | null, close: () => void): void {
        this.clearGraceTimer();
        this.closeOpenSubmenuIfOther(itemId);
        this.openSubmenu = {
            itemId,
            rect,
            close,
            pointerInside:
                this.openSubmenu?.itemId === itemId ? this.openSubmenu.pointerInside : false,
        };
    }

    updateOpenSubmenuRect(itemId: string, rect: SubmenuRect): void {
        if (this.openSubmenu && this.openSubmenu.itemId === itemId) {
            this.openSubmenu.rect = rect;
        }
    }

    setPointerInSubmenu(itemId: string, inside: boolean): void {
        const sub = this.openSubmenu;
        if (!sub || sub.itemId !== itemId) return;
        sub.pointerInside = inside;
        if (inside) {
            this.clearGraceTimer();
            return;
        }
        // 指针离开子菜单面板后留出宽限，若回到父菜单其他项或触发行会立刻接管，否则收起子菜单。
        this.clearGraceTimer();
        this.graceTimer = setTimeout(() => {
            this.graceTimer = null;
            const current = this.openSubmenu;
            if (!current || current.itemId !== itemId || current.pointerInside) return;
            this.openSubmenu = null;
            current.close();
            this.setActive(null);
        }, MenuHighlightController.SUBMENU_GRACE_MS);
    }

    clearOpenSubmenu(itemId: string): void {
        if (this.openSubmenu && this.openSubmenu.itemId === itemId) {
            this.openSubmenu = null;
            this.clearGraceTimer();
        }
    }

    dispose(): void {
        this.clearGraceTimer();
        this.openSubmenu = null;
        this.pointerHistory = [];
    }

    setPressed(pressed: boolean): void {
        this.pressedSignal.set(pressed);
    }

    registerLeading(id: string, present: boolean): void {
        this.leadingIdsSignal.update((prev) => {
            if (Boolean(prev[id]) === present) return prev;
            return { ...prev, [id]: present };
        });
    }

    setRect(id: string, rect: HighlightRect): void {
        this.rectsSignal.update((prev) => ({ ...prev, [id]: rect }));
        if (this.activeIdSignal() === id) {
            this.lastRectSignal.set(rect);
        }
    }

    unregisterRect(id: string): void {
        this.rectsSignal.update((prev) => {
            if (!(id in prev)) return prev;
            const next = { ...prev };
            delete next[id];
            return next;
        });
    }
}
