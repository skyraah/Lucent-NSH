import { effect, signal, Text, View, type JSX } from "nsh";
import { AnchoredOverlay, GlassSurface } from "../../force";
import type { TooltipController, TooltipProps } from "../../internal/TooltipController";
import { useLucent } from "../../theme";
import { TooltipMotionController } from "./TooltipMotionController";

interface Caption {
    text: string;
    shortcut?: string;
}

function TooltipShortcut(props: { shortcut?: string }): JSX.Element {
    const lucent = useLucent();
    return (
        <If when={Boolean(props.shortcut)}>
            <Text
                style={lucent.textStyle("kbd", {
                    color: lucent.theme().colors.inkTertiary,
                    numberOfLines: 1,
                })}
            >
                {props.shortcut ?? ""}
            </Text>
        </If>
    );
}

function CaptionRow(props: { caption?: Caption; active: boolean }): JSX.Element {
    const lucent = useLucent();
    return (
        <View
            accessibilityElementsHidden={!props.active}
            style={{
                position: props.active ? "relative" : "absolute",
                top: 0,
                left: 0,
                flexDirection: "row",
                alignItems: "center",
                gap: 6,
                opacity: props.active ? 1 : 0,
                filter: props.active ? "none" : "blur(2.5px)",
                transitionProperty: "opacity, filter",
                transitionDuration: lucent.reducedMotion() ? 0 : TooltipMotionController.TEXT_MS,
                transitionTimingFunction: "linear",
            }}
        >
            <Text
                style={lucent.textStyle("caption", {
                    color: lucent.theme().colors.ink,
                    numberOfLines: 1,
                })}
            >
                {props.caption?.text ?? ""}
            </Text>
            <TooltipShortcut shortcut={props.caption?.shortcut} />
        </View>
    );
}

function TooltipCaption(props: Caption): JSX.Element {
    const lucent = useLucent();
    const rows = [signal<Caption | undefined>(), signal<Caption | undefined>()];
    const active = signal(0);
    let index = 0;
    let previous: Caption | undefined;

    // 两层轮流显示，只有新文字参与测宽。旧层不可访问，淡出后清空，快速切换也只保留两份内容。
    effect(() => {
        const next = { text: props.text, shortcut: props.shortcut };
        const reduced = lucent.reducedMotion();
        const changed =
            previous && (previous.text !== next.text || previous.shortcut !== next.shortcut);
        if (changed && !reduced) index = 1 - index;
        previous = next;
        rows[index].set(next);
        active.set(index);
        const outgoing = rows[1 - index];
        if (!changed || reduced) {
            outgoing.set(undefined);
            return;
        }
        const timer = setTimeout(() => outgoing.set(undefined), TooltipMotionController.TEXT_MS);
        return () => clearTimeout(timer);
    });

    return (
        <View>
            <CaptionRow caption={rows[0]()} active={active() === 0} />
            <CaptionRow caption={rows[1]()} active={active() === 1} />
        </View>
    );
}

export function BubbleSurface(props: {
    source: TooltipProps;
    body: TooltipProps["content"];
    hidden?: boolean;
}): JSX.Element {
    return (
        <GlassSurface
            variant="tooltip"
            elevation="md"
            radius="sm"
            transmit={false}
            class={props.source.class}
            style={[
                {
                    flexDirection: "row",
                    alignItems: "center",
                    gap: 6,
                    overflow: "hidden",
                    paddingHorizontal: 8,
                    paddingVertical: 4,
                },
                props.source.style,
                props.hidden ? { visibility: "hidden" } : undefined,
            ]}
        >
            <If
                when={typeof props.body === "string"}
                else={
                    <>
                        {props.body as JSX.Element}
                        <TooltipShortcut shortcut={props.source.shortcut} />
                    </>
                }
            >
                <TooltipCaption text={props.body as string} shortcut={props.source.shortcut} />
            </If>
        </GlassSurface>
    );
}

export function TooltipBubble(props: { host: TooltipController }): JSX.Element {
    const host = props.host;
    const motion = new TooltipMotionController(host);

    return (
        <AnchoredOverlay
            open={host.target.isOpen}
            getAnchorRef={() => host.target.getAnchorRef()}
            popupRef={(ref) => motion.setPopupRef(ref)}
            positionStyle={motion.positionStyle}
            onPosition={(event) => motion.handlePosition(event)}
            placement={host.target.props.placement ?? "top"}
            align={host.target.props.align ?? "center"}
            offset={host.target.props.offset ?? 4}
            margin={host.target.props.margin ?? 8}
            interactive={false}
            closeOnEscape={false}
            closeOnPressOutside={false}
            testID={host.target.props.testID}
            onOpen={() => host.handleOpen()}
            onClose={() => host.finishExit()}
        >
            <BubbleSurface source={host.target.props} body={host.target.props.content} />
        </AnchoredOverlay>
    );
}
