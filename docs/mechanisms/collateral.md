# 注册押金

> **状态**：现行，子网主可选（v437 起，2026 年 7 月中下旬）  
> **核对**：v602 与主网区块 9,805,628（2026-12-26）
> **相关**：[UID 注册与淘汰](uid-registration.md)、[刷排放的手法史](../analysis/gaming.md)

注册报价用 TAO 表示，真正锁住的是 alpha。启用押金的子网会把部分注册费换成锁定质押，参与者后续获得奖励时，可以逐步恢复这部分质押的可取额度。释放已有押金不能再记一次收入。

| 参数 | 含义 | 默认 | 范围 |
|---|---|---:|---|
| `collateral_lock_share` p | 注册费中锁定的比例 | 0 | 0 至约 95% |
| `collateral_drain_ratio` k | 每赚 1 alpha 释放多少 | 1 | 0 到 10，不含 0 |

## 计算

设完整报价为 T，押金比例为 p，释放系数为 k。链上 p 用 16 位整数表示，除以 65,535 才是比例。注册时先按 TAO 算出要付多少。[^topup]

```text
不退部分 = (1 − p) × T
押金补款 = max(0, p × T − 旧押金按平滑价折算的价值)
本次实付 = 不退部分 + 押金补款
```

例如 T = 1 TAO、p = 75%，没有旧押金。假设兑换价格恰为 1 TAO 换 1 alpha，不计费用。锁定 0.75 alpha，其余 0.25 alpha 回收。未自设下限时，k = 1 需要挣到 0.75 alpha 才能全部释放；k = 0.2 则要挣 3.75 alpha。

## 重新注册还要交多少

假设在同一子网上用原来的 hotkey 和 coldkey 重新注册。报价 10 TAO，p 的原值为 39,321，即 60%，旧押金为 4 alpha。平滑价为每枚 1 TAO。

| 步骤 | 计算 | 结果 |
|---|---|---|
| 目标押金 | 10 × 60% | 6 TAO |
| 扣除旧押金价值 | 6 − 4 × 1 | 补 2 TAO |
| 加回不退部分 | 2 + 10 × 40% | 实付 6 TAO |
| 假设整笔换到 6 alpha | 6 × 2/6 | 新增押金 2 alpha |
| 新旧合计 | 4 + 2 | 锁定 6 alpha |

<figure class="diagram">
  <strong>报价 10 TAO，为什么只需再付 6 TAO？</strong>
  <div class="brace" style="--from: 0; --size: 60"><b>目标押金 6</b></div>
  <div class="slabs loose">
    <span class="rest" style="flex-grow: 4"><i>旧押金抵 4</i></span>
    <span class="said" style="flex-grow: 2"><i>补 2</i></span>
    <span class="cut" style="flex-grow: 4"><i><span>不退 4</span></i></span>
  </div>
  <div class="brace under" style="--from: 40; --size: 60"><b>本次付款 6</b></div>
  <figcaption>两个括号都包含中间的 2 TAO。左侧的 4 已经锁着，右侧的 4 这次要付，但不变成押金。</figcaption>
</figure>

旧押金按平滑价抵扣，新押金按实际成交拆分。若实付还是 6 TAO，只换到 5.94 alpha，则新增押金为 1.98 alpha。这个数只演示拆分，实际成交还要满足限价。事件 `CollateralLocked` 里的 `locked` 是本次新增，`total_locked` 是合计。

有补款时，还要过第二道价格检查。链把兑换限价设为当时现价的 105%，金额必须能整笔处理。它限制买 alpha 的成交价，和用户给[完整注册报价](uid-registration.md#同一块里谁先成功)设置的上限是两件事。[^trade]

## 规则细节

- k 在本次注册时记下，单独改参数不会立即改变旧记录。再次付费注册会重记 k，即使没有新增押金。
- 淘汰后押金不退也不罚，记录按子网、hotkey 与 coldkey 区分。
- 只等待时间流逝不会自动解锁押金。
- 矿工可以自愿加押（`add_collateral`），并设一个不放出的下限（`set_min_collateral`）。
- 链不会没收押金。验证者可以在链下规定“押金不足就不给分”，由评分代码执行。

官方给的常用组合：标准保证金 p = 75%、k = 1；评分容易被短期刷的子网 p = 83% 至 90%、k = 0.2 至 0.5。官方指南用按机器收押金的 Lium 式市场举例（25 alpha 是示例数字），[Lium 现行文档](https://docs.lium.io/llms-full.txt)写明已不再使用押金。

### 低于下限时，奖励先补押金

假设自设下限 5 alpha、k = 0.5、本轮矿工奖励 4 alpha。两条分支每轮只走一条。[^drain]

- 已经锁住 6 枚，最多能释放 1 枚。本轮释放 `min(6 − 5, 4 × 0.5) = 1`，锁定量降至 5，奖励另记。
- 只锁了 2 枚，先从奖励补足 3 枚，锁定量升到 5，剩余 1 枚按正常路径分配。同一轮不再释放。

验证者的补押和释放还用不同的基数。若总分红 4 枚，验证者自留 0.4 枚，缺口为 3，最多只能补 0.4，其他质押者的 3.6 不动。若已高于下限，计算释放速度时却用总额 4。

区块 9,805,628，仅 SN47、SN50、SN82、SN122 的 `CollateralLockShare` 大于零，其中 SN82 约为 95%，其余三个子网约为 50%。四个子网的 `CollateralDrainRatio` 均为 1。子网当前参数不能代表所有旧押金的快照。

### 账上明明有 100 枚，为什么加押 50 枚还要花 TAO

假设同一 coldkey 在一个非根子网拥有甲、乙两个 hotkey，各有 100 枚质押。没有借贷和原有押金。现在要给乙自愿加押 50 枚。先看乙这一笔能动多少，再看全子网总共能动多少。两项取小，才是可以从已有质押转成押金的上限。[^doublecheck]

| 信念锁当前占用 | 乙这笔可用 | 全子网可用 | 从乙原仓划入 | 还需另买 |
|---:|---:|---:|---:|---:|
| 80 | 100 | 200 − 80 = 120 | 50 | 0 |
| 160 | 100 | 200 − 160 = 40 | 40 | 10 |

第二行假定慢价为 0.1 TAO。程序用 `10 × 0.1 = 1 TAO` 计算买入预算。若没有可用 TAO，不能只加押前 40 枚就算成功。若资金和限价检查都通过，新增押金是 40 枚加实际买到的数量。慢价只用来计算预算，池子若只成交 9.8 枚，实际增加 49.8 枚。[^doublecheck]

反过来，设这个子网里这把 coldkey 已无信念锁，乙的 100 枚全是注册押金。甲的 100 枚虽然可用，撤乙时仍要满足乙自己这笔押金。换成另一个 coldkey 同样委托给乙，这笔押金又不会从对方持仓里扣。查余额时三个编号都要对上。

[^doublecheck]: 源码：[v602 单笔可用量与押金归属](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/collateral.rs#L152-L185)、[全子网可用量](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/staking/lock.rs#L799-L818)、[加押预检、购入与记账](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/collateral.rs#L610-L696)。

## 局限

锁定后持有的仍是 alpha。alpha 跌得多，押金的威慑也跟着跌。押金管不到不注册的合谋者，也管不到通过验证者漏洞拿分的人。

SN7 在 2026 年 10 月出过反例：该子网自建的押金由验证者判定赔付，验证者的一次代码回退让对手方伪造事件，把矿工的押金罚走了（单一来源，周报转述），见 [事件页](../events/2026-10-sn7-collateral.md)。那套机制属于子网自己，与本页的链上押金无关。

## 来源

- 官方：[Registration collateral](https://www.bittensor.com/docs/guides/mining/collateral)，[V437 发布页](https://www.bittensor.com/releases/v436-upgrade)
- 源码：[`collateral.rs`](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/collateral.rs)
[^topup]: [源码，v602，比例换算](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/collateral.rs#L35-L39)、[`get_collateral_topup_tao`](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/collateral.rs#L215-L253)、[扣款合计](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/registration.rs#L391-L405)。
[^trade]: [源码，v602，兑换限价](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/collateral.rs#L255-L274)、[整笔校验](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/collateral.rs#L305-L323)、[按实付拆分](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/collateral.rs#L355-L384)、[事件](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/collateral.rs#L432-L445)。源码：[没有新增押金时重记 k](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/collateral.rs#L340-L392)。
[^drain]: [源码，v437 已有双向结算](https://github.com/RaoFoundation/subtensor/blob/v437/pallets/subtensor/src/subnets/collateral.rs#L476-L525)、[v602，`settle_miner_collateral`](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/collateral.rs#L540-L591)、[源码，v602，矿工和验证者分别传入的金额](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/run_coinbase.rs#L813-L864)。
