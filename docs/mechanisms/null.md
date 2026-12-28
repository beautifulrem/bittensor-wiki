# Null 共识

> **状态**：现行，子网主可选（v475 起，2026-10-07）  
> **核对**：v602 源码与主网区块 9,805,628，2026-12-26
> **相关**：[Yuma 共识](yuma.md)、[多机制](multi-mechanism.md)、[谁控制这条链](../analysis/decentralisation.md)

Null 是 Yuma 之外的另一种结算方式。每轮只有质押最高的一个验证者有许可，链只读取当选者的评分，过滤后再分矿工奖励。Null 不求中位数，也不用 bonds 算分红。换来的是最多 2,500 个 UID 和精确的整数权重。

| | Yuma | Null |
|---|---|---|
| 决定矿工收入的人 | 有许可且活跃、有有效质押的验证者 | 质押最高的一个 |
| UID 上限 | 256 ÷ 机制数 | 2,500，与机制数无关 |
| 单行权重条数 | 不超过 UID 数 | 2,500 ÷ 机制数 |
| 权重处理 | 按最大值缩放 | 按过滤后剩余的 16 位整数比例分配 |
| 验证者分红 | 看 bonds | 所有有质押的 UID 按质押比例分 |
| 单条加密提交上限 | 5,000 字节 | 32 KiB ÷ 机制数 |

## 规则细节

### 谁能交，谁的票生效

提交时检查当前许可。结算时按当时的质押重选，全子网各套机制共用一个当选者。先把父子委托的转入转出算清，再合并子网质押与折算后的根网质押。即使两人在面板上显示的整数相同，底层权重仍可能不同。内部数值也相等时，UID 较小者当选。子网主也要参加比较。[^elect]

假设甲刚交过一份评分，结算前乙的质押反超。链会查乙在这条机制上的权重行。若乙没有可用权重，链不会退回去找甲。反过来，乙这轮没有更新，但以前的行仍满足条件，链就能继续用那一行。只看 `Active` 标志无法判断旧评分有没有被使用。[^row]

### 手算一笔 11 个单位的预算

假设 UID 0、1、2、3 的质押权重之比为 6、3、1、0。UID 0 当选，且不是子网主。它在区块 100 写入 `[5, 2, 1, 3]`。这里只看分配的中间结果，矿工预算 11 个最小单位，本地分红预算 10 个，根网预算为零，未开提交揭示。

| UID | 过滤结果 | 保留权重 | 矿工奖励 | 分红计算量 |
|---|---|---:|---:|---:|
| 0 | 去掉自己的票 | 0 | 0 | 6 |
| 1 | 目标也在区块 100 注册，更新时间没有更晚 | 0 | 0 | 3 |
| 2 | 注册早于区块 100 | 1 | 2 | 1 |
| 3 | 注册早于区块 100 | 3 | 9 | 0 |

为什么剩余权重是 1 比 3，却分到 2 和 9？链按 UID 顺序计算**到这个位置为止，一共应该发多少**，向下取整后减去已发金额。到 UID 2 该发 `⌊11 × 1/4⌋ = 2`，到 UID 3 该发 `⌊11 × 4/4⌋ = 11`，所以最后一人拿 9。只把每个人单独向下取整会少发一个单位。[^round]

若 UID 2、3 也已换人，整行失效。此时给所有已注册 UID 相同的权重，累计数为 2、5、8、11，实际分配 `[2, 3, 3, 3]`。这类均分包括没有质押的 UID，也包括当选者。两种情况下，算分红用的仍是原来那组质押比例。

<figure class="diagram">
  <strong>把 11 个最小单位逐个放回 UID</strong>
  <b>只剩 UID 2 和 3 的票</b>
  <div class="slabs">
    <span class="said" style="flex-grow: 2; --n: 2" data-k="2"><i v-for="n in 2"></i>UID 2：2</span>
    <span class="paid" style="flex-grow: 9; --n: 9" data-k="3"><i v-for="n in 9"></i>UID 3：9</span>
  </div>
  <b>整行失效，四个 UID 均分</b>
  <div class="slabs">
    <span class="rest" style="flex-grow: 2; --n: 2" data-k="0"><i v-for="n in 2"></i>UID 0：2</span>
    <span class="mid" style="flex-grow: 3; --n: 3" data-k="1"><i v-for="n in 3"></i>UID 1：3</span>
    <span class="said" style="flex-grow: 3; --n: 3" data-k="2"><i v-for="n in 3"></i>UID 2：3</span>
    <span class="paid" style="flex-grow: 3; --n: 3" data-k="3"><i v-for="n in 3"></i>UID 3：3</span>
  </div>
  <figcaption>每格一个单位，冒号后面是分到的数。按累计目标取整，两行都恰好发完 11 个单位。</figcaption>
</figure>

### 质押只差一个单位

把“谁当选”和“赢家的票如何分配”分两步看。v602 的测试给 UID 0 和 1 各留一行，前者只投 UID 2，后者只投 UID 3。为了看清一个单位的影响，下表保留测试里的整数。测试入口使用 1,000,000 个单位的综合预算，其中约 500,000 分给矿工。[^winner]

| UID 0、1 的质押输入 | 谁当选 | UID 2、3 的矿工奖励 | 容易误读的地方 |
|---|---|---|---|
| 100,000,000 和 100,000,000 | UID 0 | 约 500,000 和 0 | 并列时取排在前面的 UID |
| 1,000,000,000 和 1,000,000,001 | UID 1 | 0 和约 500,000 | 面板都可能显示 50.00%，选人仍能分出高低 |

第二个场景里，两个验证者的分红占比接近对半。矿工奖励却全部从 UID 2 转到 UID 3。调整质押时，分红比例可以只动一点，评分权却会整个换人。

再把候选人的质押换成 3∶1，保持第二名那张投给 UID 3 的票。如果第一名的整行为空，测试中 4 个 UID 各得约 125,000。第二名不会自动接手。若第一名有一张有效的 3∶1 评分，即使两人都已超出活跃窗口，测试仍给两名矿工约 375,000 和 125,000。此时决定能否用这行票的是目标是否有效等过滤条件。[^winner]

### 三个例外

- 当选者恰好是子网主 UID 时，可以保留自评。后续还有[子网主矿工奖励的处理](emission-split.md#发给子网主-uid-的矿工奖励)，分配数不保证进入自由余额。
- 有未过期的权重提交时，最早的提交块若早于目标注册块，该项也去掉。这里允许同块，上面的更新时间却必须严格晚于注册块。
- 全部质押为零时，本地分红预算并入矿工预算，根网部分不并入。本例若改成全零质押，矿工预算就变成 21。是否均分仍要单独看权重行。[^fund]

### 分红不是第二次评分

Null 的正质押 UID 即便没有许可或已不活跃，也可参与按质押分红。决定当选者和算分红时使用过滤前的精细质押值，不能把面板上经过门槛过滤的 `StakeWeight` 直接当成分母。

v602 会把矿工、本地分红、根网三笔预算分别按机制切开。矿工用第一笔，分红计算用后两笔之和，之后还要按质押来源、父子委托等处理。官方指南里的“一半给矿工、一半给验证者”只能描述特定拆分，不能替代子网自己的向量。源码里的等价性测试 `null_epoch_equivalence.rs` 验证的是“读取一次共享成员与质押状态的新 Null 路径”与“早期逐机制执行完整结算的旧 Null 路径”在整链状态根上逐字节一致；若拿同一组输入与单验证者 Yuma 相比，两者仍会在 `u16` 累计差分取整、无许可不活跃正质押参与分红、无有效权重时全员均分、全零质押时本地分红并入矿工预算这四处分叉。[^fund]

[^winner]: 源码：[v602 并列与空行](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/tests/null_consensus.rs#L190-L218)、[归一化前只差 1](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/tests/null_consensus.rs#L235-L251)、[不活跃但票有效](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/tests/null_consensus.rs#L153-L188)。金额来自测试断言的近似值，生产结算使用子网各自的预算。

### 同一个子网有两场比赛，赢家只交了一张票

设 UID 0、1、2、3 的质押比例为 6∶3∶1∶0，UID 0 当选。甲机制有 12 个矿工预算单位，乙机制有 8 个。两场比赛的目标都是同一批 UID。甲的当选者行过滤后只给 UID 2、3 留下 1∶3。乙的当选者行为空，UID 1 却在乙留过一张有效票。[^two]

| 逐项核对 | UID 0 | UID 1 | UID 2 | UID 3 |
|---|---:|---:|---:|---:|
| 甲按 1∶3 分 12 | 0 | 0 | 3 | 9 |
| 乙均分 8 | 2 | 2 | 2 | 2 |
| 两笔矿工预算合计 | 2 | 2 | 5 | 11 |

只拿甲的比例乘 20 会算出 0、0、5、15，恰巧把 UID 2 算对，另外三人都错。乙不会借甲的行，也不会换成第二名来评。若两场合计另有 10 个分红单位，分别按质押分配。要精确到最小单位，仍须在每场先做累计取整，再合计。上表截至机制内部分配，未扣子网主 UID 后续处理。

[^two]: 源码：[v602 多机制共用状态的 Null 路径](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/epoch/null_epoch.rs)、[单场当选者权重与空行处理](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/epoch/run_epoch.rs#L930-L982)。参见[多机制预算](multi-mechanism.md)。

## 适合谁

区块 9,805,628 有 11 个非根子网选择 Null，其中 SN3 的许可向量有 1,339 个位置，SN120 有 1,000 个，各只有 1 个真值。SN120 同时配置两套机制，仍共用一个评分者。这里读的是许可，不能据此确认机器是否在线。[^live]

当一轮评测很贵、参赛人数多时，单一评分者可以省掉多次评测。相应地，评分错误也没有其他票来抵消。能否拿到输入、版本和评测程序，在本地重放一次，比“有一个公开分数”更重要。见[验证为什么难](../analysis/verification.md)。

## 容量沿革与回切

v475 要求“最大 UID 数 × 机制数”不超过 2,500。v495 起，多套机制共用成员与质押数据，约束移到单行能写多少个目标。四套机制仍能有 2,500 个席位，但每条新权重行最多写 625 个目标。原有长行不会被自动截短。[^cap]

切换前，链检查各机制的时间锁权重队列。进入 Null 会保存原 Yuma 许可上限，把许可数设为 1，但不会自动把席位扩到 2,500。Null 不写 Yuma 的 bonds，原记录可以留下。切回时会过滤掉换过矿工的旧列。[^switch]

回切 Yuma 时，实际人数和最低席位数都要符合 `⌊256 ÷ 机制数⌋`。举例说，两套机制、已注册 150 人，必须先把人数降到 128 以内。若人数只有 100，原来配置的上限是 1,000，链可以把上限压到 128，无需清退 100 人中的任何一个。恢复的许可上限也不能超过剩余容量。

按 v602 的 `trim_null_uids_batch` [分批清退实现](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/uids.rs#L255-L325)与[官方流程](https://github.com/RaoFoundation/subtensor/blob/v602/docs/guides/null-consensus.mdx#L107-L129)，单笔最多删除 64 个 UID，并设两道前置守卫：一是删除前先按 2,500 个共享键预算清理各机制下的 `WeightCommits`，若一笔没清完则当批删除 0 人、记录 `NullPruningTarget` 待下批继续，防止 UID 紧缩重排后旧提交错指他人（也允许在 `target == current` 时单独清孤儿队列）；二是校验裁员后免疫席位（含子网主关联 UID）占目标人数的比例严格低于 `MaxImmuneUidsPercentage`。清退可能改变留下者的 UID 编号。

## 命令

以下为子网管理操作，会改变链上状态。最后一行包含分批清退和切换，清退会改变参与者名单，不能当作查询使用。

```bash
btcli hparams set --netuid 1 --name epoch_consensus --value Null
btcli hparams set --netuid 1 --name max_allowed_uids --value 2500
btcli hparams trim-null --netuid 1 --switch-to-yuma    # 逐批裁员后切回
```

## 来源

- 官方：[Null consensus 指南](https://www.bittensor.com/docs/guides/null-consensus)，[Null 发布页](https://www.bittensor.com/releases/null-consensus)，[V495 发布页](https://www.bittensor.com/releases/v495-upgrade)
- 代码：[PR #3206](https://github.com/RaoFoundation/subtensor/pull/3206)

[^elect]: 源码：[v602 质押构成](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/staking/stake_utils.rs#L408-L500)、[筛选前后两种读数](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/epoch/null_epoch.rs#L288-L346)、[严格大于才换人](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/epoch/run_epoch.rs#L1334-L1343)、[各机制共用当选者](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/epoch/null_epoch.rs#L164-L178)。
[^row]: 源码：[v602 写入许可](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/weights.rs#L153-L162)、[活跃标记和空行处理](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/epoch/null_epoch.rs#L392-L426)、[有效权重及两种承诺队列](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/epoch/null_epoch.rs#L491-L569)。
[^round]: 源码：[v602 非空行与分红](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/epoch/null_epoch.rs#L425-L475)、[累计取整](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/epoch/run_epoch.rs#L66-L89)、[均分余数](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/epoch/null_epoch.rs#L106-L129)。
[^fund]: 源码：[v602 三笔预算](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/epoch/null_epoch.rs#L237-L256)、[零质押回退](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/epoch/null_epoch.rs#L405-L420)、[后续分配](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/run_coinbase.rs#L941-L995)、[Null 新旧路径状态根等价测试](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/tests/null_epoch_equivalence.rs#L8-L13)及[`#L209-L245`](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/tests/null_epoch_equivalence.rs#L209-L245)。
[^live]: 链上：同块读 `SubnetEpochConsensus`、`ValidatorPermit`、`MechanismCountCurrent`。见[复算方法](parameters.md#子网实际采用的共识)。
[^cap]: 源码：[v475 容量乘积](https://github.com/RaoFoundation/subtensor/blob/v475/pallets/subtensor/src/subnets/mechanism.rs#L100-L121)、[v495 区分共识](https://github.com/RaoFoundation/subtensor/blob/v495/pallets/subtensor/src/subnets/mechanism.rs#L518-L539)、[v602 单行上限](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/weights.rs#L164-L187)。官方：[保留旧行](https://github.com/RaoFoundation/subtensor/blob/v602/docs/guides/null-consensus.mdx#L49-L59)。
[^switch]: 源码：[模式切换](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/mechanism.rs#L549-L618)、[上一次 Yuma 结算块](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/epoch/run_epoch.rs#L644-L654)。
