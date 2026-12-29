<script setup lang="ts">
import SeatLab from "../.vitepress/theme/SeatLab.vue"
</script>

# UID 注册与淘汰

> **状态**：现行  
> **核对**：v602 与主网区块 9,805,628（2026-12-26）
> **相关**：[注册押金](collateral.md)、[角色](../start/roles.md)、[刷排放的手法史](../analysis/gaming.md)

**UID** 是单个子网内部的神经元席位编号（Yuma 子网默认上限 256 席，Null 子网至多 2,500 席）：矿工与验证者通过销毁动态报价注册费（或在少数开启该功能的子网提交工作量证明）将 `hotkey` 绑定至席位；子网满员后，运行时先按子网主豁免名额与免疫期圈定可替换候选集，再按上一轮排放升序淘汰末位节点并复用其 UID 编号。

| 参数 | 新网默认值 | 修改权限与边界 |
|---|---:|---|
| 席位 `max_allowed_uids` | 256（Yuma），Null 子网至多 2,500 | 子网主，不低于 64 |
| 免疫期 `immunity_period` | 5,000 块，约 16.7 小时 | 子网主 |
| 注册费下限 `min_burn` | 0.0005 TAO | 子网主 |
| 注册费上限 `max_burn` | 100 TAO | 子网主 |
| 每次注册涨价 | ×1.26 | 子网主 |
| 价格半衰期 | 360 块 | 子网主 |
| 子网主豁免的 UID 数 | 1，至多 10 | 子网主 |

## 注册费

注册无固定报名窗口，报价随实时需求浮动：报价处于 1 TAO 时若连续成交三笔注册，应付费用依次跳升为 1.00、1.26、1.59 TAO；此后若无新注册，报价每过 360 块衰减一半，直至触底 `min_burn`。

注册费不退。TAO 进入该子网的兑换池买入 alpha，买到的 alpha 随即回收（recycle：从流通量中扣除，以后可再发行）。设了[注册押金](collateral.md)的子网，一部分会变成可赚回的锁定质押。

热门子网抢席位时价格跳得快，v500 起 `btcli` 的注册命令默认带 5% 的价格上限。

### 同区块并发注册的逐笔涨价与限价拦截 {#同一块里谁先成功}

假设本块报价已回落到 1 TAO，涨价倍数是 1.26，甲和乙都把注册限价设为 1.05。甲先成功后，乙执行时的完整报价已经涨到约 1.26，触发 `RegistrationPriceLimitExceeded`。即使乙有押金可以抵扣，也先检查完整报价，再算补款。[^price]

工作量证明注册消耗算力，和付费注册争用同一批席位。两条路径分别调难度和价格。主网区块 9,805,628 读到 144 个非根子网都开放普通注册，另有 SN58、SN81 打开工作量证明注册。开关为真不表示当时有空位或本块仍有注册额度。[^pow]

### 单块注册上限在两条路径上的不对称检查

假设一个非根子网已开放两种注册，`MaxRegistrationsPerBlock = 1`，本块计数起初为 0。两笔新注册申请的账户、价格、可用席位等其他条件均满足。v602 的两条路径都会在成功后递增同一个计数，但只有工作量证明入口在注册前检查这个上限。[^perblock]

| 本块的执行顺序 | 第一笔之后 | 第二笔看到的条件 | 最终计数 |
|---|---|---|---:|
| 先付费，再工作量证明 | 已登记 1 席 | 1 不小于 1，报 `TooManyRegistrationsThisBlock` | 1 |
| 先工作量证明，再付费 | 已登记 1 席 | 付费路径继续检查报价、押金和席位 | 2，两笔均成功时 |

这解释了为什么把这个参数读成“每块最多新增一个 UID”会和事件数对不上。换到下一块，单块计数清零，费用和难度不会随计数清零。

### 工作量证明难度调节

工作量证明注册提交的区块哈希材料还受 5 块年龄窗口限制：在区块 1,000 提交时，解答所依据的区块号必须严格早于 1,000 且不早于 995（994 及更早的块已过期）。

在 v602 的 `registration.rs` 中，工作量证明难度 `Difficulty` 与付费注册价共用同一套逐笔跳涨与逐块半衰期回落机制：每成功完成一笔 `do_pow_register`，`bump_pow_difficulty_after_registration` 按子网的 `BurnIncreaseMult`（不低于 1）上调难度；每个非创世区块步进时，`update_registration_prices_for` 按子网的 `BurnHalfLife` 对高于下限的难度与注册费同步乘以同一个单块衰减系数（即使工作量证明开关暂时关闭，存量难度仍继续回落），全程钳制在 `[min_difficulty, max_difficulty]` 之间。早期按区间目标注册数批量调难度的 `adjustment_interval` 与 `adjustment_alpha` 虽仍保留在子网参数表中，v602 主流程已不再用它们驱动难度调整。[^perblock]

[^perblock]: 源码：[v602 工作量证明注册检查、5 块窗口与 `bump_pow_difficulty_after_registration`](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/registration.rs#L87-L227)、[付费注册的检查和计数](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/registration.rs#L288-L445)、[新块重置与 `update_registration_prices_for` 共享半衰期衰减](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/registration.rs#L864-L912)。

## 淘汰规则

v3.2.8-320 还在比较专门的淘汰分数。v602 直接取上一轮记录的 `Emission`。判断顺序如下。[^sort]

1. 排除子网主受保护的席位。多个候选按注册块和 UID 升序选，另保证已注册的子网主指定 hotkey 在豁免名单里。
2. 按当前块减注册块分组。小于免疫期的是新席位，恰好等于时已经算老席位。
3. 如果老席位数严格超过 `MinNonImmuneUids`，就在老席位里选；否则只能选新席位。指定组无人可选时可能报 `NoNeuronIdAvailable`。
4. 在候选组中，排放最低者先走。相同则注册早的先走，再相同则 UID 小的先走。

举例说，扣除子网主豁免后，老席位的最低排放是 0，新席位最低为 3。主网取样时所有非根子网的 `MinNonImmuneUids` 都是 10。

| 已过免疫期席位数 | 淘汰目标 | 判定依据 |
|---:|---|---|
| 11 | 排放为 0 的老席位 | 替换后还能留 10 个老席位 |
| 10 | 排放为 3 的新席位 | 先保留 10 个老席位 |

子网主豁免名单与矿工奖励扣留名单并不重合：假设子网主 `coldkey` 名下注册了三个 `hotkey`，而 `owner_immune_neuron_limit` 设为 1，则只有排进豁免名额的那一个席位免受淘汰，但三个席位分到的矿工奖励都会被销毁或回收（其余两个席位既可能被淘汰，也领不到矿工奖励）。[^owner]

席位易手复用原 UID 编号时，`clear_neuron` 与 `replace_neuron` 会按编号清空该 UID 在各机制下的 `Weights`、`Bonds`、`Incentive`、`Consensus`、`ConsensusByMechanism`、`Emission`、`Dividends`、`ValidatorTrust`、`ValidatorPermit`、`StakeWeight`，并一并移除旧热钥在该子网登记的 `Axons`、`NeuronCertificates`、`Prometheus`、`Services` 与 `AssociatedEvmAddress`，改写 `Keys`、`Uids`、`BlockAtRegistration` 和 `LastUpdate`。按 `(hotkey, coldkey)` 记账的 `SharePool` 质押、锁定的[注册押金](collateral.md#重新注册还要交多少)以及按 `hotkey` 存放的元数据承诺 `CommitmentOf` 则留在原热钥名下，不会串给接手该 UID 的新热钥。核对历史轮次时须同时核对子网编号、UID、当时的 `hotkey` 与注册块号。[^replace]

如果子网评一次分要一天，而免疫期不到 17 小时，新注册节点会在取得首个评分前被替换出局。子网主调整评分周期时应同步调整免疫期。

<SeatLab />

### 根网席位

根网没有矿工，不能按普通子网的矿工排放挑替换对象。假设它已满，最低的可替换质押为 5 TAO，其他条件都满足。

| 版本 | 新申请者质押同为 5 TAO | 新申请者无根网质押 |
|---|---|---|
| v440 | 要严格更多，同额不够 | 不够 |
| v441 | 付注册费，不再比较这笔质押 | 付注册费也能进 |
| v602 | 同额达标，还须付注册费 | 低于候选金额，无法替换 |

v602 在根网未满时仍允许零质押进入。满员时只从免疫期已过的席位中挑最低质押，全部还在免疫期就不接受替换。表中的 5 TAO 是假设值，不能当成固定门槛。[^root]

## 链上端点发布（`serve_axon`）

Python SDK v11 虽已移除旧版 `axon`、`dendrite` 与 `synapse` 通信封装，链上仍保留 `serve_axon`（及附带 TLS 证书的 `serve_axon_tls`）供已注册热钥在 `Axons`（与 `NeuronCertificates`）映射中登记网络服务地址，供验证者发现推理或算力节点。[^serving]

提交 `serve_axon` 由该席位的 `hotkey` 签名，`serving.rs` 校验四项条件：`ip_type` 必须为 `4`（IPv4）或 `6`（IPv6）；IP 地址必须为合法公网单播地址（拒绝 `0.0.0.0`、回环、私网、链路本地与广播/组播段）；`port` 大于 0；距该席位上次更新端点的区块间隔不低于子网 `serving_rate_limit`（新建子网默认 50 块，设为 0 则不限频）。

## 同一主体注册多席位 {#一人多号}

链不限制同一个 coldkey 占多少席位。注册费低的子网容易被同一主体用几十个 UID 占满。常见对策是调高 `min_burn`、开押金、在验证者代码里按成果去重。按 IP 或 coldkey 去重挡不住分散 IP 与批量生成钱包的刷号者。实例见 [刷排放的手法史](../analysis/gaming.md)。

## 注册前核查命令

```bash
# 查询当前注册费报价
btcli query burn --netuid 1 --json
# 查看免疫期、席位上限、注册押金与端点限频参数
btcli query subnet-hyperparameters --netuid 1 --json
# 查看各 UID 的排放、激励与更新时间
btcli query metagraph --netuid 1 --json
# 试跑付费注册，不实际广播
btcli tx burned-register --netuid 1 --dry-run -w <wallet>
```

## 来源

- 官方：[Mining](https://www.bittensor.com/docs/guides/mining)，[Registration burn](https://www.bittensor.com/docs/guides/mining/burn)
- 源码：[`registration.rs`](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/registration.rs)、[`uids.rs`](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/uids.rs)、[`serving.rs`](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/serving.rs)
[^price]: 源码：[v602 报价与抵扣](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/registration.rs#L382-L397)、[限价预检](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/registration.rs#L469-L499)、[`execute_registration`](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/registration.rs#L422-L452)。
[^pow]: 链上：`NetworkPowRegistrationAllowed`、`NetworkRegistrationAllowed`。官方：[两种注册路径](https://github.com/RaoFoundation/subtensor/blob/v602/docs/guides/null-consensus.mdx#L129-L153)。
[^sort]: 源码：[旧版淘汰分](https://github.com/RaoFoundation/subtensor/blob/v3.2.8-320/pallets/subtensor/src/subnets/registration.rs#L476-L513)、[v602 豁免名单](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/registration.rs#L575-L623)、[`get_neuron_to_prune`](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/registration.rs#L627-L706)、[满员预检](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/registration.rs#L340-L354)。
[^replace]: 源码：[复用编号](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/registration.rs#L232-L261)、[v602 成员替换](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/uids.rs#L121-L166)、[`clear_neuron`](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/uids.rs#L27-L68)、[旧押金抵扣](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/collateral.rs#L227-L253)。
[^root]: 源码：[v440 的严格比较](https://github.com/RaoFoundation/subtensor/blob/v440/pallets/subtensor/src/coinbase/root.rs#L127-L149)、[v441 的付费注册](https://github.com/RaoFoundation/subtensor/blob/v441/pallets/subtensor/src/coinbase/root.rs#L118-L149)、[v602 的满员判断](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/root.rs#L190-L224)、[v602 `get_root_neuron_to_prune`](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/registration.rs#L709-L741)。
[^owner]: 源码：[v602 豁免名单](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/registration.rs#L597-L623)、[奖励名单](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/run_coinbase.rs#L700-L731)、[奖励处理](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/run_coinbase.rs#L771-L807)。
[^serving]: 源码：[v602 `do_serve_axon`、公网 IP 校验与 `serving_rate_limit`](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/serving.rs#L1-L165)。
