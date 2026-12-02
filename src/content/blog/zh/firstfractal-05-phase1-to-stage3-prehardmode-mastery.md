---
title: 'FirstFractal（5/6）：从克苏鲁之眼到肉前六王全通——Stage 1 至 Stage 3 实证演进'
description: '记录 FirstFractal 从 Stage 1 克苏鲁之眼（442k 步）、Stage 2 邪恶 Boss 到 Stage 3 肉前六王全通（185.28M 步）的基准演进：26/26 发布门禁全通、Stage-3 Holdout 97.78%、同盆地 SWA 与亚毫秒级本地 ONNX 实测。'
pubDate: 2026-11-30
tags: ['FirstFractal', '强化学习', 'Terraria', '基准测试', 'SWA']
category: '工程研究'
draft: false
featured: false
lang: 'zh'
toc: true
---

> [!NOTE] 系列导览：FirstFractal
> 本文是 **FirstFractal 工程系列第 5 篇（共 6 篇）**。在 [第 4 篇](/zh/posts/firstfractal-04-rl-training-pipeline-and-stability) 拆解完底层纯 RL 训练管线后，本文呈现 Stage 1 至 Stage 3 的完整基准实证——看策略如何从 `442k` 步首胜走到肉前六王 `26/26` 门禁全通。
>
> English Edition: [Read in English](/posts/firstfractal-05-phase1-to-stage3-prehardmode-mastery)

做久了 RL 就不再轻信好看的训练曲线：奖励可以一路丝滑上涨，一丢进未见原版种子转头白给。所以我们从第一天立下三条死规矩：开训前先过 **Gate-0 纯度检验**（随机策略配满 `FractalReflex` 在每个 Boss 上胜率必须 `< 5%`）；全程直连真实 `tModLoaderServer 1.4.4.9`（`mock_sim_used = False`，零模仿数据）；终审锁在零重叠 Holdout 种子上一次性盲考。

走通整个肉山前历经三次跃迁——从 `10` 进程单挑大眼球，扩展到 `64` 无头服务端集群、`185.28M` 步纯 RL 通杀六王。

<figure>
  <img src="/diagrams/zh/05-prehardmode-mastery-results.svg" alt="FirstFractal Phase 1 至 Stage 3 肉前里程碑演进与 Holdout-170 分 Boss 胜率" class="w-full h-auto" loading="lazy" />
  <figcaption>图 1：从 Stage 1 克苏鲁之眼（442k 步）到 Stage 3 肉前六王全通（185.28M 步）的演进路径（左），以及冠军权重 AB_50_50 在未见 Holdout-170 上的分 Boss 胜率与门禁标线（右）。</figcaption>
</figure>

## Stage 1 → Stage 2：验证纯原版 RL 真打得过

### Stage 1：克苏鲁之眼（`442,370` 步）

首个里程碑（`2026-11-18`）只检验一件事：不喂示范、不写代理物理，端到端网络能否在未见原版种子上击败一只 Boss？我们在单卡 Colab L4 上拉起 `10` 个无头 `tModLoaderServer`，驱动 `FractalNetV2` 训练 **`442,370` 步**即收敛。

在未见 **Holdout-50** 上，Stage 1 拿下 **`45/50（90.0%）`**（腐化 `92.0%`、猩红 `88.0%`，平均战时 `77.76 s`，剩余血量 `74.39%`，全扫钩爪 `63` 次），Gate-0 随机基线 **`0/24（0.0%）`**。它证明纯原版闭环跑得通，但也暴露出 `FractalNetV2` 扁平观测撑不住多节蠕虫与跨难度机动。

### Stage 2：世界邪恶双王与克眼保留（`22.03M` 步）

Stage 2（`2026-11-24`）果断推倒升级到 **`Schema v2.0.0`（`FRC2`）** 与 **`FractalNetV3`（`2,904,948` 参数）**，加入实体成对几何注意力偏置（`worm_adj`、`same_chain`、`ray_collinear`、`local_cluster`）和三向冲刺头 `dash_dir`（经典与 Stage-1 克眼硬掩码锁 `0`）。在 Colab `G4` 以 **`495.7 SPS`** 跑 **`22.03M` 步**，同时打**世界吞噬怪（EoW）**、**克苏鲁之脑（BoC）**并保留**克苏鲁之眼（EoC）**。

最终过 **`11/14` 项门禁**：**Evil-60** 赢 **`54/60（90.0%）`**（`BoC` 全胜 `100.0%` 含大师 `100.0%`；`EoW` `80.0%` [专家 `72.73%`、大师 `50.0%`]；经典 `97.5%`、原生 `80.0%`、大师 `75.0%`，经典 `0` 冲刺，专家/大师共 `1,966` 次克苏鲁护盾冲刺）；**`EoC` 保留-20** 稳住 **`19/20（95.0%）`**（`0` 冲刺）；`ONNX12` 对齐 `91.7%`。缺的 3 道门禁指明了真正短板：`495.7 SPS` 喂不饱大师蠕虫，上六王必须先重构高吞吐集群。

| 里程碑阶段 | 骨干与协议 | 集群与步数 | 吞吐 | 核心盲测胜率 | 发布门禁 |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Stage 1（克眼）** | `FractalNetV2`（`v1`） | `10` 进程（L4），`442,370` | — | `45/50（90.0%）` EoC | Gate-0 `0/24` |
| **Stage 2（邪恶 + 克眼）** | `FractalNetV3`（`FRC2`） | Colab `G4`，`22.03M` | `495.7 SPS` | `54/60（90.0%）` 邪恶，`19/20（95.0%）` 克眼 | `11/14` PASS |
| **Stage 3（肉前六王）** | `FractalNetV3`（`FRC2`） | `64` `[32+32]`（G4），`185.28M` | `2,012.8 E2E SPS` | `88/90（97.78%）` S3，`160/170（94.12%）` 六王 | **`26/26` PASS** |

## Stage 3：肉前六王全通（`185.28M` 步）

Stage 3（`2026-11-28`）补齐肉前全部六王，新增**蜂王（`222`）**、**骷髅王（`35`）**与**血肉墙（`113`）**，同时 `EoW`、`BoC`、`EoC` 全难度保驾。三位新对手打法各异：地下窄蜂巢里躲横向突进、夜间地牢口避双臂与旋头、地狱长桥上迎着激光与饿鬼潮边退边打。

上线严格 Colab `G4`（`NVIDIA RTX PRO 6000 Blackwell`）的 **`64` 进程 `[32+32]` 双缓冲集群** 后，吞吐翻了四倍多到 **`2,012.8 E2E SPS`**（`4,025.6` 引擎 TPS），累计跑完 **`185,283,139`（`185.28M`）** 纯 RL 步数（`bc_weight == 0.0`、`0` 教师调用）。全部 `68/68` 项肉前装备药水常量经反射核验 `tModLoader.dll`（`mismatches = 0`），增益严格调用原版 `Player.QuickBuff()`。

冠军权重 **`AB_50_50`** 走进未见 **Holdout-170**（`90` S3 + `60` 邪恶 + `20` 克眼），一次性打通 **全部 `26 / 26` 项发布门禁（`all_gates_passed = True`）**：

| Boss / 套件 | 总胜率 | 经典 | 专家 | 大师 | 门禁 |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **蜂王（`30`）** | **`30/30（100.00%）`** | `100.0%`（`15/15`） | `100.0%`（`11/11`） | `100.0%`（`4/4`） | 4/4 PASS |
| **骷髅王（`30`）** | **`29/30（96.67%）`** | `100.0%`（`15/15`） | `100.0%`（`11/11`） | `75.0%`（`3/4`） | 4/4 PASS |
| **血肉墙（`30`）** | **`29/30（96.67%）`** | `100.0%`（`15/15`） | `100.0%`（`11/11`） | `75.0%`（`3/4`） | 4/4 PASS |
| **Stage-3 合计（`90`）** | **`88/90（97.78%）`** | **`100.0%`（`45/45`）** | **`100.0%`（`33/33`）** | **`83.33%`（`10/12`）** | PASS（`>=88%`） |
| **世界吞噬怪（`30`）** | **`25/30（83.33%）`** | `100.0%`（`15/15`） | `63.64%`（`7/11`） | `75.0%`（`3/4`） | PASS（`>=80%`） |
| **克苏鲁之脑（`30`）** | **`29/30（96.67%）`** | `100.0%`（`15/15`） | `90.91%`（`10/11`） | `100.0%`（`4/4`） | PASS（`>=93%`） |
| **克苏鲁之眼（`20`）** | **`18/20（90.00%）`** | `90.0%`（`9/10`） | `85.71%`（`6/7`） | `100.0%`（`3/3`） | PASS（`>=90%`） |
| **肉前六王总计（`170`）** | **`160/170（94.12%）`** | **`98.82%`（`84/85`）** | **`90.32%`（`56/62`）** | **`86.96%`（`20/23`）** | **`26/26` PASS** |

未平整的**原生自然地形**拿下 **`14/15（93.33%）`**，经典与克眼全场保持 **`0 / 0` 违规冲刺**。

细看这份成绩单比单纯看 `94.12%` 有意思得多。三位新入局的 Stage-3 Boss 在经典与专家难度竟然一场未丢——`45/45` 和 `33/33` 全胜，蜂王甚至连大师难度一起横扫了 `30/30`。翻看回放时能清楚看到它在狭小蜂巢里卡着冲锋起手二段跳、在地狱长桥上稳健拉扯血肉墙，说明实体 Transformer 配上弹道指针锁定确实学到了真正的空间博弈。另一边，**专家世界吞噬怪（`63.64%`，`7/11`）** 依然是整个肉前最硬的一块骨头：蠕虫在崎岖腐化裂隙里一截截裂开、漫天齐射魔唾液，冲刺只要偏了半拍就会直直扎进重叠体节；即便如此，总 `EoW` 还是提到了 `83.33%`（经典 `100.0%`、大师 `75.0%`），稳稳越过 `>= 80%` 保留红线。

## 同盆地 SWA（`AB_50_50`）：按住多王之间的跷跷板

多 Boss PPO 跑到后期，几乎总会碰上讨厌的跷跷板：`160M` 步刚拿下一个顽固的大师骷髅王种子，转头一看专家世界吞噬怪掉了一局；再训一千万步，天平又倒回另一边。单选任意快照都得吞下妥协。随机权重平均（SWA）正好能熨平这种抖动，但前提是源权重必须落在**同一个优化盆地**——跨盆地硬融会直接把循环 GRU 的隐空间搅成浆糊，同盆地紧致相对 $L_2$ 半径内做 FP32 平均则会抵消陡峭过拟合方向，让短板 Boss 的下限一起往上抬。

冠军 **`AB_50_50`**（`11,635,648 B` `.safetensors`，内嵌 `swa_sources`）按 `rel_L2 <= 0.018` 融合了 Phase-12 两峰值（合占 `50%`）与 Phase-13 峰值（占 `50%`）：

$$
\theta_{\text{AB\_50\_50}} = 0.25\,\theta_{\text{p12\_160}} + 0.25\,\theta_{\text{p12\_166}} + 0.50\,\theta_{\text{p13\_173}}, \qquad
\max_{i,j} \frac{\|\theta_i - \theta_j\|_2}{\|\theta_j\|_2} \le 0.018
$$

所有遴选严锁在独立验证集里，Holdout-170 直到终审前从未开启。

```mermaid
flowchart LR
  G0["Gate-0 纯度: 0/270 (0.00%)"] --> Val["零重叠验证 + 同盆地 SWA"]
  Val --> Champ["冠军 AB_50_50 (零偷看)"]
  Champ --> Holdout["单次盲测 Holdout-170: 160/170 (26/26)"]
  Champ --> ONNX["Opset-18 ONNX 导出 (本地 0.9056 ms)"]
  ONNX --> Local["本地 Windows 实机: ONNX 15/18 vs PT 14/18"]
```

## Gate-0 纯度、亚毫秒 ONNX 与本地实机验收

> [!IMPORTANT] Gate-0 铁证：每一胜都由 RL 打下
> 以 **`4,020.1 SPS`** 跑完 Stage-3 `270` 种子 Gate-0 扫测（每王 `45` × `6`），随机策略叠满 `FractalReflex` 胜率 **`0 / 270（0.00%）`**——六王全零胜。Holdout-170 的 `160` 场胜利全部归功于 `FractalNetV3`。

我们将 `AB_50_50` 导出为剥离所有特权输入与 Critic 的 **纯 Actor Opset-18 ONNX 图**（`0` 特权节点，与 PyTorch 最大绝对误差 **`5.722e-06`**）：

| 验收项目 | 实测结果 | 门禁 / 规范 |
| :--- | :--- | :--- |
| **Gate-0 纯度（`SANITY_270`）** | **`0/270（0.00%）`** @ **`4,020.1 SPS`** | 全王 `< 5%` |
| **持续端到端 RL 吞吐** | **`2,012.8 E2E SPS`**（`4,025.6` TPS） | `>= 400 E2E SPS` |
| **Colab G4 CPU ONNX 延迟** | **`0.7508 ms`** 中位数 | `< 1.5 ms` |
| **本地 Windows CPU ONNX 延迟** | **`0.9056 ms`** 中位数（`p95 = 1.0847 ms`） | `< 1.5 ms` |
| **ONNX 数值对齐** | **`5.722e-06`** 最大绝对误差（`0` 特权泄漏） | `< 1e-4` |
| **Colab 实机 `ONNX_PARITY_18`** | `ONNX 15/18（83.33%）` vs `PT 17/18（94.44%）` | `|diff| <= 0.15` |
| **本地 Windows 18 种子实机抽测** | **`ONNX 15/18（83.33%）` vs `PT 14/18（77.78%）`** | `|diff| = 0.0556` |
| **全仓库自动化测试** | **`23/23`** `.NET 11` xUnit，**`147/147`** `pytest` | `100%` 通过 |

静默本地 Windows CPU 单帧 **`0.9056 ms`**，在 `33.3 ms` 的 `30 Hz` 帧预算里留出 `32 ms` 以上余量；本地鲜活 `tModLoaderServer 1.4.4.9` `18` 种子实测中，ONNX 导出体还以 `15/18（83.33%）` 略胜 PyTorch 的 `14/18（77.78%）`。

击杀血肉墙的喜悦只持续了一秒——困难模式转眼就把肉前顺风的假设打碎。[第 6 篇](/zh/posts/firstfractal-06-stage4-mech-bosses-and-v4-progress) 直面 Stage-4 机械三王，拆解六起深入 `tModLoader 1.4.4.9` 字节码的 Sim2Real 排错实录、复盘 `FractalNetV3` 止步 `17/30` 门禁的根因，并打开全新 `Schema v3.0.0` `FractalNetV4` 的实时训练快照。

## 系列导航

- **上一篇**：[第 4 篇：底层训练管线——Group-PPO、Symlog GAE 与持续 PLR](/zh/posts/firstfractal-04-rl-training-pipeline-and-stability)
- **下一篇**：[第 6 篇：Stage-4 机械三王、Sim2Real 排错实录与 FractalNetV4 实时训练进展](/zh/posts/firstfractal-06-stage4-mech-bosses-and-v4-progress)

1. [FirstFractal（1/6）：设计哲学、纯原版 Sim2Real 与分形系统架构](/zh/posts/firstfractal-01-design-philosophy-and-architecture)
2. [FirstFractal（2/6）：深入 FractalBridge 与 FractalReflex——64 进程无头 Sim2Real 集群](/zh/posts/firstfractal-02-bridge-reflex-and-vanilla-sim2real)
3. [FirstFractal（3/6）：从 FractalNetV3 到 FractalNetV4——稀疏 MoE 与战斗因果自回归头](/zh/posts/firstfractal-03-fractalnet-backbone-v3-to-v4)
4. [FirstFractal（4/6）：底层训练管线——Group-PPO、Symlog GAE 与持续 PLR](/zh/posts/firstfractal-04-rl-training-pipeline-and-stability)
5. **FirstFractal（5/6）：从克苏鲁之眼到肉前六王全通——Stage 1 至 Stage 3 实证演进** *（当前篇）*
6. [FirstFractal（6/6）：Stage-4 机械三王、Sim2Real 排错实录与 FractalNetV4 实时训练进展](/zh/posts/firstfractal-06-stage4-mech-bosses-and-v4-progress)
