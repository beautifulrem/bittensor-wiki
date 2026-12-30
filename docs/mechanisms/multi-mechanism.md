<script setup lang="ts">
import MechanismLab from "../.vitepress/theme/MechanismLab.vue"
</script>

# 多机制

> **状态**：现行（v3.2.8 起，2025-09-25）  
> **核对**：v602，主网区块 9,805,628（2026-12-26）
> **相关**：[Null 共识](null.md)、[Yuma 共识](yuma.md)

**多机制**（mechanism，早期文档称 sub-subnet，自 `v3.2.8` 起启用）允许单个非根子网共用同一 alpha 代币与 UID 席位注册表，并行开设至多 8 条独立评分通道。每条机制各自维护独立的权重矩阵、更新时间与排放预算占比，可在同一子网内并行结算不同类别的评测任务，或把锦标赛头名奖金与日常在线激励分开结算。

| 规则 | 数值 |
|---|---|
| 全网上限 `MaxMechanismCount` | 主网 8，测试网 2，代码硬上限 16 |
| Yuma 子网容量 | 配置的 UID 上限 × 机制数 ≤ 256 |
| Null 子网容量 | UID ≤ 2,500，单行权重 ≤ 2,500 ÷ 机制数 |
| 改机制数、改占比 | 各自每 7,200 块一次 |
| 占比格式 | 每条一个 16 位整数，总和必须恰好 65,535 |

区块 9,805,628，144 个非根子网中有 10 个配置了两套机制。SN12 的占比为 `[65535, 0]`，SN44 为 `[0, 65535]`，SN120 为 `[58982, 6553]`。前两例都配置了两套，只有一套拿到正比例。

<MechanismLab />

## 子网共用项与机制隔离项

同一子网下的多套机制共享同一张 UID 注册表：例如某节点注册为 `UID 7` 后，在两套机制中均沿用 `UID 7` 这一编号，机制 0 与机制 1 可分别针对推理准确率与响应延迟独立打分；一旦该席位发生满员淘汰换绑新热钥，两套机制的权重过滤均以同一席位的新注册块为准。

| 层级 | 存储或规则 |
|---|---|
| 全子网共用 | 注册、质押、许可、共识类型。不能一条机制用 Yuma、另一条用 Null |
| 各机制分别计算 | 权重、更新时间、矿工份额、按机制保存的共识，Yuma 还有各自的 bonds |
| 子网汇总 | 各机制的矿工发放额相加，活跃标志取“至少有一条活跃” |

v602 的机制存储索引按 `netuid + 4,096 × 机制编号` 编码：以子网 7 为例，两条机制的索引分别为 7 与 4,103，只查 `Incentive[7]` 只能读到机制 0 的结果。核对 UID 7 算出的矿工总激励时，需在同一结算轮次检索这两个索引下的 `IncentiveAlphaEmittedToMiners` 事件并相加；实际能否入账还须确认该席位不归属子网主名下（未被扣留销毁或回收）。[^index]

同样，某验证者只更新了机制 0，子网汇总的 `Active` 可能为真。Yuma 在机制 1 上仍会检查它在该机制的更新时间。

## 预算向机制与矿工的两级切分

第一层先按机制权重切分总矿工预算，第二层再在各机制内部按共识得分分发给矿工。以最小单位计算，设矿工总预算为 11，机制权重向量 `[43690, 21845]` 对应 `2/3` 与 `1/3`：分别向下取整得 7 与 3，余数 1 归入机制 0，两套机制实际分得 8 与 3。[^budget]

<figure class="diagram">
  <strong>11 个最小单位在机制间与矿工间的两次取整</strong>
  <b>第一层，按机制切分</b>
  <div class="slabs">
    <span class="rest" style="flex-grow: 7; --n: 7" data-k="0 a"><i v-for="n in 7"></i>机制 0 先分到 7</span>
    <span class="empty" style="flex-grow: 1; --n: 1" data-k="0 b"><i></i>余 1</span>
    <span class="rest" style="flex-grow: 3; --n: 3" data-k="1"><i v-for="n in 3"></i>机制 1 分到 3</span>
  </div>
  <b>第二层，分给矿工</b>
  <div class="slabs">
    <span class="paid" style="flex-grow: 6; --n: 6" data-k="0 a"><i v-for="n in 6" :style="n === 6 && 'margin-right: 12px'"></i>甲 6</span>
    <span class="paid" style="flex-grow: 2; --n: 2" data-k="0 b"><i v-for="n in 2" :style="n === 2 && 'margin-right: 12px'"></i>乙 2</span>
    <span class="paid" style="flex-grow: 3; --n: 3" data-k="1"><i v-for="n in 3"></i>乙 3</span>
  </div>
  <figcaption>每格代表 1 个最小单位，上下同列对应同一笔总预算。虚线格为整除余数，划归机制 0 使其分得 8 格；矿工乙在两套机制中均有得分，合并入账 2 + 3 = 5。</figcaption>
</figure>

| 子网机制 | 预算 | 甲、乙的矿工份额 | 甲得到 | 乙得到 |
|---|---:|---|---:|---:|
| 机制 0 | 8 | 3/4、1/4 | 6 | 2 |
| 机制 1 | 3 | 0、1 | 0 | 3 |
| 合计 | 11 | | 6 | 5 |

各机制的实发数额已计入 `2/3` 与 `1/3` 的预算切分比例，合并时直接相加即可（若二次乘以机制权重会导致总和偏离 11 个单位）；子网主清除自定义拆分向量后自动回退为均分，11 个单位拆为 6 与 5。

<details>
<summary>综合排放指标与分项预算取整次序的差异</summary>

仍取机制权重 2/3 与 1/3，另设本地分红预算 5、根网分红预算 2；三笔分项预算各自向下取整：

| 拆分对象 | 机制 0 | 机制 1 |
|---|---:|---:|
| 矿工 11 | 8 | 3 |
| 本地分红 5 | 4 | 1 |
| 根网 2 | 2 | 0 |
| 分项取整后相加 | 14 | 4 |
| 若先相加得 18 再拆 | 12 | 6 |

Null 共识直接将本地与根网两笔分红预算相加结算，Yuma 共识则额外对总预算 18 做一次独立拆分，用来计算综合排放统计指标；尽管预算总额一致，整数截断的先后次序仍会让分机制显示值出现微小尾差，核对矿工实收金额时应直接读取矿工激励分项。[^total]

</details>

### 配置占比为零的机制也可能分到余数

仅看预算拆分这一步：设三套机制的向量为 `[0, 32768, 32767]`，总和为 65,535。第一套机制的名义占比为零，后两套很接近各半。[^dust]

| 矿工预算，最小单位 | 机制 1 向下取整 | 机制 2 向下取整 | 机制 0 最终分到 | 最终向量 |
|---:|---:|---:|---:|---|
| 1 | 0 | 0 | 1 | [1, 0, 0] |
| 2 | 1 | 0 | 1 | [1, 1, 0] |
| 65,535 | 32,768 | 32,767 | 0 | [0, 32768, 32767] |

总预算为 2 个最小单位时，机制 1 算得 `65,536 ÷ 65,535`（向下取整为 1），机制 2 算得 `65,534 ÷ 65,535`（向下取整为 0），两者相加余下的 1 个单位由代码固定补入排首位的机制 0；至于机制 0 最终能否向矿工发出该单位，还取决于后续评分与零分回退分支。

如果有 n 套机制，向量总和正确，每一项向下取整损失都小于 1。总差额是整数，所以最多有 `n − 1` 个最小单位归到机制 0。前面的 SN44 是两套机制，全部预算都能整除分给机制 1，没有这个差额。

[^dust]: 源码：[v602 split_emissions 的整数除法与第一个位置补差](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/mechanism.rs#L777-L806)、[Yuma 的三次调用](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/mechanism.rs#L865-L882)、[Null 的三次调用](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/epoch/null_epoch.rs#L230-L256)。三套机制的向量为教学假设。

### 子网汇总指标的逐次取整误差

单看 `v602` 的 Yuma 元图汇总路径：运行时先将总预算拆为各机制的整数金额，再以各机制金额除以总额作为汇总指标权重。设总预算为 `10`、两套机制恰好各得 `5`，且某验证者在两套机制中的 `ValidatorTrust` 原始整数均为 `65,535`：[^fold]

| 步骤 | 加入的量 | 本次存下的整数 |
|---|---|---:|
| 加入机制 0 | 0 + 65,535 × 0.5 | 32,767 |
| 加入机制 1 | 32,767 + 65,535 × 0.5 | 65,534 |

如果两项先加起来再取整，会得到 65,535。实际每次累加都转回 16 位整数，第一步的半个单位不会带到第二步。汇总项比满刻度少 1，不能由此断言有一张票被削平，更不能解释成少付了一个 alpha 最小单位。

核对同一席位时须按存储字段区分合并规则：矿工实付取各条机制的发放金额直接相加，活跃标志对各机制取逻辑或，`Incentive` 与 `ConsensusByMechanism` 按每条机制各自的存储索引独立写入；仅子网级汇总的 `Consensus`、`Dividends` 与 `ValidatorTrust` 等采用上述预算加权逐次累加（综合预算为零时为避免除零，汇总权重全归机制 0、其余置零，但不会凭空增生可分配预算）。[^fold]

[^fold]: 源码：[v602 加权后转回整数](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/mechanism.rs#L808-L812)、[每场金额、零预算回退与合并](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/mechanism.rs#L907-L983)、[两层写入字段](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/epoch/run_epoch.rs#L119-L184)。

## 容量检查、冷却期与删减清理

修改配置上限与清退现有席位相互独立。Yuma 子网即使仅注册了 100 个席位，只要 `max_allowed_uids` 仍配为 256，直接增加第二套机制就会因链检查 `256 × 2 > 256` 而失败；先把席位上限调低至 128 即可放行，无需清退已注册的 100 个席位。[^capacity]

调整机制数量（仅在数量实际改变时）会自动清空原有的自定义占比向量，恢复均分。修改机制数与修改占比各有独立的 7,200 块冷却期，刚改过比例随即增减机制后暂时只能使用均分；两类调用还须避开自动结算前的 `AdminFreezeWindow`（10 块）与已排定的手动结算。[^window]

削减机制数量会永久清除高编号机制的历史状态。例如从三套减为两套，编号 2 的权重、历史份额、共识记录、更新时间与待揭示提交全部删除。Null 子网在仍有时间锁或手动权重提交排队期间禁止修改机制数，Yuma 与 Null 两种模式还须等待相关频道承诺与权重代理清理完毕。[^purge]

## 旧版本的两处变化

`v437` 允许自定义拆分向量短于当前机制数；`v438` 起强制要求向量长度与机制数完全一致，暂停发放预算的机制也须显式填入 `0`。

v498 的多机制 Yuma 在合并 `Emission` 时又乘了一次机制占比。若两套均分，某 UID 在两套机制的综合排放分别为 60 和 20，旧读数只有 40。v499 改为相加得 80。这项修复改变展示的综合排放，不能据此声称实际付款翻倍。[^versions]

## 查询与管理命令

参与者可按机制编号查看单条机制的元图，或直接读取链上的机制数量与拆分向量：

```bash
# 查看指定子网第 1 号机制（0 起算）的独立元图
btcli subnet metagraph --netuid 120 --mechanism-id 1
```

```python
import bittensor as bt

sub = bt.Subtensor(network="finney")
count = sub.substrate.query("SubtensorModule", "MechanismCountCurrent", [120]).value
split = sub.substrate.query("SubtensorModule", "MechanismEmissionSplit", [120]).value
print("MechanismCountCurrent:", count, "MechanismEmissionSplit:", split)
```

修改机制数量与发放占比由子网主签名，执行前须核对席位上限、待揭示队列与 7,200 块冷却期：

```bash
btcli hparams mechanisms count --netuid 1 --value 2 -w <owner>
btcli call AdminUtils.sudo_set_mechanism_emission_split \
  --args '{"netuid": 1, "maybe_split": [45874, 19661]}' -w <owner>
```

## 来源

- 官方：[Run multiple mechanisms](https://www.bittensor.com/docs/guides/mechanisms)，[V438](https://www.bittensor.com/releases/v438-upgrade)、[V499](https://www.bittensor.com/releases/v499-upgrade) 发布页
- 链上：`MaxMechanismCount`、`MechanismCountCurrent`、`MechanismEmissionSplit`，区块 9,805,628。测试网参数见[速查表](parameters.md)。

[^index]: 源码：[v602 共识分流](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/mechanism.rs#L833-L854)、[汇总时取逻辑或](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/mechanism.rs#L923-L956)、[v602 索引常量](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/mechanism.rs#L18-L32)、[索引计算](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/mechanism.rs#L458-L463)、[Yuma 逐机制写入](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/epoch/run_epoch.rs#L119-L155)、[Null 逐机制写入](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/epoch/null_epoch.rs#L445-L486)。
[^budget]: 源码：[v602 拆分及余数](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/mechanism.rs#L747-L806)、[按 UID 的矿工分配](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/epoch/run_epoch.rs#L1195-L1212)、[子网汇总](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/mechanism.rs#L923-L938)。
[^total]: 源码：[v602 Null](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/epoch/null_epoch.rs#L231-L263)、[Yuma](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/mechanism.rs#L865-L915)、[综合排放](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/epoch/run_epoch.rs#L1135-L1184)。
[^capacity]: 源码：[v602 两种容量检查](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/mechanism.rs#L521-L546)、[读取配置上限](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/mechanism.rs#L660-L676)。
[^window]: 源码：[v602 两个管理入口](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/admin-utils/src/lib.rs#L2832-L2876)、[生产配置各 7,200 块](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/lib.rs#L4400-L4410)、[冻结条件](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/utils/misc.rs#L94-L116)。
[^purge]: 源码：[v602 清理队列和 Null 的额外检查](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/mechanism.rs#L622-L658)、[删除范围与重置条件](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/mechanism.rs#L700-L745)。
[^versions]: 源码：[v437 允许较短向量](https://github.com/RaoFoundation/subtensor/blob/v437/pallets/subtensor/src/subnets/mechanism.rs#L200-L217)、[v438 改为等长](https://github.com/RaoFoundation/subtensor/blob/v438/pallets/subtensor/src/subnets/mechanism.rs#L207-L221)、[v498 二次加权](https://github.com/RaoFoundation/subtensor/blob/v498/pallets/subtensor/src/subnets/mechanism.rs#L936-L981)、[v499 直接相加](https://github.com/RaoFoundation/subtensor/blob/v499/pallets/subtensor/src/subnets/mechanism.rs#L923-L969)。
