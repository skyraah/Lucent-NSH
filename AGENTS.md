# Lucent NSH

本仓库是 Lucent 设计系统的纯 TSX NSH 实现（`src/lucent/` 为组件库，`src/demo/` 与 `src/App.tsx` 为多页展示应用）。

## 编写规范

- **注释规范**：
  1. **简体中文 + 讲清意图与路径**：代码注释与公开 API 文档一律用简明简体中文，代码标识符、token 名（如 `accent`、`glass-strong`、`transformOrigin`）及常见技术术语（如 `props`、`ref`、`overlay`、`Path2D`、`DPI`）保持英文。严禁在注释中引用项目内部文档或章节号（`DESIGN-lucent.md`、`ADR-*`、`AGENTS.md`、`developer-guide`、`.agents/notes`、`.md`、`§`）；涉及外部协议、标准或上游框架/平台 Bug 绕行时允许附简短外部标准名或链接。
  2. **去废话、不复读**：文件名、类型定义或实现一眼能看懂的地方不写注释。禁止在文件或组件顶部写“支持几种变体、几档尺寸”之类的产品介绍式废话，也不为凑数给每个组件和内部函数硬加 TSDoc。
  3. **接口与字段直说人话**：对外 Props / Options / 公开函数只在语义不直观或有行为差异处写简明 TSDoc，直接点明核心用途与边界区别（参数确需说明时用 `@param`），不把来源去处和修饰语堆成长难句，也不要为了省字数生造电报体缩写词。
  4. **复杂实现讲透**：涉及渲染分层、动画/状态路径、防遮挡、手势或平台绕行等真正有复杂度的地方，不要一句话概括敷衍，要把关键路径、依赖关系和不这么做的后果讲清楚。
- **TS / JS 编码与组织风格**：具名函数（包括组件、工具函数与内部辅助函数）优先用 `function` 声明，不用 `const fn = (...) => {}` 包装；箭头函数留给回调、内联映射等匿名场景；有状态封装或流式配置需求时正常使用 `class` 与链式 builder。文件里有 `class` 时单独一文件，不和顶层常量、组件函数混排。成套组件族（如 `components/button/`）按子目录分包，共享样式与基础 Props 下沉到底层文件保持严格单向无环（含 `import type`），由 `index.ts` 统一对外导出。薄壳组件与属性透传优先用 `{...props}` 或 NSH `split(props, [...])` + `{...rest}`（禁止 JS 原生对象解构丢响应式），避免一行行手抄属性；派生 Props 避免 `interface extends Omit`（WebStorm 会吞泛型），优先用干净基接口配合 `type X = Pick<Base, ...> & { ... }`。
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
- **校验与人工视觉核验**：修改后先将 `$env:LOCALAPPDATA\nsh\bin` 加入 `PATH`：纯注释、格式、类型整理或等价语法重构只运行 `npm run format:check` 与 `nsh check`；涉及运行时行为或渲染逻辑变动时再运行无头 `nsh test` 确认回归全部通过。注意无头 `app.hover()` 不走全窗口 z-order 命中、`app.viewStyle()` 仅返回目标终值；但除非专门排查 GPU/着色器渲染、窗口命中穿透或过渡中段故障（可按需临时用 `--target windows --headless` 与 `clock.pause()` + `clock.runFor()` 定向定位），否则不主动跑慢速 Windows 截图或 AI 视觉回归；外观细节、悬停与动画手感交由用户通过 `nsh run` 肉眼实测，临时诊断或夹具文件在验证后立即删除。
