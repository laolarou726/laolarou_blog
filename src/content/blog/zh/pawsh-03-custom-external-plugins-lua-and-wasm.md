---
title: 'Pawsh（3/4）：自定义外部插件开发——沙箱 Lua 与 WebAssembly 1.0 MVP 热重载实战'
description: '无需重编 Pawsh 也能写插件：完整拆解 plugin.toml 规范、沙箱资源上限、全部 12 个 Lua pawsh.* API、全部 14 个 WASM 宿主导入接口、可直接运行的 Lua / WAT / no_std Rust 完整示例，以及 v1.5.0 宿主接入现状。'
pubDate: 2026-12-22T12:00:00Z
tags: ['Pawsh', 'Lua', 'WebAssembly', '插件架构', 'Rust', '教程']
category: '工程研究'
draft: false
featured: true
lang: 'zh'
toc: true
---

> [!NOTE] 系列专栏：Pawsh 使用指南、进阶技巧与自定义插件开发
> **第 3 篇（共 4 篇）**——手把手教你为 [**Pawsh v1.5.0**](https://github.com/laolarou726/Pawsh) 编写沙箱化第三方 **Lua** 与 **WebAssembly（`.wasm`）** 热重载插件（[发布页](/zh/pawsh)）。文中所有资源上限、API 签名与 ABI 约定均直接核对自 `crates/pawsh-plugin-runtime/` 源码。
>
> English Edition: [Read in English (3/4)](/posts/pawsh-03-custom-external-plugins-lua-and-wasm)

如果你想给 Pawsh 加一套自定义日志高亮规则、项目专属的快速连接入口、命令面板快捷键，或者监听会话完成事件做统计，**完全不需要** Fork 仓库，也不需要编译一行 Rust。

Pawsh 内置了一个 **100% 纯 Rust 的沙箱化外部插件运行时**（`crates/pawsh-plugin-runtime`，由默认的 `external-plugins` Cargo feature 开启），直接从 `<config_dir>/plugins/external/` 加载 **`.lua`** 脚本与 **`.wasm`**（WebAssembly 1.0 MVP）模块，并在你保存文件时**实时热重载**。

## 1. 沙箱运行时架构解析

与依赖 C 库（`wasmtime`、`mlua`）的做法不同，Pawsh 在两个轻量的纯 Rust 燃料计量虚拟机中执行外部插件：递归下降 **Lua 5.x AST 解释器**（`lua_vm.rs`）和 **WebAssembly 1.0 MVP 栈式虚拟机**（`wasm_vm.rs`）。当 `<config_dir>/plugins/external/` 目录不存在或为空时，运行时直接走零分配快路径，零后台哈希开销。

```mermaid
flowchart LR
    DIR["plugins/external/&lt;plugin&gt;/ (plugin.toml + .lua/.wasm)"] --> WATCH["mtime + SHA-256 监听器 (300ms 轮询 / 250ms 防抖)"]
    WATCH --> VAL["清单校验与能力位解析"]
    VAL --> VM["沙箱 Lua AST VM / WASM 1.0 MVP VM"]
    VM --> BR["能力受控 PluginHostBridge"]
    BR --> HOST["ExternalPluginHost (故障隔离)"]
    HOST --> WB["PawshWorkbench (命令 / 高亮 / 快速连接 / 事件 / i18n)"]
```

写代码前值得记住的三个工程特性：

- **零操作系统逃逸面：** Lua 环境中刻意移除了 `os`、`io`、`package`、`debug`、`dofile`、`loadfile`；WASM 中仅允许导入 `"pawsh"` 模块。
- **单插件故障隔离：** 语法错误、Fuel 耗尽、内存越界、越权调用或 Panic 只会把当前插件隔离进 `PluginState::Faulted`，绝不影响核心或其他插件。
- **智能热重载：** 纯标准库监听器每 `300ms` 轮询、`250ms` 防抖，并内置类似 Git 的 `2s` racy-stat mtime 检查窗口，未变更目录完全跳过文件读取与 SHA-256 计算。

## 2. 目录结构与 `plugin.toml` 清单完整参考

在系统配置目录下为每个插件创建一个独立子目录：

- **macOS：** `~/Library/Application Support/pawsh/plugins/external/<your-plugin>/`
- **Linux：** `~/.config/pawsh/plugins/external/<your-plugin>/`
- **Windows：** `%APPDATA%\pawsh\plugins\external\<your-plugin>\`

放入 `plugin.toml` 与入口文件（`.lua` 或 `.wasm`）：

```toml
id = "com.example.ops_companion"
name = "Ops Companion"
version = "0.1.0"
description = "Highlights deploy/error logs, adds quick-connect presets, and tracks build times."
author = "Your Name"
category = "utility" # "transport" | "layout" | "appearance" | "chrome" | "navigation" | "utility"
entry = "main.lua"   # 相对路径，必须以 .lua 或 .wasm 结尾（可省略 runtime 字段）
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
# 可选资源上限（会被钳制在下表硬上限内）：
# max_fuel = 500000
# max_memory_pages = 16
# max_call_depth = 64
```

### 清单校验规则

- **`id`：** `1..=128` 位 ASCII 字母/数字及 `.`、`-`、`_`，不得以 `.` 开头或结尾、不得包含 `..`，且禁止使用保留前缀 `pawsh.core`。
- **`name`：** `1..=128` 个字符。
- **`version`：** 必须符合 `MAJOR.MINOR.PATCH` 语义化版本（可附带 `-pre` / `+build` 后缀）。
- **`entry`：** 必须是**相对路径**且以 `.lua` 或 `.wasm` 结尾；拒绝绝对路径、Windows 盘符与 `..` 路径穿越。
- **`runtime`：** 可选（`"lua"` 或 `"wasm"`）；如显式填写，必须与 `entry` 扩展名一致。

### 沙箱资源硬上限（`manifest.rs`）

| 限制项 | 默认值 | 允许范围 / 硬上限 | 适用范围 |
| :--- | :---: | :---: | :--- |
| `max_fuel` | `500,000` | `1,000 ..= 10,000,000` 条指令 | Lua 与 WASM |
| `max_memory_pages` | `16`（`1 MiB`） | `1 ..= 64` 页（`4 MiB`） | WASM |
| `max_call_depth` | `64` | `4 ..= 128` 层递归 | Lua 与 WASM |
| `max_stack_depth` | `4,096` | `64 ..= 16,384` 个栈槽 | WASM |
| `max_table_entries` | `8,192` | `64 ..= 65,536` 项/表 | Lua |
| `max_string_bytes` | `256 KiB` | `1 KiB ..= 1 MiB` | Lua 与 WASM |
| 入口文件体积上限 | `4 MiB` | `MAX_ENTRYPOINT_FILE_BYTES` | Lua 与 WASM |

### 能力名对照表

解析器忽略大小写以及 `_`、`-`、空格。遵循最小权限原则，只声明真正调用到的能力：

| 能力名（及常用别名） | 解锁 API |
| :--- | :--- |
| `COMMANDS`（`command`） | `register_command` |
| `KEYBINDINGS`（`keybinding`） | `register_keybinding` |
| `STATUS_BAR_UI`（`status_bar`、`statusbar`） | `set_status_segment` |
| `ROW_HIGHLIGHTER`（`highlighter`、`highlight`） | `add_highlight_rule` |
| `QUICK_CONNECT`（`quickconnect`） | `register_quick_connect` |
| `SESSION_HOOKS`（`hooks`） | `on_session_event` |
| `SETTINGS_UI`（`settings`）/ `CONFIG_STORAGE`（`config`） | `define_setting`（二选一即可） |
| `OVERLAY_UI`（`overlay`、`toast`、`toasts`） | `emit_toast` |
| 始终允许（无需声明） | `log`、`i18n_locale`、`i18n_t`、`i18n_register` |

解析器同样识别 `TRANSPORT`、`TITLEBAR_UI`、`SIDEBAR_UI`、`WORKSPACE_LAYOUT`、`THEME_PROVIDER`、`SURFACE_EFFECTS`、`MOTION_EFFECTS`、`CLI_FLAGS`、`NETWORK_IO`、`FILESYSTEM_READ`、`TERMINAL_BAR_UI`、`PANE_OVERLAY_UI`、`WORKSPACE_VIEW`、`ENV_ISOLATION`、`FILE_DROP`、`SERVICES`。

> [!IMPORTANT] `pcall` 无法绕过能力校验
> 即使在 Lua 里把未授权调用包进 `pcall(function() pawsh.set_status_segment(...) end)`，`RuntimeError::CapabilityDenied` 依然会直接穿透出来并将该插件隔离为故障状态。

## 3. 从零编写一个完整 Lua 插件

### 沙箱 Lua 5.x 可用标准库

- **全局函数：** `type`、`tostring`、`tonumber`、`pairs`、`ipairs`、`next`、`pcall`、`error`、`assert`、`print`
- **`string`：** `len`、`sub`、`lower`、`upper`、`find`、`gsub`、`rep`、`reverse`、`format`、`byte`、`char`、`trim`
- **`table`：** `insert`、`remove`、`concat`、`sort`
- **`math`：** `abs`、`min`、`max`、`floor`、`ceil`、`sqrt`、`pi`、`huge`
- **`json`：** `encode`、`decode`
- **已移除：** `os`、`io`、`package`、`debug`、`dofile`、`loadfile`

### 全部 12 个 `pawsh.*` 宿主 API

| API | 参数格式 / 字段 | 所需能力 |
| :--- | :--- | :--- |
| `pawsh.log` | `(level, message)` 或 `(message)`（`trace`/`debug`/`info`/`warn`/`error`） | *无* |
| `pawsh.register_command` | `{ id, title, description?, category?, icon_path?, handler? }`（支持闭包或全局函数名） | `COMMANDS` |
| `pawsh.register_keybinding` | `{ command_id, macos?, other?, context? }` 或 `(command_id, macos, other, context?)` | `KEYBINDINGS` |
| `pawsh.set_status_segment` | `{ id, text, align?, tone?, tooltip? }` 或 `(id, text, opts?)` | `STATUS_BAR_UI` |
| `pawsh.add_highlight_rule` | `{ id, pattern, is_regex?, case_insensitive?, fg?, bg?, bold?, italic?, underline?, priority? }` | `ROW_HIGHLIGHTER` |
| `pawsh.on_session_event` | `(event_name, handler_fn_or_name)` | `SESSION_HOOKS` |
| `pawsh.register_quick_connect` | `{ id, title, subtitle?, transport_id?, badge?, payload? }` | `QUICK_CONNECT` |
| `pawsh.define_setting` | `{ key, label, description?, type? ("string"\|"bool"\|"number"\|"select"), default?, options? }` | `SETTINGS_UI` 或 `CONFIG_STORAGE` |
| `pawsh.emit_toast` | `{ message, title?, tone? }` 或 `(message)` | `OVERLAY_UI` |
| `pawsh.i18n_locale` | `() -> "en" \| "zh-CN"` | *无* |
| `pawsh.i18n_t` | `(key, args_table?) -> string` | *无* |
| `pawsh.i18n_register` | `(locale, namespace, entries_table)` 或 `{ locale, namespace, entries }` | *无* |

*提示：* `tone` 支持 `"neutral"`、`"accent"`/`"info"`、`"success"`/`"ok"`、`"warning"`/`"warn"`、`"danger"`/`"error"`；`align` 支持 `"left"` 或 `"right"`；`i18n_register` 单次最多接受 `1024` 条词条，卸载/重载/故障时会自动清理。

### 可订阅会话事件与 JSON 字段

| 事件名 | Payload 字段 |
| :--- | :--- |
| `"session_opened"` | `{ event, session_id, transport_id, label }` |
| `"session_closed"` | `{ event, session_id }` |
| `"session_title_changed"` | `{ event, session_id, title }` |
| `"session_bell"` | `{ event, session_id }` |
| `"cwd_changed"` | `{ event, session_id, cwd }` |
| `"command_finished"` | `{ event, session_id, command, exit_code, duration_ms, cwd }` |
| `"*"` | 通配符——接收以上全部 6 类事件 |

### 完整实战：`ops-companion/main.lua`

把下面的 `main.lua` 和第 2 节的 `plugin.toml` 一起放进 `<config_dir>/plugins/external/ops-companion/`。Pawsh 会先执行脚本顶层代码，如果存在全局 `activate()` 函数，还会自动调用一次：

```lua
-- 注册归属本插件的双语词条（重载/卸载/故障时自动清理）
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
    -- 1. 实时终端输出高亮（自动合入 CompositeRowHighlighter）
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

    -- 2. 注册到命令面板与连接侧边栏 "External" 分区的快速连接项
    pawsh.register_quick_connect({
        id = "local_ops",
        title = pawsh.i18n_t("ops_companion.qc_title"),
        subtitle = pawsh.i18n_t("ops_companion.qc_sub"),
        transport_id = "local",
        badge = "LUA",
    })

    -- 3. 带闭包的命令面板指令 + 跨平台快捷键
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

    -- 4. 监听会话生命周期事件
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

保存文件等待约 `550ms`，按 `Cmd+K` / `Ctrl+Shift+K` 搜索 `运维助手`，或在任意终端执行 `echo "CRITICAL disk full DEPLOY_OK"`，高亮立刻生效！

## 4. 编写沙箱 WebAssembly（`.wasm`）插件

如果你追求编译期类型安全或更高的执行效率，可以选择任意能编译到 WebAssembly 1.0 MVP 的语言（Rust、C、Zig 或手写 WAT）。

### 全部 14 个 `"pawsh"` 宿主导入函数 ABI

| 导入函数名 | 签名 | 说明 |
| :--- | :--- | :--- |
| `log` | `(level: i32, ptr: i32, len: i32) -> i32` | `0=trace`, `1=debug`, `2=info`, `3=warn`, `4=error` |
| `register_command` | `(ptr: i32, len: i32) -> i32` | UTF-8 JSON（`{ id, title, handler?, ... }`） |
| `register_keybinding` | `(ptr: i32, len: i32) -> i32` | UTF-8 JSON（`{ command_id, macos?, other? }`） |
| `set_status_segment` | `(ptr: i32, len: i32) -> i32` | UTF-8 JSON（`{ id, text, align?, tone?, tooltip? }`） |
| `add_highlight_rule` | `(ptr: i32, len: i32) -> i32` | UTF-8 JSON（`{ id, pattern, is_regex?, fg?, bold?, ... }`） |
| `register_quick_connect` | `(ptr: i32, len: i32) -> i32` | UTF-8 JSON（`{ id, title, subtitle?, transport_id?, badge? }`） |
| `on_session_event` | `(ptr: i32, len: i32) -> i32` | UTF-8 JSON（`{ event_name, handler }`） |
| `define_setting` | `(ptr: i32, len: i32) -> i32` | UTF-8 JSON（`{ key, label, kind?, default_value?, options? }`） |
| `emit_toast` | `(ptr: i32, len: i32) -> i32` | UTF-8 JSON（`{ message, title?, tone? }`） |
| `write_result_json` | `(ptr: i32, len: i32) -> i32` | 写入命令返回值 JSON |
| `i18n_register` | `(ptr: i32, len: i32) -> i32` | UTF-8 JSON `{ locale, namespace, entries: { ... } }` |
| `read_event_json` | `(dst_ptr: i32, max_len: i32) -> i32` | 写入当前事件 JSON；成功返回写入字节数，缓冲不足返回 **`-required_len`** |
| `i18n_locale` | `(dst_ptr: i32, max_len: i32) -> i32` | 写入 `"en"` / `"zh-CN"`；成功返回字节数，不足返回 **`-required_len`** |
| `i18n_t` | `(key_ptr: i32, key_len: i32, dst_ptr: i32, max_len: i32) -> i32` | 写入译文 UTF-8 字节；成功返回字节数，不足返回 **`-required_len`** |

**导出函数约定：**
- `activate()` — 实例化后自动调用。
- `<handler>()` — 对应 `register_command` 的 `handler` 字段（默认 `"on_command"`）。
- `<event_handler>()` — 对应 `on_session_event` 的 `handler` 字段；在函数内调用 `read_event_json` 读取事件 JSON。

> [!IMPORTANT] WebAssembly 1.0 MVP 兼容范围说明
> Pawsh 的纯 Rust 栈式虚拟机（`wasm_vm.rs`）当前聚焦于 **WebAssembly 1.0 MVP 整数/线性内存/结构化控制流子集**，且仅支持**主动数据段（`flag = 0`）**。浮点算术指令、`call_indirect`、bulk-memory（`0xFC`）与 SIMD（`0xFD`）不在当前 MVP 解码器范围内。使用 Rust 编译时建议采用 `no_std` 并加上 `-C target-cpu=mvp`。

### 最小可运行 WAT 示例（`plugin.wat`）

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

用 `wat2wasm plugin.wat -o plugin.wasm` 编译后，配合 `plugin.toml`（`entry = "plugin.wasm"`、`capabilities = ["COMMANDS"]`）放进插件目录即可热加载。

### 最小 `no_std` Rust WASM 模板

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

编译命令：

```bash
RUSTFLAGS="-C target-cpu=mvp -C link-arg=-zstack-size=8192" \
  cargo build --target wasm32-unknown-unknown --release
```

## 5. v1.5.0 宿主接入现状（坦诚说明）

在 Pawsh v1.5.0 中，`ExternalPluginHost` 已经完整支持并强制校验上述全部能力，其中 `pawsh-app` 工作台的实时桥接状态如下：

| 能力 / API | v1.5.0 `pawsh-app` 接入状态 |
| :--- | :--- |
| 命令与快捷键（命令面板 + 按键绑定） | **已实时接入**（热重载后自动同步） |
| 终端输出高亮（`CompositeRowHighlighter`） | **已实时接入**（与 `pawsh.highlighter` 并行叠加） |
| 快速连接（侧边栏 `"External"` 分区 + 命令面板） | **已实时接入** |
| 会话生命周期钩子（`session_opened`、`command_finished` 等） | **已实时接入**（无锁 `ActiveHookMask` 快路径） |
| 插件作用域双语 i18n（`i18n_locale`、`i18n_t`、`i18n_register`） | **已实时接入**（卸载/重载/故障自动清理） |
| 结构化日志（`pawsh.log`） | **已实时接入**（`tracing::debug!` + 宿主环形缓冲） |
| `set_status_segment` / `define_setting` / `emit_toast` | **已由 `ExternalPluginHost` 校验并存储**（经 `ServiceRegistry` 暴露，待后续接通原生渲染槽位） |

如果你需要绘制自定义 GPUI 控件、弹窗、侧边栏、窗格叠加层、新传输协议、着色器特效，或接入 `TerminalOutputObserver` 与 `SyncContributor`，就该轮到**原生 Rust + GPUI 插件**登场了——详见最后一篇 [第 4 篇](/zh/posts/pawsh-04-native-rust-gpui-plugin-development)！

---

### 系列导航

1. [Pawsh（1/4）：上手指南——微内核架构、多协议连接、IntelliSense v2 与日常工作流](/zh/posts/pawsh-01-getting-started-and-daily-workflow)
2. [Pawsh（2/4）：进阶技巧与效率秘籍——生产防护、命令片段、输出触发器、脱敏录制与 CLI 自动化](/zh/posts/pawsh-02-power-user-tips-safety-and-automation)
3. **Pawsh（3/4）：自定义外部插件开发——沙箱 Lua 与 WebAssembly 1.0 MVP 热重载实战** *（当前篇）*
4. [Pawsh（4/4）：原生 Rust 与 GPUI 插件开发——PawshPlugin、UiPlugin、服务总线与零开销隔离](/zh/posts/pawsh-04-native-rust-gpui-plugin-development)
