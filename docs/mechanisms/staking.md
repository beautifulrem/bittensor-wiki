# 质押与兑换池

> **状态**：现行  
> **核对**：v602，区块 9,805,628（2026-12-26）
> **相关**：[alpha 与兑换池](alpha-pool.md)、[根网与篮子](root.md)、[信念锁与易主](conviction.md)、[MEV 防护与限价单](mev-and-orders.md)

质押到子网是一次兑换：TAO 换成 alpha，挂在所选验证者的 hotkey 下。质押到根网（netuid 0）不经过兑换，按面值进出。成功撤出后，换得的 TAO 进入可用余额。能撤多少，还要看占用、限价与根网的等待期参数。读本页前建议先看 [alpha 与兑换池](alpha-pool.md) 和 [子网内部拆分](emission-split.md)；读完后能算清验证者分红怎样通过链上份额池落到个人仓位，以及在不同资金规模下手续费、抽成与滑点谁占大头。

## 分红怎样落到个人账户：份额池（SharePool）

一位大验证者名下可能挂着几千个质押者的 `coldkey`。如果每个结算周期（`tempo`）链都要遍历几千个账户逐笔加余额，出块耗时很快就会超限。因此 Subtensor 为每一对 `(hotkey, netuid)` 设立了一座类似开放式基金净值账本的**份额池**（`SharePool`）：[^sharepool]

| 存储项 | 角色 | 结算分红时变不变 |
|---|---|---|
| `TotalHotkeyAlpha(hotkey, netuid)` | 该验证者在本子网托管的 alpha 总资产（单位 `rao`） | 每轮加进全体质押者净分红，一次写入生效 |
| `TotalHotkeySharesV2(hotkey, netuid)` | 该池已发行的总抽象份额（`SafeFloat` 浮点） | 分摊质押者净分红时**不变**；只在有人增减仓或验证者领抽成时增减 |
| `AlphaV2(hotkey, coldkey, netuid)` | 单个质押者持有的抽象份额 `s_u` | 持仓不动时**完全不改写** |

查询任一质押者当前拥有多少 alpha 时，链按 `floor(TotalHotkeyAlpha × s_u / TotalHotkeySharesV2)` 实时折算。由于存入时 `s_u` 按不突破总分母的原则截断、读出时再向下取整，刚存入立刻读取余额偶尔会比 `StakeAdded` 事件少 `1 rao`；全额退出时应使用 `all` 入口（触发 `withdrawal_drains_member` 清空尾差），不要拿事件里的数字硬填。

### 手算一轮：简化模型与 v602 真实入账顺序的微小差异

接续 [小林的 1 TAO](../start/one-tao.md#小林的分红) 算例。结算前，所选验证者池内共有 `TotalHotkeyAlpha = 1,000` 枚 alpha、总份额 `1,000` 份，其中小林持有 `10` 份（占 `1%`）。本轮结算该验证者分得 `50` 枚本地毛分红，验证者抽成（`Delegates`）设为 `10%`（无注册押金缺口）：

1. **先切抽成与余数**：`split_dividend_take` 先算验证者抽成 `take = floor(50 × 10%) = 5` 枚，质押者净分红用减法 `50 − 5 = 45` 枚求余，确保 `5 + 45` 与总额逐 `rao` 守恒。
2. **一阶简化近似**：直接按结算前 `1%` 占比估算，小林分得 `45 × 1% = 0.45` 枚，仓位变为 `10.45` 枚。当验证者总池远大于单轮抽成时，这个口算值已经足够接近。
3. **v602 真实两步执行顺序**：`run_coinbase.rs` 先把 `5` 枚抽成当作验证者本人（`owner coldkey`）的一笔单人增仓调用 `update_value_for_one`，按当前 `1 ∶ 1` 净值给验证者新铸 `5` 份抽象份额，此时池子变为 `TotalHotkeyAlpha = 1,005`、总份额 `1,005` 份；**紧接着**才调用 `update_value_for_all(45)` 把 `45` 枚净分红加进总资产，使 `TotalHotkeyAlpha` 升至 `1,050`、总份额保持 `1,005` 份。按公式折算，小林的精确持仓为 `1,050 × (10 / 1,005) ≈ 10.44776` 枚（净得约 `0.44776` 枚，余下 `0.00224` 枚摊到了验证者刚铸出的那 `5` 份抽成份额上）。

### 链上实测质押收益率（`SubnetStakerYieldEma`）怎样防刷

自 v508/v602 引入做空利率锚定后，链在每轮结算结束时还会记录该子网全体本地质押者拿到的扣抽成后净分红总和 `paid`，按年化基点写入 7 天半衰期的 `SubnetStakerYieldEma`（以 `10⁹` 纳基点保存，防止小步长向上取整丢失）。分母不取结算那一刻的瞬时总质押，而取**本轮 tempo 期间每块采样到的峰值** `SubnetStakerYieldStakePeak`，年化块数取距上次实际结算的真实块差 `now − LastMechansimStepBlock`。这样大户无法在结算前 1 块撤出质押做小分母、人为哄抬链上显示的年化收益率。例如主网区块 `9,805,628` 的 SN51，该指标读数为 `2,330 bps`（年化 `23.30%` alpha 本位收益率）。[^yield]

## 费用与限制

| 项目 | 数值 |
|---|---|
| 兑换费 | 本次取样 33/65,535，约 0.05%，从输入一侧扣，付给出块节点 |
| 跨子网移动 | 走两个池子，只收一次兑换费 |
| 同子网换验证者 | 不兑换，无兑换费，无滑点 |
| 质押净输入下限 | 0.002 TAO，毛输入还要覆盖费用 |
| 单笔上限 | 不超过池中 TAO 的 1,000 倍 |
| 验证者抽成 | 0 至 18%，默认 18%；下调随时，上调每 216,000 块一次 |

对小额质押者，抽成和滑点是主要成本。抽成按分红计，与本金无关。

### 10 TAO 里有多少参与定价

v600 可以给各子网单独定兑换费率，v601 又把全网后备值改成可调。有单独设置时用 `Swap.FeeRate`，否则用 `DefaultFeeRateStore`。区块 9,805,628 的后备值为 33，144 个非根子网的费率字段都读到 33。相同的读数不能证明每个子网都手动设过。[^fee]

输入 10 TAO 时，费用约为 `10 × 33 / 65,535 ≈ 0.00504` TAO，约 9.99496 TAO 进入定价。反过来卖 alpha，费用也从输入的 alpha 扣。验证者抽成则发生在分红时。

恰好提交 0.002 TAO 不保证成功。预检要求金额覆盖最低质押和相应费用，模拟成交后还会检查净输入达到下限、输出不为零。允许部分成交也不能绕过这道检查。[^min]

### 根网的等待期

主网取样时 `RootStakeUnlockInterval = 0`，这道时间限制关闭。若设为 100 块，第 1,000 块变动过的同一对 coldkey 和 hotkey，最早第 1,100 块才能过时间检查。领分红再存回根网会重新计时，直接赎回到自由余额则是[另一条路径](root.md#领取)。借贷担保占用的本金另受锁定限制。[^wait]

## 滑点怎么估

池子接近恒定乘积。买入金额占池中 TAO 的 1%，成交均价约高出现价 1%，成交后现价约高出 2%。小池子很容易超过这个比例：2026 年 12 月的一次抽样里，区块 9,791,781 时最小的几个子网池不到 100 TAO。

`btcli` 的质押命令默认带 5% 的价格保护，超过就整笔失败。v447 已能在同一个 hotkey 下限价换子网，v448 又增加了同时更换 hotkey 和子网的限价移动。自己拼交易时要用 `*_limit` 系列，普通的 `add_stake` 没有价格上限。

```bash
btcli query quote-stake --netuid 1 --amount-tao 100 --json   # 先报价
btcli tx add-stake --hotkey <ss58> --netuid 1 --amount-tao 100 --dry-run
btcli query quote-unstake --netuid 1 --amount-alpha 50 --json
```

钱包显示的仓位价值是数量乘以现价，不含滑点和费用。估算退出金额要用 `quote-unstake`。

### 控制变量：不同资金规模下，费用、抽成和滑点谁占大头

固定一座 `1,000 TAO`、`10,000 alpha` 的等权兑换池（现价 `0.10 TAO/alpha`），假设持有 30 天期间池子价格与储备不变，验证者毛分红率为 30 天 `2.00%`（alpha 本位）、验证者抽成 `18%`、进出均扣 `33 / 65,535`（约 `0.0504%`）兑换费，只改变投入本金：

| 投入本金 | 双程兑换费损耗（折 TAO） | 30 天扣抽成后分红（按 0.10 折算） | 双程池滑点损耗（退出前池储备回到基准时） | 30 天后全额退出的净收益 | 主导因素 |
|---:|---:|---:|---:|---:|---|
| `0.1 TAO` | 约 `0.00010 TAO`（`0.10%`） | 约 `+0.00164 TAO`（`+1.64%`） | 约 `0.00002 TAO`（`0.02%`） | 约 `+0.00152 TAO`（`+1.52%`） | 验证者抽成与链上交易网络费 |
| `10 TAO` | 约 `0.0101 TAO`（`0.10%`） | 约 `+0.1623 TAO`（`+1.62%`） | 约 `0.1961 TAO`（`1.96%`） | 约 `−0.0468 TAO`（`−0.47%`） | 滑点已超过一个月分红 |
| `200 TAO` | 约 `0.186 TAO`（`0.09%`） | 约 `+2.73 TAO`（入场约得 `1,665.97 alpha`） | 约 `57.14 TAO`（无费无分红基准下入场冲击 `33.33 TAO`、退出一腿冲击 `23.81 TAO`） | 约 `−55.25 TAO`（`−27.63%`） | 池深与大单冲击绝对主导 |

注：若期间完全没有其他人的交易改变池储备，同一人先买再全卖只能把自己的入场冲击原路退回，损耗仅剩双程兑换费；但现实中一买一卖相隔数周，入场抬高的现价往往被套利或矿工卖盘填平，退出时还要再吃一次单向卖出冲击，上表第 4 列即按“退出时池子仍处于 `1,000 TAO ∶ 10,000 alpha`”计算两腿各自相对 `0.10` 基准价的冲击之和。大额资金进出浅池必须拆单或使用 [批量限价单](mev-and-orders.md)。

<figure class="diagram tracks">
  <strong>同一笔质押的两种估值</strong>
  <div><i data-art="files" aria-hidden="true"></i><b>账面估值</b><span>数量 × 现价</span><span>未计滑点</span></div>
  <div><i data-art="pool" aria-hidden="true"></i><b>撤出报价</b><span>模拟兑换</span><span>含滑点和费用</span></div>
  <figcaption>卖出金额相同，池子越浅，成交均价通常越偏离交易前的现价。</figcaption>
</figure>

### 跨两个兑换池时看哪个价格

从甲网把质押转到乙网时，先卖甲网的 alpha，再用所得 TAO 买乙网的 alpha。两边都是动态池时，限价表示每交出 1 枚甲网 alpha 至少想换回多少乙网 alpha。两次兑换只在来源端收一次兑换费。[^move]

假设两个等权池各有 1,000 TAO，甲池有 10,000 枚 alpha，乙池有 12,000 枚。忽略费用和取整，极小一笔的兑换比约为 1∶1.2。若限价设为 1，按 v602 的单步估算，两池 TAO 相等时可移动的输入上限为 `(12,000 / 1 − 10,000) / 2 = 1,000` 枚甲网 alpha。

| 步骤 | 计算 | 得到 |
|---|---|---|
| 在甲池卖 1,000 枚 | 1,000 × 1,000 / 11,000 | 约 90.91 TAO |
| 在乙池买入 | 12,000 × (1,000/11) / (1,000 + 1,000/11) | 1,000 枚乙网 alpha |

申请移动 1,200 枚时，不允许部分成交会整笔失败；允许时把输入截到上限。实际结果还受费用和池子权重影响，多步兑换也可能产生偏差。[^limit]

### 为什么撤出成功，目标子网却没多出质押

把跨网移动分成卖出和重新买入两段。v602 先校验移动条件，再按允许的数量在来源侧撤出。所得 TAO 直接记入目标 coldkey。只有实际所得达到复投下限，才从这个余额买入目标子网的 alpha。来源是根网时，兑换费放在目标侧；来源是普通子网时，目标侧免去第二次兑换费。[^restake]

设本次调用适用的下限为 2,000,000 rao，之前的检查都已通过，下面金额已经扣去来源侧费用。只改成交结果中的最后一个单位。

| 实际换出 | 与下限比较 | 复投动作 |
|---|---|---|
| 1,999,999 rao | 少 1 | 跳过买入，这笔 TAO 留在目标 coldkey 的自由余额 |
| 2,000,000 rao | 正好相等 | 进入目标侧买入，仍须买入成功 |

不要直接用申请时的现价估值来比较。转移类调用与普通移动还可能分别使用 `DefaultMinTransfer` 和 `DefaultMinStake`。核对事件时先找来源扣减，再看目标自由余额和目标质押各变了多少。[^restake]

### 全撤绕过了哪一道检查

单独撤出时，若还会留下质押，预计换回的 TAO 要达到最低值。一次撤完会跳过这道金额检查，仍要检查流动性、限价、锁定和抵押。假设同一 coldkey 在甲 hotkey 上的 100 枚都要为借贷提供担保，乙 hotkey 上还有 500 枚自由质押。即使总量足够，撤空甲也不能拿乙的 500 来替它满足逐 hotkey 的抵押要求。[^remove]

批量全撤还有单次工作量上限。v602 循环在已经校验 16 项时停止。计数看已校验的项数，不能按成功成交笔数推断已经遍历全部子网。[^remove]

[^restake]: 源码：[v602 移动前校验、费用归属、余额去向与复投条件](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/staking/move_stake.rs#L487-L550)。
[^remove]: 源码：[单笔撤出检查](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/staking/stake_utils.rs#L2240-L2296)、[批量遍历](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/staking/remove_stake.rs#L164-L202)、[单次上限](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/lib.rs#L219)。

## MEV 防护与限价单 {#mev-防护}

质押交易在公开交易池等待时可能遭三明治抢跑。`btcli` 默认启用 MEV 防护（`pallet-shield`，v3.3.0 起，使用每块轮换的 ML-KEM-768 后量子公钥加密载体），出块节点在构块时解密并同块执行内层调用。它只隐藏交易池明文、不锁定池价，仍须配合 `*_limit` 价格保护使用；测试网未运行解密端，调用时需加 `--no-mev-shield`。

链上同时提供 `pallet-limit-orders`，支持离线签名或链上 `authorize_order` 授权的限价买单、止盈单、止损单，以及 `v448` 基于单次消费产出记录（`LinkedOutputs`）的多腿联动与止盈/止损互斥，由链下中继单笔或批量净额撮合。中继停机时订单不会自动成交。三级密钥轮换、三明治算例、联动状态转换与批量净额对冲细节见 [MEV 防护与链上限价单](mev-and-orders.md)。

## 父子 hotkey

验证者可以把某个子网上的质押权重按比例借给最多 5 个 childkey，alpha 不移动。常见用途有两个：每个子网用不同的热钥匙，一把泄露只影响一个子网；把权重借给实际运行验证者的人。

- 手动设置替换整组子节点。没有独立的设置频率限制，启用子网代币后要等一段时间，块数取本子网 tempo 和 `PendingChildKeyCooldown` 的较小值。未启用子网代币时立即生效。
- childkey 抽成 0 至 18%，默认 0，上调每 216,000 块一次。
- 新建子网时链尝试自动建立父子关系。已关闭自动委托、有现存子节点或尚待生效的设置时会跳过。[^child]

例如区块 9,805,628 的冷却参数为 7,200 块。已启用代币时，手动设置在周期为 360 的子网上预定等 360 块，在周期为 1,800 的子网上等 1,800 块。自动建立的委托走单独的生效流程。

## 质押者没有的权利

- 不分享子网的营收，除非团队自愿回购或销毁。
- 不能否决子网主改规则。[信念锁](conviction.md) 是唯一的链上制衡，门槛很高。
- 子网注销时按注销规则清算，不保本，见 [子网生命周期](subnet-lifecycle.md#注销)。

## 泄露的质押代理也能亏钱

只有质押权限的代理不能转走余额，但拿到它的人可以反复做高滑点的买卖，让对手盘赚走差价。给质押代理加公告延迟，并监控不是自己发的公告。见 [钱包、代理与后量子](wallets.md)。

## 自测练习

<details>
<summary>练习 1：某验证者在子网内的份额池当前有 TotalHotkeyAlpha = 2,000 枚、TotalHotkeySharesV2 = 1,000 份（即每份值 2 枚 alpha）。新质押者小李换入 100 枚 alpha 挂在该验证者名下，链会给小李记多少份抽象份额？</summary>

记 `50` 份抽象份额。按 `shares_per_update = 存入量 × 当前总份额 / 当前总资产 = 100 × 1,000 / 2,000 = 50` 份计算。存入后池内 `TotalHotkeyAlpha` 变为 `2,100` 枚，总份额变为 `1,050` 份：老持有人原有的 `1,000` 份仍值 `2,100 × 1,000 / 1,050 = 2,000` 枚，小李的 `50` 份值 `100` 枚，谁也不会稀释谁。

</details>

<details>
<summary>练习 2：为什么把质押在同一子网内部从验证者 A 换到验证者 B（同子网换验证者）不产生滑点和兑换费，而跨子网移动质押会产生滑点？</summary>

同子网换验证者只是把同一种子网 alpha 从验证者 A 的 `SharePool` 份额迁到验证者 B 的 `SharePool` 份额，全程没有进出该子网的 TAO/alpha 兑换池；而跨子网移动必须先把甲子网的 alpha 卖进甲池换成 TAO，再用所得 TAO 去乙池买乙子网的 alpha（两池各承受一次价格冲击，仅在来源侧收一次 `33 / 65,535` 兑换费）。

</details>

## 来源

- 官方：[Staking](https://www.bittensor.com/docs/guides/staking)，[Staking and pools](https://www.bittensor.com/docs/concepts/staking-pools)，[V448 发布页](https://www.bittensor.com/releases/v448-upgrade)
- 源码：[`staking/`](https://github.com/RaoFoundation/subtensor/tree/v602/pallets/subtensor/src/staking)
[^sharepool]: 源码：[v602 `SharePool` 净值与单人/全员更新](https://github.com/RaoFoundation/subtensor/blob/v602/primitives/share-pool/src/lib.rs#L536-L675)、[按份额池存取](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/staking/stake_utils.rs#L744-L868)、[结算时先记验证者抽成再更全池](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/run_coinbase.rs#L855-L906)。
[^yield]: 源码：[v602 `staker_yield.rs` 峰值分母与纳基点 EMA](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/staker_yield.rs#L1-L165)。链上：主网区块 9,805,628 读取 `SubnetStakerYieldEma[51]`。
[^fee]: 源码：[v600 默认值](https://github.com/RaoFoundation/subtensor/blob/v600/pallets/swap/src/pallet/mod.rs#L90-L97)、[v601 后备费率](https://github.com/RaoFoundation/subtensor/blob/v601/pallets/swap/src/pallet/mod.rs#L190-L198)、[v602 初值](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/swap/src/pallet/mod.rs#L90-L100)、[实际取值](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/swap/src/pallet/mod.rs#L192-L198)。官方：[输入侧计费](https://github.com/RaoFoundation/subtensor/blob/v602/docs/concepts/staking-pools.mdx#L62-L79)。
[^min]: 源码：[v602 运行时常量](https://github.com/RaoFoundation/subtensor/blob/v602/runtime/src/lib.rs#L1497-L1498)、[配置绑定](https://github.com/RaoFoundation/subtensor/blob/v602/runtime/src/lib.rs#L1581-L1582)、[最低额](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/lib.rs#L1661-L1665)、[v602 加仓预检](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/staking/stake_utils.rs#L2117-L2145)、[净输入与输出](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/staking/stake_utils.rs#L2176-L2185)。
[^wait]: 源码：[v602 等待期检查](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/staking/stake_utils.rs#L1181-L1202)、[撤出条件](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/staking/stake_utils.rs#L2284-L2296)。官方：[领取后重计](https://github.com/RaoFoundation/subtensor/blob/v602/docs/guides/root-reborn.mdx#L329-L334)。
[^move]: 源码：[v447 同一 hotkey](https://github.com/RaoFoundation/subtensor/blob/v447/pallets/subtensor/src/macros/dispatches.rs#L1516-L1535)、[v448 新增调用](https://github.com/RaoFoundation/subtensor/blob/v448/pallets/subtensor/src/macros/dispatches.rs#L1544-L1566)、[v602 两步结算](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/staking/move_stake.rs#L500-L552)。官方：[v448](https://www.bittensor.com/releases/v448-upgrade)。
[^limit]: 源码：[v602 推导与适用范围](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/staking/move_stake.rs#L572-L596)、[限价缩放与上限](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/staking/move_stake.rs#L664-L699)、[整笔拒绝条件](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/staking/stake_utils.rs#L2488-L2496)。
[^child]: 源码：[v602 频率限制为零](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/utils/rate_limiting.rs#L23-L31)、[v602 手动设置](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/staking/set_children.rs#L564-L584)、[自动设置的例外](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/staking/auto_parent.rs#L5-L34)。官方：[替换整组](https://github.com/RaoFoundation/subtensor/blob/v602/docs/tx/set-children.mdx#L11-L15)。
