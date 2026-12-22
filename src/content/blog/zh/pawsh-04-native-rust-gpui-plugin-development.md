---
title: 'Pawsh（4/4）：原生 Rust 与 GPUI 插件开发——PawshPlugin、UiPlugin、服务总线与零开销隔离'
description: '深入 Pawsh v1.5.0 原生插件架构：5 层无环 Workspace DAG、无头 PawshPlugin 与 GPUI UiPlugin 分离设计、完整 pawsh-plugin-session-timer 实战教程、ServiceRegistry/SyncContributor 零耦合协作，以及无界面单元测试。'
pubDate: 2026-12-22T14:00:00Z
tags: ['Pawsh', 'Rust', 'GPUI', '插件架构', '系统架构', '教程']
category: '工程研究'
draft: false
featured: false
lang: 'zh'
toc: true
---

> [!NOTE] 系列专栏：Pawsh 使用指南、进阶技巧与自定义插件开发
> **第 4 篇（共 4 篇，完结篇）**——深入拆解 [**Pawsh v1.5.0**](https://github.com/laolarou726/Pawsh) 的原生 Rust + **GPUI Kit 1.1（GPUI 0.3）** 插件体系（[发布页](/zh/pawsh)）。如果你想免编译快速扩展功能，请先阅读 [第 3 篇：Lua / WASM 外部插件](/zh/posts/pawsh-03-custom-external-plugins-lua-and-wasm)。
>
> English Edition: [Read in English (4/4)](/posts/pawsh-04-native-rust-gpui-plugin-development)

对于快速自动化、自定义日志高亮和免编译分享脚本，沙箱化的 Lua 与 WebAssembly 外部插件是最佳选择。但当你想打造自定义 GPUI 弹窗与侧边栏、接入全新的网络/串口传输协议、编写 GPU 着色器特效、挂接后台输出观察器或对接零知识云同步时，就需要使用 Pawsh 的**原生 Rust 插件契约**。

作为本系列的收官之作，我们将拆解 Pawsh 严格的 5 层无环 Workspace DAG，从零实现一个符合 v1.5.0 规范的原生插件（`pawsh-plugin-session-timer`），说明插件之间如何做到**零耦合协作**，并展示无需图形环境即可运行的单元测试。

## 1. 外部插件（Lua/WASM）vs 原生 Rust 插件

| 维度 | 外部 Lua / WASM（[第 3 篇](/zh/posts/pawsh-03-custom-external-plugins-lua-and-wasm)） | 原生 Rust（`PawshPlugin` + `UiPlugin`） |
| :--- | :--- | :--- |
| **分发方式** | 直接放入 `plugins/external/` | 作为 Cargo feature 编译进 `pawsh-app` |
| **热重载** | 实时热重载（约 `550ms` 防抖） | 重新编译（`cargo build`） |
| **自定义 GPUI 控件 / 侧边栏 / 弹窗** | 不支持（复用宿主槽位） | **完整 GPUI 0.3（`gpui_kit`）+ `pawsh-components`** |
| **自定义 `TransportProvider` 协议** | 不支持 | **支持**（SSH、串口、容器、Mosh、Telnet、Mux） |
| **离主线程 `TerminalOutputObserver`** | 不支持 | **支持**（无锁 `ArcSwap` 流式分发） |
| **`ON_COMMAND_INTERCEPT` 命令拦截** | 不支持 | **支持**（`before_command_execute`） |
| **`SyncContributor`（Vault v2 同步）** | 不支持 | **支持**（自动接入 `pawsh.cloud_sync`） |
| **故障隔离** | 虚拟机 Trap / Fuel / 内存上限 | `std::panic::catch_unwind` -> `PluginState::Faulted` |

## 2. 五层无环 Workspace DAG 与四大微内核保证

Pawsh 的 **41 个 crate** 严格遵守有向无环依赖图（`docs/architecture.md`）：UI 代码绝不渗透进核心运行时，31 个内置插件之间也**零**交叉依赖：

```mermaid
flowchart TD
    L0["Layer 0: pawsh-core (零 UI、零异步运行时)"]
    L1["Layer 1: pawsh-config · pawsh-plugin-api · pawsh-term · pawsh-ssh"]
    L2["Layer 2: pawsh-motion · pawsh-components · pawsh-ui · pawsh-plugin-runtime"]
    L3["Layer 3: 31 个内置插件 (plugins/pawsh-plugin-*, 零插件间依赖)"]
    L4["Layer 4: pawsh-app (薄装配根 · bootstrap.rs)"]

    L0 --> L1
    L1 --> L2
    L2 --> L3
    L3 --> L4
```

每个原生插件都天然享有**四大保证**：

1. **禁用即零开销：** 关闭插件会 100% 清除其传输协议、快速连接项、命令、GPUI 快捷键、`ActiveHookMask`（`AtomicU64`）掩码位及 `UiExtensionRegistry` 槽位。使用 `--no-default-features` 编译时，31 个内置插件、`pawsh-ssh` 与 `pawsh-plugin-runtime` 会被彻底排除出二进制。
2. **热路径零插件调用：** 插件永远不会在 UI 线程上按单元格、按字符或按原始 PTY 字节运行。`TerminalPaneView` 直接读取不可变的 `Arc<ResolvedTheme>`、`MotionPolicy` 与 `ArcSwap<TerminalSnapshot>`。
3. **能力强校验与故障隔离：** `PluginHost` 拒绝一切未在 `PluginManifest` 中声明的注册请求，并将 `init`、`activate`、`deactivate`、`on_host_event`、`shutdown` 全部包裹在 `std::panic::catch_unwind` 中。崩溃插件只会进入 `PluginState::Faulted`（可在 **偏好设置 → 插件** 中查看诊断），绝不拖垮核心或其他插件。
4. **延迟动作总线 `HostActionSink`：** UI 插件不持有 `PawshWorkbench` 的可变引用，所有交互都通过发射 `HostAction` 由工作台顺序排空执行，彻底消除 GPUI 可变借用重入 Panic。

## 3. 成对插件设计：`PawshPlugin` + `UiPlugin`

原生插件通过 `Arc<RwLock<State>>` 或原子变量将业务逻辑与 UI 渲染解耦：

- **`PawshPlugin`**（`pawsh-plugin-api`，Layer 1，**零 GPUI 依赖**，`Send + Sync`）：负责无头可测的生命周期、配置解析、命令、传输协议、Hook、服务注册与 `ON_COMMAND_INTERCEPT`。
- **`UiPlugin`**（`pawsh-ui`，Layer 2，GPUI 0.3 / `gpui_kit`）：负责标题栏槽位、侧边栏、状态栏片段、弹窗浮层、窗格叠加层、设置页签、主题调色板、表面特效与动效策略。

### 生命周期一览

| 阶段 | 领域层（`PawshPlugin`） | UI 层（`UiPlugin`） | 说明 |
| :--- | :--- | :--- | :--- |
| 注册 | `init(&mut self, ctx: &mut PluginInitContext)` | `UiExtensionRegistry::register` | 声明 CLI 参数、静态词条（`register_translations`）与嵌入 SVG（`register_svg_asset`）。**严禁磁盘或网络 I/O。** |
| 启用 | `activate(&mut self, ctx: &mut PluginActivateContext)` | `on_activate(config, config_root, window, cx)` | 读取 `ctx.raw_config()`，注册协议、命令、Hook、服务与输出观察器。 |
| 配置变更 | `on_config_changed(&mut self, config: &toml::Value)` | 通过 `HostAction::SavePluginConfig` | 自动持久化在 `[plugins.settings."<plugin_id>"]`。 |
| 停用 | `deactivate(&mut self, ctx: &mut PluginDeactivateContext)` | `on_deactivate(window, cx) -> Vec<HostAction>` | 释放缓存、取消任务，可返回清理动作；宿主自动清除所有注册项。 |
| 退出 | `shutdown(&mut self)` | — | 应用退出前最终清理。 |

### 核心能力与扩展点速查

| 能力标志 | 扩展点 | 主要接口 / 方法 |
| :--- | :--- | :--- |
| `TRANSPORT` | 自定义会话传输协议 | `ctx.register_transport(Arc<dyn TransportProvider>)` |
| `QUICK_CONNECT` | 侧边栏与命令面板快速连接 | `ctx.register_quick_connect(Arc<dyn QuickConnectProvider>)` |
| `COMMANDS` / `KEYBINDINGS` | 命名命令与跨平台快捷键 | `ctx.register_command(CommandSpec)` + `UiPlugin::handle_command` |
| `TITLEBAR_UI` | 标题栏控件与标签徽章 | `UiPlugin::render_titlebar_slot`、`render_tab_badge` |
| `SIDEBAR_UI` | 可折叠左侧边栏面板 | `UiPlugin::render_sidebar` |
| `WORKSPACE_LAYOUT` | 多窗格布局策略 | `UiPlugin::render_workspace_layout` |
| `WORKSPACE_VIEW` | 辅助抽屉 / 工作区视图 | 如 `pawsh.snippets` 抽屉模式 |
| `STATUS_BAR_UI` | 底部状态栏宿主或左右片段 | `UiPlugin::render_bottom_bar`、`render_status_segments` |
| `TERMINAL_BAR_UI` | 窗格顶部/底部停靠栏 | 如 `pawsh.telemetry`、`pawsh.broadcast` |
| `PANE_OVERLAY_UI` | 锚定光标/命令块的窗格叠加层 | `UiPlugin::render_pane_overlay` |
| `OVERLAY_UI` | Z4/Z5 浮动弹层与模态框 | `UiPlugin::render_overlay` |
| `SETTINGS_UI` | 偏好设置动态页签 | `UiPlugin::settings_tabs`、`render_settings_tab` |
| `THEME_PROVIDER` / `SURFACE_EFFECTS` / `MOTION_EFFECTS` | 主题、毛玻璃表面、动效曲线 | `provide_theme_palette`、`decorate_surface`、`provide_motion_policy` |
| `ROW_HIGHLIGHTER` | 无锁行级输出高亮 | `UiPlugin::provide_row_highlighter` |
| `ENV_ISOLATION` | 环境隔离视觉与高危命令拦截 | `before_command_execute`（`ON_COMMAND_INTERCEPT`） |
| `SESSION_HOOKS` | 掩码门控生命周期事件 | `ctx.subscribe_hooks(HookFlags)` + `on_host_event` |
| `SERVICES` | 插件间服务总线 | `ctx.register_service` / `ctx.services().get::<T>()` |
| `CLI_FLAGS` / `CONFIG_STORAGE` | 启动参数与 TOML 配置存储 | `init_ctx.register_cli_flag` / `HostAction::SavePluginConfig` |

## 4. 实战演练：编写 `pawsh-plugin-session-timer`

下面实现一个完全符合 Pawsh v1.5.0 API 的内置插件：统计已完成命令数量与上一条命令耗时，在底部状态栏展示徽章，在 `[plugins.settings."community.session_timer"]` 持久化开关与慢命令阈值，并提供专属偏好设置页。

### 第一步：`plugins/pawsh-plugin-session-timer/Cargo.toml`

严格只依赖 Layer 0–2 的 crate（**零**跨插件依赖）：

```toml
[package]
name = "pawsh-plugin-session-timer"
version = "0.1.0"
edition = "2024"

[dependencies]
gpui-kit.workspace = true
parking_lot.workspace = true
pawsh-components = { path = "../../crates/pawsh-components" }
pawsh-core = { path = "../../crates/pawsh-core" }
pawsh-plugin-api = { path = "../../crates/pawsh-plugin-api" }
pawsh-ui = { path = "../../crates/pawsh-ui" }
serde.workspace = true
toml.workspace = true
```

### 第二步：`plugins/pawsh-plugin-session-timer/src/lib.rs`

```rust
use gpui_kit::{AnyElement, App, IntoElement, ParentElement, Styled, Window, div, px};
use parking_lot::RwLock;
use pawsh_components::{SectionHeader, Switch};
use pawsh_core::PluginId;
use pawsh_plugin_api::{
    CommandId, CommandSpec, HookFlags, HostAction, HostEvent, KeybindingSpec, PawshPlugin,
    PluginActivateContext, PluginCapabilities, PluginCategory, PluginDeactivateContext,
    PluginInitContext, PluginManifest, PluginResult, SettingsTabDescriptor, StatusAlign,
};
use pawsh_ui::{HostActionSink, IconName, UiPlugin, WorkspaceRenderView};
use std::any::Any;
use std::path::Path;
use std::sync::Arc;

pub const PLUGIN_ID: &str = "community.session_timer";
pub const CMD_RESET: &str = "session_timer.reset";
pub const TAB_SETTINGS: &str = "session_timer";

const CAPABILITIES: PluginCapabilities = PluginCapabilities::COMMANDS
    .union(PluginCapabilities::KEYBINDINGS)
    .union(PluginCapabilities::STATUS_BAR_UI)
    .union(PluginCapabilities::SETTINGS_UI)
    .union(PluginCapabilities::SESSION_HOOKS)
    .union(PluginCapabilities::CONFIG_STORAGE);

const SUBSCRIBED_HOOKS: HookFlags =
    HookFlags::ON_SESSION_OPENED.union(HookFlags::ON_COMMAND_FINISHED);

#[derive(Default)]
struct SharedTimerState {
    enabled: bool,
    completed_count: u64,
    last_duration_ms: u64,
    last_failed: bool,
    slow_threshold_ms: u64,
}

#[derive(Debug)]
enum TimerMsg {
    ToggleEnabled(bool),
}

pub fn create_plugin() -> (Box<dyn PawshPlugin>, Box<dyn UiPlugin>) {
    let shared = Arc::new(RwLock::new(SharedTimerState {
        enabled: true,
        slow_threshold_ms: 2_000,
        ..SharedTimerState::default()
    }));
    (
        Box::new(SessionTimerPlugin {
            shared: Arc::clone(&shared),
        }),
        Box::new(SessionTimerUiPlugin { shared }),
    )
}

pub struct SessionTimerPlugin {
    shared: Arc<RwLock<SharedTimerState>>,
}

impl PawshPlugin for SessionTimerPlugin {
    fn manifest(&self) -> PluginManifest {
        PluginManifest {
            id: PluginId::from(PLUGIN_ID),
            name: "Session Timer",
            version: env!("CARGO_PKG_VERSION"),
            description: "Shows the last command duration and total count in the status bar.",
            author: "Community",
            category: PluginCategory::Utility,
            capabilities: CAPABILITIES,
            optional_dependencies: &["pawsh.status_bar"],
            enabled_by_default: true,
        }
    }

    fn init(&mut self, _ctx: &mut PluginInitContext<'_>) -> PluginResult<()> {
        // 仅在此注册静态词条或嵌入 SVG（禁止磁盘/网络 I/O）
        Ok(())
    }

    fn activate(&mut self, ctx: &mut PluginActivateContext<'_>) -> PluginResult<()> {
        if let Some(raw) = ctx.raw_config() {
            self.apply_config(raw);
        }
        ctx.subscribe_hooks(SUBSCRIBED_HOOKS)?;
        ctx.register_command(
            CommandSpec::new(CMD_RESET, PLUGIN_ID, "Reset Session Timer")
                .with_description("Clear recorded command count and last duration")
                .with_category("Utility")
                .with_icon(IconName::Activity.asset_path())
                .with_keybinding(KeybindingSpec::new("cmd-alt-0", "ctrl-alt-0")),
        )?;
        Ok(())
    }

    fn deactivate(&mut self, _ctx: &mut PluginDeactivateContext) -> PluginResult<()> {
        let mut s = self.shared.write();
        s.completed_count = 0;
        s.last_duration_ms = 0;
        s.last_failed = false;
        Ok(())
    }

    fn on_config_changed(&mut self, config: &toml::Value) {
        self.apply_config(config);
    }

    fn on_host_event(&mut self, event: &HostEvent) -> Vec<HostAction> {
        match event {
            HostEvent::CommandFinished {
                duration_ms,
                exit_code,
                ..
            } => {
                let mut s = self.shared.write();
                s.completed_count = s.completed_count.saturating_add(1);
                s.last_duration_ms = *duration_ms;
                s.last_failed = exit_code.is_some_and(|code| code != 0);
                vec![HostAction::NotifyPluginUi]
            }
            HostEvent::SessionOpened { .. } => vec![HostAction::NotifyPluginUi],
            _ => Vec::new(),
        }
    }
}

impl SessionTimerPlugin {
    fn apply_config(&self, config: &toml::Value) {
        let mut s = self.shared.write();
        if let Some(v) = config.get("enabled").and_then(toml::Value::as_bool) {
            s.enabled = v;
        }
        if let Some(ms) = config.get("slow_threshold_ms").and_then(toml::Value::as_integer) {
            s.slow_threshold_ms = ms.max(0) as u64;
        }
    }
}

pub struct SessionTimerUiPlugin {
    shared: Arc<RwLock<SharedTimerState>>,
}

impl UiPlugin for SessionTimerUiPlugin {
    fn id(&self) -> PluginId {
        PluginId::from(PLUGIN_ID)
    }

    fn capabilities(&self) -> PluginCapabilities {
        CAPABILITIES
    }

    fn priority(&self) -> i32 {
        110
    }

    // 显式退出无关事件与按键分发（v1.3.0+ 零空闲开销优化）
    fn subscribed_events(&self) -> HookFlags {
        HookFlags::empty()
    }

    fn wants_input(&self, _view: &WorkspaceRenderView<'_>) -> bool {
        false
    }

    fn on_activate(
        &mut self,
        _config: Option<&toml::Value>,
        _config_root: &Path,
        _window: &mut Window,
        _cx: &mut App,
    ) -> Vec<HostAction> {
        Vec::new()
    }

    fn handle_command(
        &mut self,
        cmd: &CommandId,
        _view: &WorkspaceRenderView<'_>,
        _window: &mut Window,
        _cx: &mut App,
    ) -> Vec<HostAction> {
        if cmd.as_str() == CMD_RESET {
            let mut s = self.shared.write();
            s.completed_count = 0;
            s.last_duration_ms = 0;
            s.last_failed = false;
            return vec![HostAction::NotifyPluginUi];
        }
        Vec::new()
    }

    fn handle_message(
        &mut self,
        msg: Box<dyn Any>,
        _window: &mut Window,
        _cx: &mut App,
    ) -> Vec<HostAction> {
        let Ok(timer_msg) = msg.downcast::<TimerMsg>() else {
            return Vec::new();
        };
        let TimerMsg::ToggleEnabled(enabled) = *timer_msg;
        let slow_ms = {
            let mut s = self.shared.write();
            s.enabled = enabled;
            s.slow_threshold_ms
        };
        let mut tbl = toml::map::Map::new();
        tbl.insert("enabled".to_string(), toml::Value::Boolean(enabled));
        tbl.insert(
            "slow_threshold_ms".to_string(),
            toml::Value::Integer(slow_ms as i64),
        );
        vec![
            HostAction::SavePluginConfig {
                plugin_id: PluginId::from(PLUGIN_ID),
                config: toml::Value::Table(tbl),
            },
            HostAction::NotifyPluginUi,
        ]
    }

    fn render_status_segments(
        &self,
        align: StatusAlign,
        view: &WorkspaceRenderView<'_>,
        _sink: &HostActionSink,
    ) -> Vec<AnyElement> {
        if align != StatusAlign::Right {
            return Vec::new();
        }
        let s = self.shared.read();
        if !s.enabled || s.completed_count == 0 {
            return Vec::new();
        }
        let color = if s.last_failed {
            view.theme.components.danger
        } else if s.last_duration_ms >= s.slow_threshold_ms {
            view.theme.accent
        } else {
            view.theme.text_muted
        };
        vec![
            div()
                .px(px(6.0))
                .text_size(px(11.0))
                .text_color(color)
                .child(format!("{} ms · #{}", s.last_duration_ms, s.completed_count))
                .into_any_element(),
        ]
    }

    fn settings_tabs(&self) -> Vec<SettingsTabDescriptor> {
        vec![SettingsTabDescriptor {
            id: TAB_SETTINGS.to_string(),
            owner: PluginId::from(PLUGIN_ID),
            label: "Session Timer".to_string(),
            icon_path: Some(IconName::Activity.asset_path().to_string()),
            priority: 120,
        }]
    }

    fn render_settings_tab(
        &self,
        tab_id: &str,
        view: &WorkspaceRenderView<'_>,
        sink: &HostActionSink,
    ) -> Option<AnyElement> {
        if tab_id != TAB_SETTINGS {
            return None;
        }
        let enabled = self.shared.read().enabled;
        let sink = sink.clone();
        Some(
            div()
                .w_full()
                .flex()
                .flex_col()
                .gap(px(12.0))
                .child(SectionHeader::new("Session Timer", &view.theme.components))
                .child(
                    Switch::new("session-timer-enabled", enabled, &view.theme.components)
                        .label("Show command duration in status bar")
                        .on_toggle(move |next, window, cx| {
                            sink(
                                HostAction::plugin_message(PLUGIN_ID, TimerMsg::ToggleEnabled(next)),
                                window,
                                cx,
                            );
                        }),
                )
                .into_any_element(),
        )
    }
}
```

### 第三步：接入 `crates/pawsh-app`

1. 在 `crates/pawsh-app/Cargo.toml` 添加可选依赖与 Cargo feature：
   ```toml
   [features]
   default = [..., "plugin-session-timer"]
   plugin-session-timer = ["dep:pawsh-plugin-session-timer"]

   [dependencies]
   pawsh-plugin-session-timer = { path = "../../plugins/pawsh-plugin-session-timer", optional = true }
   ```
2. 在 `crates/pawsh-app/src/bootstrap.rs` 的 `create_builtin_plugins()` 中注册：
   ```rust
   #[cfg(feature = "plugin-session-timer")]
   {
       let (p, u) = pawsh_plugin_session_timer::create_plugin();
       domain.push(p);
       ui.push(u);
   }
   ```
3. *（可选）* 在 `IconName::for_plugin` 与 `crates/pawsh-app/src/i18n/` 中补齐专属图标与双语名称/描述，让它在 **偏好设置 → 插件** 与 OOBE 向导中与内置插件浑然一体。

> [!TIP] 两个立竿见影的性能习惯（v1.3.0 引入）
> 务必覆写 **`UiPlugin::subscribed_events()`**，只声明真正关注的 `HookFlags`（不需要就返回 `HookFlags::empty()`）；同时覆写 **`UiPlugin::wants_input()`**，在弹窗或输入框未聚焦时返回 `false`，避免在每一次终端敲键上做无谓的虚函数分发。

## 5. 插件间零耦合协作的五种武器

Pawsh 的内置插件之间**禁止**直接互相依赖 crate，协作全部经由宿主契约完成：

- **`ServiceRegistry`：** 用 `ctx.register_service(...)` 暴露 `Arc<dyn MyService>`，其他插件通过 `ctx.services().get::<Arc<dyn MyService>>()` 按需读取。例如 `pawsh.command_palette` 消费 `pawsh.snippets` 的 `SnippetProvider`，`pawsh.intellisense` 消费 `pawsh.ssh` 的 `RemoteCommandRunner`。
- **`TerminalOutputObserver`：** 注册基于无锁 `ArcSwap` 的后台输出观察器（`ctx.register_output_observer(...)`）。`pawsh.triggers`、`pawsh.recorder` 与 `pawsh.ai` 都通过它消费输出流，绝不无故唤醒 GPUI 主线程。
- **`SyncContributor`：** 实现并注册 `SyncContributor`（如 `"snippets"`、`"triggers"`），即可自动接入 `pawsh.cloud_sync` 的零知识加密 Vault v2 同步。
- **`ON_COMMAND_INTERCEPT`：** 订阅 `HookFlags::ON_COMMAND_INTERCEPT` 并覆写 `before_command_execute`，在命令真正进入 PTY 前完成高危规则审查。
- **事件驱动刷新（`spawn_notify_refresh_task`）：** 用 `tokio::sync::Notify` 配合 `pawsh_ui::spawn_notify_refresh_task` 替代定时器轮询，做到 **0% 空闲 CPU** 并原生兼容 GPUI `TestScheduler`。

## 6. 无界面单元测试、Lint 与隔离性验证

由于 `PawshPlugin` 零 GPUI 依赖，你可以直接驱动 `PluginHost` 编写毫秒级单元测试，无需任何显示服务器：

```rust
#[cfg(test)]
mod tests {
    use super::*;
    use pawsh_plugin_api::PluginHost;

    #[test]
    fn activates_handles_command_finished_and_purges_on_deactivate() {
        let mut host = PluginHost::new();
        let (domain, _ui) = create_plugin();
        let id = host.register(domain).unwrap();

        host.activate_plugin(&id, None, Path::new(".")).unwrap();
        assert!(host.is_active(&id));
        assert_eq!(host.commands().owner_of(&CommandId::from(CMD_RESET)), Some(&id));

        host.dispatch_host_event(&HostEvent::CommandFinished {
            window_id: 1,
            tab_id: pawsh_core::TabId::new(),
            pane_id: pawsh_core::PaneId::new(),
            session_id: pawsh_core::SessionId::new(),
            block_id: 1,
            command: "cargo check".to_string(),
            exit_code: Some(0),
            duration_ms: 420,
            cwd: None,
            session_title: "local".to_string(),
            window_focused: true,
            pane_focused: true,
        });

        host.deactivate_plugin(&id).unwrap();
        assert!(!host.is_active(&id));
        assert_eq!(host.commands().owner_of(&CommandId::from(CMD_RESET)), None);
    }
}
```

提交 PR 前执行全量校验：

```bash
# 运行全量测试
cargo nextest run --workspace

# 运行严格 Clippy 检查
cargo lint

# 验证纯核心构建零插件依赖泄漏
cargo build --release -p pawsh-app --no-default-features --bin pawsh
cargo tree -p pawsh-app --no-default-features
```

至此，从日常上手、生产防护与 `pawsh cli` 自动化，到沙箱 Lua/WASM 热重载插件与原生 Rust + GPUI 插件开发，你已经掌握了 Pawsh 的完整拼图。前往 [Pawsh 发布页](/zh/pawsh) 下载体验，或直接前往 [github.com/laolarou726/Pawsh](https://github.com/laolarou726/Pawsh) 阅读源码、提交你自己的第一个插件吧！

---

### 系列导航

1. [Pawsh（1/4）：上手指南——微内核架构、多协议连接、IntelliSense v2 与日常工作流](/zh/posts/pawsh-01-getting-started-and-daily-workflow)
2. [Pawsh（2/4）：进阶技巧与效率秘籍——生产防护、命令片段、输出触发器、脱敏录制与 CLI 自动化](/zh/posts/pawsh-02-power-user-tips-safety-and-automation)
3. [Pawsh（3/4）：自定义外部插件开发——沙箱 Lua 与 WebAssembly 1.0 MVP 热重载实战](/zh/posts/pawsh-03-custom-external-plugins-lua-and-wasm)
4. **Pawsh（4/4）：原生 Rust 与 GPUI 插件开发——PawshPlugin、UiPlugin、服务总线与零开销隔离** *（当前篇）*
