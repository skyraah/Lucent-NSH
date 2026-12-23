import { computed, split, type JSX } from "nsh";
import { type LucideIconNode } from "../../icons";
import { ButtonBase } from "./ButtonBase";
import { type SegmentPosition } from "./buttonStyle";
import { GroupPressTracker } from "./GroupPressTracker";
import { SegmentDivider, SegmentFrame, type ButtonGroupCommonProps } from "./SegmentFrame";

export interface ButtonGroupItem {
    label?: string;
    icon?: LucideIconNode;
    accessibilityLabel?: string;
    disabled?: boolean;
    /** 加载中：忽略点击并在原文案位置显示转圈，保持原宽度和焦点。 */
    loading?: boolean;
    onPress?: () => void;
    testID?: string;
}

export interface ButtonGroupProps extends ButtonGroupCommonProps {
    items: ButtonGroupItem[];
    accessibilityLabel?: string;
}

function groupPosition(index: number, count: number): SegmentPosition | undefined {
    if (count <= 1) return undefined;
    if (index === 0) return "first";
    return index === count - 1 ? "last" : "middle";
}

export function ButtonGroup(props: ButtonGroupProps): JSX.Element {
    const tracker = new GroupPressTracker();
    const [, frameProps] = split(props, ["items", "disabled"]);
    const allDisabled = computed(
        () =>
            Boolean(props.disabled) ||
            (props.items.length > 0 && props.items.every((item) => Boolean(item.disabled))),
    );

    return (
        <SegmentFrame {...frameProps} disabled={allDisabled()} pressed={() => tracker.pressed}>
            <Each of={props.items}>
                {(item, index) => {
                    const onPressedChange = tracker.trackSegment();
                    return (
                        <>
                            <If when={index() > 0}>
                                <SegmentDivider variant={props.variant} />
                            </If>
                            <ButtonBase
                                variant={props.variant ?? "secondary"}
                                size={props.size}
                                segment={groupPosition(index(), props.items.length)}
                                disabled={allDisabled() || item().disabled}
                                loading={item().loading}
                                icon={item().icon}
                                accessibilityLabel={item().accessibilityLabel}
                                testID={item().testID}
                                onPress={item().onPress}
                                onPressedChange={onPressedChange}
                                style={allDisabled() ? { opacity: 1 } : undefined}
                            >
                                {item().label}
                            </ButtonBase>
                        </>
                    );
                }}
            </Each>
        </SegmentFrame>
    );
}
