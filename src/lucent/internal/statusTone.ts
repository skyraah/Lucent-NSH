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
