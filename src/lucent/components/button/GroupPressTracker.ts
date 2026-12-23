import { signal } from "nsh";

// 统计当前处于按下状态的段落数量，只要任意一段被按住，分组外框就统一收紧阴影。
export class GroupPressTracker {
    private readonly count = signal(0);

    get pressed(): boolean {
        return this.count() > 0;
    }

    trackSegment(): (pressed: boolean) => void {
        let last = false;
        return (pressed: boolean) => {
            if (pressed === last) return;
            last = pressed;
            this.count.update((n) => n + (pressed ? 1 : -1));
        };
    }
}
