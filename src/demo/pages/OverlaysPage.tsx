// 浮层页，提供 Dialog、Sheet、Menu、Popover、Tooltip 与 Toaster 的交互示例。
import { signal, Text, View } from "nsh";
import { Bell, Copy, Download, FolderOpen, Play, Settings, Trash2, Upload } from "lucide";
import {
    Badge,
    Button,
    Dialog,
    IconButton,
    Menu,
    MenuItem,
    MenuLabel,
    MenuSeparator,
    Popover,
    Sheet,
    Submenu,
    Switch,
    TextField,
    toast,
    Tooltip,
    useLucent,
} from "../../lucent";
import { DemoPageContainer, DemoRow, DemoSection } from "./Section";

/** 渲染浮层组件展示页，演示对话框、抽屉、菜单、气泡、提示与轻通知。 */
export function OverlaysPage() {
    const lucent = useLucent();
    const dialogOpen = signal(false);
    const dangerDialogOpen = signal(false);
    const rightSheetOpen = signal(false);
    const bottomSheetOpen = signal(false);
    const popoverOpen = signal(false);
    const renameText = signal("生存 1.21.4");
    const snapshots = signal(false);
    const autoSync = signal(true);
    const lastResult = signal("—");

    const fireStack = () => {
        toast.info("正在检查更新", { description: "连接 Modrinth 元数据..." });
        toast.success("下载完成", { description: "Sodium 0.6.5 已就绪" });
        toast.warning("内存接近上限", { description: "建议调高至 4 GB" });
    };

    return (
        <DemoPageContainer
            testID="page-overlays"
            title="浮层 Overlays"
            description="所有浮层均封装 nsh/base 原生焦点陷阱与边界翻转，表面使用 glass-strong 玻璃与昼夜透光效果。"
        >
            <DemoSection
                title="对话框 Dialog"
                description="glass-strong + shadow-lg，xl (16px) 圆角与纯压暗 scrim 遮罩。"
            >
                <DemoRow>
                    <Button
                        testID="open-dialog-btn"
                        variant="primary"
                        onPress={() => dialogOpen.set(true)}
                    >
                        打开重命名对话框
                    </Button>
                    <Button
                        testID="open-danger-dialog-btn"
                        variant="danger"
                        onPress={() => dangerDialogOpen.set(true)}
                    >
                        打开危险确认框
                    </Button>
                    <Badge testID="overlays-result-badge" tone="accent" variant="soft">
                        结果：{lastResult()}
                    </Badge>
                </DemoRow>

                <Dialog
                    testID="demo-dialog"
                    open={dialogOpen()}
                    onOpenChange={(e) => dialogOpen.set(e.open)}
                    title="重命名实例 Rename instance"
                    description="新名称只影响界面显示，不会重命名本地文件夹。"
                    size="md"
                    footer={
                        <View style={{ flexDirection: "row", justifyContent: "flex-end", gap: 8 }}>
                            <Button variant="ghost" onPress={() => dialogOpen.set(false)}>
                                取消
                            </Button>
                            <Button
                                variant="primary"
                                onPress={() => {
                                    lastResult.set(`已保存：${renameText()}`);
                                    dialogOpen.set(false);
                                }}
                            >
                                保存
                            </Button>
                        </View>
                    }
                >
                    <TextField
                        label="实例名称"
                        value={renameText()}
                        onChange={(v) => renameText.set(v)}
                        placeholder="输入实例名称"
                    />
                </Dialog>

                <Dialog
                    open={dangerDialogOpen()}
                    onOpenChange={(e) => dangerDialogOpen.set(e.open)}
                    title="删除「生存 1.21.4」？"
                    description="该操作会永久移除存档、模组与配置文件，无法恢复。"
                    size="sm"
                    footer={
                        <View style={{ flexDirection: "row", justifyContent: "flex-end", gap: 8 }}>
                            <Button variant="secondary" onPress={() => dangerDialogOpen.set(false)}>
                                保留
                            </Button>
                            <Button
                                variant="danger"
                                onPress={() => {
                                    lastResult.set("已确认删除");
                                    dangerDialogOpen.set(false);
                                }}
                            >
                                确认删除
                            </Button>
                        </View>
                    }
                />
            </DemoSection>

            <DemoSection
                title="抽屉面板 Sheet"
                description="支持右侧与底部滑入，内部边角保持 xl (16px) 圆角。"
            >
                <DemoRow>
                    <Button testID="open-right-sheet-btn" onPress={() => rightSheetOpen.set(true)}>
                        右侧抽屉 Right Sheet
                    </Button>
                    <Button
                        testID="open-bottom-sheet-btn"
                        onPress={() => bottomSheetOpen.set(true)}
                    >
                        底部面板 Bottom Sheet
                    </Button>
                </DemoRow>

                <Sheet
                    testID="demo-right-sheet"
                    open={rightSheetOpen()}
                    onOpenChange={(e) => rightSheetOpen.set(e.open)}
                    side="right"
                    size={360}
                    title="实例详情"
                    description="查看加载器版本与目录信息"
                    footer={
                        <Button variant="primary" onPress={() => rightSheetOpen.set(false)}>
                            完成
                        </Button>
                    }
                >
                    <View style={{ gap: lucent.theme().spacing[3] }}>
                        <Text
                            style={lucent.textStyle("body", { color: lucent.theme().colors.ink })}
                        >
                            Minecraft 1.21.4 · Fabric 0.16.9
                        </Text>
                        <Switch
                            checked={autoSync()}
                            onChange={(v) => autoSync.set(v)}
                            label="自动同步模组元数据"
                        />
                    </View>
                </Sheet>

                <Sheet
                    open={bottomSheetOpen()}
                    onOpenChange={(e) => bottomSheetOpen.set(e.open)}
                    side="bottom"
                    size={280}
                    grabber
                    title="快捷操作"
                    description="向下拖动或按 Esc 关闭"
                >
                    <DemoRow>
                        <Button
                            variant="primary"
                            icon={Play}
                            onPress={() => bottomSheetOpen.set(false)}
                        >
                            启动游戏
                        </Button>
                        <Button
                            variant="secondary"
                            icon={FolderOpen}
                            onPress={() => bottomSheetOpen.set(false)}
                        >
                            打开目录
                        </Button>
                        <Button
                            variant="secondary"
                            icon={Copy}
                            onPress={() => bottomSheetOpen.set(false)}
                        >
                            复制命令
                        </Button>
                    </DemoRow>
                </Sheet>
            </DemoSection>

            <DemoSection
                title="菜单 Menu & 气泡 Popover"
                description="菜单含图标、快捷键、勾选、分隔线、子菜单和危险项；悬停与键盘共享同一滑块高亮。"
            >
                <DemoRow>
                    <Menu trigger={<Button variant="secondary">打开实例菜单 Menu</Button>}>
                        <MenuLabel>整合包操作</MenuLabel>
                        <MenuItem
                            icon={Play}
                            shortcut="Ctrl Enter"
                            onSelect={() => lastResult.set("菜单：启动实例")}
                        >
                            启动 Launch
                        </MenuItem>
                        <MenuItem
                            icon={FolderOpen}
                            shortcut="Ctrl O"
                            onSelect={() => lastResult.set("菜单：打开文件夹")}
                        >
                            打开文件夹
                        </MenuItem>
                        <MenuItem
                            checked={snapshots()}
                            onSelect={() => {
                                const next = !snapshots();
                                snapshots.set(next);
                                lastResult.set(`快照版本：${next ? "开" : "关"}`);
                            }}
                        >
                            显示快照版本
                        </MenuItem>
                        <Submenu label="导出 Export" icon={Upload}>
                            <MenuItem onSelect={() => lastResult.set("导出为 .mrpack")}>
                                Modrinth (.mrpack)
                            </MenuItem>
                            <MenuItem onSelect={() => lastResult.set("导出为 .zip")}>
                                CurseForge (.zip)
                            </MenuItem>
                        </Submenu>
                        <MenuSeparator />
                        <MenuItem
                            icon={Trash2}
                            destructive
                            onSelect={() => lastResult.set("菜单：删除实例")}
                        >
                            删除实例 Delete
                        </MenuItem>
                    </Menu>

                    <Popover
                        open={popoverOpen()}
                        onOpenChange={(e) => popoverOpen.set(e.open)}
                        placement="bottom"
                        trigger={
                            <Button testID="open-popover-btn" variant="glass">
                                打开气泡 Popover
                            </Button>
                        }
                    >
                        <View style={{ width: 220, gap: lucent.theme().spacing[3] }}>
                            <Text
                                style={lucent.textStyle("ui", { color: lucent.theme().colors.ink })}
                            >
                                快捷设置
                            </Text>
                            <Switch
                                size="sm"
                                checked={autoSync()}
                                onChange={(v) => autoSync.set(v)}
                                label="后台自动检查更新"
                            />
                            <Button
                                size="sm"
                                variant="primary"
                                onPress={() => popoverOpen.set(false)}
                            >
                                应用
                            </Button>
                        </View>
                    </Popover>
                </DemoRow>
            </DemoSection>

            <DemoSection
                title="文字提示 Tooltip (Warm-up 预热)"
                description="首次悬停等待 500ms 出现，之后立即移动到相邻图标会无缝显示提示。"
            >
                <DemoRow gap={lucent.theme().spacing[2]}>
                    <Tooltip content="下载资源" shortcut="Ctrl D" placement="top">
                        <IconButton
                            icon={Download}
                            label="下载资源"
                            tooltip={false}
                            variant="secondary"
                        />
                    </Tooltip>
                    <Tooltip content="打开文件夹" shortcut="Ctrl O" placement="top">
                        <IconButton
                            icon={FolderOpen}
                            label="打开文件夹"
                            tooltip={false}
                            variant="secondary"
                        />
                    </Tooltip>
                    <Tooltip content="通知中心" placement="bottom">
                        <IconButton
                            icon={Bell}
                            label="通知中心"
                            tooltip={false}
                            variant="secondary"
                        />
                    </Tooltip>
                    <Tooltip content="全局设置" shortcut="Ctrl ," placement="right">
                        <IconButton
                            icon={Settings}
                            label="全局设置"
                            tooltip={false}
                            variant="secondary"
                        />
                    </Tooltip>
                </DemoRow>
            </DemoSection>

            <DemoSection
                title="轻提示 Toaster"
                description="右下角堆叠显示，悬停展开并暂停倒计时，向右滑动可关闭。"
            >
                <DemoRow>
                    <Button
                        testID="toast-neutral-btn"
                        variant="secondary"
                        onPress={() =>
                            toast({ title: "已复制到剪贴板", description: "启动命令已就绪" })
                        }
                    >
                        Neutral
                    </Button>
                    <Button
                        variant="primary"
                        onPress={() =>
                            toast.success("安装成功", { description: "Fabric 0.16.9 已就绪" })
                        }
                    >
                        Success
                    </Button>
                    <Button
                        variant="secondary"
                        onPress={() =>
                            toast.info("正在同步", { description: "已下载 18 / 24 个模组" })
                        }
                    >
                        Info
                    </Button>
                    <Button
                        variant="secondary"
                        onPress={() =>
                            toast.warning("缓存较多", { description: "清理可释放 1.2 GB 空间" })
                        }
                    >
                        Warning
                    </Button>
                    <Button
                        variant="danger"
                        onPress={() =>
                            toast.danger("启动崩溃", { description: "退出码 1 · 请查看日志" })
                        }
                    >
                        Danger
                    </Button>
                    <Button
                        variant="glass"
                        onPress={() =>
                            toast({
                                tone: "success",
                                title: "已移除 3 个旧版本",
                                description: "点击右侧按钮可撤销刚才的清理",
                                action: {
                                    label: "撤销 Undo",
                                    onPress: () => lastResult.set("已撤销清理操作"),
                                },
                            })
                        }
                    >
                        带操作按钮 Action
                    </Button>
                    <Button variant="ghost" onPress={fireStack}>
                        连发堆叠 ×3
                    </Button>
                    <Button variant="ghost" onPress={() => toast.dismissAll()}>
                        全部关闭
                    </Button>
                </DemoRow>
            </DemoSection>
        </DemoPageContainer>
    );
}
