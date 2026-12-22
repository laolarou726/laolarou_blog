---
title: 'Pawsh (4/4): Writing Native Rust & GPUI Plugins — PawshPlugin, UiPlugin, Services & Zero-Overhead Isolation'
description: 'Inside Pawsh v1.5.0’s native plugin architecture: the 5-layer acyclic workspace DAG, pairing headless PawshPlugin with GPUI UiPlugin, building a complete pawsh-plugin-session-timer crate, zero-coupling peer collaboration via ServiceRegistry and SyncContributor, and headless unit testing.'
pubDate: 2026-12-22T14:00:00Z
tags: ['Pawsh', 'Rust', 'GPUI', 'Plugin Architecture', 'Systems Architecture', 'Tutorial']
category: 'Engineering'
draft: false
featured: false
lang: 'en'
toc: true
---

> [!NOTE] Series: Pawsh — Usage, Power Tips & Custom Plugin Development
> **Part 4 of 4 (Series Finale)** — Deep dive into authoring native Rust + **GPUI Kit 1.1 (GPUI 0.3)** plugins for [**Pawsh v1.5.0**](https://github.com/laolarou726/Pawsh) ([Release Hub](/pawsh)). For sandboxed no-compile Lua and WASM plugins, check [Part 3](/posts/pawsh-03-custom-external-plugins-lua-and-wasm).
>
> 中文版：[阅读简体中文版（4/4）](/zh/posts/pawsh-04-native-rust-gpui-plugin-development)

External Lua and WebAssembly plugins are unbeatable for quick automation, custom log highlighters, and sharing scripts without a compiler. When you need full-power capabilities—custom GPUI modals and sidebars, new transport protocols like SSH or Serial, GPU backdrop shaders, off-thread output observers, or encrypted cloud-sync scopes—you step up to Pawsh's **native Rust plugin contract**.

In this final part, we unpack Pawsh's strict 5-layer workspace DAG, walk through a complete v1.5.0-accurate native plugin (`pawsh-plugin-session-timer`), show how built-in plugins collaborate with **zero cross-plugin coupling**, and demonstrate headless unit testing without a display server.

## 1. External (Lua/WASM) vs. Native Rust Plugins

| Dimension | External Lua / WASM ([Part 3](/posts/pawsh-03-custom-external-plugins-lua-and-wasm)) | Native Rust (`PawshPlugin` + `UiPlugin`) |
| :--- | :--- | :--- |
| **Distribution** | Drop files into `plugins/external/` | Compiled into `pawsh-app` (feature-gated) |
| **Hot-Reload** | Live (~`550ms` debounced) | Recompile (`cargo build`) |
| **Custom GPUI Views / Sidebars / Modals** | No (uses host slots) | **Full GPUI 0.3 (`gpui_kit`) + `pawsh-components`** |
| **Custom `TransportProvider` Protocols** | No | **Yes** (SSH, Serial, Docker, Mosh, Telnet, Mux) |
| **Off-UI `TerminalOutputObserver`** | No | **Yes** (lock-free `ArcSwap` stream) |
| **`ON_COMMAND_INTERCEPT` Guard** | No | **Yes** (`before_command_execute`) |
| **`SyncContributor` (Vault v2)** | No | **Yes** (plugs straight into `pawsh.cloud_sync`) |
| **Fault Isolation** | VM trap / fuel / memory cap | `std::panic::catch_unwind` -> `PluginState::Faulted` |

## 2. The 5-Layer Acyclic Workspace DAG & 4 Guarantees

Pawsh's **41-crate workspace** enforces a strict directed acyclic graph (`docs/architecture.md`) so UI code never leaks into core runtime crates and plugins never depend on each other:

```mermaid
flowchart TD
    L0["Layer 0: pawsh-core (Zero UI, zero async)"]
    L1["Layer 1: pawsh-config · pawsh-plugin-api · pawsh-term · pawsh-ssh"]
    L2["Layer 2: pawsh-motion · pawsh-components · pawsh-ui · pawsh-plugin-runtime"]
    L3["Layer 3: 31 Built-in Plugins (plugins/pawsh-plugin-*, ZERO cross-plugin deps)"]
    L4["Layer 4: pawsh-app (Thin Composition Root · bootstrap.rs)"]

    L0 --> L1
    L1 --> L2
    L2 --> L3
    L3 --> L4
```

Every native plugin inherits **four hard guarantees**:

1. **Zero Overhead When Disabled:** Deactivating a plugin purges 100% of its transports, quick-connect providers, commands, GPUI keybindings, hook bitmask bits (`ActiveHookMask` `AtomicU64`), and active `UiExtensionRegistry` slots. Compiling with `--no-default-features` strips all 31 built-in plugins, `pawsh-ssh`, and `pawsh-plugin-runtime` from the binary entirely.
2. **Zero Hot-Path Plugin Calls:** Plugins never run per terminal cell, per glyph, or per raw PTY byte on the UI thread. `TerminalPaneView` reads immutable `Arc<ResolvedTheme>`, `MotionPolicy`, and `ArcSwap<TerminalSnapshot>` directly.
3. **Capability Enforcement & Fault Isolation:** `PluginHost` rejects registrations whose `PluginCapabilities` flag wasn't declared in `PluginManifest`, and wraps `init`, `activate`, `deactivate`, `on_host_event`, and `shutdown` inside `std::panic::catch_unwind`. A panicking plugin transitions to `PluginState::Faulted` (visible in **Preferences → Plugins**) without crashing Core or siblings.
4. **Deferred `HostActionSink`:** UI plugins never hold mutable references to `PawshWorkbench`. Interactions emit `HostAction` values drained sequentially—eliminating GPUI mutable-borrow re-entrancy panics.

## 3. Anatomy of a Paired Plugin (`PawshPlugin` + `UiPlugin`)

Native plugins cleanly split domain logic from rendering across two traits sharing `Arc<RwLock<State>>` or atomics:

- **`PawshPlugin`** (`pawsh-plugin-api`, Layer 1, **zero GPUI dependencies**, `Send + Sync`): headless-testable lifecycle, config, commands, transports, hooks, services, and `ON_COMMAND_INTERCEPT`.
- **`UiPlugin`** (`pawsh-ui`, Layer 2, GPUI 0.3 / `gpui_kit`): titlebar slots, sidebars, status bar segments, floating overlays/modals, pane overlays, settings tabs, theme palettes, surface effects, and motion policies.

### Lifecycle Table

| Phase | Domain (`PawshPlugin`) | UI (`UiPlugin`) | Notes |
| :--- | :--- | :--- | :--- |
| Register | `init(&mut self, ctx: &mut PluginInitContext)` | `UiExtensionRegistry::register` | Declare CLI flags, static translations (`register_translations`), and SVG assets (`register_svg_asset`). **No disk/network I/O.** |
| Enable | `activate(&mut self, ctx: &mut PluginActivateContext)` | `on_activate(config, config_root, window, cx)` | Load `ctx.raw_config()`, register transports/commands/hooks/services/observers. |
| Live Config | `on_config_changed(&mut self, config: &toml::Value)` | via `HostAction::SavePluginConfig` | Persisted automatically under `[plugins.settings."<plugin_id>"]`. |
| Disable | `deactivate(&mut self, ctx: &mut PluginDeactivateContext)` | `on_deactivate(window, cx) -> Vec<HostAction>` | Release caches, cancel tasks, optionally return cleanup actions. Host purges registrations automatically. |
| Exit | `shutdown(&mut self)` | — | Final teardown before app exit. |

### Key Capabilities & Extension Points

| Capability Flag | Extension Point | Primary Trait / Method |
| :--- | :--- | :--- |
| `TRANSPORT` | Custom session transport scheme | `ctx.register_transport(Arc<dyn TransportProvider>)` |
| `QUICK_CONNECT` | Sidebar & Command Palette entries | `ctx.register_quick_connect(Arc<dyn QuickConnectProvider>)` |
| `COMMANDS` / `KEYBINDINGS` | Named commands & GPUI chords | `ctx.register_command(CommandSpec)` + `UiPlugin::handle_command` |
| `TITLEBAR_UI` | Titlebar slots & tab badges | `UiPlugin::render_titlebar_slot`, `render_tab_badge` |
| `SIDEBAR_UI` | Collapsible left sidebar | `UiPlugin::render_sidebar` |
| `WORKSPACE_LAYOUT` | Multi-pane layout strategy | `UiPlugin::render_workspace_layout` |
| `WORKSPACE_VIEW` | Auxiliary drawer / workspace view | `pawsh.snippets` drawer pattern |
| `STATUS_BAR_UI` | Bottom bar shell or left/right segments | `UiPlugin::render_bottom_bar`, `render_status_segments` |
| `TERMINAL_BAR_UI` | Pane-top/bottom docked bars | e.g., `pawsh.telemetry`, `pawsh.broadcast` |
| `PANE_OVERLAY_UI` | Per-pane overlays anchored to cursor/blocks | `UiPlugin::render_pane_overlay` |
| `OVERLAY_UI` | Floating Z4/Z5 popovers & modals | `UiPlugin::render_overlay` |
| `SETTINGS_UI` | Dynamic tabs inside Preferences | `UiPlugin::settings_tabs`, `render_settings_tab` |
| `THEME_PROVIDER` / `SURFACE_EFFECTS` / `MOTION_EFFECTS` | Theme, backdrop blur, motion curves | `provide_theme_palette`, `decorate_surface`, `provide_motion_policy` |
| `ROW_HIGHLIGHTER` | Lock-free output styling | `UiPlugin::provide_row_highlighter` |
| `ENV_ISOLATION` | Prod/Staging tint & command guards | `before_command_execute` (`ON_COMMAND_INTERCEPT`) |
| `SESSION_HOOKS` | Bitmask-gated lifecycle events | `ctx.subscribe_hooks(HookFlags)` + `on_host_event` |
| `SERVICES` | Peer-plugin service bus | `ctx.register_service` / `ctx.services().get::<T>()` |
| `CLI_FLAGS` / `CONFIG_STORAGE` | Startup CLI switches & TOML storage | `init_ctx.register_cli_flag` / `HostAction::SavePluginConfig` |

## 4. Complete Walkthrough: Building `pawsh-plugin-session-timer`

Let's build a clean, v1.5.0-accurate built-in plugin that tracks how many commands completed and the duration of the last command, surfaces a live status bar pill, persists a highlight threshold under `[plugins.settings."community.session_timer"]`, and adds a Preferences tab.

### Step 1: `plugins/pawsh-plugin-session-timer/Cargo.toml`

Depend strictly on Layer 0–2 workspace crates (**zero** cross-plugin dependencies):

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

### Step 2: `plugins/pawsh-plugin-session-timer/src/lib.rs`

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
        // Register static i18n bundles or embedded SVGs here (zero disk/network I/O).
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

    // Opt out of unrelated events & per-keystroke input dispatch (zero idle overhead!)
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

### Step 3: Wire It Into `crates/pawsh-app`

1. Add the crate as an optional dependency and feature flag in `crates/pawsh-app/Cargo.toml`:
   ```toml
   [features]
   default = [..., "plugin-session-timer"]
   plugin-session-timer = ["dep:pawsh-plugin-session-timer"]

   [dependencies]
   pawsh-plugin-session-timer = { path = "../../plugins/pawsh-plugin-session-timer", optional = true }
   ```
2. Register the pair inside `create_builtin_plugins()` in `crates/pawsh-app/src/bootstrap.rs`:
   ```rust
   #[cfg(feature = "plugin-session-timer")]
   {
       let (p, u) = pawsh_plugin_session_timer::create_plugin();
       domain.push(p);
       ui.push(u);
   }
   ```
3. *(Optional)* Add an `IconName::for_plugin` entry and localized name/description in `crates/pawsh-app/src/i18n/` so it matches the built-in plugins in **Preferences → Plugins** and the OOBE wizard.

> [!TIP] Two Easy Performance Wins (Introduced in v1.3.0)
> Always override **`UiPlugin::subscribed_events()`** to return only the exact `HookFlags` you care about (or `HookFlags::empty()`), and override **`UiPlugin::wants_input()`** to return `false` whenever your modal or text input isn't focused. That skips virtual dispatch on unrelated events and every single terminal keystroke!

## 5. Peer Plugin Collaboration Without Coupling

Built-in plugins **never** import each other's crates. Instead, Pawsh provides five decoupled collaboration primitives:

- **`ServiceRegistry`:** Export an `Arc<dyn MyService>` with `ctx.register_service(...)` and consume it anywhere via `ctx.services().get::<Arc<dyn MyService>>()`. For example, `pawsh.command_palette` queries `SnippetProvider` exposed by `pawsh.snippets`, and `pawsh.intellisense` queries `RemoteCommandRunner` exposed by `pawsh.ssh`.
- **`TerminalOutputObserver`:** Register an off-UI observer (`ctx.register_output_observer(...)`) backed by lock-free `ArcSwap`. `pawsh.triggers`, `pawsh.recorder`, and `pawsh.ai` all fan out live output without waking the GPUI thread unnecessarily.
- **`SyncContributor`:** Implement `SyncContributor` (e.g., `"snippets"`, `"triggers"`) and register it in `activate()` to automatically participate in `pawsh.cloud_sync`'s zero-knowledge encrypted Vault v2 sync.
- **`ON_COMMAND_INTERCEPT`:** Subscribe to `HookFlags::ON_COMMAND_INTERCEPT` and override `before_command_execute` to inspect or gate dangerous commands before PTY execution.
- **Event-Driven UI Refreshes (`spawn_notify_refresh_task`):** Rather than polling on timers, pair a `tokio::sync::Notify` with `pawsh_ui::spawn_notify_refresh_task` for **0% idle CPU** and clean compatibility with GPUI's `TestScheduler`.

## 6. Headless Testing, Linting & Isolation Verification

Because `PawshPlugin` has zero GPUI dependencies, you can unit-test registration, capability checks, lifecycle teardown, and event dispatch in milliseconds—no display server required:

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

Before opening a PR to Pawsh, run the workspace verification suite:

```bash
# Run all workspace tests
cargo nextest run --workspace

# Run Clippy under strict workspace lints
cargo lint

# Prove zero plugin leakage into Core-only builds
cargo build --release -p pawsh-app --no-default-features --bin pawsh
cargo tree -p pawsh-app --no-default-features
```

You now have the full picture—from daily shortcuts and production safety guards to hot-reloaded Lua/WASM scripts and native Rust + GPUI plugins. Grab Pawsh from the [Pawsh Release Hub](/pawsh) or dive straight into the source at [github.com/laolarou726/Pawsh](https://github.com/laolarou726/Pawsh)!

---

### Series Navigation

1. [Pawsh (1/4): Getting Started — Microkernel Core, Unified Connections, IntelliSense v2 & Daily Workflow](/posts/pawsh-01-getting-started-and-daily-workflow)
2. [Pawsh (2/4): Power-User Tips — Production Safety, Snippets, Output Triggers, Recording, Config & CLI Automation](/posts/pawsh-02-power-user-tips-safety-and-automation)
3. [Pawsh (3/4): Writing Custom External Plugins — Sandboxed Lua & WebAssembly 1.0 MVP with Live Hot-Reload](/posts/pawsh-03-custom-external-plugins-lua-and-wasm)
4. **Pawsh (4/4): Writing Native Rust & GPUI Plugins — PawshPlugin, UiPlugin, Services & Zero-Overhead Isolation** *(This Post)*
