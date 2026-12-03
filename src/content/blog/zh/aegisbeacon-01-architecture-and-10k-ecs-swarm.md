---
title: '铁幕信标 (1/4)：UE 5.8.4 + C++20 + Flecs v4 架构与万级悬崖虫潮内核'
description: '拆解个人开发者如何在 UE 5.8.4 中构建零 Engine.h 编译隔离、双 Tick 异步 Flecs v4.2.0 同步、32 字节 354,960 格悬崖流场，以及 4-Row VAT + Chaos 物理升格池。'
pubDate: 2026-12-03T08:00:00Z
tags: ['Aegis Beacon', 'Unreal Engine 5', 'C++20', 'Flecs', 'ECS', '系统架构']
category: '工程研究'
draft: false
featured: true
lang: 'zh'
toc: true
---

> **《Aegis Beacon（铁幕信标）》深度工程系列** —— 四篇连载完整复盘我独立开发的 UE 5.8.4 + C++20 + Flecs v4.2.0 硬核 3D 塔防项目（[GitHub](https://github.com/laolarou726/AegisBeacon)）。全文引用的帧耗时、结构体字节分布、Shader 公式、资产规模与自动化测试结果，均直接取自仓库真实源码与无头 `-NullRHI` 日志。

在传统虚幻引擎 Gameplay 架构下，当同屏自主敌人突破数百量级时，往往会同时撞上两堵墙：第一是 GameThread 遍历大量 `UObject` / `AActor` 造成的缓存失效与 Tick 拥堵；第二是每次修改包含 `Engine.h` 传递依赖的头文件时，动辄数十秒的 C++ 增量编译风暴。

**《Aegis Beacon（铁幕信标）》** 在写下第一行代码时就确立了严苛的工程约束：在两岸对称、以双 **44.6 米**冷战哨塔为锚点的 **244 格 `4m × 4m` 离散战术网格**上，让 **10,000+ 只虫族实体** 沿 **44 米近乎垂直的寒带玄武岩崖壁** 攀爬突防——同时把核心 C++20 Gameplay 系统的增量编译压进 **1 到 3 秒**。

<figure>
  <img src="/images/aegisbeacon/sector01-overview-hud.webp" alt="铁幕信标 Sector 01 寒带裂谷全局实机截图，展示双座冷战哨塔、44 米悬崖、针叶林高地与纯 C++20 Slate HUD" class="w-full h-auto" loading="eager" />
  <figcaption>图 1.1：UE 5.8.4 实机运行中的 Sector 01 裂谷防区——两岸 44.6m 冷战哨塔扼守对称深渊与 244 个战术建造点，右上及底栏为 100% 纯 C++20 Slate HUD。</figcaption>
</figure>

## 1. 零 `Engine.h` 编译隔离与严格有向无环模块 DAG

许多 UE C++ 项目只是把模块当成分文件夹的工具，几乎所有 `.Build.cs` 都随手挂上 `"Engine"`。结果只要改动一个核心结构体，Slate、Niagara、Chaos 与主逻辑模块就要集体重新编译 PCH。

铁幕信标通过 `Source/*.Build.cs` 强制维护一套严密的有向无环模块依赖图（DAG），将纯数值仿真、JSON 反射与虚幻渲染运行期彻底隔开：

- **`ABCoreECS`（`C++20`）**：纯 Flecs v4.2.0 组件、SpatialHash 空间哈希、3D 悬崖流场、武器火控逻辑以及双缓冲快照数据结构。仅依赖 `Core`、`Flecs`、`FmtLib`、`TracyProfiler`——**零** `Engine`、`CoreUObject`、`RenderCore`、`RHI`、`UMG` 依赖。
- **`ABTelemetry`（`C++23`，`NoPCHs`）**：基于 `GlazeLib` 的编译期零分配 JSON 诊断模块，专门服务 `[F9]` 性能遥测与 Agent 快照导出；显式隔离 `Engine`/`Slate`/UHT，防止 `C++23` 标志破坏其他模块的 `C++20` SharedPCH。
- **`ABSectorGorge`**：防区网格元数据、地形 Splat 信息与航线配置。
- **`ABRenderBridge`**：消费只读快照的虚幻适配层，驱动 HISM/ISM 实例池、`M_ABSwarmVAT_Master` 顶点动画材质、Niagara 武器粒子系统以及可控 Chaos 破碎池。
- **`ABGame`**：主世界调度器、`UABFlecsWorldSubsystem` 双 Tick 围栏、100% 纯 C++20 Slate 界面、48 项画质配置后端以及 Doctest/Automation 测试集。
- **`ABFlowFieldEditor`**：纯编辑器无头 Commandlet（`ABSetupSector01Commandlet`、`ABSwarmVATBaker`、`ABMegascansImporter`、`ABBuildWeaponsCommandlet`），避免任何编辑器依赖污染运行时包。

`Source/ABCoreECS/ABCoreECS.Build.cs` 真实构建约束如下：

```csharp
// Source/ABCoreECS/ABCoreECS.Build.cs
PCHUsage = PCHUsageMode.UseExplicitOrSharedPCHs;
CppStandard = CppStandardVersion.Cpp20;

// STRICT ARCHITECTURAL CONSTRAINT:
// ABCoreECS depends ONLY on Core, Flecs, FmtLib, and TracyProfiler.
// ZERO Engine, CoreUObject, RenderCore, RHI, or UMG dependencies are permitted.
// This guarantees 1-3 second incremental C++20 compilation for all core gameplay systems.
PublicDependencyModuleNames.AddRange(new string[]
{
    "Core",
    "Flecs",
    "FmtLib",
    "TracyProfiler"
});
```

### 在 `ABFlecsCompat.h` 中驯服 UE `#define ensure` 宏污染

将 Flecs v4.2.0 接入 UE 编译链时，立刻会撞上一个经典的 C++ 预处理器暗礁：UE 的 `CoreMinimal.h` 全局定义了 `#define ensure(...)`，而 Flecs 头文件中恰好用 `#ifndef ensure` 来守卫成员模板 `flecs::entity::ensure<T>()`。一旦 `CoreMinimal.h` 先于 `<flecs.h>` 被包含，Flecs 便会静默跳过该模板定义，导致编译期莫名丢失方法。

我们拒绝在 `.cpp` 里写脆弱的 `#undef` 顺序魔法，而是在 `Source/ABCoreECS/Public/ABFlecsCompat.h` 中封装了显式模板辅助函数 `ABFlecs::TryGet<T>` 与 `ABFlecs::EnsureRef<T>`，直接下沉调用 C API `ecs_ensure_id(StageOrWorld.c_ptr(), Target.id(), CompId, sizeof(T))`。无论头文件被哪个编译单元按什么顺序引入，ECS 访问接口永远稳如磐石。

<figure>
  <img src="/diagrams/zh/ab01-architecture-and-dod-layout.svg" alt="铁幕信标六模块 DAG 编译隔离、双 Tick 异步围栏、32 字节流场单元格与 64 字节渲染快照布局图" class="w-full h-auto" loading="lazy" />
  <figcaption>图 1.2：六模块零回环编译依赖、双缓冲异步帧同步围栏、缓存行对齐 POD 结构体，以及无头 <code>-NullRHI</code> 自动化压测基线。</figcaption>
</figure>

## 2. 双 Tick 异步并发与双缓冲零锁快照桥接

让 10,000 个虫族单位在 `AActor::Tick` 里串行运行会直接打穿主线程预算；但如果随手开工作线程并直接写 `UComponent`，又会引发严重的竞态崩溃或互斥锁卡顿。

`UABFlecsWorldSubsystem` 采用“**两次显式 `FTickFunction` + 双缓冲快照 `FABDoubleBufferedRenderBridge`**”切开每一帧：

```mermaid
sequenceDiagram
    autonumber
    participant GT as "GameThread (UE 主线程)"
    participant Bridge as "双缓冲快照桥 (Read/Write)"
    participant Worker as "Flecs v4.2.0 Worker 线程池"

    Note over GT,Bridge: 阶段 1 - TG_PrePhysics
    GT->>Bridge: "读取 ReadFrame (上一帧 N-1 快照)"
    GT->>GT: "推送 HISM/VAT 矩阵与 CustomData[0..3]、Niagara、20Hz HUD"
    GT->>Bridge: "冲刷 EnqueueWorldCommand() 玩家建造与技能指令"
    GT->>Worker: "派发 FlecsWorld->progress(dt) 异步任务"

    par 与主线程物理/渲染同步并行
        GT->>GT: "执行 UE 物理、音频、Niagara 粒子与 Slate UI 绘制"
    and
        Worker->>Worker: "OnUpdate: 流场寻路、SpatialHash、塔群火控逻辑"
        Worker->>Bridge: "PreStore / OnStore: 无锁写入 WriteFrame[WriteIndex]"
    end

    Note over GT,Bridge: 阶段 2 - TG_PostUpdateWork
    GT->>Worker: "等待 FGraphEventRef 任务围栏汇聚"
    GT->>Bridge: "FlipBuffers() 原子切换 ReadIndex / WriteIndex"
```

> [!IMPORTANT]
> **零互斥锁扩展的关键**：并行区间内，UE 渲染桥接层与 Slate UI 只读取 `ReadIndex`（第 $N-1$ 帧冻结快照），而 Flecs 多线程导出管线（`PreStore` 阶段的 `ABRenderSnapshotPrepareSystem`、`OnStore` 阶段的 `ABRenderSnapshotExportSystem` 以及 `PostFrame` 收尾）只写入 `WriteIndex = 1 - ReadIndex`。双索引翻转严格发生在 `TG_PostUpdateWork` 汇聚栏完成之后，热点模拟循环内部连一把互斥锁都无需获取。

### 纯值传递的帧快照契约（`ABRenderSnapshotBuffer.h`）

严禁跨桥携带裸指针、`UObject*` 或需要跨线程查表的 ECS 句柄。每一帧 `FABRenderSnapshotFrame` 全部由紧凑的纯 POD 数组构成：

```cpp
// Source/ABCoreECS/Public/Bridge/ABRenderSnapshotBuffer.h
struct ABCOREECS_API FABRenderInstancePayload
{
    uint64 EntityId = 0;
    uint32 ArchetypeId = 0;
    FVector3f Position = FVector3f::ZeroVector;
    FQuat4f Rotation = FQuat4f::Identity;
    float Scale = 1.0f;
    float VATAnimIndex = 0.0f;       // CustomData[0] -> 4 行状态索引 [0..3]
    float VATAnimTime = 0.0f;        // CustomData[1] -> 归一化动画相位 [0..1)
    float IlluminationAlpha = 0.0f;  // CustomData[2] -> 探照灯 / 照明弹显形权重
    float HitOrWetnessAlpha = 0.0f;  // CustomData[3] -> 雨天湿滑 [0..0.5] | 受击闪烁 (0.5..1.0]
};
```

结构体有效字段共计 **60 字节**，在 `uint64` 八字节对齐约束下形成整洁的 **64 字节单个 CPU 缓存行步长**。即使全量导出 10,000 个实例，整块连续数组也仅占约 **625 KB**——毫无指针跳跃、无虚表分派、更不触发任何 UE GC 扫描开销。

## 3. 海岛奇兵式 244 格双岸布防网与 32 字节 3D 悬崖流场

在玩法与空间结构上，Sector 01（裂谷防区）构建了两岸完全对称的寒带玄武岩峡谷，由两座高出崖顶坪 **44.6 米**的冷战哨塔扼守南北双岸（`SM_ABMainWatchtower_Hero`，基础锚脚深入 `-540 cm`，塔冠高达 `4,460 cm`）。

与常规平坦路面塔防截然不同，铁幕信标的虫潮会 **紧贴近乎垂直的 44 米崖壁法线多路立面攀爬**：

1. **244 格 `4m × 4m` 离散战术矩阵**：全图共规划 **244 个建造硬点**——两岸崖顶平台分布 **132 个炮塔与保障节点坪**（部署重机枪、特斯拉塔、喷火器、攻击机库与探照灯），同时在 **44 米垂直崖壁** 上均匀嵌入 **112 个悬崖激光挡墙槽位**，让玩家能在虫群必经的陡壁半腰架设高压截击激光网。
2. **354,960 格烘焙 3D 表面流场（`ABSurfaceFlowFieldData.h`）**：我们没有让一万只虫子分别跑开销高昂的 Recast NavMesh，而是预先烘焙一张 $68 \times 90 \times 58 = 354,960$ 体素的 3D 崖壁流场网格（资产 `FF_Sector01_TheGorge` 磁盘占用 `5.42 MB`，运行时解压至 `10.83 MB`，其中精确识别出 **`49,191` 个可攀爬悬崖体素单元**）。

每个流场单元格通过编译期静态断言死守在 **32 字节**（半条 CPU Cache Line）：

| 字节偏移 | 长度 | 字段名 | 工程用途 |
| :--- | :--- | :--- | :--- |
| `0 .. 11` | `12 B` | `FlowDirection` (`FVector3f`) | 投影在局部崖壁流形切面上的最短突进切向向量 |
| `12 .. 23` | `12 B` | `SurfaceNormal` (`FVector3f`) | 让爬虫腹足紧紧吸附在 `80°` 陡岩上的表面法线 |
| `24 .. 27` | `4 B` | `DistanceToGoal` (`float`) | 沿崖面抵达防线突破口的剩余测地距离 |
| `28` | `1 B` | `MaskFlags` (`uint8`) | 悬挑反斜坡、崖缘翻越标记、激光阻断与可行走标志位 |
| `29` | `1 B` | `FrictionByte` (`uint8`) | 冰霜与暴雨打滑系数调制 |
| `30 .. 31` | `2 B` | `LedgeGroupId` (`uint16`) | 断层崖檐分组 ID，用于跨层跳跃与翻越对齐 |

<figure>
  <img src="/images/aegisbeacon/sector01-east-tower-build.webp" alt="东岸 44.6 米冷战哨塔旁近景，展示 4m x 4m 离散建造网格与垂直崖壁激光挡墙挂载点" class="w-full h-auto" loading="lazy" />
  <figcaption>图 1.3：东岸 44.6m 主哨塔侧翼视角，可见紧邻崖边的 4m x 4m 离散建造网格以及深入 44 米崖壁的激光拦截挡墙布防槽位。</figcaption>
</figure>

## 4. 4-Row VAT 万级渲染与 Chaos 物理升格池

用传统 `USkeletalMeshComponent` 去蒙皮一万个单位会瞬间压垮 CPU 与 DrawCall；但如果为了省性能完全改用静止网格，攀岩撕咬与大口径武器碎甲又会索然无味。

`ABRenderBridge` 采用双级混杂渲染方案兼得规模与张力：

### 第一级：4 行 Float16 顶点动画纹理（`M_ABSwarmVAT_Master`）

占据同屏数量 **99%+** 的大众虫群由 HISM + VAT 渲染。每个虫族原型把 **4 套动作状态**（`Walk` / `Climb` / `Attack` / `Death`，每态 16 帧）完整烘焙进一对 **`1024 × 64` Float16** 纹理（`T_ABVAT_Position` 与 `T_ABVAT_Normal`）。在 `ABSwarmVATBaker.cpp` 生成的材质节点里，像素行坐标直接由每实例 `CustomData[0..1]` 解析：

$$
v_{\text{VAT}} = \frac{\lfloor \operatorname{clamp}(\text{CustomData}_0, 0, 3) \rfloor \cdot 16 + \lfloor \operatorname{frac}(\text{CustomData}_1) \cdot 15.999 \rfloor + 0.5}{64.0}
$$

为了确保爬墙姿态下四肢摆动不出错位，我们在 UE 材质图里踩实了两个硬约束：

1. **顶点着色器强制零级采样（`TMVM_MipLevel = 0`）**：Vertex Shader 阶段不存在屏幕导数梯度，所有位置与法线贴图采样器均锁死 Mip 0。
2. **实例局部空间转世界空间偏移（`TRANSFORMSOURCE_Instance -> TRANSFORM_World`）**：贴在 `80°` 崖壁上的爬虫本身带有倾斜的 HISM 实例四元数旋转；因此必须将纹理读出的局部骨骼位移与法线（同时关闭切线空间法线 `bTangentSpaceNormal = false`）显式变换至世界空间，并用 `MaxWorldPositionOffsetDisplacement = 45 cm` 封顶以防撑爆 VSM 包围盒。

### 第二级：近防受击的 Chaos 几何破坏升格池

当重型机枪、无人机导弹或近炸冲击波击中崖缘高威胁目标时，近景目标会即时从 HISM 池中脱出，升格注入严格设限的 **Chaos Geometry Collection 物理升格池**（`GCChunks = 10`，将同屏高精/碎甲升格体上限锁在 **15 至 48 只**，并伴随落石碎片池）。破甲飞溅的甲壳顺着 44 米岩壁滚落深渊，同时始终可控地锁死求解器开销边界。

## 5. 无头 `-NullRHI -EnsureAsError` 自动化基准实测

为确保任何架构重构都不产生隐性退化，项目配置了完整的 `-NullRHI -EnsureAsError` 无头验证门禁——一旦引擎内部触发任何一次 `ensure` 警告或 `NaN` 数值，进程立即判负退出。最新一轮全量日志（`Saved/Logs/AegisBeacon.log`）中 **14 项测试套件全部以 `EXIT CODE: 0` 通过**：

| 测试套件 | 持续时长 / 负载 | 核心实测指标 | 结果 |
| :--- | :--- | :--- | :--- |
| **`Milestone1`（万级异步）** | `60 帧`，生成 `10,000` 实体 | 同屏渲染 `10,021`，`AvgSteadyAsyncSimMs = 16.41 ms`，`LastAsyncSimMs = 15.50 ms`，攀爬平均位移 `289.1 cm` | **Pass** |
| **`Milestone1_5`（烘焙流场）** | `60 帧`，接入 3D 烘焙流场 | `AvgSteadySimMs = 18.70 ms`，`BakedCliffCells = 49,191`，60 帧激光/弹道踪迹 `1,659` 条 | **Pass** |
| **`Milestone2`（Slate + Chaos）** | `600 帧`，接入纯代码 HUD | `AvgSteadySimMs = 16.70 ms`，`Rendered = 9,860`，状态切换 `216` 次，`PeakHydratedUnits = 15`，落石峰值 `1` | **Pass** |
| **`Milestone3`（全链融合压测）** | `600 帧`，Nanite + PCG + VAT + GC | `AvgSteadySimMs = 15.41 ms`，`VATTex = (1024x64 / 1024x64)`，`GCChunks = 10`，升格峰值 `48`，攀爬位移 `2,765.4 cm` | **Pass** |

从 `Milestone1` 到整合了地形流场、244 格防御塔火控、天候变换与 Chaos 破碎池的 `Milestone3`，600 帧长跑下的稳态核心模拟耗时反而稳定下探到 **`15.41 ms`**——为寒带裂谷的高精渲染链路留出了充足的帧预算。

---

### 系列导航

- **第 1 篇（本篇）**：[架构与万级虫潮内核](/zh/posts/aegisbeacon-01-architecture-and-10k-ecs-swarm)
- **第 2 篇**：[100% Pure C++20 Slate 重塑 *Control* 极简工业 UI](/zh/posts/aegisbeacon-02-pure-cpp20-slate-control-ui)
- **第 3 篇**：[寒带裂谷电影级写实光影、VSM 防护与引擎源码踩坑实录](/zh/posts/aegisbeacon-03-subarctic-gorge-rendering-and-engine-autopsies)
- **第 4 篇**：[告别 FBX：Blender 5.3.0 OpenUSD、Niagara 武器、雕刻虫族与 Git+DVC 现代管线](/zh/posts/aegisbeacon-04-openusd-pipeline-weapons-creatures-and-dvc)
