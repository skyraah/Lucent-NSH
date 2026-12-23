import { Button as BaseButton } from "nsh/base";
import { split, View, type JSX } from "nsh";
import { ForceDensityMark, GlassSurface } from "../../force";
import { CardController } from "./CardController";
import { type CardProps } from "./cardTypes";

export function Card(props: CardProps): JSX.Element {
    const ctrl = new CardController(props);
    const [staticHostProps] = split(props, ["testID", "class", "accessibilityLabel"]);
    const [interactiveButtonProps] = split(props, ["class", "accessibilityLabel"]);

    return (
        <If
            when={ctrl.isInteractive}
            else={
                <If
                    when={ctrl.variant === "glass"}
                    else={
                        <View {...staticHostProps} style={[ctrl.surfaceStyle, props.style]}>
                            {props.children}
                        </View>
                    }
                >
                    <GlassSurface
                        {...staticHostProps}
                        variant="glass"
                        elevation="md"
                        radius={ctrl.radiusPx}
                        transmit={false}
                        style={[ctrl.glassOverrideStyle, props.style]}
                    >
                        {props.children}
                    </GlassSurface>
                </If>
            }
        >
            {/* 交互态拆成四层避免命中、焦点与两种变换互相干扰：
                1. 外层 View 通过 capture 读取按下坐标，同时承载外部布局样式；
                2. BaseButton 保持未变形的命中框和静止键盘焦点框（直接缩放会导致边缘按压反复进出 hover 并连带缩小焦点框）；
                3. 中层 View 绕卡片中心做 3D 倾斜；
                4. 内层 View 绕按压点缩放，再由最内层表面节点承载阴影/边框过渡与压痕。 */}
            <View {...ctrl.pressBind.capture} style={props.style}>
                <BaseButton
                    {...interactiveButtonProps}
                    {...ctrl.pressBind.events}
                    disabled={ctrl.blocked}
                    focusVisibleStyle={ctrl.focusVisibleStyle}
                    onPress={() => ctrl.handlePress()}
                    style={{ borderRadius: ctrl.radiusPx, flexGrow: 1, alignSelf: "stretch" }}
                >
                    <View style={[{ flexGrow: 1, alignSelf: "stretch" }, ctrl.force.tiltStyle()]}>
                        <View
                            style={[{ flexGrow: 1, alignSelf: "stretch" }, ctrl.force.scaleStyle()]}
                        >
                            <If
                                when={ctrl.variant === "glass"}
                                else={
                                    <View testID={props.testID} style={ctrl.surfaceStyle}>
                                        <ForceDensityMark
                                            style={ctrl.force.markStyle()}
                                            borderRadius={ctrl.radiusPx}
                                        />
                                        {props.children}
                                    </View>
                                }
                            >
                                <GlassSurface
                                    testID={props.testID}
                                    variant="glass"
                                    elevation={ctrl.glassElevation}
                                    radius={ctrl.radiusPx}
                                    transmit={false}
                                    style={ctrl.glassOverrideStyle}
                                >
                                    <ForceDensityMark
                                        style={ctrl.force.markStyle()}
                                        borderRadius={ctrl.radiusPx}
                                    />
                                    {props.children}
                                </GlassSurface>
                            </If>
                        </View>
                    </View>
                </BaseButton>
            </View>
        </If>
    );
}
