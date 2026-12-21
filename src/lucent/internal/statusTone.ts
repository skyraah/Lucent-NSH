// 语义状态色调映射表：供 Alert、Toast、Progress 复用一致的图标、主色、淡底色与无障碍角色。

import { CircleCheck, CircleX, Info, TriangleAlert } from "lucide";
import type { LucideIconNode } from "../icons";
import type { LucentColors } from "../theme";

export type SemanticStatusTone = "success" | "info" | "warning" | "danger";

export interface SemanticStatusLook {
    readonly icon: LucideIconNode;
    readonly color: string;
    readonly softFill: string;
    readonly role: "alert" | "status";
}

/**
 * 将语义状态色阶映射为一致的状态图标、前景色、淡底色与无障碍角色。
 *
 * @param tone - 语义状态类型（`"success"` / `"info"` / `"warning"` / `"danger"`）
 * @param colors - 当前主题色板
 */
export function resolveSemanticStatus(
    tone: SemanticStatusTone,
    colors: Readonly<LucentColors>,
): SemanticStatusLook {
    switch (tone) {
        case "success":
            return {
                icon: CircleCheck,
                color: colors.success,
                softFill: colors.successSoft,
                role: "status",
            };
        case "warning":
            return {
                icon: TriangleAlert,
                color: colors.warning,
                softFill: colors.warningSoft,
                role: "alert",
            };
        case "danger":
            return {
                icon: CircleX,
                color: colors.danger,
                softFill: colors.dangerSoft,
                role: "alert",
            };
        default:
            return {
                icon: Info,
                color: colors.info,
                softFill: colors.infoSoft,
                role: "status",
            };
    }
}
