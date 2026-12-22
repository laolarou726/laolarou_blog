---
title: 'Pawsh (3/4): Writing Custom External Plugins — Sandboxed Lua & WebAssembly 1.0 MVP with Live Hot-Reload'
description: 'Build your own Pawsh plugins without recompiling Pawsh: complete plugin.toml reference, sandbox limits, all 12 Lua pawsh.* APIs, all 14 WASM host imports, working copy-paste Lua + WAT + no_std Rust examples, hot-reload architecture, and honest v1.5.0 workbench integration notes.'
pubDate: 2026-12-22T12:00:00Z
tags: ['Pawsh', 'Lua', 'WebAssembly', 'Plugin Architecture', 'Rust', 'Tutorial']
category: 'Engineering'
draft: false
featured: true
lang: 'en'
toc: true
---

> [!NOTE] Series: Pawsh — Usage, Power Tips & Custom Plugin Development
> **Part 3 of 4** — Hands-on guide to writing sandboxed third-party **Lua** and **WebAssembly (`.wasm`)** plugins for [**Pawsh v1.5.0**](https://github.com/laolarou726/Pawsh) ([Release Hub](/pawsh)). Every limit, API signature, and host import in this post is taken directly from `crates/pawsh-plugin-runtime/`.
>
> 中文版：[阅读简体中文版（3/4）](/zh/posts/pawsh-03-custom-external-plugins-lua-and-wasm)

If you want to add custom log highlighting rules, project-specific Quick Connect entries, Command Palette shortcuts, or bilingual session-event hooks to Pawsh, you **do not** need to fork the repo or compile a single line of Rust.

Pawsh ships a **100% pure-Rust sandboxed external plugin runtime** (`crates/pawsh-plugin-runtime`, compiled behind the default `external-plugins` feature) that loads drop-in **`.lua`** scripts and **`.wasm`** (WebAssembly 1.0 MVP) binaries straight from `<config_dir>/plugins/external/`—and **hot-reloads** them live whenever you hit save.

## 1. How the Sandboxed Runtime Works

Unlike plugin hosts that embed C libraries (`wasmtime` or `mlua`), Pawsh executes both languages inside compact, fuel-metered pure-Rust VMs: a recursive-descent **Lua 5.x AST interpreter** (`lua_vm.rs`) and a **WebAssembly 1.0 MVP stack-machine VM** (`wasm_vm.rs`). When `<config_dir>/plugins/external/` does not exist or is empty, the runtime takes a zero-allocation fast path with zero background hashing overhead.

```mermaid
flowchart LR
    DIR["plugins/external/&lt;plugin&gt;/ (plugin.toml + .lua/.wasm)"] --> WATCH["mtime + SHA-256 Watcher (300ms poll / 250ms debounce)"]
    WATCH --> VAL["Manifest Validator &amp; Capability Parser"]
    VAL --> VM["Sandboxed Lua AST VM or WASM 1.0 MVP VM"]
    VM --> BR["Capability-Gated PluginHostBridge"]
    BR --> HOST["ExternalPluginHost (Fault Isolated)"]
    HOST --> WB["PawshWorkbench (Commands / Highlight / QuickConnect / Hooks / i18n)"]
```

A few engineering details worth appreciating before you write your first plugin:

- **No OS escape hatches:** In Lua, `os`, `io`, `package`, `debug`, `dofile`, and `loadfile` are completely absent. In WASM, only imports from module `"pawsh"` are allowed.
- **Fault isolation:** Panics, syntax errors, fuel exhaustion, memory out-of-bounds, and capability denials quarantine **only** the offending plugin in `PluginState::Faulted`—Core and sibling plugins keep running.
- **Fast hot-reload:** The pure-std watcher polls every `300ms`, debounces edits for `250ms`, and uses a Git-style `2s` racy-stat mtime window so unchanged plugins perform **zero** file reads or SHA-256 hashes.

## 2. Directory Layout & Complete `plugin.toml` Reference

Create one subdirectory per plugin inside your OS config folder:

- **macOS:** `~/Library/Application Support/pawsh/plugins/external/<your-plugin>/`
- **Linux:** `~/.config/pawsh/plugins/external/<your-plugin>/`
- **Windows:** `%APPDATA%\pawsh\plugins\external\<your-plugin>\`

Inside that folder, place a `plugin.toml` manifest alongside your `.lua` or `.wasm` entrypoint:

```toml
id = "com.example.ops_companion"
name = "Ops Companion"
version = "0.1.0"
description = "Highlights deploy/error logs, adds quick-connect presets, and tracks build times."
author = "Your Name"
category = "utility" # "transport" | "layout" | "appearance" | "chrome" | "navigation" | "utility"
entry = "main.lua"   # Relative path ending in .lua or .wasm (runtime is inferred if omitted)
capabilities = [
    "COMMANDS",
    "KEYBINDINGS",
    "ROW_HIGHLIGHTER",
    "QUICK_CONNECT",
    "SESSION_HOOKS",
    "STATUS_BAR",
    "OVERLAY_UI",
    "SETTINGS_UI",
]
enabled_by_default = true
# Optional resource limit overrides (clamped to hard ceilings below):
# max_fuel = 500000
# max_memory_pages = 16
# max_call_depth = 64
```

### Strict Manifest Validation Rules

- **`id`:** `1..=128` ASCII alphanumeric characters plus `.`, `-`, or `_`. Cannot start/end with `.`, contain `..`, or use the reserved prefix `pawsh.core`.
- **`name`:** `1..=128` characters.
- **`version`:** Must follow semver `MAJOR.MINOR.PATCH` (optional `-pre` / `+build` suffix allowed).
- **`entry`:** Must be a **relative path** ending in `.lua` or `.wasm`. Absolute paths, leading slashes, Windows drive letters, and `..` traversal components are rejected.
- **`runtime`:** Optional (`"lua"` or `"wasm"`). If specified, it must match `entry`'s file extension.

### Sandbox Resource Ceilings

Every external plugin executes inside strict hard limits (`crates/pawsh-plugin-runtime/src/manifest.rs`):

| Limit | Default | Hard Ceiling / Range | Applies To |
| :--- | :---: | :---: | :--- |
| `max_fuel` | `500,000` | `1,000 ..= 10,000,000` instructions | Lua & WASM |
| `max_memory_pages` | `16` (`1 MiB`) | `1 ..= 64` pages (`4 MiB`) | WASM |
| `max_call_depth` | `64` | `4 ..= 128` nested calls | Lua & WASM |
| `max_stack_depth` | `4,096` | `64 ..= 16,384` operand slots | WASM |
| `max_table_entries` | `8,192` | `64 ..= 65,536` entries/table | Lua |
| `max_string_bytes` | `256 KiB` | `1 KiB ..= 1 MiB` | Lua & WASM |
| Max entrypoint file size | `4 MiB` | Hard cap (`MAX_ENTRYPOINT_FILE_BYTES`) | Lua & WASM |

### Capability Names Reference

Capability matching in `plugin.toml` is case-insensitive and ignores `_`, `-`, and spaces. Declare only what you actually call:

| Capability Name (Accepted Aliases) | Unlocks |
| :--- | :--- |
| `COMMANDS` (`command`) | `register_command` |
| `KEYBINDINGS` (`keybinding`) | `register_keybinding` |
| `STATUS_BAR_UI` (`status_bar`, `statusbar`) | `set_status_segment` |
| `ROW_HIGHLIGHTER` (`highlighter`, `highlight`) | `add_highlight_rule` |
| `QUICK_CONNECT` (`quickconnect`) | `register_quick_connect` |
| `SESSION_HOOKS` (`hooks`) | `on_session_event` |
| `SETTINGS_UI` (`settings`) / `CONFIG_STORAGE` (`config`) | `define_setting` (either capability allowed) |
| `OVERLAY_UI` (`overlay`, `toast`, `toasts`) | `emit_toast` |
| Always allowed (no capability required) | `log`, `i18n_locale`, `i18n_t`, `i18n_register` |

Other manifest capability strings accepted by the parser include `TRANSPORT`, `TITLEBAR_UI`, `SIDEBAR_UI`, `WORKSPACE_LAYOUT`, `THEME_PROVIDER`, `SURFACE_EFFECTS`, `MOTION_EFFECTS`, `CLI_FLAGS`, `NETWORK_IO`, `FILESYSTEM_READ`, `TERMINAL_BAR_UI`, `PANE_OVERLAY_UI`, `WORKSPACE_VIEW`, `ENV_ISOLATION`, `FILE_DROP`, and `SERVICES`.

> [!IMPORTANT] Capabilities Cannot Be Bypassed With `pcall`
> Even inside Lua, wrapping an unauthorized host call in `pcall(function() pawsh.set_status_segment(...) end)` will **not** swallow `RuntimeError::CapabilityDenied`. The sandbox propagates capability violations directly and faults the plugin cleanly.

## 3. Writing a Complete Lua Plugin

### What Is Inside the Sandboxed Lua 5.x Environment?

- **Built-in globals:** `type`, `tostring`, `tonumber`, `pairs`, `ipairs`, `next`, `pcall`, `error`, `assert`, `print`
- **`string`:** `len`, `sub`, `lower`, `upper`, `find`, `gsub`, `rep`, `reverse`, `format`, `byte`, `char`, `trim`
- **`table`:** `insert`, `remove`, `concat`, `sort`
- **`math`:** `abs`, `min`, `max`, `floor`, `ceil`, `sqrt`, `pi`, `huge`
- **`json`:** `encode`, `decode`
- **Intentionally absent:** `os`, `io`, `package`, `debug`, `dofile`, `loadfile`

### All 12 `pawsh.*` Host APIs (Lua)

| API | Signature / Fields | Capability |
| :--- | :--- | :--- |
| `pawsh.log` | `(level, message)` or `(message)` (`trace`/`debug`/`info`/`warn`/`error`) | *None* |
| `pawsh.register_command` | `{ id, title, description?, category?, icon_path?, handler? }` (closure or global fn name) | `COMMANDS` |
| `pawsh.register_keybinding` | `{ command_id, macos?, other?, context? }` or `(command_id, macos, other, context?)` | `KEYBINDINGS` |
| `pawsh.set_status_segment` | `{ id, text, align?, tone?, tooltip? }` or `(id, text, opts?)` | `STATUS_BAR_UI` |
| `pawsh.add_highlight_rule` | `{ id, pattern, is_regex?, case_insensitive?, fg?, bg?, bold?, italic?, underline?, priority? }` | `ROW_HIGHLIGHTER` |
| `pawsh.on_session_event` | `(event_name, handler_fn_or_name)` | `SESSION_HOOKS` |
| `pawsh.register_quick_connect` | `{ id, title, subtitle?, transport_id?, badge?, payload? }` | `QUICK_CONNECT` |
| `pawsh.define_setting` | `{ key, label, description?, type? ("string"\|"bool"\|"number"\|"select"), default?, options? }` | `SETTINGS_UI` or `CONFIG_STORAGE` |
| `pawsh.emit_toast` | `{ message, title?, tone? }` or `(message)` | `OVERLAY_UI` |
| `pawsh.i18n_locale` | `() -> "en" \| "zh-CN"` | *None* |
| `pawsh.i18n_t` | `(key, args_table?) -> string` | *None* |
| `pawsh.i18n_register` | `(locale, namespace, entries_table)` or `{ locale, namespace, entries }` | *None* |

*Note:* `tone` accepts `"neutral"`, `"accent"`/`"info"`, `"success"`/`"ok"`, `"warning"`/`"warn"`, and `"danger"`/`"error"`. `align` accepts `"left"` or `"right"`. `i18n_register` accepts up to `1024` entries per call and automatically cleans them up on unload, fault, or hot-reload.

### Supported Session Events & JSON Payloads

| Event Name | Payload Fields |
| :--- | :--- |
| `"session_opened"` | `{ event, session_id, transport_id, label }` |
| `"session_closed"` | `{ event, session_id }` |
| `"session_title_changed"` | `{ event, session_id, title }` |
| `"session_bell"` | `{ event, session_id }` |
| `"cwd_changed"` | `{ event, session_id, cwd }` |
| `"command_finished"` | `{ event, session_id, command, exit_code, duration_ms, cwd }` |
| `"*"` | Wildcard — receives all 6 events above |

### Full Example: `ops-companion/main.lua`

Pair the `plugin.toml` from Section 2 with this `main.lua` inside `<config_dir>/plugins/external/ops-companion/`. Notice that Pawsh evaluates the top-level chunk first and then automatically calls a global `activate()` function if you define one:

```lua
-- Register bilingual translations scoped to this plugin (auto-cleaned on reload/unload)
pawsh.i18n_register("en", "ops_companion", {
    cmd_title = "Ops Companion: Summary",
    cmd_desc = "Logs how many commands completed in this session",
    qc_title = "Local Ops Shell",
    qc_sub = "Quick local terminal from Lua plugin",
})
pawsh.i18n_register("zh-CN", "ops_companion", {
    cmd_title = "运维助手：统计摘要",
    cmd_desc = "记录本次会话已完成的命令统计",
    qc_title = "本地运维终端",
    qc_sub = "来自 Lua 插件的快速本地会话",
})

local total_cmds = 0
local failed_cmds = 0

function activate()
    -- 1. Live terminal output highlighting (merged into CompositeRowHighlighter)
    pawsh.add_highlight_rule({
        id = "ops_critical",
        pattern = "CRITICAL",
        fg = "#ff5555",
        bold = true,
        priority = 10,
    })
    pawsh.add_highlight_rule({
        id = "ops_deploy_ok",
        pattern = "DEPLOY_OK",
        fg = "#50fa7b",
        bold = true,
        priority = 20,
    })
    pawsh.add_highlight_rule({
        id = "ops_http_5xx",
        pattern = "\\bHTTP/1\\.[01]\"\\s+5\\d{2}\\b",
        is_regex = true,
        fg = "#ffb86c",
        underline = true,
        priority = 30,
    })

    -- 2. Quick Connect entry in the Command Palette & Connections sidebar ("External")
    pawsh.register_quick_connect({
        id = "local_ops",
        title = pawsh.i18n_t("ops_companion.qc_title"),
        subtitle = pawsh.i18n_t("ops_companion.qc_sub"),
        transport_id = "local",
        badge = "LUA",
    })

    -- 3. Command Palette entry + cross-platform keybinding using a closure
    pawsh.register_command({
        id = "com.example.ops.summary",
        title = pawsh.i18n_t("ops_companion.cmd_title"),
        description = pawsh.i18n_t("ops_companion.cmd_desc"),
        category = "Ops",
        handler = function(_args)
            local summary = string.format("Commands: %d (failed: %d)", total_cmds, failed_cmds)
            pawsh.log("info", summary)
            return { ok = true, total = total_cmds, failed = failed_cmds }
        end,
    })
    pawsh.register_keybinding({
        command_id = "com.example.ops.summary",
        macos = "cmd-alt-o",
        other = "ctrl-alt-o",
    })

    -- 4. React to session lifecycle hooks
    pawsh.on_session_event("session_opened", function(ev)
        pawsh.log("info", "Opened session: " .. tostring(ev.label) .. " (" .. tostring(ev.transport_id) .. ")")
    end)

    pawsh.on_session_event("command_finished", function(ev)
        total_cmds = total_cmds + 1
        if ev.exit_code ~= nil and ev.exit_code ~= 0 then
            failed_cmds = failed_cmds + 1
            pawsh.log("warn", "Failed (" .. tostring(ev.exit_code) .. "): " .. tostring(ev.command))
        end
        pawsh.set_status_segment({
            id = "ops_count",
            text = "Cmds: " .. tostring(total_cmds),
            align = "right",
            tone = failed_cmds > 0 and "warning" or "success",
            tooltip = "Failed: " .. tostring(failed_cmds),
        })
    end)

    pawsh.log("info", "Ops Companion activated (locale=" .. pawsh.i18n_locale() .. ")")
end
```

Save both files and wait ~`550ms` (poll + debounce). Press `Cmd+K` / `Ctrl+Shift+K` and search for `Ops Companion`—or run `echo "CRITICAL disk full DEPLOY_OK"` in any pane to see your custom highlights immediately!

## 4. Writing a Sandboxed WebAssembly (`.wasm`) Plugin

When you want compiled speed, strict static typing, or prefer writing in Rust, C, Zig, or WAT, target Pawsh's **WebAssembly 1.0 MVP host ABI**.

### Complete `"pawsh"` WASM Host Import ABI (14 Imports)

Every host function lives in import module `"pawsh"`:

| Import Name | Signature | Notes |
| :--- | :--- | :--- |
| `log` | `(level: i32, ptr: i32, len: i32) -> i32` | `0=trace`, `1=debug`, `2=info`, `3=warn`, `4=error` |
| `register_command` | `(ptr: i32, len: i32) -> i32` | UTF-8 JSON payload (`{ id, title, handler?, ... }`) |
| `register_keybinding` | `(ptr: i32, len: i32) -> i32` | UTF-8 JSON payload (`{ command_id, macos?, other? }`) |
| `set_status_segment` | `(ptr: i32, len: i32) -> i32` | UTF-8 JSON payload (`{ id, text, align?, tone?, tooltip? }`) |
| `add_highlight_rule` | `(ptr: i32, len: i32) -> i32` | UTF-8 JSON payload (`{ id, pattern, is_regex?, fg?, bold?, ... }`) |
| `register_quick_connect` | `(ptr: i32, len: i32) -> i32` | UTF-8 JSON payload (`{ id, title, subtitle?, transport_id?, badge? }`) |
| `on_session_event` | `(ptr: i32, len: i32) -> i32` | UTF-8 JSON payload (`{ event_name, handler }`) |
| `define_setting` | `(ptr: i32, len: i32) -> i32` | UTF-8 JSON payload (`{ key, label, kind?, default_value?, options? }`) |
| `emit_toast` | `(ptr: i32, len: i32) -> i32` | UTF-8 JSON payload (`{ message, title?, tone? }`) |
| `write_result_json` | `(ptr: i32, len: i32) -> i32` | Sets the command handler's JSON return value |
| `i18n_register` | `(ptr: i32, len: i32) -> i32` | UTF-8 JSON `{ locale, namespace, entries: { ... } }` |
| `read_event_json` | `(dst_ptr: i32, max_len: i32) -> i32` | Writes active event JSON; returns bytes written or **`-required_len`** |
| `i18n_locale` | `(dst_ptr: i32, max_len: i32) -> i32` | Writes `"en"` / `"zh-CN"`; returns bytes written or **`-required_len`** |
| `i18n_t` | `(key_ptr: i32, key_len: i32, dst_ptr: i32, max_len: i32) -> i32` | Writes translated UTF-8 string; returns bytes written or **`-required_len`** |

**Exported lifecycle functions:**
- `activate()` — called automatically right after instantiation.
- `<handler>()` — named in `register_command`'s `handler` field (defaults to `"on_command"`).
- `<event_handler>()` — named in `on_session_event`'s `handler` field; read the JSON payload with `read_event_json`.

> [!IMPORTANT] WebAssembly 1.0 MVP Compatibility Scope
> Pawsh's pure-Rust stack VM (`wasm_vm.rs`) implements the **WebAssembly 1.0 MVP integer/memory/control-flow subset** with **active data segments only (`flag = 0`)**. Floating-point arithmetic opcodes, `call_indirect`, bulk-memory (`0xFC`), and SIMD (`0xFD`) are not currently decoded by the MVP interpreter. For Rust plugins, build with `no_std` and `-C target-cpu=mvp` (and keep code integer/byte-slice focused).

### Minimal Working WAT Example (`plugin.wat`)

```wasm
(module
  (import "pawsh" "log" (func $log (param i32 i32 i32) (result i32)))
  (import "pawsh" "register_command" (func $reg_cmd (param i32 i32) (result i32)))
  (import "pawsh" "write_result_json" (func $write_res (param i32 i32) (result i32)))

  (memory (export "memory") 1 4)

  (data (i32.const 64) "wasm plugin activated")
  (data (i32.const 128) "{\"id\":\"ext.wasm.ping\",\"title\":\"WASM Ping\",\"handler\":\"run_ping\"}")
  (data (i32.const 256) "{\"pong\":true}")

  (func (export "activate") (result i32)
    (drop (call $log (i32.const 2) (i32.const 64) (i32.const 21)))
    (drop (call $reg_cmd (i32.const 128) (i32.const 62)))
    (i32.const 0)
  )

  (func (export "run_ping") (result i32)
    (call $write_res (i32.const 256) (i32.const 13))
  )
)
```

Compile it with `wabt` (`wat2wasm plugin.wat -o plugin.wasm`), drop it next to `plugin.toml` (`entry = "plugin.wasm"`, `capabilities = ["COMMANDS"]`), and Pawsh loads it live!

### Minimal `no_std` Rust WASM Skeleton

```rust
#![no_std]

#[link(wasm_import_module = "pawsh")]
unsafe extern "C" {
    fn log(level: i32, ptr: *const u8, len: i32) -> i32;
    fn register_command(ptr: *const u8, len: i32) -> i32;
    fn write_result_json(ptr: *const u8, len: i32) -> i32;
}

const MSG: &[u8] = b"rust wasm plugin activated";
const CMD: &[u8] = br#"{"id":"ext.rust.hello","title":"Rust WASM Hello","handler":"on_command"}"#;
const RES: &[u8] = br#"{"ok":true,"from":"rust-wasm"}"#;

#[unsafe(no_mangle)]
pub extern "C" fn activate() -> i32 {
    unsafe {
        log(2, MSG.as_ptr(), MSG.len() as i32);
        register_command(CMD.as_ptr(), CMD.len() as i32);
    }
    0
}

#[unsafe(no_mangle)]
pub extern "C" fn on_command() -> i32 {
    unsafe { write_result_json(RES.as_ptr(), RES.len() as i32) }
}

#[panic_handler]
fn panic(_: &core::panic::PanicInfo) -> ! {
    loop {}
}
```

Compile with:

```bash
RUSTFLAGS="-C target-cpu=mvp -C link-arg=-zstack-size=8192" \
  cargo build --target wasm32-unknown-unknown --release
```

## 5. Honest v1.5.0 Integration Matrix (External vs. Native)

In Pawsh v1.5.0, the `ExternalPluginHost` enforces and stores **all** API contributions listed above, and `pawsh-app` wires the following straight into the live workbench:

| Feature / API | Status in v1.5.0 `pawsh-app` |
| :--- | :--- |
| Commands & Keybindings (`CommandPalette` + shortcuts) | **Live in workbench** (auto-synced on hot-reload) |
| Terminal Output Highlighting (`CompositeRowHighlighter`) | **Live in workbench** (merged alongside `pawsh.highlighter`) |
| Quick Connect (`"External"` sidebar section + Command Palette) | **Live in workbench** |
| Session Lifecycle Hooks (`session_opened`, `command_finished`, etc.) | **Live in workbench** (`ActiveHookMask` lock-free fast path) |
| Scoped Bilingual i18n (`i18n_locale`, `i18n_t`, `i18n_register`) | **Live in workbench** (auto-purged on unload/reload/fault) |
| Structured Logs (`pawsh.log`) | **Live** (`tracing::debug!` + in-host ring buffer) |
| `set_status_segment` / `define_setting` / `emit_toast` | **Stored & capability-enforced on `ExternalPluginHost`** via `ServiceRegistry` (ready for native UI rendering) |

If you want custom GPUI widgets, modals, sidebars, pane overlays, custom network/serial transports, GPU shaders, or full `TerminalOutputObserver` / `SyncContributor` access, it is time for a **native Rust + GPUI plugin**—which we build step by step in [Part 4](/posts/pawsh-04-native-rust-gpui-plugin-development)!

---

### Series Navigation

1. [Pawsh (1/4): Getting Started — Microkernel Core, Unified Connections, IntelliSense v2 & Daily Workflow](/posts/pawsh-01-getting-started-and-daily-workflow)
2. [Pawsh (2/4): Power-User Tips — Production Safety, Snippets, Output Triggers, Recording, Config & CLI Automation](/posts/pawsh-02-power-user-tips-safety-and-automation)
3. **Pawsh (3/4): Writing Custom External Plugins — Sandboxed Lua & WebAssembly 1.0 MVP with Live Hot-Reload** *(This Post)*
4. [Pawsh (4/4): Writing Native Rust & GPUI Plugins — PawshPlugin, UiPlugin, Services & Zero-Overhead Isolation](/posts/pawsh-04-native-rust-gpui-plugin-development)
