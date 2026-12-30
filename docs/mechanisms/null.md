<script setup lang="ts">
import NullLab from "../.vitepress/theme/NullLab.vue"
</script>

# Null 共识

> **状态**：现行，子网主可选（v475 起，2026-10-07）  
> **核对**：v602 源码与主网区块 9,805,628，2026-12-26
> **相关**：[Yuma 共识](yuma.md)、[多机制](multi-mechanism.md)、[链级权限与质押集中度](../analysis/decentralisation.md)

**Null 共识**是 `v475`（2026-10-07）起供子网主选用的单席决选结算模式：每轮仅精细有效质押最高的一席验证者取得许可；链直接读取该席权重行，做完前置过滤后按 16 位原始整数比例切分矿工预算，验证者分红则按全体有质押席位的质押比例直接分配。省去加权中位数与历史债券矩阵运算后，单子网 UID 容量上限由 256 扩至 2,500。

| | Yuma | Null |
|---|---|---|
| 矿工激励决定权 | 有许可且活跃、有有效质押的验证者 | 质押最高的一个 |
| UID 上限 | 256 ÷ 机制数 | 2,500，与机制数无关 |
| 单行权重条数 | 不超过 UID 数 | 2,500 ÷ 机制数 |
| 权重处理 | 按最大值缩放 | 按过滤后剩余的 16 位整数比例分配 |
| 验证者分红 | 看 bonds | 所有有质押的 UID 按质押比例分 |
| 单条加密提交上限 | 5,000 字节 | 32 KiB ÷ 机制数 |

## 规则细节

### 当选验证者与有效权重行

提交权重时链检查当块许可，结算时则按当轮实时质押重新选出唯一当选者，供全子网各机制共用（子网主关联席位同样参与比较）：先结清子热钥借权重的转入转出，再合并子网质押与折算后的根网质押；即便两个候选席位在面板上四舍五入显示的整数相同，底层精细权重仍可能分出高下，内部数值完全相等时取 UID 较小者当选。[^elect]

假设甲刚交过一份评分，结算前乙的质押反超，链会直接读取乙在该机制上的权重行：若乙无可用权重，链不会回退改读甲；反过来，即便乙当轮未更新权重，只要其早先写入的行仍通过目标注册块等过滤条件，链仍继续沿用该旧行，因此仅凭 `Active` 标志无法判断旧评分是否被采纳。[^row]

### 11 个最小单位的过滤与整数取整算例

设 UID 0、1、2、3 的质押权重之比为 6∶3∶1∶0，由非子网主席位 UID 0 当选，并在区块 100 写入权重 `[5, 2, 1, 3]`。此处单独考察分配的中间结果，设矿工预算为 11 个最小单位、本地分红预算为 10 个、根网预算为零，且未开启提交揭示。

| UID | 过滤结果 | 保留权重 | 矿工奖励 | 分红计算量 |
|---|---|---:|---:|---:|
| 0 | 去掉自己的票 | 0 | 0 | 6 |
| 1 | 目标也在区块 100 注册，更新时间没有更晚 | 0 | 0 | 3 |
| 2 | 注册早于区块 100 | 1 | 2 | 1 |
| 3 | 注册早于区块 100 | 3 | 9 | 0 |

剩余权重虽为 1∶3，实得却是 2 和 9。原因是链按 UID 顺序计算截至当前位置的累计应发额，向下取整后减去前序已发金额：到 UID 2 该发 `⌊11 × 1/4⌋ = 2`，到 UID 3 该发 `⌊11 × 4/4⌋ = 11`，末席 UID 3 实得 9。若对每个席位单独向下取整会少发一个单位。[^round]

若 UID 2、3 也已易手，整行失效。此时给所有已注册 UID 相同的权重，累计数为 2、5、8、11，实际分配 `[2, 3, 3, 3]`。这类均分包括没有质押的 UID，也包括当选者。两种情况下，算分红用的仍是原来那组质押比例。

### 精细质押仅差 1 单位时的决选切换

区别当选席位决选与胜出权重分配：v602 单元测试为 UID 0 与 UID 1 各设一行（UID 0 全投 UID 2，UID 1 全投 UID 3）；为呈现单最小单位差异的影响，此处保留单元测试中的原始整数（测试入口总预算 1,000,000 单位，其中矿工侧约 500,000 单位）。[^winner]

| UID 0、1 的质押输入 | 当选席位 | UID 2、3 的矿工奖励 | 边界说明 |
|---|---|---|---|
| 100,000,000 和 100,000,000 | UID 0 | 约 500,000 和 0 | 并列时取排在前面的 UID |
| 1,000,000,000 和 1,000,000,001 | UID 1 | 0 和约 500,000 | 面板都可能显示 50.00%，决选比较仍能分出高低 |

第二个场景里，两席验证者的分红占比接近对半，矿工奖励却全部从 UID 2 转归 UID 3：微调质押时，分红比例仅发生极小位移，评分决选权却会直接切换至另一席位。

<NullLab />

再将两席候选验证者的质押比换成 3∶1，保持第二名那张投给 UID 3 的票。如果第一名的整行为空，测试中 4 个 UID 各得约 125,000，第二名不会自动接手。若第一名有一张有效的 3∶1 评分，即使两席验证者都已超出活跃窗口，测试仍给两名矿工约 375,000 和 125,000，此时决定该行票能否采纳的是目标是否有效等过滤条件。[^winner]

### 三类边界情形

| 边界情形 | 处理规则 | 后续影响 |
|---|---|---|
| 当选者为子网主关联 UID | 保留当选者给自己的自评项 | 仍须经过[子网主矿工奖励扣留](emission-split.md#发给子网主-uid-的矿工奖励)，分配数不进入自由余额 |
| 存在未过期的权重提交队列 | 最早提交块晚于目标注册块时剔除该项（允许同块） | 与明文路径要求更新时间严格晚于注册块的边界相差 1 块 |
| 全子网精细质押总和为零 | 本地分红预算并入矿工预算，根网预算不并入 | 本例若改为全零质押，矿工预算升至 21，是否均分仍看权重行[^fund] |

### 按精细质押比例分配分红

Null 的正质押 UID 即便没有许可或已不活跃，也可参与按质押分红。决定当选者和算分红时使用过滤前的精细质押值，不能把面板上经过门槛过滤的 `StakeWeight` 直接当成分母。

v602 会把矿工、本地分红、根网三笔预算分别按机制切开。矿工用第一笔，分红计算用后两笔之和，之后还要按质押来源、子热钥借权重等处理。官方指南里的“一半给矿工、一半给验证者”只能描述特定拆分，不能替代子网自己的向量。源码中的等价性测试 `null_epoch_equivalence.rs` 对比的是新旧两条 Null 结算路径：新版只读一次共享成员与质押状态，早期旧版则逐套机制分别执行完整结算，测试确认两者的整链状态根逐字节一致。若拿同一组输入与单验证者 Yuma 对比，两者仍存在四处分叉：`u16` 累计差分取整、无许可不活跃正质押参与分红、无有效权重时全员均分，以及全零质押时本地分红并入矿工预算。[^fund]

[^winner]: 源码：[v602 并列与空行](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/tests/null_consensus.rs#L190-L218)、[归一化前只差 1](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/tests/null_consensus.rs#L235-L251)、[不活跃但票有效](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/tests/null_consensus.rs#L153-L188)。金额来自测试断言的近似值，生产结算使用子网各自的预算。

### 多机制下单一机制空行的回退算例

设 UID 0、1、2、3 的质押比例为 6∶3∶1∶0，UID 0 当选，甲、乙两条机制分别有 12 个和 8 个矿工预算单位且共用同一批目标 UID：甲机制的当选者行过滤后只给 UID 2、3 留下 1∶3，乙机制的当选者行为空（尽管落选的 UID 1 曾在乙留过有效票）。[^two]

| 逐项核对 | UID 0 | UID 1 | UID 2 | UID 3 |
|---|---:|---:|---:|---:|
| 甲按 1∶3 分 12 | 0 | 0 | 3 | 9 |
| 乙均分 8 | 2 | 2 | 2 | 2 |
| 两笔矿工预算合计 | 2 | 2 | 5 | 11 |

若直接拿甲的 1∶3 比例乘总预算 20，会算出 0、0、5、15，除 UID 2 凑巧吻合外其余三个席位全错：乙机制既不会借用甲机制的权重行，也不会改由第二名代评。若两条机制合计另有 10 个分红单位，仍各自按精细质押比例先累计取整，再合并求和（该结果截至机制内部分配，未扣除子网主 UID 后续截留）。

[^two]: 源码：[v602 多机制共用状态的 Null 路径](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/epoch/null_epoch.rs)、[单场当选者权重与空行处理](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/epoch/run_epoch.rs#L930-L982)。参见[多机制预算](multi-mechanism.md)。

## 主网采用情况与适用边界

区块 9,805,628 有 11 个非根子网选择 Null，其中 SN3 的许可向量有 1,339 个位置，SN120 有 1,000 个，各只有 1 个真值。SN120 同时配置两套机制，仍共用一个评分者。这里读的是许可，不能据此确认机器是否在线。[^live]

单轮链下评测成本高昂、参评节点众多时，单席评分可省去多节点重复评测开支；相应地，当选者评分失误也缺少其余选票对冲。此时能否获取输入样本、代码版本与评测程序并在本地复现，比链上公开单一分值更具核验价值，见[链下任务验证的边界与成本](../analysis/verification.md)。

## 容量沿革与回切

v475 要求“最大 UID 数 × 机制数”不超过 2,500。v495 起，多套机制共用成员与质押数据，约束移到单行能写多少个目标。四套机制仍能有 2,500 个席位，但每条新权重行最多写 625 个目标。原有长行不会被自动截短。[^cap]

切换前，链检查各机制的时间锁权重队列。进入 Null 会保存原 Yuma 许可上限，把许可数设为 1，但不会自动把席位扩到 2,500。Null 不写 Yuma 的 bonds，原记录可以留下。切回时会过滤掉换过矿工的旧列。[^switch]

回切 Yuma 时，实际已注册席位数与最低席位上限均须满足 `⌊256 ÷ 机制数⌋`：例如开启两套机制且已注册 150 个席位时，须先将存量席位缩减至 128 以内；若已注册仅 100 个席位而原配置上限为 1,000，链可直接将席位上限压至 128，无需清退存量 100 个席位中的任一节点，恢复后的许可上限也不能超过剩余容量。

按 v602 的 `trim_null_uids_batch` [分批清退实现](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/uids.rs#L255-L325)与[官方流程](https://github.com/RaoFoundation/subtensor/blob/v602/docs/guides/null-consensus.mdx#L107-L129)，单笔最多删除 64 个 UID，并设两道前置守卫：一是删除前先按 2,500 个共享键预算清理各机制下的 `WeightCommits`，若单笔未清完则当批删除 0 个席位、记录 `NullPruningTarget` 待下批继续，防止 UID 紧缩重排后旧提交错指其他席位（也允许在 `target == current` 时单独清理孤儿队列）；二是校验缩减后免疫席位（含子网主关联 UID）占目标席位上限的比例严格低于 `MaxImmuneUidsPercentage`。紧缩清退会重新排列留存席位的 UID 编号。

## 查询与管理命令

只读查询某子网当前是否采用 Null 共识，以及当前唯一持有 `ValidatorPermit` 的当选 UID 与 hotkey：

```python
import bittensor as bt

sub = bt.Subtensor(network="finney")
netuid = 3
mode = sub.substrate.query("SubtensorModule", "SubnetEpochConsensus", [netuid]).value
permits = sub.substrate.query("SubtensorModule", "ValidatorPermit", [netuid]).value
elected = [uid for uid, has_p in enumerate(permits) if has_p]
hotkeys = [sub.substrate.query("SubtensorModule", "Keys", [netuid, uid]).value for uid in elected]
print(f"SN{netuid} mode={mode}, elected UIDs={elected}, hotkeys={hotkeys}")
```

切换共识与分批清退由子网主执行，会改写链上状态并重排注册席位（不能当作只读检查）：

```bash
btcli hparams set --netuid 1 --name epoch_consensus --value Null
btcli hparams set --netuid 1 --name max_allowed_uids --value 2500
# 分批缩减席位后切回
btcli hparams trim-null --netuid 1 --switch-to-yuma
```

## 来源

- 官方：[Null consensus 指南](https://www.bittensor.com/docs/guides/null-consensus)，[Null 发布页](https://www.bittensor.com/releases/null-consensus)，[V495 发布页](https://www.bittensor.com/releases/v495-upgrade)
- 代码：[PR #3206](https://github.com/RaoFoundation/subtensor/pull/3206)

[^elect]: 源码：[v602 质押构成](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/staking/stake_utils.rs#L408-L500)、[筛选前后两种读数](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/epoch/null_epoch.rs#L288-L346)、[严格大于才更替当选席位](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/epoch/run_epoch.rs#L1334-L1343)、[各机制共用当选席位](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/epoch/null_epoch.rs#L164-L178)。
[^row]: 源码：[v602 写入许可](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/weights.rs#L153-L162)、[活跃标记和空行处理](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/epoch/null_epoch.rs#L392-L426)、[有效权重及两种权重提交队列](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/epoch/null_epoch.rs#L491-L569)。
[^round]: 源码：[v602 非空行与分红](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/epoch/null_epoch.rs#L425-L475)、[累计取整](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/epoch/run_epoch.rs#L66-L89)、[均分余数](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/epoch/null_epoch.rs#L106-L129)。
[^fund]: 源码：[v602 三笔预算](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/epoch/null_epoch.rs#L237-L256)、[零质押回退](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/epoch/null_epoch.rs#L405-L420)、[后续分配](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/run_coinbase.rs#L941-L995)、[Null 新旧路径状态根等价测试](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/tests/null_epoch_equivalence.rs#L8-L13)及[`#L209-L245`](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/tests/null_epoch_equivalence.rs#L209-L245)。
[^live]: 链上：同块读 `SubnetEpochConsensus`、`ValidatorPermit`、`MechanismCountCurrent`。见[复算方法](parameters.md#子网实际采用的共识)。
[^cap]: 源码：[v475 容量乘积](https://github.com/RaoFoundation/subtensor/blob/v475/pallets/subtensor/src/subnets/mechanism.rs#L100-L121)、[v495 区分共识](https://github.com/RaoFoundation/subtensor/blob/v495/pallets/subtensor/src/subnets/mechanism.rs#L518-L539)、[v602 单行上限](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/weights.rs#L164-L187)。官方：[保留旧行](https://github.com/RaoFoundation/subtensor/blob/v602/docs/guides/null-consensus.mdx#L49-L59)。
[^switch]: 源码：[模式切换](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/mechanism.rs#L549-L618)、[上一次 Yuma 结算块](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/epoch/run_epoch.rs#L644-L654)。
