/** 1px 装饰性发丝分隔线，不能作为控件的唯一边界。 */

import { computed, View, type JSX, type StyleProp, type ViewStyle } from "nsh";
import { useLucent } from "../theme";

export interface SeparatorProps {
    orientation?: "horizontal" | "vertical";
    /** 使用 `line-strong` 替代 `line`，用于更大区块之间的分隔。 */
    strong?: boolean;
    class?: string;
    style?: StyleProp<ViewStyle>;
    testID?: string;
}

/** 渲染 1px 宽或高的装饰性发丝分隔线，用于划分相邻内容区块。 */
export function Separator(props: SeparatorProps): JSX.Element {
    const lucent = useLucent();
    const style = computed<ViewStyle>(() => {
        const c = lucent.theme().colors;
        const color = props.strong ? c.lineStrong : c.line;
        return props.orientation === "vertical"
            ? { width: 1, alignSelf: "stretch", flexShrink: 0, backgroundColor: color }
            : { height: 1, alignSelf: "stretch", flexShrink: 0, backgroundColor: color };
    });
    return (
        <View
            testID={props.testID}
            class={props.class}
            importantForAccessibility="no"
            style={[style(), props.style]}
        />
    );
}
