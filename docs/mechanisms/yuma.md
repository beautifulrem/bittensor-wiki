<script setup lang="ts">
import YumaLab from "../.vitepress/theme/YumaLab.vue"
</script>

# Yuma 共识

> **状态**：现行，v602 的 Yuma 分支有第 2、3 两版。第 1 版是历史名称。
> **核对**：v602 生产结算代码，主网区块 9,805,628（2026-12-26）
> **相关**：[单轮 tempo 的记账与结算](../start/one-tempo.md)、[子网内部拆分](emission-split.md)、[Null 共识](null.md)、[出块与终局](chain-consensus.md)

**Yuma 共识**是 Bittensor 默认的子网链上结算算法：每个 `tempo` 周期末，运行时把验证者权重矩阵与有效质押向量输入共识，算出**矿工激励占比**（`Incentive`）和**验证者分红占比**（`Dividends`）两张分配表。矿工激励按半数质押加权中位数（`κ = 0.5`）逐列截断超额高分后加权求和，验证者分红则依据各验证者对获奖矿工的历史支持记录（`bonds`）结算。例如在 [三验证者无历史首轮算例](yuma-2.md#第三步按矿工激励汇总验证者分红) 中，三席验证者分别给矿工 A 报 20%、20% 与 90% 权重（惩罚系数 `β = 1`），占两成质押的单席 90% 报价被半数线截断至 20%，矿工 A 最终分到 23.26% 矿工奖励，报出超额高分的那席验证者仅分得 6.98% 验证者分红；至于链下显卡是否真实履约，仍完全依赖验证者在链下独立探测。

## 版本分支与主网分布

| 章节 | 核心机制对象 | 关键区别 |
|---|---|---|
| [Yuma 1 与早期共识](../history/yuma-1.md) | 早期非零支持度与迭代削平方案 | 区分支持广度与给分高度，厘清论文与早期提交的边界 |
| [Yuma 2](yuma-2.md) | 质押加权历史债券（bonds）与列归一化 | 先乘质押再记份额；矿工整列停投时按列归一仍保留旧比例 |
| [Yuma 3](yuma-3.md) | 未乘质押的逐对评分平滑矩阵 | 先平滑评分，求分红时才乘当轮有效质押，质押迁移当轮生效 |
| [Liquid Alpha](liquid-alpha.md) | 动态债券更新速率 `a` | 旧版按矿工列四分位数调速，新版按（验证者，矿工）逐对调速 |

判断子网采用的结算分支，先读 `epoch_consensus`。选择 Null 时另走一套规则。选择 Yuma 时，`yuma3_enabled` 关闭就是第 2 版，开启就是第 3 版。接口返回的 `yuma_version` 由这个开关推导，无法单独设置。新注册的子网默认开启第 3 版，旧子网可以保持第 2 版。[^version]

本次主网快照有 84 个子网配置为第 2 版，49 个配置为第 3 版，另有 11 个使用 Null。这里包含已注册但未启动的子网。见[逐项读数和复算方法](parameters.md#子网实际采用的共识)。

### 同组权重表在四类模型下的结算对比

沿用[三验证者单轮截断算例](#三验证者单轮截断算例)中丙给 A 90%、给 B 10% 的评分，对比四套历史与现行模型的结算结果（前两行分别检验早期论文与历史提交，不能合并成一套已部署的 Yuma 1）：[^compare]

| 核算情景 | 所用规则口径 | 结算结果 |
|---|---|---|
| 三席验证者均给 A 正分时的无削平加权 | [早期论文的支持度](../history/yuma-1.md#三种-trust-指标的度量口径对照) | A、B 支持度相同，A 得 34% |
| 同一组评分改走质押中位数单次削平 | [2023 年 3 月的历史代码](../history/yuma-1.md#从这一轮算到旧版的总发放) | A 得 23.26%，丙占验证者分红的 6.98% |
| 稳态历史下丙质押升至 50% 的首个结算轮（第 2 版） | [Yuma 2 的两列份额](yuma-2.md#丙质押升至-50-当轮的分红核算) | A 得 55%，丙占分红的 16.13% |
| 稳态历史下丙质押升至 50% 的首个结算轮（第 3 版） | [Yuma 3 的两列评分](yuma-3.md#丙质押升至-50-当轮的分红核算) | A 仍得 55%，丙占分红的 39.76% |

最后两行用固定 10% 更新率和完全削平的历史输入。若实际发生了版本切换，起点应当用[上一版留下的整数](yuma-3.md#由-yuma-2-切换至-yuma-3-首轮的旧存储读取差异)，不能假设两条历史都已经稳定。

[^compare]: 官方：[三代设计回顾](https://guides.learnbittensor.org/learn/yc3-blog)、[v3.1.0 发布记录](https://github.com/RaoFoundation/subtensor/releases/tag/v3.1.0)。各行数值由链接中的具体模型推算。

## 步骤

子网先用[拆分向量](emission-split.md)决定矿工与验证者两笔预算，再由共识算法分别确定每笔预算内各席位的分配比例；若有[多套机制](multi-mechanism.md)，每套机制各自使用独立权重表结算。

1. 把每名验证者的有效质押权重除以全网有效总量，得到占比 `S`（投票席位数与投票席位合计持有的质押占比相互独立）。
2. 按“一行一名验证者、一列一名矿工”整理评分表，剔除不合格目标后，将所有行和为正的行归一化为 1（全为显式零的非空行不做除法；给 A、B 写 2、8 与写 20、80 等价）。
3. 针对每名矿工所在列，从高分往低分累加支持该分数的有效质押占比；首次触及门槛 `κ` 的分值即为该矿工本轮的共识上限 `C`（未给该矿工打分的有效验证者在该列计 0）。
4. 将每格分数削平为原分数与该列上限 `C` 中的较小值；削去的部分直接丢弃，不重新分给同行其他矿工，每行削平后的剩余总和记为 `validator_trust`。
5. 逐列将削平后的分数乘各自验证者的 `S` 求和，再除以全部列的总和，得到矿工激励占比 `incentive`。
6. 按超额惩罚插值后的权重更新（验证者，矿工）历史记录（`bonds`），再结合本轮矿工激励表算出验证者分红占比 `dividends`（[第 2 版与第 3 版的分歧](yuma-3.md#同一笔质押移动)集中在这一步）。[^epoch]

各步除法只在行和、列和或全体得分之和大于零时执行，空列不产生贡献。若整轮矿工份额全为零，矿工实付为零，未用的本地矿工预算并入本地验证者预算；若验证者分红也全为零，写回的 `Dividends` 保持零，实际发放权重依次回退到活跃有效质押、再回退到过最低门槛但未按活跃与许可屏蔽的质押，仍无人可分则回收。[^zero]

<figure class="illustration">
  <strong>Yuma 共识五阶段结算流水线</strong>
  <span class="plate"><img src="/images/yuma-pipeline.webp" alt="从左至右分五阶段推进：1. 五道前置过滤（质押门槛、验证者许可、活跃窗口、剔除自评与晚注册目标、待揭示提交块校验）；2. 权重矩阵按行归一化 W 与有效质押占比向量 S；3. 按列半数质押（κ = 0.5）定出共识上限 C 并生成削平矩阵 W̄；4. 按 Sᵀ·W̄ 归一化即时结算矿工激励 Incentive，同时以 EMA 更新历史债券 Bonds（区分 Yuma 2 列归一份额与 Yuma 3 平滑评分）；5. 结合历史债券与当轮激励输出验证者分红占比 Dividends。" width="1536" height="864" loading="lazy" decoding="async" /></span>
  <figcaption>五道前置过滤剔除无效行列后，矿工激励由半数质押削平矩阵 <code>W̄</code> 与当轮质押占比 <code>S</code> 即时确定；验证者分红则经历史债券 <code>Bonds</code> 平滑后结算（第 3 版在求分红时才乘入当轮有效质押 <code>S</code>）。</figcaption>
</figure>

## 三验证者单轮截断算例

假设子网只有一套机制、三位有效验证者和两名普通矿工 A、B。三位验证者的有效质押全部来自本地 alpha，没有子热钥借权重；分红数量按扣验证者抽成、向质押者分摊之前的毛额计算（生产入口同时传入矿工、本地验证者、根网三笔预算，若某席质押来自根网，本地预算只按其余本地质押者分摊）。本例按连续实数演算，省略定点与存储取整；50%、30%、20% 为归一化后的质押占比，原始质押额均满足许可门槛。[^budget]

| 验证者 | 有效质押占比 | 给 A | 给 B | 削平后 A | 削平后 B | 该行剩余 |
|---|---:|---:|---:|---:|---:|---:|
| 甲 | 50% | 0.2 | 0.8 | 0.2 | 0.8 | 1 |
| 乙 | 30% | 0.2 | 0.8 | 0.2 | 0.8 | 1 |
| 丙 | 20% | 0.9 | 0.1 | 0.2 | 0.1 | 0.3 |

A 的 0.9 只有丙支持，降到 0.2 才得到足够质押支持。B 的 0.8 由甲、乙共同支持，已经过线。只有丙给 A 的那一格被削平。

<figure class="diagram">
  <strong>验证者丙给矿工 A 的 0.9 分被截到 0.2</strong>
  <b>提交时</b>
  <div class="slabs">
    <span class="said" style="flex-grow: 9"><i>给 A 0.9</i></span>
    <span class="rest" style="flex-grow: 1"><i>B</i></span>
  </div>
  <b>削平后</b>
  <div class="slabs">
    <span class="paid" style="flex-grow: 2"><i>A 0.2</i></span>
    <span class="cut" style="flex-grow: 7"><i><span>削去 0.7</span></i></span>
    <span class="rest" style="flex-grow: 1"><i>B</i></span>
  </div>
  <figcaption>每行总宽均为 1，右侧投给 B 的 0.1 维持原值；斜纹超出段直接从计算中剔除，既不转投给 B，也不将余下的 0.3 重新放大为 1。</figcaption>
</figure>

```text
A 的加权和 = 0.5 × 0.2 + 0.3 × 0.2 + 0.2 × 0.2 = 0.20
B 的加权和 = 0.5 × 0.8 + 0.3 × 0.8 + 0.2 × 0.1 = 0.66
A 的份额   = 0.20 ÷ (0.20 + 0.66) = 10/43 ≈ 23.26%
B 的份额   = 0.66 ÷ (0.20 + 0.66) = 33/43 ≈ 76.74%
```

若矿工预算是 43 枚 alpha，A 分到约 10 枚，B 分到约 33 枚。丙这一行只剩 0.3，不能据此说丙拿 30% 的分红，分红占比还取决于其余验证者的历史债券记录。

### 半数质押临界点的上限变化

把甲的 30 个百分点移给丙，三席验证者的评分全部不变。主网快照中 `κ = 32,767 / 65,535 ≈ 0.499992`。从高分往下加，恰好一半就够。两个矿工分别定上限，**上限加起来可以大于 1**。[^median]

| 甲 / 乙 / 丙 | A、B 的上限 | 削平后的加权和 | A 占矿工预算 |
|---|---|---|---:|
| 50 / 30 / 20 | 0.2、0.8 | 0.20、0.66 | 23.26% |
| 20 / 30 / 50 | 0.9、0.8 | 0.55、0.45 | 55.00% |
| 19 / 30 / 51 | 0.9、0.1 | 0.557、0.10 | 84.78% |

中间一行，丙单席质押已达半数，足以保留给 A 的 0.9 高分，甲、乙合计也足以保留给 B 的 0.8 高分；最后一行，给 B 打 0.8 的甲、乙质押之和降至 49%，B 的共识上限随之由 0.8 跌至 0.1，A 的加权和虽仅微升 0.007，激励占比却扩大近 30 个百分点。

<details>
<summary>算例：次席验证者改票将矿工 A 共识上限由 0.2 推升至 0.5</summary>

沿用 `50% / 30% / 20%` 质押分布，若验证者乙将给 A、B 的权重从 `(0.2, 0.8)` 改为 `(0.5, 0.5)`，甲与丙保持不变：自高分向低分累加质押时（主网 `κ = 32,767 / 65,535 ≈ 0.499992`），矿工 A 在丙的 `0.9`（占 `20%`）之上叠加乙的 `0.5`（占 `30%`）即达 `50%`，上限升至 `0.5`，截断后加权和为 `0.5 × 0.2 + 0.3 × 0.5 + 0.2 × 0.5 = 0.35`；矿工 B 仅凭甲一席（占 `50%`）维持 `0.8` 上限，加权和为 `0.5 × 0.8 + 0.3 × 0.5 + 0.2 × 0.1 = 0.57`。两列总和为 `0.92`，矿工 A 分到 `0.35 ÷ 0.92 = 35/92 ≈ 38.04%`。

</details>

### 半数质押截断试算

每名矿工对应一排验证者柱，按分数从高到低排开（柱宽为质押占比，柱高为所给分数），`50%` 累计质押分界处的柱高即为该矿工本轮的共识上限 `C`。

<YumaLab />

### 历史债券的多轮分红收敛

矿工奖励在质押变动的当轮立即重算，验证者分红则受历史债券平滑制约。同一笔质押迁移（甲拨出 30 个百分点给丙，此前按 `50 / 30 / 20` 达成稳态历史），在 Yuma 2（平滑[旧份额](yuma-2.md#第二步历史债券的指数移动平均)）与 Yuma 3（平滑[旧评分](yuma-3.md#逐对评分平滑值-b-的存储与归一化)）下的多轮分红收敛速度明显不同：丙占 50% 质押时，从第 1 轮推进至第 10 轮，A 始终拿走 55% 矿工奖励，丙的分红则在两版中分别从 `16.13%` 与 `39.76%` 收敛至 `36.88%` 与 `53.81%`（每轮以同一张新票刷新，旧值权重逐轮乘 `0.9`；第 3 版先混合评分再除以各列新总和，不能直接对分红百分比求算术平均，逐轮试算见 [Yuma 3 的分红](yuma-3.md#丙质押升至-50-当轮的分红核算)）。

若清空历史并保持丙占 20% 质押，仅将超额惩罚系数 `β` 从 `100%` 调为 `0`（关闭 [Liquid Alpha](liquid-alpha.md) 动态调速）：A 的当轮奖励仍为 `23.26%`；丙因保留了对 A 的未削平高分记录，在两版中的分红分别升至 `14.64%` 与 `11.49%`。反之在无历史首轮且 `β = 100%` 时，共同更新率 `0.1` 在按列归一化时上下约掉；带入相同稳态历史后，各轮分红比例则保持不变。

## 权重矩阵的五道前置过滤

| 环节 | v602 的处理 | 对读数的影响 |
|---|---|---|
| 质押 | 先算子网 alpha 和折算后的根网 TAO，计入子热钥借权重。普通 UID 低于最低门槛则归零 | 不能直接拿钱包里的 TAO 当作 `S` |
| 许可 | 本轮投票用已有许可，下一轮按过滤后非零质押取前 K 名。子网主 UID 有门槛、许可和自评的例外 | 刚排进前 K，不等于刚结束的一轮已经计票 |
| 活跃度 | 超过 `max(1, floor(tempo × activity_cutoff_factor / 1000))` 块没更新，本轮有效质押为零 | 默认参数下等于 5,000 块仍算活跃，再过 1 块才排除 |
| 目标 UID | 一般去掉自评。权重更新时间不晚于目标注册块的项也去掉 | 新矿工接手旧席位，不继承原席位持有人留下的权重 |
| 提交揭示 | 有尚未过期的提交时，若最早提交块早于目标注册块，还会屏蔽这一项 | 看到一行权重，不能断定每格都能进本轮计算 |

本轮没有有效质押和失去下一轮许可也要区分。旧许可决定能否保留评分行，活跃度只把本轮 `S` 置零而不直接清空有许可者的旧权重：若旧票仍通过目标注册块检查，该行 `validator_trust` 可为正，在 Yuma 2 中旧份额仍可参与分红，在 Yuma 3 中正常分红得分因乘 `S = 0` 而归零。失去下一轮许可的清行发生在本轮分红计算之后。[^mask]

### 目标注册块过滤对同行其他矿工归一化权重的影响

设某验证者持有旧许可、最后写入高度为 100、活跃窗口为 20 块，原始权重行给非自评目标 A（块 80 注册）、B（块 95 注册）、C（块 100 易手注册）依次打 2、3、5，且开启提交揭示、结算时最早未过期提交落在块 94。v602 依次执行三步过滤与行归一：[^mask]

| 检查 | A | B | C |
|---|---|---|---|
| 最后更新必须晚于目标注册 | 100 大于 80，留 | 100 大于 95，留 | 100 等于 100，删 |
| 最早未过期提交不能早于目标注册 | 94 大于 80，留 | 94 小于 95，删 | 已删除 |
| 最后才做行归一 | 2 ÷ 2 = 1 | 0 | 0 |

如果最早提交在 95，B 就能留下，A 会从 1 降到 `2 ÷ (2 + 3) = 0.4`。A 的原票一直是 2。比较两次结算时，其他目标的注册时间也会影响 A。

再单独推进结算高度（保持其余过滤条件不变）：在区块 `120` 时 `100 + 20 < 120` 还不成立，该行质押仍正常参与加权；至区块 `121` 超出活跃窗口后，前两道过滤仅剔除单个越界单元格，而本步直接将该行的活跃质押置零；若验证者甲原占 50%、其余两席占 30% 与 20%，甲失活后其余两席的有效权重占比将重归一为 60% 与 40%。

## 超参数与许可容量约束

| 参数 | 含义 | 结算作用范围 |
|---|---|---|
| `kappa`（κ） | 通过某个分数所需的质押占比 | 决定当轮各列矿工得分的共识截断上限 |
| `bonds_penalty`（β） | 超出共识上限部分的扣减系数 | 仅作用于第 6 步更新历史 `bonds` 与验证者分红，不进入第 5 步矿工激励截断计算 |
| `bonds_moving_avg` | 固定速率下的历史债券留存系数 | 控制历史评分在验证者分红中的衰减半衰期 |
| `liquid_alpha_enabled` | 在第 3 版中允许逐对调速 | 受所选共识向量是否已就绪约束 |
| `bonds_reset_enabled` | 允许特定元数据承诺触发重置 | 控制矿工更换评测对象后是否清空该列历史债券 |

新建 Yuma 子网默认的 `max_validators` 是 64。子网主许可在前 K 名算完后额外置真，因此实际许可总数可达到 `K + 1`。容量另按配置的 `max_allowed_uids × 机制数 ≤ 256` 约束，不能只看当前已注册席位数。具体默认值与主网配置见[参数速查](parameters.md)。这里的 β 是惩罚系数，与 [根网篮子份额 β](root.md) 没有关系。

## 诚实质押容错模拟

官方模拟给出的条件是，诚实一方持有 60% 质押时，要维持自身占比，需有足够的真实效用。打分完全一致时，示例门槛为 60%。打分标准差达到均值的 0.2 和 0.4 倍时，门槛约为 67% 和 73%。同一模拟还给出一个反例：当标准差达到均值的 0.4 倍，拥有 40% 质押和 30% 效用的一方也可能扩大份额。这些数依赖模拟的评分分布和奖励假设，不能当作任意子网的安全门槛。[^doc]

## 链上共识的防护边界

Yuma 只负责对链上权重求加权分位数，无法校验链下评测标准本身是否正确；如果多数质押一致把某个有缺陷的结果判为高分，链上仍会算出高共识度（见[链下任务验证的边界与成本](../analysis/verification.md)）。

权重复制与抢跑跟票是另一项长期摩擦。官方 2024 年 5 月的权重复制分析指出，诚实验证者各带独立评测噪声，直接复制共识中位数的节点与共识一致性反而更高，还能省去链下评测开支。[^copy] [提交揭示](commit-reveal.md)虽能推迟公开新票，但 Inference Labs 在 SN2 的实测记录显示，即便叠加 Yuma 3、分组重置 bonds 与时间锁，只要权重在提交截止前提前 1 个区块解密可见，零查询复制者仍能复刻随机变化的权重；[SN100 事件](../events/2026-10-sn100-validator.md)中也有媒体记录到多个节点提交同一组旧权重。

链上席位数量也不能等同于独立评测方数量。同一实体可控制多个 UID；区块 9,791,366 的 143 个子网中，持有许可且 `LastUpdate` 距该块不超过 7,200 块的验证者席位数中位数仅为 6。由于注册与替换席位同样会写入 `LastUpdate`，单凭该字段既不能证明节点实际提交过权重，也无法衡量独立验证者人数。

质押分布高度集中进一步放大了头部投票权。2026-11-08 链上快照显示全网前五个 hotkey 持有 54.9% 的质押价值。[^grey] 实证论文统计单个子网前 1% 钱包持有质押占比的中位数约 90%、获得奖励占比中位数约 24%，跨子网奖励基尼系数约 0.76。[^flock] 另一项针对 15 个子网的抽样记录单一 coldkey 占比中位数在 2026-09-18 为 57.26%、12-02 为 61.14%（同页另有未标日期的 49% 卡片，三个数口径不构成连续趋势）。[^oym]

## 链上元图与机制索引核对

记录子网编号（`netuid`）、机制编号、区块高度与运行时版本后，须区分机制级存储与子网级合并存储：`Weights`、`Incentive`、`ConsensusByMechanism`、`Bonds` 按每条机制的独立索引（`netuid + 4,096 × 机制编号`）分别存放，而 `ValidatorTrust`、`Dividends` 与按逻辑或合并的 `Active` 则汇总存放在子网主编号下。

核对削平结果需要结算前一刻的许可、更新时间、目标注册块与未过期提交队列，用它们复原有效评分行后再与对应机制的 `ConsensusByMechanism` 逐格比对；仅凭结算后的 metagraph 无法逆推被削去或屏蔽的原始输入：

```bash
# 查看指定子网当前结算后的汇总元图指标
btcli query metagraph --netuid 1 --json
```

```python
import bittensor as bt

sub = bt.Subtensor(network="archive")
block, netuid, mecid = 9_805_628, 1, 0
bh = sub.substrate.get_block_hash(block)
idx = netuid + 4096 * mecid
consensus = sub.substrate.query("SubtensorModule", "ConsensusByMechanism", [idx], block_hash=bh).value
incentive = sub.substrate.query("SubtensorModule", "Incentive", [idx], block_hash=bh).value
dividends = sub.substrate.query("SubtensorModule", "Dividends", [netuid], block_hash=bh).value
vtrust = sub.substrate.query("SubtensorModule", "ValidatorTrust", [netuid], block_hash=bh).value
print(f"block={block} SN{netuid} mec={mecid}: non-zero incentive={sum(x>0 for x in incentive)}, dividends={sum(x>0 for x in dividends)}, vtrust_len={len(vtrust)}, consensus_len={len(consensus)}")
```

## 来源

- 官方：[Yuma Consensus 内部设计](https://www.bittensor.com/docs/internals/consensus)、[Weight Copying in Bittensor](https://blog.bittensor.com/weight-copying-in-bittensor-422585ab8fa5)（2024-05-29）、[Yuma 3 三代设计回顾](https://guides.learnbittensor.org/learn/yc3-blog)
- 源码：[`v602` `pallets/subtensor/src/epoch/run_epoch.rs`](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/epoch/run_epoch.rs)、[`math.rs`](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/epoch/math.rs)
- 学术与三方：[Lui & Sun, arXiv:2507.02951](https://arxiv.org/html/2507.02951)、[Grey Area Labs](https://greyarealabs.co/2026/03/23/what-is-bittensor)、[Inference Labs SN2 实测](https://inference-labs.medium.com/battle-testing-yuma3-a8136c797d1f)

[^version]: 官方：[yuma_version](https://www.bittensor.com/docs/hyperparameters/yuma-version)。源码：[版本号与结算类型](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/rpc_info/subnet_info.rs#L567-L581)、[注册时写入](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/subnet.rs#L565-L582)。
[^epoch]: 源码：[生产路径的共识、削平和分红](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/epoch/run_epoch.rs#L990-L1128)、[按矿工预算分配整数余数](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/epoch/run_epoch.rs#L1196-L1212)。
[^median]: 源码：[κ 的分母](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/epoch/run_epoch.rs#L1311-L1318)、[加权中位数的相等分支](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/epoch/math.rs#L1029-L1038)、[稀疏列的零值处理](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/epoch/math.rs#L1121-L1174)。链上：区块 9,805,628，144 个非根子网的 `Kappa` 均为 32,767。
[^mask]: 源码：[质押、许可与屏蔽顺序](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/epoch/run_epoch.rs#L713-L926)、[失去许可后写回](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/epoch/run_epoch.rs#L1284-L1302)、[活跃窗口](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/utils/misc.rs#L681-L690)、[质押委托](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/staking/stake_utils.rs#L406-L505)。
[^doc]: 官方：[Yuma Consensus](https://www.bittensor.com/docs/internals/consensus)。
[^grey]: 三方：[Grey Area Labs](https://greyarealabs.co/2026/03/23/what-is-bittensor)，链上读取日期 2026-11-08。
[^oym]: 三方：[Own Your Mind](https://ownyourmind.ai/projects/bittensor)。
[^zero]: 源码：[行与列非零才除](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/epoch/math.rs#L325-L377)、[分红全零回退](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/epoch/run_epoch.rs#L1141-L1174)、[未用矿工预算并入验证者预算](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/run_coinbase.rs#L1070-L1092)。
[^budget]: 源码：[三笔预算传入](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/mechanism.rs#L859-L883)、[按本地与根网来源拆分](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/run_coinbase.rs#L1235-L1259)、[子网主矿工奖励例外](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/run_coinbase.rs#L771-L806)。
[^copy]: 官方：[Weight Copying in Bittensor](https://blog.bittensor.com/weight-copying-in-bittensor-422585ab8fa5)（2024-05-29）及[配套工作论文](https://guides.learnbittensor.org/papers/BT_Weight_Copier-29May2024.pdf)。三方，单一来源：[Inference Labs 在 SN2 的 Yuma 3 实测](https://inference-labs.medium.com/battle-testing-yuma3-a8136c797d1f)（2025-08-14）。
[^flock]: 学术论文：[Lui & Sun, Bittensor Protocol: The Bitcoin in Decentralized Artificial Intelligence?, arXiv:2507.02951](https://arxiv.org/html/2507.02951)。
