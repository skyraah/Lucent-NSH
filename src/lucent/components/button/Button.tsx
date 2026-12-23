import { type JSX } from "nsh";
import { ButtonBase } from "./ButtonBase";
import { type ButtonProps } from "./buttonStyle";

export { type ButtonProps };

export function Button(props: ButtonProps): JSX.Element {
    return <ButtonBase {...props} />;
}
