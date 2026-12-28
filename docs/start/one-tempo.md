# 一个 tempo 里发生了什么

> **状态**：现行  
> **核对**：v602，主网区块 9,805,628（2026-12-26）
> **相关**：[子网份额](../mechanisms/subnet-share.md)、[子网内部拆分](../mechanisms/emission-split.md)、[Yuma 共识](../mechanisms/yuma.md)

矿工的显卡每分钟都在工作，奖励却要等到结算时才分。链每出一个块就给子网记一笔账，到期再按评分把累积的奖励分给参与者。

两次自动结算之间的间隔参数叫 **tempo**，一次结算叫 **epoch**。下面这个出租显卡的子网采用默认间隔 360 块。按每块 12 秒算，一轮约 72 分钟。

<figure class="diagram cycle">
  <strong>一个默认结算周期</strong>
  <div class="ticks" aria-hidden="true"></div>
  <div class="moments">
    <span><b>0 分钟</b>起点</span>
    <span><b>36 分钟</b>180 块</span>
    <span><b>72 分钟</b>360 块</span>
  </div>
  <figcaption>每格代表 10 块，按每块 12 秒计算。先累计待发奖励，周期结束时结算，排队可能让结算稍晚。</figcaption>
</figure>

## 每个块都做的事

假设上次成功结算在区块 1,080，下一次正常到期在 1,440。这一轮从 1,081 算到 1,440，两头都算，共 360 块。链先记第 1,440 块的钱，再结算。

1. **算全网的 TAO。** 链在区块开始时计算[新发行量](../mechanisms/issuance.md)，并尝试揭示已到期的评分。预计排不上本块结算的子网，本块会跳过自动揭示。
2. **算子网的 TAO 预算。** 假设本块发行 0.5 TAO，子网[份额](../mechanisms/subnet-share.md)为 2%，得到 0.01 TAO。这笔钱用来[配池和买入](../mechanisms/alpha-pool.md)，不会再发一遍给矿工。
3. **另算给参与者的 alpha。** 假设每块铸出 1 枚。按[拆分向量](../mechanisms/emission-split.md)处理本块的销毁和回收，把其余各项分别记入待发账户。
4. **检查本块轮到谁。** 所有非根子网都要检查到期时间，即使本块没有新奖励，也可能有此前累积的金额要发。
5. **更新状态。** 处理到期子网后，链还要处理篮子待入账队列、池税，再更新平滑价格和根比例。[^block]

## 每个 tempo 做一次的事

哪台 GPU 在线、速度多快，验证者在链下测。测量频率由子网定。开启[提交揭示](../mechanisms/commit-reveal.md)后，这一轮采用的可能是几轮前提交的分数。例如已完成第 12 轮，本块即将进入第 13 轮，延迟为 2，链就查标为第 11 轮的那批评分。每套机制分别查自己的队列。

轮到本子网时，链先检查同一 hotkey 有没有重复占用不同席位。检查通过，取出待发额，检查[易主条件](../mechanisms/conviction.md)，再按各机制的评分分配。若本轮成功换主，发奖时读到的已是新主人。[^sequence]

在 [Yuma](../mechanisms/yuma.md) 下，本轮计票用已有的许可名单。新的名单会按当前质押重算，汇总各机制结果后写回。普通验证者刚进新名单，不会给已经结束的这一轮补上一票。

## 数字走一遍

假设本轮每块都正常记账，没有额外销毁、回收或 Gamma 分配。子网使用默认比例的近似值，根网每块都满足发放条件，基线稳定在总额的 5.4%。忽略最小单位取整。

| 结算前的预算 | 每块 alpha | 360 块合计 |
|---|---:|---:|
| 子网主 | 0.18 | 64.80 |
| 矿工 | 0.41 | 147.60 |
| 根网分红，抽成前 | 0.054 | 19.44 |
| 本地分红，抽成前 | 0.41 − 0.054 | 128.16 |
| 合计 | 1 | 360.00 |

### 矿工甲的两份成绩单

假设子网用两套机制，算力和在线率各占一半。两场各分到 73.8 枚矿工预算。算力比赛中有两名有效验证者，质押占比为 60% 和 40%。只给甲乙两台机器打分，普通 Yuma，门槛约一半。

| 验证者 | 给甲 | 给乙 | 削平后给甲 | 削平后给乙 |
|---|---:|---:|---:|---:|
| 占 60% | 0.50 | 0.50 | 0.50 | 0.50 |
| 占 40% | 0.25 | 0.75 | 0.25 | 0.50 |

两列上限都是 0.50。甲的加权和是 `0.6 × 0.5 + 0.4 × 0.25 = 0.4`，乙是 0.5。除以合计 0.9，甲占 4/9，乙占 5/9。在线率比赛另算，假设最终甲占 1/3，乙占 2/3。

| 矿工 | 算力 | 在线率 | 合计 alpha |
|---|---:|---:|---:|
| 甲 | 32.8 | 24.6 | 57.4 |
| 乙 | 41.0 | 49.2 | 90.2 |

<figure class="diagram">
  <strong>两场各发 73.8 枚，谁在哪场拉开差距？</strong>
  <b>算力</b>
  <div class="slabs loose">
    <span class="rest" style="flex-grow: 32.8" data-k="1"><i></i>甲 32.8</span>
    <span class="lead" style="flex-grow: 41.0; grid-template-columns: 32.8fr 8.2fr" data-k="2"><i class="said"></i><i class="paid"><b>+8.2</b></i>乙 41.0</span>
  </div>
  <b>在线率</b>
  <div class="slabs loose">
    <span class="rest" style="flex-grow: 24.6" data-k="1"><i></i>甲 24.6</span>
    <span class="lead" style="flex-grow: 49.2; grid-template-columns: 24.6fr 24.6fr" data-k="2"><i class="said"></i><i class="paid"><b>+24.6</b></i>乙 49.2</span>
  </div>
  <figcaption>每条都是同样多的 alpha，蓝色是乙比甲多出的部分。乙合计领先 32.8 枚，其中四分之三来自在线率这场比赛。</figcaption>
</figure>

两人合计 147.6，正好用完矿工预算。若甲自设的[注册押金](../mechanisms/collateral.md)还差 2 枚，先补 2，余下 55.4 按正常路径计入质押。若收款的是子网主关联 hotkey，另有[奖励扣除](../mechanisms/emission-split.md#发给子网主-uid-的矿工奖励)规则。[^miner]

### 质押占六成，能否直接拿六成分红

不能。验证者还要看各矿工的本轮份额和过去的评分记录。链算出每人的权重后，按本地和根网质押来源分账。假设其中一位最后分到本地毛分红 50 枚，抽成 10%，没有押金缺口。先留给验证者 5 枚，另外 45 枚分给已有质押份额。[^div]

根网的 19.44 枚也是毛预算。扣除抽成后，待存入各[根网篮子](../mechanisms/root.md)的分红先排队。链每块至多处理一位 hotkey 的待存款，同一位可以合并多个子网。子网这一轮结束，篮子入账可能还没完成。

想继续算个人收益，接着看[小林怎样分到这 45 枚中的一部分](one-tao.md#小林的分红)。先试着把自己的份额设为 1%，再算换回多少 TAO。

### 把六成质押代入两版分红

回到算力比赛，只看这场比赛里两名验证者的相对分红。设旧记录为空、β = 1、两人固定更新率相同且大于零，忽略定点截断。先遮住下面的答案，试着用矿工甲的 4/9 和矿工乙的 5/9 还原两个人的贡献。

| 验证者 | 质押 | 削平后给甲、乙 | 质押乘削平后的两格 |
|---|---:|---|---|
| 小周 | 60% | 0.50、0.50 | 0.30、0.30 |
| 小陈 | 40% | 0.25、0.50 | 0.10、0.20 |

[第 2 版](../mechanisms/yuma-2.md#为什么第一轮能用行和验算)用最右列分摊每名矿工的贡献。小周在甲列占 `0.30 ÷ 0.40 = 3/4`，在乙列占 `0.30 ÷ 0.50 = 3/5`。因此小周占 `3/4 × 4/9 + 3/5 × 5/9 = 2/3`，约 66.67%。

[第 3 版](../mechanisms/yuma-3.md#三个人的分红逐格复算)先看未乘质押的两格。小周在甲列占 `0.50 ÷ 0.75 = 2/3`，乙列占一半。两列合起来是 `2/3 × 4/9 + 1/2 × 5/9 = 31/54`，另一人占 23/54。最后乘质押，比例变成 `31 × 0.6 ∶ 23 × 0.4 = 93∶46`。小周占 93/139，约 66.91%。

这两版都只用到了算力比赛的票。在线率比赛虽然知道矿工结果为 1/3 和 2/3，却缺少每位验证者的原票和历史。仅凭矿工成绩单，不能继续推出小周在两场合起来能领多少，更不能把上文举例的 50 枚当成推算结果。

### 一张有效票也没有

假设两套机制都没有留下可用的矿工评分。两条结算路径的区别在这里最明显。

- **Yuma**。矿工激励为零，例中本地分红预算变成 `147.60 + 128.16 = 275.76`。在无正常得分时先按活跃有效质押回退，若没有再看过滤后的质押。最终无人可领的部分回收。
- **[Null](../mechanisms/null.md)**。若有正质押，空行对应的 73.8 枚仍给所有已注册 UID 均分。假设有 4 个 UID，则每套先分到每人 18.45 枚，再剔除要销毁或回收的子网主关联奖励。若全体质押为零，本地分红也并入矿工预算，根网预算不并入。[^fallback]

## 结算不会同时发生

### 为什么有的资料写 361 块

v422 的旧公式是 `tempo − ((当前高度 + netuid + 1) mod (tempo + 1))`。结果为 0 的块触发结算。参数为 360 时，整条序列每 **361** 块重复一次。v423 把第一次到期时间对齐旧公式，此后改从 `LastEpochBlock` 起算。[^tempo]

假设迁移时高度为 1,000，子网 1 还差 `360 − (1,002 mod 361) = 80` 块，子网 2 还差 79 块。没有其他触发或延期时：

| 子网 | 继续用旧公式 | 按新公式 |
|---|---|---|
| 1 | 1,080 → 1,441 | 1,080 → 1,440 |
| 2 | 1,079 → 1,440 | 1,079 → 1,439 |

新注册的子网还会错开起点。若子网 17 在第 10,000 块注册，默认周期为 360，调度起点写成 `10,000 − (17 mod 360) = 9,983`，首次自动到期为 10,343。开始积累奖励则要查[何时启动](../mechanisms/subnet-lifecycle.md#启动)。

### 到期、延期与跳过

主网本次取样的 `MaxEpochsPerBlock` 为 2。若甲、乙、丙同时到期，假设遍历顺序为甲乙丙，输入都正常，下一块没有新竞争者：

| 模式 | 第 1,440 块 | 第 1,441 块 |
|---|---|---|
| 都是 Yuma | 甲、乙结算，丙延期 | 丙结算 |
| 只有丙是 Null | 丙优先，本块名额收紧到 1 | 甲、乙结算 |

v482 已加入到期 Null 优先的规则。第一种情况下，若丙上次在第 1,080 块结算、每块都记 1 枚，这轮累计了 361 枚。多出的一块来自排队。下一次正常到期是 `1,441 + 360 = 1,801`。一个子网使用多套机制也只占一个结算名额。[^limits]

| 处理结果 | 待发金额 | 调度起点与轮次 |
|---|---|---|
| 名额已满，`EpochDeferred` | 保留，下块再试，仍可能推迟 | 都不动 |
| 输入异常，`EpochSkipped` | 保留，等待补试 | 起点更新，轮次加 1 |
| 正常执行 | 取出并分配 | 起点更新，轮次加 1 |

v438 起，距上次成功结算的计数大于本子网的 tempo 时，也可触发补试。假设第 360 块刚好跳过，第 361 块输入已修复且有名额，便能再试。计数最高只到 `tempo + 1`，无法据此还原更长的等待时间。[^retry]

### 调整周期与提前结算

v602 允许子网主在管理窗口和限频条件内把周期设在 360 至 50,400 块之间。调整会重设调度起点，已有待发金额保留。关闭提交揭示、没有待处理请求且离自动到期还足够远时，还可申请提前结算。假设在第 1,200 块申请，冻结窗口为 10 块，先排到 1,210，届时仍可能因为名额不足而延期。[^manual]

## 自己看一次

```bash
btcli query epoch-status --netuid 1      # 离下次结算还有几块
btcli query metagraph --netuid 1         # 上次结算后的份额
btcli subnets emission show --netuid 1   # 拆分向量和根网基线
```

区块 9,805,628，144 个非根子网有 140 个的 `Tempo` 是 360。SN1 的实际值为 99，SN18、SN19、SN38 分别是 1,800、7,200、1,440。代码限制子网主能新设的范围，不能据此断言所有已存配置都在范围内。

`epoch-status` 显示的是预计时间。如果自动到期块已经过去，待处理高度又排到了下一块，查询仍可能显示剩余 0 块。查一次结算是否成功，结合事件和记录最后成功处理高度的 `LastMechansimStepBlock`（沿用链上的拼写）判断。[^read]

[^block]: 源码：[`block_step_for`](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/block_step.rs#L12-L54)、[延期跳过自动揭示](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/block_step.rs#L183-L196)、[v602 `run_coinbase_for` 先记后取](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/run_coinbase.rs#L96-L135)、[配池及买入预算](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/run_coinbase.rs#L327-L372)。
[^sequence]: 源码：[v602 轮次预读](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/weights.rs#L1667-L1678)、[按轮次选取提交](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/reveal_commits.rs#L39-L67)、[v602 重复检查](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/epoch/run_epoch.rs#L1992-L2003)、[取款与易主](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/run_coinbase.rs#L600-L638)、[发放时读取子网主](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/run_coinbase.rs#L740-L772)。
[^miner]: 源码：[v602 预算拆分](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/mechanism.rs#L777-L805)、[分机制执行并按 hotkey 合计](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/mechanism.rs#L859-L934)、[v602 中位数、削平和归一化](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/epoch/run_epoch.rs#L995-L1019)、[v602 扣留和入账](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/run_coinbase.rs#L785-L841)。
[^div]: 源码：[按来源分账](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/run_coinbase.rs#L960-L1023)、[抽成及质押池](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/run_coinbase.rs#L854-L900)、[v602 根网分红入队](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/run_coinbase.rs#L910-L938)、[每块轮转处理](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/staking/basket_flush.rs#L369-L396)。
[^fallback]: 源码：[v602 Yuma 零分回退](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/epoch/run_epoch.rs#L1151-L1162)、[全零不分](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/epoch/run_epoch.rs#L62-L89)、[剩余预算和回收](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/run_coinbase.rs#L1070-L1091)、[分项预算](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/epoch/null_epoch.rs#L231-L258)、[空评分或无质押](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/epoch/null_epoch.rs#L405-L438)。
[^tempo]: 源码：[`blocks_until_next_epoch` 实际返回值](https://github.com/RaoFoundation/subtensor/blob/v3.4.7-422/pallets/subtensor/src/coinbase/run_coinbase.rs#L1030-L1054)、[v423 迁移计算](https://github.com/RaoFoundation/subtensor/blob/v3.4.8-423/pallets/subtensor/src/migrations/migrate_dynamic_tempo.rs#L66-L99)、[新公式](https://github.com/RaoFoundation/subtensor/blob/v3.4.8-423/pallets/subtensor/src/coinbase/run_coinbase.rs#L1086-L1118)、[v602 `init_new_network`](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/subnet.rs#L543-L565)。
[^limits]: 官方：[v482](https://github.com/RaoFoundation/subtensor/releases/tag/v482)。源码：[Null 优先](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/run_coinbase.rs#L494-L517)、[延期状态](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/run_coinbase.rs#L568-L598)、[下一轮起点](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/run_coinbase.rs#L636-L652)。
[^retry]: 官方：[v438](https://www.bittensor.com/releases/v438-upgrade)。源码：[v438 补试条件](https://github.com/RaoFoundation/subtensor/blob/v438/pallets/subtensor/src/coinbase/run_coinbase.rs#L1156-L1170)、[v602 调度三种结果](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/run_coinbase.rs#L568-L652)、[补试条件](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/run_coinbase.rs#L1293-L1307)。
[^manual]: 源码：[v602 周期范围](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/lib.rs#L2972-L2980)、[设置条件](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/tempo_control.rs#L16-L44)、[只改周期和起点](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/utils/misc.rs#L154-L160)、[`do_trigger_epoch`](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/tempo_control.rs#L84-L125)。
[^read]: 源码：[成功高度](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/run_coinbase.rs#L656-L680)、[v602 查询字段](https://github.com/RaoFoundation/subtensor/blob/v602/sdk/python/bittensor/reads/epochs.py#L101-L131)、[预计高度](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/run_coinbase.rs#L1326-L1345)。主网读数按[归档节点示例](../mechanisms/parameters.md#子网实际采用的共识)查询 `Tempo`。
