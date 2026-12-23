import { Progress as BaseProgress } from "nsh/base";
import { split, type JSX } from "nsh";
import { ProgressController } from "./ProgressController";
import { type ProgressProps } from "./progressTypes";

export function Progress(props: ProgressProps): JSX.Element {
    const ctrl = new ProgressController(props);
    const [baseProps] = split(props, ["testID", "class"]);

    return (
        <BaseProgress
            {...baseProps}
            style={[{ width: "100%" }, props.style]}
            value={ctrl.isIndeterminate ? undefined : ctrl.clampedValue}
            indeterminate={ctrl.isIndeterminate}
            accessibilityLabel={props.label}
            trackStyle={ctrl.trackStyle}
            indicatorStyle={ctrl.indicatorStyle}
            onLayout={(e) => {
                ctrl.handleLayout(e.bounds.size.width);
            }}
        />
    );
}
