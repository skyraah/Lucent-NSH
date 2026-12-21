# Lucent NSH

本仓库是 Lucent 设计系统的纯 TSX NSH 实现（`src/lucent/` 为组件库，`src/demo/` 与 `src/App.tsx` 为多页展示应用）。

## 编写规范

- **注释规范**：
  1. **简体中文 + 只写意图**：代码注释与公开 API 文档一律用简明简体中文表达当前代码的意图或约束，代码标识符、token 名（如 `accent`、`glass-strong`、`transformOrigin`）及常见技术术语（如 `props`、`ref`、`overlay`、`Path2D`、`DPI`）保持英文。
  2. **禁止引用项目内部文档**：注释中严禁提及 `DESIGN-lucent.md`、`ADR-*`、`AGENTS.md`、`developer-guide`、`.agents/notes`、`.md` 或章节号 `§`；直接用一句话写清设计意图或不变式。仅在涉及外部协议、标准或上游框架/平台 Bug 绕行时，允许附简短外部标准名或链接。
  3. **极简文件头**：非重导出的源码文件顶部加 1–2 句中文注释说明该文件用途（不写作者、日期、修改历史，也不罗列导出清单）；纯重导出入口文件（`index.ts`、`actions.ts` 等）和一眼看懂的测试夹具可不写。
  4. **方法前 TSDoc 与参数标注**：所有导出及有独立职责的内部函数、组件、方法前统一写 `/** ... */` TSDoc，首行为简明的一句话中文摘要（便于 WebStorm Show Comment 插件在调用处行末展示）；函数参数说明统一用 TSDoc `@param`（必要时附 `@returns`），不在参数行内或函数体中用零散注释解释参数。对外 Props / Options 接口仍只在非直观字段上保留紧贴字段的 1 行 `/** ... */`（`children`、`disabled`、`class`、`style`、`testID`、`onPress`、`value`/`onChange` 等显而易见的字段不写）。
  5. **收拢实现体注释**：方法行为与约束尽量收拢到方法前 TSDoc；函数体内部删掉复述代码字面的注释，仅在确有必要解释非直观平台绕行或时序不变量时按逻辑段合并放在段前。
- **代码格式（4 空格缩进 + Prettier）**：全仓统一使用 **4 空格缩进**，格式规则由根目录 `.prettierrc.json` 约束（`tabWidth: 4`、双引号、分号、尾随逗号、`printWidth: 100`）。提交或完成改动前运行 `npm run format` 自动格式化，并用 `npm run format:check` 校验格式无漂移。
- **架构边界**：保持纯 TSX NSH 项目，不引入 Rust `ext/`、Java 或 JNI 依赖；`src/lucent/` 禁止反向导入 `src/demo/` 或 `src/App.tsx`。
- **视觉与交互对齐**：严格对齐参考实现的外观 token、尺寸、圆角、阴影及 hover / press / focus 状态，不自行发挥额外边框、悬停抬升阴影、选中粗体、旋转箭头或色块覆盖。按压缩放（`transform`）与悬停颜色/阴影过渡分节点或分属性管理，避免弹簧过渡覆盖悬停时序；透明底色淡入淡出使用同 RGB 零透明色（`transparentOf`）防止经过暗边。
- **NSH 动效与平台约束**：
  1. **浮层/弹窗入退场用原生动画值**：新挂载的 `<Overlay>` 与 `<Dialog>` 禁止用 CSS `transition` + `requestAnimationFrame` 驱动入场（Windows Direct2D 下首帧切换 `transitionProperty` 会跳过动画）；统一用 UI 线程 `createAnimatedValue`（或 `createMotion`）以单进度值联动 `opacity`、`translate` 与 `scale`，等 `ref.measure()` 就绪后再启动入场，并用 `prevOpen` 守卫开关 `effect` 避免主题切换等无关更新重播动画。
  2. **CSS `transform` 步骤序列一致**：常驻视图使用 CSS 过渡时，起止两态的 `transform` 数组必须保持相同的步骤数量与类型（如 `[{ translateY: 0 }, { scale: 1 }]` 对应 `[{ translateY: -4 }, { scale: 0.96 }]`），避免退场跳帧或顿挫。
  3. **事件与样式避坑**：`ViewProps` / `ComponentHostProps` 无 `onMouseDown`，指针按下坐标在普通 `<View>` 用 `onPressDown`/`onPressUp`，在 `nsh/base` 控件外层包 `<View onTouchStartCapture>` 读取 `locationX`/`locationY`（不误触发键盘）；禁止 `transitionProperty: "width"`（尺寸过渡改用 `ref.animateLayout`）；毛玻璃浮层保持无 `anchor` 的 `AnchoredOverlay` 以保留 Windows Direct2D `backdropFilter`。
  4. **浮层与堆叠命中边界**：仅在外层定位 `Overlay` 上使用 `pointerEvents: "box-none"` 透传空白区；依赖悬停维持展开且子项间存在 `gap` 的容器（如 `ToastStack`）必须保持默认命中，避免鼠标经过间隙穿透触发收起。
  5. **`ToastManager` 状态以 `entries()` 为准**：`dismiss()` / `dismissAll()` 修改状态后紧接着调 `advance()` 会返回 `changed: false`，同步状态信号时必须直接对照 `manager.entries()` 比对变化，不能只看 `res.changed`。
  6. **手势组件过渡分层与退场余量**：`nsh/base` 中接管拖拽手势 `transform` 的组件（如 `Toast`）会跳过自身 `endingClass` 的位移过渡，应将退场的 `opacity + transform` 过渡放在内层独立 `<View>` 上（入场仍用原生 `startingClass`）；卸载延时（如 `exitDuration`）需比视觉退场时长多留 `50–70ms` 余量，避免 Windows 合成器首帧对齐导致动画未淡完即被卸载。
- **校验与人工视觉核验**：修改后先将 `$env:LOCALAPPDATA\nsh\bin` 加入 `PATH`，运行 `npm run format:check`、`nsh check` 与无头 `nsh test` 确认格式、类型与行为回归全部通过。注意无头 `app.hover()` 不走全窗口 z-order 命中、`app.viewStyle()` 仅返回目标终值；但除非专门排查 GPU/着色器渲染、窗口命中穿透或过渡中段故障（可按需临时用 `--target windows --headless` 与 `clock.pause()` + `clock.runFor()` 定向定位），否则不主动跑慢速 Windows 截图或 AI 视觉回归；外观细节、悬停与动画手感交由用户通过 `nsh run` 肉眼实测，临时诊断或夹具文件在验证后立即删除。
