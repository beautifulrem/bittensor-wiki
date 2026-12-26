# 子网生命周期

> **状态**：现行  
> **核对**：v602 源码；[参数速查](parameters.md)取自主网区块 9,805,628，测试网区块 8,743,980（2026-12-26）
> **相关**：[新子网的账](../analysis/new-subnet-economics.md)、[信念锁与易主](conviction.md)、[官方文档与代码不一致处](../reference/docs-vs-code.md)

开子网要区分三个时间点。申请入队时锁定报价，建网成功时开始算免疫期，启动后才开始积累发放。主网免疫期为 60 天。过期只意味着可能被替换，到期当天不会自动注销。

| 参数 | 主网 | 测试网 |
|---|---:|---:|
| 名额上限（不含根网） | 160 | 1,024 |
| 免疫期 | 432,000 块，60 天 | 864,000 块 |
| 最低锁定金 | 1 TAO | 1 TAO |
| 最近一次锁定金 | 144.91 TAO | 1 TAO |
| 两次注册的最短间隔 | 10,800 块，1.5 天 | 720 块 |
| 启动等待 | 0 | 0 |
| 现有子网 | 144 | 790 |

官方子网指南里的 128 个名额、180 天免疫期、1,000 TAO 最低锁定金都是旧值。

## 锁定金

每次注册后价格翻倍，再线性回落：

```text
每块降幅 = ⌊上次价格（rao）/ 14,400⌋
报价 = max(最低价, 2 × 上次价格 − 每块降幅 × 经过块数)
```

图中按连续值估算。实际先取每块降幅的整数部分。例如上次付了 100 TAO，每块降 `⌊100,000,000,000 ÷ 14,400⌋ = 6,944,444` rao。无人再注册时，过 14,400 块，报价是 100.0000064 TAO。若还没有上次注册块，起价不翻倍。2026 年 12 月 24 日前取样的 26 次注册，实际支付过 86 至 262 TAO。[^price]

新注册的锁定金进入本子网的兑换池，成为初始 TAO。旧资料说的“注销时退款”只涉及特定时期注册的子网，见下文的两个区块分界。

<figure class="diagram trend">
  <strong>注册后锁定金的回落 · TAO</strong>
  <div class="plot">
    <svg viewBox="0 0 600 100" preserveAspectRatio="none" aria-hidden="true">
      <path d="M0 0L300 50L597 99.5L600 99.5V100H0Z" fill="currentColor" opacity=".09"/>
      <path d="M0 0L300 50L597 99.5L600 99.5" fill="none" stroke="currentColor" stroke-width="2.5" vector-effect="non-scaling-stroke"/>
    </svg>
    <span style="left: 0%; --level: 0%"><b>200</b>刚注册</span>
    <span style="left: 50%; --level: 50%"><b>100</b>第 2 天</span>
    <span style="left: 100%; --level: 99.5%"><b>1</b>第 4 天</span>
  </div>
  <figcaption>假设上次支付 100 TAO，之后无人注册。报价翻倍后线性回落，最低 1 TAO。主网还要间隔 1.5 天才能再注册。</figcaption>
</figure>

## 注册时链上会建立什么

- 一个 netuid，和归注册者所有的子网主 hotkey；
- 一个兑换池，TAO 侧等于锁定金，alpha 侧按全网子网价格的中位数配出，流通量为 0；
- 一套默认参数，见 [参数速查](parameters.md)；
- 链尝试为子网主 hotkey 安排根网验证者作父节点。这一步失败也可能建网成功，不能把它当成已获委托的保证。[^added]

### 编号还在清理时

v3.2.8-320 的旧流程能在注册时直接复用被注销子网的编号。v602 把清理中的编号也算作占位。假设上限为 4，已经有 3 个子网和 1 个正在清理的编号。若无人排队，新申请等这个编号即可；若已有 1 人排队，这个编号已有人等，再来一人就需要另选可注销的子网。没有合格候选时返回 `SubnetLimitReached`。[^queue]

以下用缩短的免疫期举例，主网参数见页首表格。

| 区块 | 发生的事 | 哪个计时开始 |
|---:|---|---|
| 100 | 发出 `NetworkRegistrationQueued`，锁定金被托管，记下价格中位数 | 下一位申请人的报价已经更新 |
| 110 | 建网成功，发出 `NetworkAdded` | 开始算假设的 20 块免疫期，报价不再翻倍 |
| 118 | 主动启动，交易开启 | 首个发放块记为 119 |
| 130 | 免疫结束 | 满员注册时可以成为候选，即使一直未启动也一样 |

队首若仍缺名额，会继续等。若因其他错误建网失败，链尝试退款，退款成功才从队列撤销申请。[^process]

### 排队时的价格和建网时的价格

接上表。假设块 100 入队时记录的价格中位数为 0.025 TAO，实际托管 100 TAO。到块 110 建网时，中位数已变成 0.04 TAO。用哪一个建池？[^queuedprice]

| 量 | 从哪里取 | 本例 |
|---|---|---:|
| 初始 TAO 储备 | 实际支付的锁定金 | 100 TAO |
| 初始 alpha 储备 | 用入队时记录的中位数换算，最小单位向下取整 | 约 100 ÷ 0.025 = 4,000 枚 |
| 若误用建网时的中位数 | 100 ÷ 0.04 | 只会算出 2,500 枚 |

再设新编号为 7，tempo 为 360。建网时写入的 `LastEpochBlock` 为 `110 − (7 mod 360) = 103`。103 甚至早于这个子网的创建时间。它给调度器安排错开的起点，不能当作新网已经结算过一轮的证据。历史索引要把注册块和 netuid 放在一起。[^queuedprice]

[^queuedprice]: 源码：[v602 保存入队信息](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/subnet.rs#L305-L337)、[队首取出建网](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/dissolution.rs#L1183-L1229)、[初始储备](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/subnet.rs#L461-L483)、[错开调度起点](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/subnet.rs#L560-L564)。

## 启动

`btcli tx start-call --netuid <n>` 打开 alpha 交易和排放。主网没有等待时间，也没有截止日期。免疫期从注册算起，拖着不启动等于浪费免疫期，慢线价格也要到启动后才开始走。

启动后头几周 TAO 收入可能接近零，取决于能否过价格门槛。原因在 [子网份额](subnet-share.md#第一步资金成熟度折扣)：锁定金也算未成熟资金，折扣要几周才消退。

一个实际样本是 SN134。区块 9,805,628 读到它在 9,660,010 注册，首个发放块为 9,763,166。两者相隔 103,156 块，按每块 12 秒折算约 14.3 天。这段时间已用掉免疫期的约四分之一。仅凭这两个高度无法推断团队为什么等待。[^start]

### 未启动时哪条价格线会动

每块的更新循环会访问动态子网。真正分支发生在读 `FirstEmissionBlockNumber` 时。还没有这项记录，函数只更新篮子价格保护用的快线就返回。慢线不积累启动前的报价历史。启动调用写入下一块的高度，之后慢线才按首个发放块计算步长。[^beforestart]

因此在上例中，块 110 至 117 即使观察到快线在变化，也不能把这段时间加到慢线的年龄上。与此同时，注册免疫期已经消耗了 8 块。要判断是否有排放，还得看该块是否符合[发放资格](subnet-share.md#谁有资格)。

[^beforestart]: 源码：[v602 每块更新入口](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/block_step.rs#L106-L128)、[缺少首发高度时的提前返回](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/staking/stake_utils.rs#L100-L126)、[启动时写入下一块](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/subnet.rs#L632-L660)。

## 注销

触发条件有二：有人注册而名额已满；根权限主动移除。调低上限本身不会立即注销子网。候选是过了免疫期、平滑价格最低的子网，这里用的是没有打过资金折扣的价格。价格相同时，先注册的先走。

`NetworkRemoved` 表示已经从活跃名单移除。状态先到 `PendingDissolution`，轮到清理后进入 `Dissolving`。当块处理额度不够时，工作会延续到后面几个块。看到移除事件不代表持有人已收到清算款。[^dissolve]

1. 池中的 TAO 按持有量分给持有人和链买下的 alpha；2026-06-04（区块 8,334,450）之后注册的子网，池内 alpha 也参与分母。属于链的那份回到链上。
2. 持有人应得的 TAO 直接进 coldkey 余额。
3. 注册押金、信念锁记录、Gamma、参数全部删除。
4. netuid 可以被后来者使用，新主人与旧子网没有关系。

### 先看注册块，再算清算款

| 判断的事 | 比较哪条线 | 恰好在分界块注册 |
|---|---|---|
| 旧子网主能否计退款 | 注册块严格早于 6,573,966 | 不计 |
| 分配给持有人时，池内 alpha 是否计入分母 | 注册块严格晚于 8,334,450 | 不计入 |

旧子网主的退款基数从锁定金扣去累计分成按清算价格折算的价值，最低为零。缺少累计分成记录时有旧算法回退。最终还要看尾差和可转余额。[^refund]

假设没有待处理的借贷和篮子仓位，可分配池额为 120 TAO。普通持有人合计 80 alpha，甲有 10，协议另有 20，池内还有 50。比较两次假设的注册日期，清算时的储备完全相同。

- 在区块 8,334,450 注册，甲分到 `120 × 10 ÷ (80 + 20) = 12` TAO。
- 晚一块注册，甲分到 `120 × 10 ÷ (80 + 20 + 50) = 8` TAO。

分界取决于注册日。实际要用结算时可分配的金额，不能直接把注销前行情页显示的市值按比例分掉。先卖出和等待清算也有不同的滑点与分母。[^pot]

## 子网主能做什么、不能做什么

能改的参数、每次修改的间隔见 [参数速查](parameters.md)。做不到的有：增发 alpha，暂停别人卖出，退回锁定金，阻止别人开同类子网。

可以转让：换 coldkey，整个账户一起搬。换子网主 hotkey 不改变所有权。[ORO 事件](../events/2026-07-oro-theft.md) 之后常见的建议是把所有权放进硬件多签。

也可以众筹租约：一群人凑锁定金，指定受益人经营，参与者按出资分成。租约型子网的 owner 份额至少 18%。

## 开子网前要准备的东西

这份清单是本 wiki 的建议，部分内容来自官方指南：

1. 在测试网跑通注册、评分、发奖整个流程。
2. 公开验证者代码，写清评分公式、数据来源、更新频率。
3. 找到至少一个外部验证者愿意运行。
4. 设定 `min_burn`，免得注册费低到能被一人占满席位。
5. 设好链上身份：名称、仓库、网站、联系方式。
6. 子网主 coldkey 放硬件或多签，日常操作用代理。
7. 想好没有合格矿工时奖励去哪：销毁、回收还是继续发。

## 沿革

| 日期 | 变化 |
|---|---|
| 2023-10-02 | 主网开放子网，名额 12 个（发布前由 9 改为 12），同月提到 32，由根网投票分配排放 |
| 2025-02-13 | dTAO：每个子网有代币；同时取消按排放注销 |
| 2025-09-25 | v3.2.8：恢复注销，按价格排序；名额 128，免疫 4 个月 |
| 2026-10-13 | 免疫期由 120 天缩为 60 天，管理密钥直接修改 |
| 2026-11-09 至 16 | 锁定金回落加快，注册间隔缩为 1.5 天 |
| 2026-11-23 | 名额 128 改为 160，见 [事件页](../events/2026-11-limit-160.md) |

## 来源

- 源码：[`subnets/subnet.rs`](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/subnet.rs)，[`coinbase/root.rs`](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/root.rs)，[`staking/remove_stake.rs`](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/staking/remove_stake.rs)
- 官方：[Subnets](https://www.bittensor.com/docs/guides/subnets)
- 链上：区块 9,805,628 的 `SubnetLimit`、`NetworkImmunityPeriod`、`NetworkLastLockCost`、`NetworkRegistrationStartBlock` 和 `TaoInRefundDeploymentBlock`。
[^price]: 源码：[源码，v602，`get_network_lock_cost`](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/root.rs#L303-L327)。
[^added]: 源码：[父节点与建网事件](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/subnet.rs#L514-L539)。
[^queue]: 源码：[源码，旧版直接复用](https://github.com/RaoFoundation/subtensor/blob/v3.2.8-320/pallets/subtensor/src/subnets/subnet.rs#L177-L186)、[v602，`do_register_network`](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/subnet.rs#L260-L303)。
[^process]: 源码：[源码，v602，入队](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/subnet.rs#L305-L337)、[队首处理](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/dissolution.rs#L1183-L1235)、[建网计时与初始储备](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/subnet.rs#L419-L484)、[建网事件](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/subnet.rs#L534-L539)。
[^start]: 源码：[源码，v602，`do_start_call`](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/subnet.rs#L632-L660)、[`get_network_to_prune`](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/root.rs#L394-L425)。链上：`NetworkRegisteredAt`、`FirstEmissionBlockNumber`，netuid 134。
[^dissolve]: 源码：[源码，v602，`do_dissolve_network`](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/dissolution.rs#L185-L212)、[`remove_data_for_dissolved_networks`](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/dissolution.rs#L726-L775)。
[^refund]: 源码：[源码，v602，退款计算与实际可付上限](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/staking/remove_stake.rs#L617-L692)、[分母分界](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/staking/remove_stake.rs#L710-L753)。
[^pot]: 源码：[源码，v602，累计实际仓位](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/staking/remove_stake.rs#L796-L815)、[按比例分配与尾差](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/staking/remove_stake.rs#L940-L1013)。
