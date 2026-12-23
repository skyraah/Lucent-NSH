import { computed, split, View, type JSX, type StyleProp, type ViewStyle } from "nsh";
import { useLucent } from "../theme";

export interface SeparatorProps {
    orientation?: "horizontal" | "vertical";
    /** 使用更深的 `lineStrong` 替代 `line`，用于分隔较大的内容区块。 */
    strong?: boolean;
    class?: string;
    style?: StyleProp<ViewStyle>;
    testID?: string;
}

export function Separator(props: SeparatorProps): JSX.Element {
    const lucent = useLucent();
    const [hostProps] = split(props, ["testID", "class"]);
    const style = computed<ViewStyle>(() => {
        const c = lucent.theme().colors;
        const color = props.strong ? c.lineStrong : c.line;
        return props.orientation === "vertical"
            ? { width: 1, alignSelf: "stretch", flexShrink: 0, backgroundColor: color }
            : { height: 1, alignSelf: "stretch", flexShrink: 0, backgroundColor: color };
    });

    return <View {...hostProps} importantForAccessibility="no" style={[style(), props.style]} />;
}
