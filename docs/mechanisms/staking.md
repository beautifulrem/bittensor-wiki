# 质押与兑换池

> **状态**：现行  
> **核对**：v602，区块 9,805,628（2026-12-26）
> **相关**：[alpha 与兑换池](alpha-pool.md)、[根网与篮子](root.md)、[信念锁与易主](conviction.md)、[MEV 防护与限价单](mev-and-orders.md)

Bittensor 的链上质押分普通非根子网与根网（`netuid 0`）两套记账路径：质押至普通子网时，运行时先将输入的 TAO 在该网[兑换池](alpha-pool.md)内换为 alpha，并折算为所选验证者份额池（`SharePool`）中的抽象份额；质押至根网时则保留 TAO 本金并按面值进出。实际能取回多少 TAO，同时取决于信念锁、注册押金与借贷冻结额、限价保护设置和兑换池储备深度。

## 份额池（SharePool）记账

同一位验证者名下可能有数千个质押账户。每轮结算分红时，运行时只需更新该验证者在本子网**份额池**（`SharePool`）的总托管资产，各质押账户按所持抽象份额占比自动享有对应[分红](emission-split.md)；每对 `(hotkey, netuid)` 各自维护一个独立份额池。[^sharepool]

| 存储项 | 记账含义 | 分红结算时的改写行为 |
|---|---|---|
| `TotalHotkeyAlpha(hotkey, netuid)` | 该验证者在本子网托管的 alpha 总资产（单位 `rao`） | 每轮加进全体质押者净分红，一次写入生效 |
| `TotalHotkeySharesV2(hotkey, netuid)` | 该池已发行的总抽象份额（`SafeFloat` 浮点） | 分摊质押者净分红时**不变**；只在有人增减仓或验证者领抽成时增减 |
| `AlphaV2(hotkey, coldkey, netuid)` | 单个质押者持有的抽象份额 `s_u` | 持仓不动时**完全不改写** |

链查询个人余额时，按 `floor(TotalHotkeyAlpha × s_u / TotalHotkeySharesV2)` 换算。存入时份额会截断，读出时余额又向下取整，所以刚存入就查询，偶尔会比 `StakeAdded` 事件少 1 rao。

全额退出时，`all` 入口会触发 `withdrawal_drains_member` 清理尾差。照抄事件里的金额可能超过实际可用数。

<figure class="illustration">
  <strong>验证者份额池分红记账与两类移仓路径</strong>
  <span class="plate"><img src="/images/staking-sharepool-paths.webp" alt="上排展示验证者 SharePool 常数级记账：质押者换入 alpha 折为池份额，每轮毛分红先将验证者抽成 take 铸为新份额，再将净分红一次累加进总资产 TotalHotkeyAlpha；下排对比同子网更换验证者（原池销份额、目标池按净值铸份额，不进出兑换池）与跨子网 move_stake_limit（来源池卖出扣一次兑换费，达复投下限再买入目标池）。" width="1536" height="864" loading="lazy" decoding="async" /></span>
  <figcaption>每对 <code>(hotkey, netuid)</code> 独立维护份额池，结算时只改写池总资产而无需遍历名下质押账户；跨子网移仓仅在来源侧收取一次兑换费。</figcaption>
</figure>

### 抽成先入池带来的分母差异

沿用 [TAO 质押、分红与兑换](../start/one-tao.md#质押者份额池分红折算) 的算例：设验证者池内原有 1,000 枚 alpha、对应总份额 1,000 份，某质押者持有其中 10 份；当轮本地毛分红为 50 枚，验证者抽成率 10%，且无注册押金缺口。

`split_dividend_take` 先算出验证者抽成 `floor(50 × 10%) = 5` 枚，再用减法求出净分红 `50 − 5 = 45` 枚（两项之和严格等于毛分红）；若按结算前 1% 持仓比例估算，该质押者可分得 0.45 枚。实际差异源于链上入账顺序，v602 的 `run_coinbase.rs` 先为验证者铸造抽成对应的新增份额，随后才将净分红摊入全池：

| 结算步骤 | 池内总资产（alpha） | 池内总份额 | 该质押者份额 |
|---|---:|---:|---:|
| 结算前初始状态 | 1,000 | 1,000 | 10 |
| `update_value_for_one` 将 5 枚抽成铸为新份额记入验证者 coldkey | 1,005 | 1,005 | 10 |
| `update_value_for_all(45)` 将 45 枚净分红摊入全池 | 1,050 | 1,005 | 10 |

由于验证者新获的 5 份同步参与了当轮净分红摊派，该质押者的折算持仓变为 `1,050 × 10 ÷ 1,005 ≈ 10.44776` 枚，较结算前净增 0.44776 枚，比简化估算少约 0.00224 枚。

<details>
<summary>算例：溢价份额池（每份值 2 枚 alpha）的新增质押折算</summary>

设某验证者在子网内的份额池当前累计 `TotalHotkeyAlpha = 2,000` 枚、`TotalHotkeySharesV2 = 1,000` 份（每份折合 `2` 枚 alpha）。新质押者换入 `100` 枚 alpha 挂在该验证者名下时，链按 `存入量 × 当前总份额 / 当前总资产 = 100 × 1,000 / 2,000 = 50` 份铸造新份额：存入后池内总资产升至 `2,100` 枚、总份额升至 `1,050` 份，存量持有人的 `1,000` 份仍折合 `2,100 × 1,000 / 1,050 = 2,000` 枚，新质押者的 `50` 份折合 `100` 枚，存量收益不会被新增存入稀释。

</details>

### 实测质押收益率（`SubnetStakerYieldEma`）的峰值分母

主网区块 9,805,628 上，SN51 的 `SubnetStakerYieldEma` 读数是 2,330 个基点（bps），折成年化为 23.30%（以 alpha 本位计），用于做空基础利率定价。[^yield]

每轮结算时，链把本地质押者扣除抽成后的净分红加总为 `paid`，分母取本轮逐块采样的质押峰值 `SubnetStakerYieldStakePeak`（大户即便在结算前最后一块撤出质押，已记录的峰值也不回落），经过时间按距上次实际结算的块数 `now − LastMechansimStepBlock`（上游源码原字段拼写）计算。单轮年化收益率并入半衰期 7 天的指数移动平均，底层以每基点 10⁹ 个纳基点保存精度。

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

### 输入侧兑换费的先行扣除

v600 可以给各子网单独定兑换费率，v601 又把全网后备值改成可调。有单独设置时用 `Swap.FeeRate`，否则用 `DefaultFeeRateStore`。区块 9,805,628 的后备值为 33，144 个非根子网的费率字段都读到 33。相同的读数不能证明每个子网都手动设过。[^fee]

投入 10 TAO 时，兑换费约为 `10 × 33 / 65,535 ≈ 0.00504` TAO，剩余约 9.99496 TAO 进入乘积池定价；反向卖出 alpha 时，兑换费同样从输入侧的 alpha 中先扣，而验证者抽成仅在结算分红时扣取。

恰好提交 0.002 TAO 不保证成功。预检要求金额覆盖最低质押和相应费用，模拟成交后还会检查净输入达到下限、输出不为零。允许部分成交也不能绕过这道检查。[^min]

### 根网的等待期

主网取样时 `RootStakeUnlockInterval = 0`，这道时间限制关闭。若设为 100 块，第 1,000 块变动过的同一对 coldkey 和 hotkey，最早第 1,100 块才能过时间检查。领分红再存回根网会重新计时，直接赎回到自由余额则是[另一条路径](root.md#领取)。借贷担保占用的本金另受锁定限制。[^wait]

## 滑点估算与限价保护

池子接近恒定乘积。买入金额占池中 TAO 的 1%，成交均价约高出现价 1%，成交后现价约高出 2%。小池子很容易超过这个比例：2026 年 12 月的一次抽样里，区块 9,791,781 时最小的几个子网池不到 100 TAO。

`btcli` 的质押命令默认带 5% 的价格保护，超过就整笔失败。v447 已能在同一个 hotkey 下限价换子网，v448 又增加了同时更换 hotkey 和子网的限价移动。自己拼交易时要用 `*_limit` 系列，普通的 `add_stake` 没有价格上限。

```bash
# 先报价
btcli query quote-stake --netuid 1 --amount-tao 100 --json
btcli tx add-stake --hotkey <ss58> --netuid 1 --amount-tao 100 --dry-run
btcli query quote-unstake --netuid 1 --amount-alpha 50 --json
```

钱包显示的仓位价值是数量乘以现价，不含滑点和费用。估算退出金额要用 `quote-unstake`。

### 不同本金规模下的费用、抽成与滑点对比

固定一个 `1,000 TAO`、`10,000 alpha` 的等权兑换池（现价 `0.10 TAO/alpha`），设持有 30 天期间兑换池价格与储备基准不变，验证者毛分红率为 30 天 2.00%（alpha 本位）、验证者抽成 18%、进出均扣 `33 / 65,535`（约 0.0504%）兑换费，比较三档投入本金的摩擦构成：

| 投入本金 | 双程兑换费损耗（折 TAO） | 30 天扣抽成后分红（按 0.10 折算） | 双程池滑点损耗（退出前储备回到基准时） | 30 天后全额退出的净收益 | 主导因素 |
|---:|---:|---:|---:|---:|---|
| 0.1 TAO | 约 0.00010 TAO（0.10%） | 约 +0.00164 TAO（+1.64%） | 约 0.00002 TAO（0.02%） | 约 +0.00152 TAO（+1.52%） | 验证者抽成与链上交易网络费 |
| 10 TAO | 约 0.0101 TAO（0.10%） | 约 +0.1623 TAO（+1.62%） | 约 0.1961 TAO（1.96%） | 约 −0.0468 TAO（−0.47%） | 滑点已超过一个月分红 |
| 200 TAO | 约 0.186 TAO（0.09%） | 约 +2.73 TAO（入场约得 1,665.97 alpha） | 约 57.14 TAO（入场冲击 33.33、退出冲击 23.81） | 约 −55.25 TAO（−27.63%） | 池深与大单冲击绝对主导 |

注：若持有期内无任何其他账户交易改变池储备，同一账户先买再全卖会把入场冲击原路退回，损耗仅剩双程兑换费；现实中一买一卖相隔数周，入场抬高的现价往往被套利或矿工卖盘填平，退出时须再承受一次单向卖出冲击，第 4 列按退出时兑换池仍处 1,000 TAO ∶ 10,000 alpha 计入双腿冲击之和。大额资金进出浅池应拆单或改用[批量限价单](mev-and-orders.md)。

### 跨池移仓的双腿限价与单次计费

同子网更换验证者不进出兑换池，链按迁出 alpha 数额在原验证者 `SharePool` 销毁对应份额，并在目标验证者 `SharePool` 按其当前每股比例铸造等值份额；跨子网移仓则须先将甲网 alpha 卖入甲池换回 TAO，再用所得 TAO 买入乙网 alpha。两边均为动态池时，限价参数表示每交出 1 枚甲网 alpha 至少换回的乙网 alpha 数量；两腿兑换仅在来源侧收取一次兑换费。[^move]

假设两个等权池各有 1,000 TAO，甲池有 10,000 枚 alpha，乙池有 12,000 枚。忽略费用和取整，极小一笔的兑换比约为 1∶1.2。若限价设为 1，按 v602 的单步估算，两池 TAO 相等时可移动的输入上限为 `(12,000 / 1 − 10,000) / 2 = 1,000` 枚甲网 alpha。

| 步骤 | 计算 | 得到 |
|---|---|---|
| 在甲池卖 1,000 枚 | 1,000 × 1,000 / 11,000 | 约 90.91 TAO |
| 在乙池买入 | 12,000 × (1,000/11) / (1,000 + 1,000/11) | 1,000 枚乙网 alpha |

申请移动 1,200 枚时，不允许部分成交会整笔失败；允许时把输入截到上限。实际结果还受费用和池子权重影响，多步兑换也可能产生偏差。[^limit]

<figure class="diagram">
  <strong>跨池移仓 1,200 枚超过 1,000 枚限价额时的两种处理</strong>
  <b>不接受部分成交</b>
  <div class="slabs">
    <span class="rest" style="flex-grow: 6"><i>1,200 枚全部留在甲网</i></span>
  </div>
  <b>接受部分成交</b>
  <div class="slabs">
    <span class="said" style="flex-grow: 5"><i>送入兑换 1,000 枚</i></span>
    <span class="rest" style="flex-grow: 1"><i>留下 200</i></span>
  </div>
  <figcaption>上下两条均按甲网 alpha 计量：下行右侧的 200 枚留在甲网未卖，左侧 1,000 枚先换得约 90.91 TAO，再换出恰好 1,000 枚乙网 alpha。</figcaption>
</figure>

### 跨网移动未达复投下限的留存处理

v602 将跨网移动拆为来源侧卖出与目标侧重买两步：通过前置校验后先按允许数量在来源侧撤出，所得 TAO 直接记入目标 `coldkey`；仅当实收 TAO 达到复投下限时，才继续从该余额买入目标子网 alpha（来源为根网时在目标侧收兑换费，来源为普通子网时目标侧免收第二次兑换费）。[^restake]

设本次调用适用的下限为 2,000,000 rao，前置检查均已通过且金额已扣去来源侧费用，仅改变成交结果中的最后一个最小单位：

| 实际换出 | 与下限比较 | 复投动作 |
|---|---|---|
| 1,999,999 rao | 少 1 | 跳过买入，这笔 TAO 留在目标 coldkey 的自由余额 |
| 2,000,000 rao | 正好相等 | 进入目标侧买入，仍须买入成功 |

复投门槛按扣除来源侧费用后的实际换出 TAO 判定，不可直接用申请时刻的边际现价估值比较。转移类调用与普通移动还可能分别适用 `DefaultMinTransfer` 与 `DefaultMinStake`；核对链上事件时须先定位来源侧扣减，再比对目标冷钥自由余额与目标质押额的增量。[^restake]

### 全额撤出与批量撤出的检查上限

单独撤出时，若还会留下质押，预计换回的 TAO 要达到最低值。一次撤完会跳过这道金额检查，仍要检查流动性、限价、锁定和[注册押金](collateral.md#自愿加押与信念锁占用)。全子网可用额度和指定 hotkey 上可动用的额度都要足够。[^remove]

批量全撤还有单次工作量上限。v602 循环在已经校验 16 项时停止。计数看已校验的项数，不能按成功成交笔数推断已经遍历全部子网。[^remove]

[^restake]: 源码：[v602 移动前校验、费用归属、余额去向与复投条件](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/staking/move_stake.rs#L487-L550)。
[^remove]: 源码：[单笔撤出检查](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/staking/stake_utils.rs#L2240-L2296)、[批量遍历](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/staking/remove_stake.rs#L164-L202)、[单次上限](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/lib.rs#L219)。

## MEV 防护与限价单

质押交易在公开交易池等待时可能遭三明治抢跑。`btcli` 默认启用 MEV 防护（`pallet-shield`，v3.3.0 起，使用每块轮换的 ML-KEM-768 后量子公钥加密载体），出块节点在构块时解密并同块执行内层调用。它只隐藏交易池明文、不锁定池价，仍须配合 `*_limit` 价格保护使用；测试网未运行解密端，调用时需加 `--no-mev-shield`。

链上同时提供 `pallet-limit-orders`，支持离线签名或链上 `authorize_order` 授权的限价买单、止盈单、止损单，以及 `v448` 基于单次消费产出记录（`LinkedOutputs`）的多腿联动与止盈/止损互斥，由链下中继单笔或批量净额撮合。中继停机时订单不会自动成交。三级密钥轮换、三明治算例、联动状态转换与批量净额对冲细节见 [MEV 防护与限价单](mev-and-orders.md)。

## 父子 hotkey

验证者可将某个子网上的质押权重按比例借给最多 5 个子热钥（`childkey`），底层 alpha 本身留在父节点不动。常见用途是按子网拆分操作热钥（单个热钥泄露仅波及一个子网），或把验证权重借给专门运行评测基础设施的节点；权重达标与 110 枚分红回流算例见 [childkey 权重借用与分账](../start/roles.md#childkey-权重借用与分账)。

手动调用 `set_children` 每次整组替换目标子节点列表。已启用子网代币的子网写入后进入延迟队列，等待块数取该子网 `tempo` 与 `PendingChildKeyCooldown`（区块 9,805,628 主网为 7,200 块）的较小值（在 `tempo = 360` 的子网上等待 360 块，在 `tempo = 1,800` 的子网上等待 1,800 块）；未启用子网代币时立即生效。`childkey` 抽成范围为 0 至 18%（默认 0，上调冷却期 216,000 块）。新建子网时链会尝试自动继承父子关系，若账户已关闭自动关联子热钥、已有生效子节点或存在待生效设置则跳过。[^child]

使用 Python SDK 核查验证者全局抽成、指定子网的子热钥借权重比例与链上实测质押收益率：

```python
import bittensor as bt

sub = bt.Subtensor(network="finney")
hk = "5FFApaS75bv5pJHfAp2FVLBj9ZaXuFDjEypsaBNc1wCfe52v"
netuid = 51
take = sub.substrate.query("SubtensorModule", "Delegates", [hk]).value / 65535
children = sub.substrate.query("SubtensorModule", "ChildKeys", [hk, netuid]).value
yield_bps = sub.substrate.query("SubtensorModule", "SubnetStakerYieldEma", [netuid]).value
print(f"take={take:.2%}, SN{netuid} children={children}, yield_ema={yield_bps/1e9:.0f} bps")
```

## 质押权益边界

持有子网 alpha 属于协议排放份额凭证，不附带子网链下商业营收的分红权（除非运营团队自愿通过二级市场回购或销毁）。质押者也不能投票否决子网主修改超参数或拆分向量；[信念锁](conviction.md)是协议内唯一的链上换主制衡机制，且要求单热钥锁定超过合格流通盘的 18%。一旦子网被新注册者淘汰注销，全部池外 alpha 按[子网注销规则](subnet-lifecycle.md#注销)结算池中剩余 TAO，不保证收回原始投入本金。

## 质押代理密钥的高滑点对敲风险

仅授予质押权限（`Staking`）的受限代理虽无法直接发起外部转账，但私钥泄露后攻击者仍可在浅储备子网兑换池内高频往返买卖，通过人为制造高滑点向预置对手盘转移价值；生产环境宜为质押代理配置公告延迟，并持续监控非本人发起的待执行公告，详见 [钱包、代理与后量子](wallets.md)。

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
