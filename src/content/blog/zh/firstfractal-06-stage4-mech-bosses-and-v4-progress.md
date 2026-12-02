---
title: 'FirstFractal（6/6）：Stage-4 机械三王、Sim2Real 排错实录与 FractalNetV4 实时训练进展'
description: '步入困难模式 Stage-4 机械三王：原版腐化与猩红配装差异、六起直击 tModLoader 1.4.4.9 字节码的 Sim2Real 排错实录、v2.0.0 FractalNetV3 止步 17/30 门禁的深度复盘，以及全新 Schema v3.0.0 FractalNetV4 的实时训练快照。'
pubDate: 2026-12-01
tags: ['FirstFractal', '强化学习', 'Terraria', 'Sim2Real', 'MoE']
category: '工程研究'
draft: false
featured: true
lang: 'zh'
toc: true
---

> [!NOTE] 系列导览：FirstFractal
> 本文是 **FirstFractal 工程系列第 6 篇（终篇）**。承接 [第 5 篇](/zh/posts/firstfractal-05-phase1-to-stage3-prehardmode-mastery) 肉前六王全通，本文进入困难模式 Stage-4 机械三王，拆解六起纯原版 `tModLoader 1.4.4.9` Sim2Real 排错、复盘 `FractalNetV3` 止步 `17/30` 门禁的根因，并呈现截至 **`2026-12-01T14:36:48Z`** 的全新 `Schema v3.0.0` `FractalNetV4` 实时快照。
>
> English Edition: [Read in English](/posts/firstfractal-06-stage4-mech-bosses-and-v4-progress)

血肉墙倒下的瞬间，《泰拉瑞亚》从平面平台缠斗切换成了限时三维高空弹幕战。Stage-4 要求单一持续 RL 策略同时驾驭**九王**：**双子魔眼（`125+126`）**、**82 体节毁灭者（`134/135/136`）**、**机械骷髅王（`127` + 四臂 `128..131`）**，加上全部六位肉前 Boss（`QB`、`Skeletron`、`WoF`、`EoW`、`BoC`、`EoC`）。

战斗置于困难模式高空竞技场（`arena_template = 4`，标准 `260` 格 / 简陋与原生 `180` 格），受限于原版 **`540 s` 夜间倒计时**——天亮即脱战判负。配装死守机械前原版进度：钛金/精金或寒霜套、机械前翅膀（仙灵/妖精/鸟妖/冰冻/鱼鳍）、泰拉闪耀靴/两栖靴、专家与大师克苏鲁护盾（经典 `0` 冲刺）、神话护身符（`45 s` `pStone`）、蠕虫围巾或混乱之脑，以及经 `QuickBuff()` 喝下的真药水（`Lifeforce` `480 HP`、强效治疗 `150 HP`、强效魔力 `200 MP`）。

武器上，双方共享**代达罗斯风暴弓** + 圣箭、玛瑙爆破枪、发条式突击步枪、暗影焰弓、暗影焰刀、裂天剑（`Sky Fracture`）、流星法杖、水晶蛇与**雨云魔杖（Nimbus Rod）**；腐化世界专属飞镖步枪 + 咒火镖与诅咒焰，猩红世界专属飞镖手枪 + 灵液镖与黄金雨，可挂 **灵液（Ichor）**（`-15` 防御）——这 `-15` 防御差直接写就了 Stage-4 复盘的主线剧情。

## 六起纯原版 `tModLoader 1.4.4.9` Sim2Real 排错实录

不用代理模拟器，就得亲手拆 `tModLoader 1.4.4.9` 的 IL 字节码。打通 Stage-4 的路上，我们逐帧核查实机状态，捞出**六起真坑**：

1. **向导一死，毁灭者第 0 帧凭空蒸发（`AI_037_Destroyer`, `IL_0217` & `IL_00B1`）**：早期偶尔刷出只有一颗头、身子全无的毁灭者。查 IL 破案：身体（`135`）与尾部（`136`）以 `ai[1] <= 0f` 判断父节点失效，且仅 `ai[3] > 0f` 时设 `realLife`。上一局向导阵亡腾空 NPC 0 号槽后，`Start = 0` 会把头部刷进 `whoAmI = 0`，1 号体节拿到 `ai[1] = 0f` 直接命中 `0f <= 0f`，**81 节身体与尾部在第 0 帧全灭**。刷怪统一改传 `NPC.NewNPC(..., Start: 1)` 彻底根治。
2. **终于不再偷扣 `480 HP` 的 `PreUpdateMovement()`（`@IL_8232`）**：角色喝了生命力药水却总以 `400 HP` 开打，神话护身符（`45 s` `pStone`）和 `+60..100` 法师魔力也不见了。原版 `Player.Update()` 会在 `ResetEffects()` 前清零上限、帧中重算药水饰品，并于 `PreUpdateMovement()`（`@IL_8232`）前钳制血蓝；开局回满早了半步就会被原版削平。把状态恢复移入 `ModPlayer.PreUpdateMovement()` 后，`480 HP` 终于稳稳留住。
3. **代达罗斯风暴弓天降提前量**：箭雨自目标上方约 `600 px` 垂直落下，直接套原武器 `shootSpeed` 打高速双子与机械骷髅王总滞后。将 `BallisticInterceptSolver` 标定为 **`10.5f px/tick`** 且取消水平重力弯曲后命中立正。
4. **`Player.statDefense` 结构体截断**：tModLoader `1.4.4` 将防御包成 `DefenseStat` 结构体，不当强转截断了 `(int)p.statDefense / 120f`，让策略看不到自身护甲与铁皮增益。
5. **裂天剑 `17` 蓝耗软锁**：早期补蓝阈值低于 `Sky Fracture` 的 `17` 蓝耗，法师会卡死停火。将 `SurvivalShield` 抬至 `MagicCleanManaThreshold = 0.22f` / `MagicSickManaThreshold = 0.14f` 即破局。
6. **机械骷髅王纯头部追踪**：早期奖励计入四臂（`128..131`）血量，诱使策略埋头拆手直到天亮。改为胜负与进度只看头部（`127`，`42k` 血池）、头部固定排 0 号槽，并加配暗影焰弓（`ProjShadowFlameArrow = 495`，穿透 `3`）。

```mermaid
sequenceDiagram
  participant Engine as tModLoader 1.4.4.9 主循环
  participant Reset as ResetEffects
  participant Buffs as 原版药水与饰品结算
  participant Hook as PreUpdateMovement (IL_8232)
  participant Boss as Boss 刷怪

  Engine->>Reset: 清零 statLifeMax2、statManaMax2、pStone
  Reset->>Buffs: 结算 QuickBuff 生命力、法系魔力与神话护身符
  Buffs->>Hook: 按真实上限钳制血量与魔力
  Hook->>Engine: 无损恢复满额 480 HP 与增益后魔力
  Engine->>Boss: NPC.NewNPC 传 Start 1 确保 whoAmI >= 1（82 节毁灭者完好）
```

## 复盘：`v2.0.0` `FractalNetV3` 为何止步 `17 / 30` 门禁

动刀重构前，我们把 `v2.0.0` `FractalNetV3`（`2.90M` 参数）推到 **`168,007,187`（`168.01M`）步**（`2026-12-01T04:18:39Z`）。底层指标过硬——Gate-0 `2/405（0.49%）` @ `4,291.6 SPS`、`2,077.9 E2E SPS`、ONNX `0.7468 ms`（G4）/ `1.392 ms`（本地，`2.289e-05` 最大误差）、`ONNX_PARITY_27 = 21/27（77.78%）` vs PyTorch `81.48%`——终审仍卡死在 **`17 / 30` 门禁（`all_gates_passed = False`）**：

| 评测维度（`v2.0.0` `FractalNetV3`，`168.01M` 步） | 总胜率 | 经典 | 专家 | 大师 | 猩红 vs. 腐化 |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **双子魔眼（`30`）** | `80.00%` | `93.3%` | `72.7%` | `50.0%` | `92.9%` vs. `68.8%` |
| **毁灭者（`30`）** | `86.67%` | `100.0%` | `72.7%` | `75.0%` | `93.8%` vs. `78.6%` |
| **机械骷髅王（`30`）** | `73.33%` | `100.0%` | `63.6%` | **`0.0%`** | `85.7%` vs. `62.5%` |
| **Stage-4 Holdout-90 合计** | **`72/90（80.00%）`** | — | — | — | **`40/44（90.91%）` vs. `32/46（69.57%）`** |
| **肉前六王保留（`170`）** | `87.65%` | — | — | — | `QB 100%`、`Skel 93.33%`、`WoF 90.00%` 过；**`EoW 73.33%`**、**`BoC 90.00%`**、**`EoC 75.00%`** 掉 |

<figure>
  <img src="/diagrams/zh/06-stage4-gap-and-v4-live.svg" alt="FractalNetV3 阶段四猩红与腐化胜率差，以及 FractalNetV4 实时 MoE-12 负载均衡与 Val126 涌现曲线" class="w-full h-auto" loading="lazy" />
  <figcaption>图 1：导致 v2.0.0 FractalNetV3 止步 17/30 门禁的 21.34 pp 猩红/腐化胜率差（左），以及截至 31.10M 步的 v3.0.0 FractalNetV4 实时 MoE-12 均衡度（8.27%–8.38%）与从零 Val126 涌现里程碑（右）。</figcaption>
</figure>

丢掉的 `13` 道门禁指向两堵硬墙：

1. **`21.34 pp` 灵液输出差**：猩红世界赢下 **`40/44（90.91%）`**，腐化骤跌至 **`32/46（69.57%）`**：

$$
\Delta_{\text{evil}} = \text{WR}_{\text{Crimson}} - \text{WR}_{\text{Corruption}} = 90.91\% - 69.57\% = 21.34\text{ pp}
$$

   少了**灵液（Ichor）** `-15` 减防（每发少 `7–8` 伤害），腐化战线大幅拉长，直接击穿了 `V3` 在大师机械骷髅王（`0.0%`）上的翅膀燃料循环。
2. **稠密主干九王互踩**：九王合训（`All-9 = 85.00%`、`Classic All = 93.85%`、`Rough = 80.00%`）下，单一稠密 `actor_trunk(384→192)` 与 `64` 词表发生特征混叠，把 `EoW` 拖至 `73.33%`、`BoC` 至 `90.00%`、`EoC` 至 `75.00%`。

这份尸检直接催生了 [第 3 篇](/zh/posts/firstfractal-03-fractalnet-backbone-v3-to-v4) 的全新 **`Schema v3.0.0`（`FRC3`）** 与 **`FractalNetV4`**：`96` 零混叠词表、带 `attack_telegraph_norm` 的 `entities[128, 36]`、`boss_context_ids[4]` 工况 FiLM、`GRU(704→512)` 以及稀疏 **Top-2 `MoE-12`** 主干。

## 全新 `Schema v3.0.0` + `FractalNetV4`：实时训练快照

> [!IMPORTANT] 实时运行快照（`2026-12-01T14:36:48Z`）
> 数据取自严格 Colab `G4`（`NVIDIA RTX PRO 6000 Blackwell 96 GB`，`64` 进程 `[32+32]`，`11.5 GiB` 显存）上**正在运行的从零开训任务**（`v3.0.0-stage4-mech-bosses-2026-12-01`，`fresh_v3_scratch`、`bc_weight = 0.0`、`0` 教师、`0` 冻结），属于真实中期遥测而非终审成绩。

第 1 次更新前，`v3.0.0` 即通过纯度与延迟双检：

- **Gate-0 `SANITY_405`（每王 `45` × `9`）**：**`1/405（0.25%）` @ `4,139.5 SPS`**（仅 `EoW` 偶发 `1/45 = 2.22%`，其余八王全 `0/45`，经典/克眼 `0` 冲刺 — PASS）。
- **纯 Actor Opset-18 ONNX（导出 `3,379,321` / 总 `3,869,468` 参数）**：G4 vCPU **`0.5993 ms`**（`p95 = 0.6073 ms`），本地 CPU **`1.058 ms`**（`init_max_abs_diff = 1.43e-06 < 1e-4`，`0` 特权节点）。总参数多了 `+33%`，凭稀疏 Top-2 与活跃实体前缀切片，推理反而比 `V3`（本地 `1.392 ms` / G4 `0.7468 ms`）更快。

截至 **`Update 1,899 / 3,908`**（**`31,096,665 / 64,000,000` 步 = `48.59%`**，`15,112` 局），吞吐稳在 **`3,537.6 RollSPS`**（`7,075.2` TPS）与 **`2,522.4 E2E SPS`**（`roll = 4.63 s`、`ppo = 1.864 s`），端到端快出 `v2.0.0` 逾 `21%`：

| 实时遥测（`Update 1,899`，`31.10M` 步） | 实测读数 | 健康目标 |
| :--- | :--- | :--- |
| **吞吐（`RollSPS` / `E2E SPS`）** | **`3,537.6`** / **`2,522.4`**（`7,075.2` TPS） | 稳定 `[32+32]` 锁步 |
| **损失（`PG` / `VF` / `AuxPriv`）** | `-0.0036` / `0.0035` / `0.00969`（`0.0044–0.0135`） | 有限、低方差 |
| **策略熵与瞄准标准差** | `EntD = 2.9027`，`EntA = 0.7723`，`AimStd ≈ 0.274` | `Frz = 0.2%` |
| **4 组 K3 KL（`mob / trig / ptr / cont`）** | `0.00334` / `0.00244` / `0.00149` / `0.01073` | 离散 `< 0.015` / 连续 `< 0.10` |
| **MoE-12 均衡与专家占比** | `balance_loss = 0.12441`，全员 **`8.27%–8.38%`** | 均匀 `8.33%`（零坍缩） |
| **81 桶 PLR 配比** | `S4 62.0%`（双子 `19.3` / 毁灭 `22.4` / 机骷 `20.4`），肉前 `38.0%` | 经典 `49.3` / 专家 `28.7` / 大师 `22.0%` |

同策略 RL 配稀疏 MoE 最怕专家坍缩，但在 `31.10M` 步时 `TacticalMoEActorTrunkV4` 路由熵贴着理论上限 $\ln(12) \approx 2.484907$，全部 `12` 位专家负载落在 **`8.27%–8.38%`**：

$$
H_{\text{marg}} = 2.4849, \qquad H_{\text{step}} = 2.4845, \qquad H_{\max} = \ln(12) \approx 2.4849
$$

### 从零初始化的早期 `Val126` 涌现（`0M → 30.29M`）

无预热从随机权重九王齐训，`VAL_SPECS_126` 探针清晰记录了分层觉醒：肉前先破冰——`12.28M`（`9.7%`）→ `15.55M`（`20.8%`，蜂王 `75%`、克脑 `50%`）→ 阶段高点 **`23.74M`（`25.0%`**，蜂王 `66.7%`、克脑 `58.3%`、骷髅王 `16.7%`、克眼 `8.3%`），`30.29M` 保持 `19.4%`（克脑 `66.7%`、克眼 `25.0%`、蜂王 `16.7%`、血肉墙 `8.3%`）。

机械三王紧随其后：双子 `19.65M` 首杀（`5.6%`）→ `25.38M` 升至 `16.7%`；到 **`29.48M` 步（`Stage-4 = 7.4%`）**，**机械三王已全部斩获从零首杀**（双子 `11.1%`、毁灭者 `5.6%`、机械骷髅王 `5.6%`）。目前综合平滑分最高在 `best_saved_step = 20,467,172`（`-1.7965`：`All-9 = 14.29%`、`PreHM-6 = 23.61%`、`Stage-4 = 1.85%`），最新原子 Drive 零丢断点落盘于 `step = 30,294,043`（`Update 1,850`，`2026-12-01T14:26:47Z`，`vm_gen = 1`，`prev_backup = True`）。

## 下一站：向月亮领主合拢

眼前目标是跑完 `64M` 步 `v3.0.0` 从零基座，再以持续 PLR 精调拿下大师机械骷髅王、填平 `21.34 pp` 腐化缺口并零衰退守住肉前，冲击 Stage-4 `30/30` 门禁全绿。

现在付清 clean-sheet 协议升级的账，后半程就再也不必动摇底层契约——`Schema v3.0.0`（`FRC3`）已为**世纪之花、石巨人、光之女皇、拜月教邪教徒与月亮领主**预留 `44..64` 实体词表与 `privileged_state[84..95]`。等 `NodeSlayer` 爬完 Boss 阶梯，与 `NodeDelver`、`NodeArchitect` 汇入 `FractalRoot`，一个零外挂、纯原版、从出生点一路通关月亮领主的自主《泰拉瑞亚》智能体便将真正成型。

## 系列导航

- **上一篇**：[第 5 篇：从克苏鲁之眼到肉前六王全通——Stage 1 至 Stage 3 实证演进](/zh/posts/firstfractal-05-phase1-to-stage3-prehardmode-mastery)
- **下一篇**：*系列终篇*

1. [FirstFractal（1/6）：设计哲学、纯原版 Sim2Real 与分形系统架构](/zh/posts/firstfractal-01-design-philosophy-and-architecture)
2. [FirstFractal（2/6）：深入 FractalBridge 与 FractalReflex——64 进程无头 Sim2Real 集群](/zh/posts/firstfractal-02-bridge-reflex-and-vanilla-sim2real)
3. [FirstFractal（3/6）：从 FractalNetV3 到 FractalNetV4——稀疏 MoE 与战斗因果自回归头](/zh/posts/firstfractal-03-fractalnet-backbone-v3-to-v4)
4. [FirstFractal（4/6）：底层训练管线——Group-PPO、Symlog GAE 与持续 PLR](/zh/posts/firstfractal-04-rl-training-pipeline-and-stability)
5. [FirstFractal（5/6）：从克苏鲁之眼到肉前六王全通——Stage 1 至 Stage 3 实证演进](/zh/posts/firstfractal-05-phase1-to-stage3-prehardmode-mastery)
6. **FirstFractal（6/6）：Stage-4 机械三王、Sim2Real 排错实录与 FractalNetV4 实时训练进展** *（当前篇）*
