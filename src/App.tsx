// 展示应用入口，挂载 Lucent 主题上下文与桌面窗口外壳。
import { mount } from "nsh";
import { LucentProvider } from "./lucent";
import { DemoShell } from "./demo/DemoShell";

/** 渲染展示应用根组件，包裹 Lucent 主题上下文并挂载桌面窗口外壳。 */
export function App() {
    return (
        <LucentProvider initialMode="light">
            <DemoShell />
        </LucentProvider>
    );
}

mount(App);
