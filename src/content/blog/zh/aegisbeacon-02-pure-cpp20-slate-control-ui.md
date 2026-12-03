---
title: '铁幕信标 (2/4)：100% Pure C++20 Slate 重塑 Control 极简工业 UI'
description: '彻底抛弃 UMG、CommonUI 与蓝图 MVVM，用纯 C++20 Slate 打造 Remedy Control 风格瑞士印刷界面：10 层二次方渐进毛玻璃、48 项图形描述符、F9 Glaze 探针与前庭零 3D 渲染画廊。'
pubDate: 2026-12-03T10:00:00Z
tags: ['Aegis Beacon', 'Unreal Engine 5', 'Slate', 'C++20', 'UI 架构', 'Control']
category: '工程研究'
draft: false
featured: false
lang: 'zh'
toc: true
---

在大多数虚幻引擎项目里，用 UMG Widget 蓝图拼 UI 几乎成了惯性——直到你陆续撞上二进制 `.uasset` 无法做 Git 代码审阅、`CommonUI` 插件隐式劫持输入路由、蓝图 ViewModel 绑定冗长繁琐，以及上万实体高频刷新状态栏时的 Slate-UObject 跨层轮询开销。

**《Aegis Beacon（铁幕信标）》** 直接将整套 UMG 体系请出工程。翻遍 `Source/ABGame/Public/UI/` 与 `Private/UI/` 的所有代码——涵盖战术 HUD、渐进毛玻璃组件库、5 标签战地手册（`[H]`）、系统菜单（`[F10]`）、48 项画质设置面板、前庭地图画廊以及 `[F9]` 性能诊断浮窗——**全工程没有任何一个 UMG `.uasset` 控件，零 `CommonUI`，零 `UMG MVVM`**，每一像素均由 **100% 纯 C++20 Slate** 代码构建。

<figure>
  <img src="/images/aegisbeacon/ui-field-manual.webp" alt="铁幕信标按 H 呼出的 1240x740 战地手册全屏档案界面，展示纯 C++20 Slate 实现的 Control 风格暗色毛玻璃、7px L 型角标与 5 栏索引列表" class="w-full h-auto" loading="eager" />
  <figcaption>图 2.1：局内 <code>[H]</code> 战地手册档案框（<code>SABFieldManual</code>，居中 <code>1240 × 740</code>）——零圆角边框、1px 极细分割线、<code>01..05</code> 瑞士印刷索引导轨与警戒红焦点提示，全部由纯 Slate C++20 绘制。</figcaption>
</figure>

## 1. 视觉语法：把 Remedy *Control* 的瑞士印刷格栅写进 C++20

参考 Remedy《Control》联邦控制局（FBC）档案馆的冷峻印刷体系，铁幕信标将局内界面定义为**“冷战工业级玻璃遥测仪器”**而非传统游戏花哨描边：

- **绝对直角几何约束**：所有面板与交互按钮一律 `CornerRadius = 0`，层级秩序完全依靠 `1px` 分割线、字体层级与留白节律建立。
- **单色标尺色彩系统（`ABTacticalStyle.cpp`）**：
  - `GlassFill`：`sRGB(10, 11, 13) @ 0.64` 透明度（高频信息蒙版升级为 `GlassFillDense @ 0.82`）
  - `Ink`：`sRGB(237, 237, 234)` 铅灰白主字色，搭配高对比反相选中态 `SelectionFill = Ink @ 0.94`
  - `Accent`：`sRGB(228, 48, 38)` 单一警戒红，仅保留给高危预警、过载电击提示与当前活动导轨
  - `Miasma`：`sRGB(143, 163, 176)` 寒带灰蓝辅色，与裂谷冷雾光照融为一体
- **`SABGlassChromeOverlay` 玻璃外壳图元（`ABTacticalSlatePrimitives.cpp`）**：每一块战术玻璃内部统一叠加四道微弱矢量层次——纵向深灰渐变底、顶部 **`1px` 高光折射线（Sheen）**、外缘 **`1px` 极细线框（Hairline）**，以及四角各 **`7px` 长的 L 型光学校准角标（`alpha = 0.45`）**。

## 2. 单向 POD 遥测闭环与自绘 `SLeafWidget` 纵深雷达

既然 Flecs 仿真跑在后台异步工作池，UI 控件就绝对不能直接去查表或挨个 Tick 演员状态。整条界面管线维持严格的单向数据流：

```mermaid
flowchart LR
    ECS["FABHudTelemetrySnapshot (零分配 POD)"] --> Model["FABTacticalHUDModel (20 Hz 差分泵)"]
    Model --> Delegates["仅在数值变化时触发的多播委托"]
    Delegates --> Slate["纯 C++20 Slate HUD + SLeafWidget 自绘雷达"]
    Slate --> Cmd["EnqueueWorldCommand (建造 / EMP / 下一波)"]
    Cmd --> Worker["Flecs World 线程安全指令队列"]
```

在 `ABRenderSnapshotBuffer.h` 中，`FABHudTelemetrySnapshot` 将能源/弹药标量、8 架固定数组无人机状态（`FABDroneHudStatus Drones[8]`），以及 **32 档垂直高度槽位（`ProfileBinCount = 32`, `uint16`）** 打包成零堆分配 POD 块，实时统计从峡谷底部 `0 cm` 到崖顶 `11,000 cm`（`110 m`）各高度层的虫群攀爬密度与探照灯覆盖率。

在虚幻界面侧，两项设计保证 HUD 自身开销接近忽略不计：

1. **`FABTacticalHUDModel`（`TSharedFromThis`）20 Hz 差分推送**：由 `AABGorgePlayerController` 按 20 Hz 节拍把读取到的双缓冲快照做字段差分对比，只有真正跨过阈值的数值才播发委托刷新文字与进度条。
2. **`SABGorgeProfileRadar` 继承 `SLeafWidget` 裸绘制**：彻底跳过重量级 Slate 子控件树，直接覆写 `OnPaint(...)` 调用底层 `FSlateDrawElement::MakeLines` 与 `MakeBox` 绘制 32 段崖壁垂直热力剖面图。任何鼠标点击也一律通过 `EnqueueWorldCommand(...)` 退回指令队列，下一帧 `TG_PrePhysics` 统一冲刷给 Flecs。

<figure>
  <img src="/diagrams/zh/ab02-pure-slate-ui-stack.svg" alt="铁幕信标纯 C++20 Slate UI 架构图：单向 POD 20Hz 遥测流、10 层二次方渐进毛玻璃权值剖面、Control 玻璃外壳拆解与四大界面矩阵" class="w-full h-auto" loading="lazy" />
  <figcaption>图 2.2：从零分配 ECS 快照到纯 Slate 控件的单向链路、<code>SABKitProgressiveBlur</code> 10 层二次方雾化剖面、玻璃装饰层拆解以及四大交互界面矩阵。</figcaption>
</figure>

## 3. 为什么原生单层毛玻璃在雪地天空下很突兀？—— 10 层二次方渐进模糊

面对高反差的寒带碎雪与浅灰阴云天空，虚幻原生的单层 `SBackgroundBlur` 会切出一个生硬的矩形框边界，看起来像硬贴了一张磨砂贴纸。

在 `Source/ABGame/Private/UI/Kit/SABKitMedia.cpp` 中，`SABKitProgressiveBlur` 用纯粹的 Slate 组合几何解决光学过渡问题——在蒙版内部嵌套 **10 层同心缩放的 `SBackgroundBlur` 梯度带**，再叠上一层平滑遮罩（`SABKitGradientOverlay`）：

- **视口渐变覆盖率（`BandFractions`）**：`{1.00, 0.90, 0.80, 0.70, 0.60, 0.50, 0.40, 0.30, 0.20, 0.10}`，从最外侧全屏过渡逐级收敛到文本焦点区；
- **二次方模糊强度递增曲线（`BandBlurScale`）**：`{0.04, 0.09, 0.16, 0.25, 0.36, 0.49, 0.64, 0.78, 0.90, 1.00}`，按接近平方曲线从边缘 `4%` 轻微柔化平缓攀升到文字底部的 `100%` 全强度模糊。

外圈几乎无感的微模糊平滑吞掉了生硬边缘，核心阅读区则在十层叠加后获得极佳的字体可读性，仿佛镜头本身的光学景深虚化。

<figure>
  <img src="/images/aegisbeacon/ui-system-menu.webp" alt="铁幕信标按 F10 呼出的系统暂停菜单，展现 10 层渐进毛玻璃与深色瑞士排版菜单的平滑过渡效果" class="w-full h-auto" loading="lazy" />
  <figcaption>图 2.3：<code>[F10]</code> 系统菜单浮层实机效果——右侧 <code>SABKitProgressiveBlur</code> 将冰原裂谷背景自然柔化过渡至深灰半透读区，文字边缘毫无脏灰重影。</figcaption>
</figure>

## 4. 数据驱动的 48 项图形描述符与基准 CVar 保护

相比在蓝图里逐个手摆几十行滑块与下拉框，`ABGraphicsSettings.cpp` 维护了一张纯声明式的 **`FABSettingDescriptor` 元数据注册表——当前实装 `48` 项配置（`6` 项显示设置、`38` 项精细图形与 Lumen/VSM 选项、`4` 项界面行为设置）**，全部自动注入 `SABSettingsPage` 并由 `UI.KitSettingsAndFrontEnd` 的 **278 项自动化断言** 守护：

1. **统一控件工厂**：开关、分段按钮、滑动条与实时 CVar 绑定均由模板描述符驱动生成，维护成本降为单处数组定义。
2. **保护策划调优基线（`HasSavedUserSettings()`）**：不少自研设置系统有个隐蔽大坑——玩家第一次启动游戏尚未保存任何自定义 `.ini` 时，启动初始化却强制用代码默认低配把引擎管线参数覆盖一遍，瞬间毁掉关卡美术精心调试的体积雾与 Lumen GI 光照。我们在 `FABGraphicsSettingsService::ApplySavedOnStartup(World)` 中显式检查 `HasSavedUserSettings()`，仅当存在玩家存档配置时才接管基线。

<figure>
  <img src="/images/aegisbeacon/ui-ingame-settings.webp" alt="局内纯 C++20 Slate 图形设置界面，展示自动生成的 48 项画质参数分段控件与紧凑等宽排版" class="w-full h-auto" loading="lazy" />
  <figcaption>图 2.4：纯声明式生成的高精设置页 <code>SABSettingsPage</code>——由 48 条 <code>FABSettingDescriptor</code> 自动排版驱动，无需一行蓝图或控件资产。</figcaption>
</figure>

## 5. 主界面零 3D GPU 开销与 `[F9]` C++23 `GlazeLib` 诊断输出

最后两项工程细节让整套界面既省电又极客：

### 离开战场即关停 3D 世界渲染（`ABFrontEndGameMode.cpp`）

玩家停留在 `L_FrontEnd`（展示 `SABMapSelectPage` 16:9 扇区地图画廊）或沉浸浏览设置页时，完全没必要让 GPU 空跑背后全画质的 3D 场景与 Lumen 光照。`AABFrontEndPlayerController` 在进出前庭关卡时直接开关视口世界渲染开关：

```cpp
// Source/ABGame/Private/FrontEnd/ABFrontEndGameMode.cpp
GameViewport->bDisableWorldRendering = true;  // BeginPlay 进入 L_FrontEnd 时关闭 3D 世界 Pass
// ...
GameViewport->bDisableWorldRendering = false; // EndPlay 切入实战防区前自动恢复
```

这使得前庭界面 GPU 3D 渲染开销直接清零，在纯 Slate 渲染下稳定跑满高刷零风扇啸叫。

### `[F9]` 性能监控面与微秒级 C++23 `GlazeLib` JSON 导出

战斗期间随时按下 `[F9]` 即可切出 `SABPerformanceDebugPanel`，实时查看 GameThread 与 Flecs Worker 的毫秒预算拆解、10,000 单位状态配比与 Chaos 升格池水位（数据源为 `ABPerformanceMonitor`）。当自动化验证脚本需要将性能压测报告与 Agent 态快照落盘时，独立编译于 **C++23** 标准下的 **`ABTelemetry`（`GlazeLib`）** 可在无 UHT 与反射垃圾的前提下，用 **`1,059.1 µs` 序列化 `173,199 B` 完整性能 JSON**，用 **`739.5 µs` 序列化 `54,490 B` Agent 状态快照**（`Diagnostics.*` 测试 3/3 全通过）。

> [!TIP]
> **对个人独立开发者的经验总结**：纯 C++20 Slate 在上手前两天看似门槛陡峭，但一旦搭好 `SABGlassPanel` 与 `FABSettingDescriptor` 基座，你会获得零二进制冲突的 Git Diff、跨全局重命名秒级重构，以及可以在无头 CI 中直接跑通 278 项断言的极高确定性。

---

### 系列导航

- **第 1 篇**：[架构与万级虫潮内核](/zh/posts/aegisbeacon-01-architecture-and-10k-ecs-swarm)
- **第 2 篇（本篇）**：[100% Pure C++20 Slate 重塑 *Control* 极简工业 UI](/zh/posts/aegisbeacon-02-pure-cpp20-slate-control-ui)
- **第 3 篇**：[寒带裂谷电影级写实光影、VSM 防护与引擎源码踩坑实录](/zh/posts/aegisbeacon-03-subarctic-gorge-rendering-and-engine-autopsies)
- **第 4 篇**：[告别 FBX：Blender 5.3.0 OpenUSD、Niagara 武器、雕刻虫族与 Git+DVC 现代管线](/zh/posts/aegisbeacon-04-openusd-pipeline-weapons-creatures-and-dvc)
