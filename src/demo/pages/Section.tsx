// 展示页复用的滚动容器、标题分区和水平示例排布组件。
import { Text, View, type JSX, type ViewStyle } from "nsh";
import { ScrollArea, useLucent } from "../../lucent";

/** 展示页滚动容器组件的属性配置。 */
export interface DemoPageContainerProps {
    title: string;
    description: string;
    /** 自动化测试定位页面根节点使用的标识符。 */
    testID?: string;
    children?: JSX.Element;
}

/** 渲染统一的展示页滚动容器，保持一致的页面留白与标题层级。 */
export function DemoPageContainer(props: DemoPageContainerProps) {
    const lucent = useLucent();

    return (
        <ScrollArea
            testID={props.testID}
            style={{ flex: 1, backgroundColor: lucent.theme().colors.canvas }}
            contentStyle={{
                padding: lucent.theme().spacing[6],
                gap: lucent.theme().spacing[6],
                maxWidth: 1040,
            }}
        >
            <View style={{ gap: lucent.theme().spacing[1] }}>
                <Text
                    style={lucent.textStyle("title2", {
                        color: lucent.theme().colors.ink,
                    })}
                >
                    {props.title}
                </Text>
                <Text
                    style={lucent.textStyle("body", {
                        color: lucent.theme().colors.inkSecondary,
                    })}
                >
                    {props.description}
                </Text>
            </View>

            {props.children}
        </ScrollArea>
    );
}

/** 展示页带标题分区组件的属性配置。 */
export interface DemoSectionProps {
    title: string;
    description?: string;
    children?: JSX.Element;
    /** 附加到分区外层容器的自定义样式。 */
    style?: ViewStyle;
}

/** 渲染展示页内的单个带标题分区，用于归类同组组件示例。 */
export function DemoSection(props: DemoSectionProps) {
    const lucent = useLucent();

    return (
        <View style={[{ gap: lucent.theme().spacing[3] }, props.style]}>
            <View style={{ gap: 2 }}>
                <Text
                    style={lucent.textStyle("title3", {
                        color: lucent.theme().colors.ink,
                    })}
                >
                    {props.title}
                </Text>
                {props.description ? (
                    <Text
                        style={lucent.textStyle("caption", {
                            color: lucent.theme().colors.inkSecondary,
                        })}
                    >
                        {props.description}
                    </Text>
                ) : null}
            </View>
            {props.children}
        </View>
    );
}

/** 水平可换行示例容器组件的属性配置。 */
export interface DemoRowProps {
    /** 子项之间的间距像素值，默认使用主题 spacing[3]。 */
    gap?: number;
    /** 交叉轴对齐方式，默认居中对齐。 */
    align?: ViewStyle["alignItems"];
    children?: JSX.Element;
    /** 附加到水平容器的自定义样式。 */
    style?: ViewStyle;
}

/** 渲染可自动换行的水平示例容器，用于并排摆放同类组件。 */
export function DemoRow(props: DemoRowProps) {
    const lucent = useLucent();

    return (
        <View
            style={[
                {
                    flexDirection: "row",
                    flexWrap: "wrap",
                    alignItems: props.align ?? "center",
                    gap: props.gap ?? lucent.theme().spacing[3],
                },
                props.style,
            ]}
        >
            {props.children}
        </View>
    );
}
