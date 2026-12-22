---
title: 'Pawsh (2/4): Power-User Tips — Production Safety, Snippets, Output Triggers, Recording, Config & CLI Automation'
description: 'Go beyond the basics with Pawsh v1.5.0: PROD/STAGING visual isolation and command guards, multi-line paste safety, parameterized snippets, loop-safe output triggers, secret-redacted .cast recording, live-reloaded config.toml recipes, zero-knowledge vaults, and pawsh cli scripting.'
pubDate: 2026-12-22T10:00:00Z
tags: ['Pawsh', 'Terminal', 'Productivity', 'DevOps', 'Security', 'Automation']
category: 'Engineering'
draft: false
featured: false
lang: 'en'
toc: true
---

> [!NOTE] Series: Pawsh — Usage, Power Tips & Custom Plugin Development
> **Part 2 of 4** — Practical power-user workflows and copy-paste recipes for [**Pawsh v1.5.0**](https://github.com/laolarou726/Pawsh) ([Release Hub](/pawsh)). If you are new to Pawsh, start with [Part 1: Getting Started](/posts/pawsh-01-getting-started-and-daily-workflow).
>
> 中文版：[阅读简体中文版（2/4）](/zh/posts/pawsh-02-power-user-tips-safety-and-automation)

Once you have your SSH hosts and split panes set up in Pawsh, the real magic lies in the quieter features that save you from 3 AM production mistakes, collapse repetitive multi-step commands into single keystrokes, and let external scripts orchestrate your terminal cleanly.

This guide collects the highest-leverage tips, `config.toml` recipes, and CLI automation patterns straight from Pawsh v1.5.0.

## 1. The Production Safety Stack (Never Wreck Prod Again)

Most terminal accidents happen the same way: two identical-looking tabs sit side by side, you think you are in `dev`, and you paste a multi-line cleanup command into `prod`. Pawsh layers three independent defenses to make that mistake much harder to pull off.

### Visual Environment Isolation & Dangerous-Command Guard (`pawsh.env_isolation`)

Environment Isolation classifies sessions using explicit `env_tag` metadata or customizable hostname/label glob rules into **`PROD`**, **`STAGING`**, **`DEV`**, **`TESTING`**, or **`SANDBOX`**. When a pane matches a protected environment, Pawsh can apply:

- **Top-bar color washes** and **highlighted pane borders** so you spot production in your peripheral vision.
- **Subtle background watermarks** and **corner environment badges** inside the terminal pane.
- **`ON_COMMAND_INTERCEPT` dangerous-command rules** that intercept risky patterns (both substring and regex rules) before execution—including during multi-pane broadcast.

### Multi-Line Paste Safety (`[terminal.paste_safety]`)

By default, pasting any text containing a newline (`multiline_threshold = 2`) opens a preview & confirmation modal before sending bytes to the PTY. Even if you enable `skip_when_bracketed_paste = true` for convenience in local shells, **`always_confirm_in_protected_env = true`** keeps the guard locked on for `prod`/`staging` sessions:

```toml
[terminal.paste_safety]
confirm_multiline = true
multiline_threshold = 2
skip_when_bracketed_paste = false
always_confirm_in_protected_env = true
```

### Policy-Gated OSC 52, Smart `Ctrl+C`, and TUI-Safe `Ctrl+V`

- **OSC 52 clipboard read** defaults to `"disabled"` so a malicious remote script cannot silently siphon your clipboard. You can opt into `"prompt"` or `"allow"` explicitly via `clipboard_read_policy`.
- **`smart_ctrl_c = true`** (Windows/Linux): copies and clears when text is selected, and sends `SIGINT` (`0x03`) when nothing is selected.
- **`ctrl_v_paste = true`** (Windows/Linux): pastes your clipboard in normal shell mode, but automatically yields back to `Ctrl+V` visual-block selection when you enter alternate-screen TUIs like `vim` or `nvim`.

> [!WARNING] Protect Your Clipboard Policy
> Setting `clipboard_read_policy = "allow"` lets any program inside a local or SSH session read your OS clipboard via `OSC 52 ; c ; ?`. Keep it on `"disabled"` or `"prompt"` unless you specifically trust every host you connect to.

## 2. Command Palette, Parameterized Snippets & Broadcast

Press **`Cmd+K`** *(macOS)* or **`Ctrl+Shift+K`** *(Windows / Linux)* to open the **Command Palette**—one fuzzy launcher that searches active plugin commands, all `QuickConnectProvider` targets (SSH, Containers, Serial, Mosh, Telnet, Mux, and External plugins), and your saved **Snippets** simultaneously.

<figure>
  <img src="/images/pawsh/command-palette.png" alt="Command Palette and Quick Connect modal in Tokyo Night showing fuzzy-searchable hosts and commands" class="w-full h-auto" loading="eager" />
  <figcaption>Figure 2.1: The fuzzy Command Palette in <em>Tokyo Night</em> unifying commands, multi-protocol quick-connect targets, and parameterized snippets in one launcher.</figcaption>
</figure>

### Snippets With Context & Interactive Variables (`pawsh.snippets`)

Open the hierarchical Snippets drawer with **`Cmd+Shift+S`** *(macOS)* or **`Ctrl+Shift+S`** *(Windows / Linux)*. Instead of pasting static boilerplate and backspacing to swap hostnames, use built-in context variables and interactive prompts:

| Syntax | Behavior |
| :--- | :--- |
| `{{host}}`, `{{user}}`, `{{cwd}}`, `{{session}}`, `{{date}}`, `{{time}}` | Automatically filled from the active session context |
| `{{service}}` | Prompts you for a value before running |
| `{{lines:200}}` | Prompts with default value `200` pre-filled |
| `{{env\|Target environment\|staging}}` | Prompts with custom label and default value |

Every snippet supports three explicit execution modes: **Insert** (no trailing newline, so you can review or edit), **Execute** (`\r`), and **Broadcast Execute** across all open panes in the broadcast set.

```bash
# Example snippet template for quick service diagnostics
journalctl -u {{service|Systemd unit|nginx}} -n {{lines:150}} --no-pager -f
```

### Multi-Pane Input Broadcast (`pawsh.broadcast`)

Toggle Broadcast with **`Ctrl+Alt+B`** *(Windows / Linux)* or via the Command Palette. Unlike multiplexers that restrict broadcast to panes inside a single window, Pawsh coordinates broadcast across **tabs and windows** via `WorkspaceHub`—and routes through `ON_COMMAND_INTERCEPT` so `PROD`/`STAGING` safety checks still fire.

## 3. Expect-Style Output Triggers Without Runaway Loops (`pawsh.triggers`)

Need a desktop ping the moment a build prints `BUILD SUCCEEDED`, a subtle red badge when a pod emits `OOMKilled`, or automatic logging toggled on when an incident keyword appears? **`pawsh.triggers`** runs a lock-free two-stage **Aho-Corasick prefilter + `RegexSet`** matcher off the UI thread, scoped globally or per-host/per-profile via glob patterns.

It supports **5 actions**:

1. **`SendText`** — Expect-style auto-response with escape sequences and capture substitution.
2. **`Notify`** — Native OS desktop notification + in-pane toast.
3. **`HighlightBadge`** — Temporary tab pill & pane highlight badge with TTL expiration.
4. **`OverrideEnvPreset`** — Dynamically promotes a pane into a stricter visual environment preset (e.g., flip a pane to `PROD` colors if output mentions a prod cluster).
5. **`ToggleSessionLogging`** — Cooperatively starts/stops/toggles session logging in `pawsh.recorder`.

```mermaid
flowchart LR
    PTY["PTY / SSH Line Output"] --> AC["Aho-Corasick Prefilter"]
    AC --> RX["Compiled RegexSet"]
    RX --> SC["Host / Profile Glob Scope"]
    SC --> GR{"Anti-Loop Guardrails"}
    GR -- "Blocked (Cooldown / Rate / Consecutive Cap)" --> AL["Suppression Audit Log"]
    GR -- "Allowed" --> ACT["SendText / Notify / Badge / EnvPreset / Log"]
```

> [!TIP] Test Before You Arm `SendText`
> Every `SendText` trigger is protected by mandatory **cooldowns**, **per-minute rate limits**, **max consecutive auto-sends**, and **one-shot mode** to prevent infinite echo loops. Always verify your regex in the built-in **live sample-line rule tester** inside **Preferences → Triggers** before enabling `SendText` on production hosts.

## 4. Secret-Redacted Session Recording & `.cast` Replay (`pawsh.recorder`)

Whether you are filing a post-mortem, sharing a bug repro, or archiving audit logs, `pawsh.recorder` handles three workflows cleanly:

- **One-Click Transcript Export:** Dump any session as `.txt` (plain text), `.ans` (raw ANSI), or `.html` (styled HTML5) using filename templates like `{host}`, `{user}`, `{session}`, `{date}`, `{time}`, and `{timestamp}`.
- **Streaming Auto-Logging With Pre-Write Secret Redaction:** Before a single byte hits disk, `StreamingRedactor` scrubs AWS access keys, Bearer/JWT tokens, GitHub/GitLab PATs, key/value secrets, multi-line PEM private keys, and any custom regex patterns you configure.
- **Asciinema v2 (`.cast`) Recording & Built-In GPU Replay Viewer:** Record interactive terminal sessions and replay them right inside Pawsh with a deterministic seek bar, markers, and `0.5×` / `1×` / `1.5×` / `2×` / `4×` speed controls.

## 5. Keyboard-Only Moves & Modern Terminal Protocol Gems

- **Hold-to-Peek Shortcuts HUD (`pawsh.shortcuts_hud`):** Hold `Cmd` *(macOS)* or `Ctrl` *(Windows / Linux)* for `600ms` (configurable) to peek at active bindings—reflecting all your custom `[keybindings]` overrides. Any non-modifier keystroke, mouse click, or window blur cancels the timer immediately so you never get false positives. Press `Cmd+/` / `Ctrl+Alt+/` to pin and fuzzy-search it.
- **Vi / Copy Mode (`Cmd+Shift+Space` / `Ctrl+Shift+Space`):** Scroll, search, select, and yank straight from scrollback without touching the mouse.
- **Quick Select / Hints Mode (`Cmd+Shift+O` / `Ctrl+Shift+O`):** Labels URLs, file paths, and tokens on screen so you can copy or open them in two keystrokes.
- **OSC 133 Command Blocks (`pawsh.command_blocks`):** Enable managed shell integration to get semantic block gutters, exit codes, run durations, collapse/expand toggles, and an optional **"Explain & Fix"** pill on failed commands when `pawsh.ai` is enabled.
- **Inline Graphics & Progress Protocols:** Pawsh natively decodes **Kitty Graphics (`APC G`)**, **Sixel (`DCS q`)**, and **iTerm2 (`OSC 1337;File=...`)** images, clickable **OSC 8** / auto URL & file hyperlinks, **OSC 9;4** progress bars (shown in the status bar *and* Windows taskbar!), and **OSC 9/99/777** desktop notifications.

## 6. Live-Reloaded `config.toml` Power Recipes

Pawsh watches `config.toml` and `themes/*.toml` with an atomic mtime+SHA-256 watcher—just save the file and changes apply live. Here is a practical starting configuration pulling together v1.5.0's best knobs:

```toml
[terminal]
font_family = "JetBrains Mono"
font_fallbacks = ["Symbols Nerd Font Mono", "Noto Sans CJK SC", "Segoe UI Emoji"]
font_size = 13.5
line_height = 1.25
font_ligatures = true
font_features = ["calt", "liga", "ss01", "zero"]
cursor_style = "bar"
cursor_blink_style = "smooth_fade"
cursor_blink_rate_ms = 530
scrollback_lines = 50000
smart_ctrl_c = true
ctrl_v_paste = true
osc52_clipboard = true
clipboard_read_policy = "prompt" # "disabled" | "prompt" | "allow"

[terminal.paste_safety]
confirm_multiline = true
multiline_threshold = 2
skip_when_bracketed_paste = true
always_confirm_in_protected_env = true

[ui]
# "top_tab" | "left_list" | "both" (new in v1.5.0)
active_sessions_display = "both"
window_close_behavior = "confirm_when_active" # or "exit_immediately"

[window.quake]
enabled = true
hotkey = "ctrl-`"
edge = "top"             # "top" | "bottom" | "left" | "right"
height_percent = 45      # 15..=100
hide_on_blur = true
monitor = "active"       # "active" | "primary" | 0 | "DP-1"

[workspace]
restore_workspace = true
restore_window_bounds = true
max_closed_tab_history = 20

[keybindings]
# Single chord override
"pawsh.ssh.toggle_sidebar" = "ctrl-b"
# Multiple chords for one action
"core.close_tab" = ["ctrl-w", "ctrl-f4"]
# Explicit unbind ("", "none", "unbound", or [])
"pawsh.ai.toggle" = "none"

[plugins.enabled]
"pawsh.ssh" = true
"pawsh.split_panes" = true
"pawsh.themes" = true
"pawsh.ai" = false       # Opt-in; off by default

[plugins.settings."pawsh.themes"]
active_theme = "tokyo-night"

[plugins.settings."pawsh.window_effects"]
backdrop_mode = "acrylic"
window_opacity = 0.88

[plugins.settings."pawsh.status_bar"]
visible = true
```

> [!TIP] Drop-In Custom Themes
> Save any custom TOML palette inside `<config_dir>/themes/` (or import `.itermcolors`, Alacritty TOML, Kitty `.conf`, Base16 YAML, or Windows Terminal JSON right inside **Preferences → Themes**). Edits to files in `themes/` reload live without restarting Pawsh.

## 7. Zero-Knowledge Cloud & Team Vaults + Optional BYOK AI

- **Encrypted Cloud & Team Sync (`pawsh.cloud_sync`):** Sync settings, custom themes, snippets, triggers, SSH credentials, and key pairs client-side using **Argon2id + domain-separated HKDF-SHA256 + AES-256-GCM / ChaCha20-Poly1305 (Vault v2)** before anything leaves your machine. Supported backends: **GitHub Gist**, **WebDAV**, **S3-compatible storage**, or a **local/cloud-synced folder**. Includes field-level conflict diff/merge, encrypted revision rollback, and Shared Team Vaults (`ReadOnly` / `ReadWrite`).
- **Optional BYOK AI Assistant (`pawsh.ai`):** Strictly **off by default** (`enabled_by_default: false`)—zero background tasks, observers, or network requests until you turn it on. When enabled, bring your own key for OpenAI, Anthropic, Google Gemini, any OpenAI-compatible endpoint, or local **Ollama**. API keys live solely in your OS Credential Vault, and generated commands **never auto-execute** (with extra confirmation guardrails on `PROD`/`STAGING` panes).

## 8. Scripting & Automating Pawsh With `pawsh cli`

Pawsh runs an authenticated local IPC server (`0600` Unix socket or Windows Named Pipe protected by a constant-time 256-bit token). That means shell scripts, editors, and launchers can drive your live Pawsh window cleanly:

| Subcommand | Purpose |
| :--- | :--- |
| `pawsh cli new-window [--cwd <dir>]` | Open a new Pawsh window |
| `pawsh cli new-tab [--cwd <dir>] [--profile <name>] [--cmd <command>]` | Open a new tab and optionally run a command |
| `pawsh cli split-pane [--direction right\|down\|left\|up] [--cwd <dir>] [--session <id>]` | Split the current or targeted pane |
| `pawsh cli send-text [--session <id>] [--no-newline] <text>` | Inject text into a running session |
| `pawsh cli get-text [--session <id>] [--scrollback] [--lines <n>]` | Read visible viewport or scrollback lines |
| `pawsh cli list-sessions [--json]` | Inspect active windows, tabs, and session IDs |
| `pawsh cli focus-session <id>` | Bring a specific session into focus |
| `pawsh cli set-theme <name>` | Live-switch the active theme |

Here is a ready-to-adapt script that spins up a three-pane development layout in one command:

```bash
#!/usr/bin/env bash
set -euo pipefail

PROJECT_DIR="${1:-$PWD}"

# Open a dedicated tab and split into server (right) and logs (bottom-right)
pawsh cli new-tab --cwd "$PROJECT_DIR" --cmd "git status"
pawsh cli split-pane --direction right --cwd "$PROJECT_DIR"
pawsh cli send-text "pnpm dev"
pawsh cli split-pane --direction down --cwd "$PROJECT_DIR"
pawsh cli send-text "git log --oneline -n 10"

# Switch workspace theme on the fly
pawsh cli set-theme tokyo-night
```

### Handy Launch & Diagnostic Flags

- **Single-instance reuse:** Pass `--reuse-instance` (or export `PAWSH_SINGLE_INSTANCE=1`) so launching Pawsh from a shortcut or file manager opens a tab in your existing window; override with `--new-instance`.
- **Safe-mode debugging:** Launch with `--no-plugins` (alias `--safe-mode`), or isolate a single plugin with `--enable-plugin <id>` / `--disable-plugin <id>`.
- **Jump straight to a settings page:** `pawsh --settings-tab plugins`.
- **Live GPU frame-time telemetry:** Run `PAWSH_PERF_LOG=1 pawsh` to print rolling `prepaint_us`, `paint_us`, row cache hit rates, Tier 1 vs. Tier 2 shaping counts, and quad counts to `stderr` (zero cost when unset).

Next up, we step behind the curtain to build **custom plugins**! Start with [Part 3: Writing Custom External Plugins in Sandboxed Lua & WebAssembly](/posts/pawsh-03-custom-external-plugins-lua-and-wasm) — zero compiler setup needed for Lua, live hot-reload in under a second.

---

### Series Navigation

1. [Pawsh (1/4): Getting Started — Microkernel Core, Unified Connections, IntelliSense v2 & Daily Workflow](/posts/pawsh-01-getting-started-and-daily-workflow)
2. **Pawsh (2/4): Power-User Tips — Production Safety, Snippets, Output Triggers, Recording, Config & CLI Automation** *(This Post)*
3. [Pawsh (3/4): Writing Custom External Plugins — Sandboxed Lua & WebAssembly 1.0 MVP with Live Hot-Reload](/posts/pawsh-03-custom-external-plugins-lua-and-wasm)
4. [Pawsh (4/4): Writing Native Rust & GPUI Plugins — PawshPlugin, UiPlugin, Services & Zero-Overhead Isolation](/posts/pawsh-04-native-rust-gpui-plugin-development)
