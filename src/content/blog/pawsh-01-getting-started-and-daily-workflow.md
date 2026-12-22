---
title: 'Pawsh (1/4): Getting Started — Microkernel Core, Unified Connections, IntelliSense v2 & Daily Workflow'
description: 'A practical guide to installing and using Pawsh v1.5.0: why a pure-Rust microkernel GPU terminal feels instant, navigating the 31 modular built-in plugins, unifying SSH/SFTP/Docker/K8s/Serial/Mux in one sidebar, IntelliSense v2, cross-window tabs, and themes.'
pubDate: 2026-12-22T08:00:00Z
tags: ['Pawsh', 'Rust', 'GPUI', 'Terminal', 'SSH', 'IntelliSense']
category: 'Engineering'
draft: false
featured: true
lang: 'en'
toc: true
---

> [!NOTE] Series: Pawsh — Usage, Power Tips & Custom Plugin Development
> **Part 1 of 4** — A complete, source-verified guide to [**Pawsh v1.5.0**](https://github.com/laolarou726/Pawsh), a fast, GPU-accelerated native terminal and all-in-one remote workspace built in **100% pure Rust** for macOS, Windows, and Linux. Explore builds on the [Pawsh Release Hub](/pawsh).
>
> 中文版：[阅读简体中文版（1/4）](/zh/posts/pawsh-01-getting-started-and-daily-workflow)

Most terminal apps force an awkward trade-off. Either you pick a bare-bones emulator that stays fast but leaves you juggling `ssh`, `sftp`, `tmux`, `kubectl`, and separate note files for commands—or you pick a sprawling workspace app that feels sluggish under heavy build logs and ships features you never asked for.

[**Pawsh**](https://github.com/laolarou726/Pawsh) takes a different approach: a lean, GPU-accelerated native Rust terminal core paired with **31 modular built-in plugins** (plus a sandboxed pure-Rust **Lua / WebAssembly** external plugin runtime) that you can switch on or off live without restarting. If you want an all-in-one remote workbench, keep them on. If you want a distraction-free terminal, flip them off—or launch with `--no-plugins`.

<figure>
  <img src="/images/pawsh/hero-workspace.png" alt="Pawsh workspace in Pawsh Obsidian theme showing the unified multi-protocol sidebar, live system telemetry, log highlighting, CJK and TrueColor rendering, and scrollback minimap" class="w-full h-auto" loading="eager" />
  <figcaption>Figure 1.1: Pawsh v1.5.0 running in the default <em>Pawsh Obsidian</em> theme — unified multi-protocol Connections sidebar, live telemetry bar, syntax-highlighted logs, aligned CJK/TrueColor rendering, and multi-run colored scrollback minimap.</figcaption>
</figure>

## 1. Why Pawsh Feels Instant (and What Runs Under the Hood)

Under the surface, Pawsh is a **41-crate pure-Rust workspace** built on **GPUI Kit 1.1 (GPUI 0.3)**—with **zero** OpenSSL, `libssh2`, CMake, `libudev`, or native C VM (`wasmtime` / `mlua`) dependencies. SSH runs on `russh 0.66` + `ring`, TLS uses `rustls` + `ring`, inline graphics decode via pure-Rust PNG/Sixel/Kitty/iTerm2 parsers, and all VTE/PTY work runs strictly off the UI thread behind bounded flow-control channels.

That architecture translates directly into measurable responsiveness from [`docs/benchmarks.md`](https://github.com/laolarou726/Pawsh/blob/main/docs/benchmarks.md) (measured with Criterion 0.5.1 + `TrackingAlloc` on Apple M3 Pro, Wave 2.0 vs. Wave 2C):

| Workload / Metric | Before (Wave 2.0) | After (Wave 2C) | Improvement |
| :--- | :---: | :---: | :---: |
| **4-Pane Snapshot Clone (`200×60`)** | `153.70 µs` (`1.92 MB`) | **`15.81 ns` (`0 B`)** | **9,719× faster · 0 B alloc** |
| **Idle Cursor Blink Prep (`200×60`)** | `169.22 µs` (`318` allocs, `59` shapes) | **`254.5 ns` (`0` allocs, `0` shapes)** | **665× faster · 0 allocs** |
| **120Hz Contended UI Snapshot (`p99`)** | `707.4 µs` | **`1.08 µs`** | **655× lower tail latency** |
| **Real 31.3 MiB PTY Flood Throughput** | `4.21 MiB/s` (`7.43 s`) | **`47.92 MiB/s` (`0.65 s`)** | **11.4× faster end-to-end** |
| **31.3 MiB PTY Flood Peak Queue** | `29.76 MiB` (`229,891` chunks) | **`0.15 MiB` (`64` chunks)** | **198× lower peak RAM** |
| **50k-Line Scrollback Search** | `27.15 ms` | **`5.54 ms`** | **4.90× faster (SIMD `memchr`)** |
| **Lock-Free i18n Lookup (`en` / `zh-CN`)** | — | **`13.97 ns`** | `ArcSwap` snapshot read |

> [!TIP] Why This Matters Day-to-Day
> Because `TerminalCanvas` uses a **two-tier GPU renderer** (zero-shaping Tier 1 ASCII direct glyph atlas + cached Tier 2 CJK/emoji/Nerd Font/ligature shaper) and bounded `64`-chunk backpressure channels, dumping a massive compiler log or `kubectl logs -f` flood in one split pane will not stall typing in another.

## 2. Installing Pawsh & First Launch

### Prebuilt Releases & Package Managers

Download checksummed installers and archives for **macOS** (`.dmg`), **Windows** (`.exe`, `.zip`), and **Linux** (`.AppImage`, `.deb`, `.rpm`, `.tar.gz`) directly from the [Pawsh Release Hub](/pawsh) or [GitHub Releases](https://github.com/laolarou726/Pawsh/releases).

Package manager manifests are maintained inside the repository's [`packaging/`](https://github.com/laolarou726/Pawsh/tree/main/packaging) directory:

| Platform | Package Manager | Manifest Path |
| :--- | :--- | :--- |
| **macOS** | Homebrew Cask | `packaging/homebrew/pawsh.rb` |
| **Windows** | Winget / Scoop | `packaging/winget/Pawsh.Pawsh.yaml` · `packaging/scoop/pawsh.json` |
| **Linux** | AUR / Flatpak | `packaging/aur/PKGBUILD` · `packaging/flatpak/io.github.pawsh.Pawsh.yml` |

### Adding "Open Pawsh Here" Context Menus

- **Windows Explorer:** Check the optional context-menu step inside the Windows installer.
- **macOS Finder Quick Action:** Run `./packaging/macos/install-finder-service.sh` from a repo checkout.
- **Linux (Nautilus, Dolphin, Thunar):** Run `./packaging/linux/install-context-menu.sh --all`.

### Building from Source (Full or Core-Only)

If you prefer compiling from source, the Rust toolchain is pinned in `rust-toolchain.toml` (no OpenSSL, `libssh2`, or CMake required). On Linux, install `libxkbcommon-dev`, `libwayland-dev`, `libxcb1-dev`, `libfontconfig1-dev`, and `libvulkan-dev`; on macOS install Xcode Command Line Tools; on Windows install Visual Studio Build Tools with the MSVC C++ workload.

```bash
# Run Pawsh with all 31 built-in plugins + external Lua/WASM runtime
cargo run --release -p pawsh-app --bin pawsh

# Run in pure Core-only mode at runtime (zero plugins active)
cargo run -p pawsh-app --bin pawsh -- --no-plugins

# Compile a minimal Core-only binary (zero plugin crates even linked in)
cargo build --release -p pawsh-app --no-default-features --bin pawsh
```

### The First-Run Setup Wizard & Config Directory

On first launch, a calm 4-step **OOBE (Out-of-Box Experience)** wizard lets you pick your language, default theme, and starting plugin set. You can revisit it anytime with `pawsh --oobe` or skip it in automated setups with `pawsh --skip-oobe`.

All user data lives in plain, human-readable files inside your OS config folder—and edits to `config.toml` and `themes/*.toml` **hot-reload automatically**:

- **macOS:** `~/Library/Application Support/pawsh/`
- **Linux:** `~/.config/pawsh/`
- **Windows:** `%APPDATA%\pawsh\`

Inside that folder you will find:

- `config.toml` — core settings (`[terminal]`, `[ui]`, `[window]`, `[workspace]`, `[logging]`, `[update]`, `[keybindings]`) and namespaced plugin config (`[plugins.enabled]`, `[plugins.settings."<id>"]`).
- `workspace.json` — optional session restoration state (opt-in via `restore_workspace = true`).
- `themes/` — custom `.toml` color palettes (live-watched and reloaded on save).
- `plugins/external/` — drop-in third-party `.lua` and `.wasm` plugins (covered in [Part 3](/posts/pawsh-03-custom-external-plugins-lua-and-wasm)).
- `logs/` — non-blocking rotating diagnostic logs.

> [!IMPORTANT] Security First: What Never Touches `config.toml`
> Passwords, SSH key passphrases, proxy credentials, and optional AI API keys are **never** written in plain text to `config.toml`. They stay exclusively in your operating system's native encrypted vault (**Apple Keychain**, **Windows Hello & Credential Manager**, or **Linux Secret Service**).

## 3. Native Bilingual UI & Multi-Font Fallback Chain

Pawsh ships with full **English** and **简体中文** interface localization across Core and all 31 built-in plugins. Switching languages in **Preferences → Terminal** updates every panel, tooltip, modal, and plugin tab instantaneously—powered by an `ArcSwap`-backed lock-free `I18nRegistry` with compile-time validated catalogs.

Equally useful for multilingual developers is the **multi-font fallback chain editor**. Rather than hoping your OS guesses the right glyph fallback for Powerline icons, Latin code, CJK characters, and color emoji, you explicitly drag and reorder your preferred font families right in **Preferences → Terminal**.

<figure>
  <img src="/images/pawsh/i18n-zh-cn.png" alt="Simplified Chinese Pawsh interface in Nord theme showing localized sidebar, language switcher, shell profiles, and font fallback chain editor" class="w-full h-auto" loading="lazy" />
  <figcaption>Figure 1.2: Native Simplified Chinese UI in the <em>Nord</em> theme, highlighting the instant language switcher, detected shell profiles, and ordered multi-font fallback chain editor.</figcaption>
</figure>

## 4. One Microkernel, 31 Modular Built-In Plugins

Every non-core capability in Pawsh is packaged as an independently toggleable plugin. Open **Preferences → Plugins** (`Cmd+,` on macOS, `Ctrl+,` on Windows/Linux) to inspect every plugin's status, capability badges, and fault diagnostics—or toggle any feature live without restarting. Click **Disable All** and Pawsh instantly collapses back into an opaque, zero-animation native GPU terminal.

<figure>
  <img src="/images/pawsh/plugins-manager.png" alt="Preferences Plugins manager in Dracula theme showing live per-plugin toggles and Enable All / Disable All controls" class="w-full h-auto" loading="lazy" />
  <figcaption>Figure 1.3: The live Plugins Manager in <em>Dracula</em>. Disabling a plugin purges its commands, keybindings, hook bits, and UI slot registrations immediately.</figcaption>
</figure>

Here is the complete map of the **31 built-in plugins** (plus `pawsh.external_runtime` for Lua/WASM plugins):

| Group | Count | Included Built-in Plugins |
| :--- | :---: | :--- |
| **Connections & Remote** | 9 | SSH (`pawsh.ssh`), SFTP (`pawsh.sftp`), Drag-and-Drop SCP (`pawsh.scp`), Port Tunnels (`pawsh.ssh_tunnels`), Serial Port (`pawsh.serial`), Docker / Podman / Kubernetes (`pawsh.containers`), Mosh (`pawsh.mosh`), Telnet & Raw TCP (`pawsh.telnet`), Multiplexer `tmux -CC` & Pawsh Mux (`pawsh.mux`) |
| **Workspace & Navigation** | 4 | Split Panes (`pawsh.split_panes`), Command Palette & Quick Connect (`pawsh.command_palette`), Tab Groups & Sidebar Sessions (`pawsh.tabs`), Shortcuts Cheat Sheet HUD (`pawsh.shortcuts_hud`) |
| **Productivity, Automation & Sync** | 11 | Snippets (`pawsh.snippets`), Output Triggers (`pawsh.triggers`), Session Recorder & Replay (`pawsh.recorder`), Console Search (`pawsh.search`), Command Broadcast (`pawsh.broadcast`), OSC 133 Command Blocks (`pawsh.command_blocks`), IntelliSense v2 (`pawsh.intellisense`), Telemetry Bar (`pawsh.telemetry`), Desktop Notifications (`pawsh.notifications`), Encrypted Cloud & Team Sync (`pawsh.cloud_sync`), **Optional BYOK AI Assistant (`pawsh.ai` — OFF by default)** |
| **Appearance & Polish** | 7 | Themes & Color Studio (`pawsh.themes`), Window Effects & Wallpapers (`pawsh.window_effects`), Environment Isolation & Command Guard (`pawsh.env_isolation`), Output Highlighting (`pawsh.highlighter`), Scrollbar & Colored Minimap (`pawsh.minimap`), Smooth Motion (`pawsh.motion`), Status Bar (`pawsh.status_bar`) |

## 5. Unified Multi-Protocol Connections, SFTP & Keychain Security

Press `Cmd+B` *(macOS)* or `Ctrl+Shift+B` *(Windows / Linux)* to toggle the unified **Connections Sidebar**. Since v1.4.0, every transport plugin plugs straight into this single sidebar with **dynamic protocol filter chips** (`All`, SSH, Containers, Serial, Mosh, Telnet, Mux, and External plugins), collapsible provider sections, and a `+` **New Connection** menu that reflects your live plugin toggles:

- **SSH (`ssh://`)** — Live two-way sync with `~/.ssh/config` (including `Include`, `ProxyJump`, `ProxyCommand`, conditional `Match`, `CertificateFile`, `ForwardX11`, `SetEnv`, and `SendEnv`), `known_hosts` SHA-256 + `@cert-authority`/`@revoked` checks, SSH Agent & FIDO2/YubiKey prompts, seamless auto-reconnect, a built-in **SSH Key Manager** (`ssh-copy-id`), and host importers for **Termius, Tabby, MobaXterm, Xshell, PuTTY, and FinalShell**.
- **SFTP (`Cmd+Shift+E` / `Ctrl+Alt+E`) & Drag-and-Drop Uploads** — Dual-pane pipelined SFTP v3 browser (as a drawer, tab, or standalone window) with **Follow Terminal CWD**, resumable transfers, conflict modal, drag-out download, recursive remote search, bookmarks, and local-editor edit + auto-upload. Dropping files or folders directly onto an SSH pane uploads them recursively over pipelined SFTP.
- **Port-Forwarding Tunnels** — Visual Local (`-L`), Remote (`-R`), and Dynamic SOCKS5 (`-D`) tunnel manager with live RX/TX traffic stats and port-conflict hints.
- **Docker / Podman / Kubernetes (`docker://`, `podman://`, `k8s://`)** — Auto-discovers local *and* remote containers over already-authenticated SSH sessions with zero re-authentication, offering one-click interactive `exec` and streaming `logs`.
- **Mosh (`mosh://`)** — UDP roaming sessions with Windows WSL fallback and built-in local predictive echo.
- **Serial (`serial://`) & Telnet / Raw TCP (`telnet://`, `tcp://`)** — Pure-Rust `COM` / `/dev/tty*` serial console with baud/parity/flow control, live DTR/RTS toggles, and Hex+ASCII views alongside RFC 854 Telnet and raw TCP sockets.
- **Multiplexers (`tmux-cc://`, `mux://`)** — Native iTerm2-style `tmux -CC` control-mode layout adapter plus a pure-Rust persistent `pawsh-mux-server` engine.

<figure>
  <img src="/images/pawsh/ssh-security.png" alt="Unified Connections sidebar and SSH Preferences in Rosé Pine showing Windows Hello credential storage and OpenSSH two-way sync" class="w-full h-auto" loading="lazy" />
  <figcaption>Figure 1.4: Unified Connections sidebar paired with SSH Preferences in <em>Rosé Pine</em>, showing OS Credential Vault security and live OpenSSH config sync.</figcaption>
</figure>

> [!TIP] Clean UTF-8 Everywhere Over SSH
> Since v1.4.0, Pawsh requests `IUTF8` PTY mode on SSH sessions, sanitizes non-portable bare `"UTF-8"` values forwarded via `SendEnv`, and sets `LESSCHARSET=utf-8` across local, container, Mosh, and mux sessions—so `vim`, `nano`, `less`, and `git log` render CJK and emoji cleanly instead of hex escapes.

## 6. Your Daily Workspace: Splits, Cross-Window Tabs & IntelliSense v2

A typical engineering layout in Pawsh pairs side-by-side split panes with command blocks, a colored scrollback minimap, and context-aware completions:

<figure>
  <img src="/images/pawsh/split-intellisense.png" alt="Spatial split panes in Tokyo Night with live IntelliSense autocomplete popup, colored scrollback minimap, and command block timing badges" class="w-full h-auto" loading="lazy" />
  <figcaption>Figure 1.5: Split panes in <em>Tokyo Night</em> with IntelliSense v2 autocomplete popup, multi-run colored scrollback minimap, and OSC 133 command block duration/exit-code badges.</figcaption>
</figure>

### Flexible Splits & Cross-Window Tab Drag (New in v1.5.0)

- Split panes horizontally (`Cmd+D` / `Ctrl+Shift+D`) or vertically (`Cmd+Shift+D` / `Ctrl+Shift+E`), drag divider borders to resize, zoom the focused pane (`Cmd+Shift+Enter` / `Ctrl+Shift+Enter`), or equalize/swap/break a pane into its own tab.
- **Cross-window tab tear-off & merge (v1.5.0):** Drag any tab out of the tab strip onto another monitor to tear it off into a brand-new window anchored under your cursor—or drop it into another Pawsh window—with **zero termination** of the running shell or SSH worker.
- **Active Sessions Display (v1.5.0):** Choose whether open sessions live in the **Top Tab Bar** (`top_tab`), the **Left Sidebar** (`left_list`), or **Both** (`both`), keeping tab groups, pins, drag-and-drop, and context menus intact in whichever layout fits your screen.

### IntelliSense v2 (`Ctrl+Space`)

Pawsh v1.5.0 overhauled terminal autocomplete into **IntelliSense v2**:

- **Dialect-aware command parsing** across Bash, Zsh, Fish, PowerShell, and POSIX shells, including awareness of text *after* the cursor (`line_after_cursor`) and right-aligned `RPROMPT` filtering.
- **Strict environment probing:** Discovers your active OS, distro, and `$PATH` asynchronously (both locally and on remote SSH/WSL hosts without leaking local CWD into remote subshells!) so you only see commands and flags that actually exist on that machine.
- **Five modular CLI spec catalogs:** `shells`, `core_unix`, `dev_tools`, `cloud_ops`, and `platform_pkg`, paired with live filesystem path completion and dynamic providers (Git, SSH, Cargo, npm, Make, `just`, Docker Compose, Kubernetes, `systemd`, signals, and env vars).
- **Zero interference with TUIs:** Automatically hides inside alternate-screen apps (`vim`, `htop`, `less`), `tmux` copy-mode, non-shell REPLs, and empty prompts. Press the right arrow at the end of a line or `Tab`/`Enter` to accept a suggestion cleanly.

## 7. Themes, Live Color Studio & Window Effects

Pawsh ships with **10 curated Light and Dark themes** (*Pawsh Obsidian*, *Pawsh Porcelain*, *Tokyo Night*, *Tokyo Night Day*, *Catppuccin Mocha*, *Catppuccin Latte*, *Dracula*, *Nord*, *Rosé Pine*, and *Gruvbox Dark*). You can follow your OS light/dark appearance and native system accent color automatically, import schemes from **iTerm2** (`.itermcolors`), **Alacritty** (TOML), **Kitty** (`.conf`), **Base16** (YAML), or **Windows Terminal** (JSON), and tweak every single token inside the live **32-slot Color Studio** with real-time WCAG readability contrast badges.

<figure>
  <img src="/images/pawsh/themes-light.png" alt="Themes Preferences in Pawsh Porcelain light mode showing Follow System Appearance, OS accent color, and 10 curated themes" class="w-full h-auto" loading="lazy" />
  <figcaption>Figure 1.6: Light-mode workspace in <em>Pawsh Porcelain</em> showing Follow System Appearance, OS accent color tracking, and the built-in theme gallery.</figcaption>
</figure>

<figure>
  <img src="/images/pawsh/color-studio.png" alt="32-slot live Color Studio in Catppuccin Mocha with live terminal preview, RGB/HSL sliders, contrast badge, and ANSI palette" class="w-full h-auto" loading="lazy" />
  <figcaption>Figure 1.7: The 32-slot live Color Studio in <em>Catppuccin Mocha</em> with real-time terminal preview, RGB/HSL sliders, WCAG contrast badge, and editable ANSI palette.</figcaption>
</figure>

If you enjoy subtle visual polish, **Window Effects** (`pawsh.window_effects`) adds acrylic/vibrancy/transparent backdrop modes, custom wallpapers, and optional GPU shader presets (*Subtle CRT*, *Soft Bloom*, *Cursor Trail*)—all dropping to zero overhead when turned off.

## 8. Essential Shortcuts Cheat Sheet

You don't need to memorize these—just **hold `Cmd`** *(macOS)* or **`Ctrl`** *(Windows / Linux)* briefly (600 ms) or press **`Cmd+/`** / **`Ctrl+Alt+/`** anytime to bring up the frosted **Shortcuts Quick Reference HUD**. Every shortcut can also be rebound in **Preferences → Keybindings**.

| Action | macOS | Windows / Linux |
| :--- | :--- | :--- |
| Command Palette & Quick Connect | `Cmd+K` | `Ctrl+Shift+K` |
| New Tab / New Window | `Cmd+T` / `Cmd+N` | `Ctrl+Shift+T` / `Ctrl+Shift+N` |
| Split Right / Split Down | `Cmd+D` / `Cmd+Shift+D` | `Ctrl+Shift+D` / `Ctrl+Shift+E` |
| Zoom Pane / Close Pane | `Cmd+Shift+Enter` / `Cmd+W` | `Ctrl+Shift+Enter` / `Ctrl+Shift+W` |
| Toggle Connections Sidebar | `Cmd+B` | `Ctrl+Shift+B` |
| Toggle SFTP File Browser | `Cmd+Shift+E` | `Ctrl+Alt+E` |
| Search Scrollback | `Cmd+F` | `Ctrl+Shift+F` |
| IntelliSense Autocomplete | `Ctrl+Space` | `Ctrl+Space` |
| Snippets Drawer | `Cmd+Shift+S` | `Ctrl+Shift+S` |
| Toggle Broadcast Bar | — | `Ctrl+Alt+B` |
| Quick Theme Switcher | `Cmd+Alt+T` | `Ctrl+Alt+T` |
| Vi Copy Mode / Quick Select Hints | `Cmd+Shift+Space` / `Cmd+Shift+O` | `Ctrl+Shift+Space` / `Ctrl+Shift+O` |
| Preferences | `Cmd+,` | `Ctrl+,` |

Ready to go deeper? In [Part 2](/posts/pawsh-02-power-user-tips-safety-and-automation), we unlock Pawsh's production safety guards, parameterized snippets, loop-safe output triggers, secret-redacted `.cast` recording, live-reloaded `config.toml` power recipes, encrypted team vaults, and `pawsh cli` scripting.

---

### Series Navigation

1. **Pawsh (1/4): Getting Started — Microkernel Core, Unified Connections, IntelliSense v2 & Daily Workflow** *(This Post)*
2. [Pawsh (2/4): Power-User Tips — Production Safety, Snippets, Output Triggers, Recording, Config & CLI Automation](/posts/pawsh-02-power-user-tips-safety-and-automation)
3. [Pawsh (3/4): Writing Custom External Plugins — Sandboxed Lua & WebAssembly 1.0 MVP with Live Hot-Reload](/posts/pawsh-03-custom-external-plugins-lua-and-wasm)
4. [Pawsh (4/4): Writing Native Rust & GPUI Plugins — PawshPlugin, UiPlugin, Services & Zero-Overhead Isolation](/posts/pawsh-04-native-rust-gpui-plugin-development)
