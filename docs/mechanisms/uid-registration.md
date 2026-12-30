<script setup lang="ts">
import SeatLab from "../.vitepress/theme/SeatLab.vue"
</script>

# UID 注册与淘汰

> **状态**：现行  
> **核对**：v602 与主网区块 9,805,628（2026-12-26）
> **相关**：[注册押金](collateral.md)、[角色](../start/roles.md)、[刷排放的手法史](../analysis/gaming.md)

**UID** 是单个子网内部的神经元席位编号（Yuma 子网默认上限 256 席，Null 子网至多 2,500 席）：矿工与验证者支付并销毁动态注册费，将 `hotkey` 绑定至席位（少数开启该功能的子网也可提交工作量证明）；子网满员后，运行时先按子网主豁免名额与免疫期圈定可替换候选集，再按上一轮排放升序淘汰末位节点并复用其 UID 编号。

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

未开启[注册押金](collateral.md)时，席位注册费全部不可退还：所付 TAO 进入该子网兑换池买入 alpha，买出的 alpha 随即全额执行回收（`recycle`，从流通计数与发行计数中同步扣减）；若子网启用了注册押金，则仅非押金部分不可退还并当场回收，押金部分转为锁在注册者名下的 alpha 质押，随后续排放逐步解锁。

热门子网抢占席位时单块内报价可能连续跳升，`v500` 起 `btcli` 注册命令默认附带 `5%` 限价保护。

### 同区块并发注册的逐笔涨价与限价拦截

假设本块报价已回落到 1 TAO，涨价倍数是 1.26，甲和乙都把注册限价设为 1.05。甲先成功后，乙执行时的完整报价已经涨到约 1.26，触发 `RegistrationPriceLimitExceeded`。即使乙有押金可以抵扣，也先检查完整报价，再算补款。[^price]

工作量证明注册消耗算力，和付费注册争用同一批席位。两条路径分别调难度和价格。主网区块 9,805,628 读到 144 个非根子网都开放普通注册，另有 SN58、SN81 打开工作量证明注册。开关为真不表示当时有空位或本块仍有注册额度。[^pow]

### 单块注册上限在两条路径上的不对称检查

假设一个非根子网已开放两种注册，`MaxRegistrationsPerBlock = 1`，本块计数起初为 0。两笔新注册申请的账户、价格、可用席位等其他条件均满足。v602 的两条路径都会在成功后递增同一个计数，但只有工作量证明入口在注册前检查这个上限。[^perblock]

| 本块的执行顺序 | 第一笔之后 | 第二笔看到的条件 | 最终计数 |
|---|---|---|---:|
| 先付费，再工作量证明 | 已登记 1 席 | 1 不小于 1，报 `TooManyRegistrationsThisBlock` | 1 |
| 先工作量证明，再付费 | 已登记 1 席 | 付费路径继续检查报价、押金和席位 | 2，两笔均成功时 |

将该参数误读为“单块至多新增 1 个 UID”，会与链上同块多笔注册记录不符；进入下一区块后单块注册计数归零，但已上调的销毁报价与 PoW 难度不会随区块切换重置。

### 工作量证明难度调节

工作量证明注册提交的区块哈希材料还受 5 块年龄窗口限制：在区块 1,000 提交时，解答所依据的区块号必须严格早于 1,000 且不早于 995（994 及更早的块已过期）。

在 v602 的 `registration.rs` 中，工作量证明难度 `Difficulty` 与付费注册价共用一套调节逻辑，均按单笔注册跳涨、按区块半衰期回落：每成功完成一笔 `do_pow_register`，`bump_pow_difficulty_after_registration` 按子网的 `BurnIncreaseMult`（不低于 1）上调难度；每个非创世区块步进时，`update_registration_prices_for` 按 `BurnHalfLife` 计算单块衰减系数，对高于下限的难度与注册费同步缩减（即使工作量证明开关暂时关闭，存量难度仍继续回落），全程钳制在 `[min_difficulty, max_difficulty]` 之间。早期按区间目标注册数调难度的 `adjustment_interval` 与 `adjustment_alpha` 虽仍留在子网参数表中，v602 主流程已不再用它们驱动难度调整。[^perblock]

[^perblock]: 源码：[v602 工作量证明注册检查、5 块窗口与 `bump_pow_difficulty_after_registration`](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/registration.rs#L87-L227)、[付费注册的检查和计数](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/registration.rs#L288-L445)、[新块重置与 `update_registration_prices_for` 共享半衰期衰减](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/registration.rs#L864-L912)。

## 淘汰规则

v3.2.8-320 曾维护独立的综合淘汰分，v602 则直接比较上一轮记录的 `Emission`，按三步筛选淘汰席位：[^sort]

1. 排除子网主受保护席位（存在多个候选时按注册块高度与 UID 升序选取，并确保已注册的子网主指定 `hotkey` 列入豁免）。
2. 按 `当前块高度 − 注册块高度` 划分新旧：严格小于 `ImmunityPeriod` 的归入免疫期新席位，恰好等于或大于的归入已过免疫期老席位。
3. 若老席位数量严格大于 `MinNonImmuneUids`，仅在老席位中遴选淘汰对象；否则触发保留下限，改为在免疫期新席位中遴选（目标组无可选席位时返回 `NoNeuronIdAvailable`）。
4. 在目标候选组内按字典序选出首个淘汰席位：先比上一轮排放最低，并列时取注册块最早，再并列取 UID 编号最小。

设某满员子网扣除子网主豁免席位后，老席位最低排放为 `0`、免疫期新席位最低排放为 `3`（主网取样时全部非根子网均设 `MinNonImmuneUids = 10`）：

| 已过免疫期席位数 | 淘汰目标 | 判定依据 |
|---:|---|---|
| 11 | 排放为 0 的老席位 | 替换后还能留 10 个老席位 |
| 10 | 排放为 3 的新席位 | 先保留 10 个老席位 |

子网主豁免名单与矿工奖励扣留名单并不重合：假设子网主 `coldkey` 名下注册了三个 `hotkey`，而 `owner_immune_neuron_limit` 设为 1，则只有排进豁免名额的那一个席位免受淘汰，三个席位分到的矿工奖励却都会被销毁或回收（其余两席既可能被淘汰，也领不到矿工奖励）。[^owner]

席位易手复用原 UID 编号时，`clear_neuron` 与 `replace_neuron` 会按编号清空该 UID 在各机制下的 `Weights`、`Bonds`、`Incentive`、`Consensus`、`ConsensusByMechanism`、`Emission`、`Dividends`、`ValidatorTrust`、`ValidatorPermit`、`StakeWeight`，并一并移除旧热钥在该子网登记的 `Axons`、`NeuronCertificates`、`Prometheus`、`Services` 与 `AssociatedEvmAddress`，改写 `Keys`、`Uids`、`BlockAtRegistration` 和 `LastUpdate`。按 `(hotkey, coldkey)` 记账的 `SharePool` 质押、锁定的[注册押金](collateral.md#重新注册的差额抵扣)，以及绑定在 `hotkey` 上的元数据承诺 `CommitmentOf`，均留在原热钥名下，不会串给接手该 UID 的新热钥。核对历史轮次时须同时核对子网编号、UID、当时的 `hotkey` 与注册块号。[^replace]

<figure class="illustration">
  <strong>UID 动态注册路径与满员席位淘汰漏斗</strong>
  <span class="plate"><img src="/images/uid-pruning-funnel.webp" alt="左侧为付费注册（成交涨价 1.26 倍、360 块减半，非押金部分买 alpha 回收）与算力注册两条入口；中间为满员席位淘汰漏斗（先排除子网主豁免席位，优先在已过 5,000 块免疫期的老席位中淘汰上一轮排放最低者，老席位不足保留下限时退回免疫期内新席位淘汰末位）；右侧区分按 UID 编号清空的共识与端点记录及留在原 hotkey 名下的质押、押金与承诺。" width="1536" height="864" loading="lazy" decoding="async" /></span>
  <figcaption>席位满员替换时仅清空绑定在该 UID 编号上的权重、债券与网络端点；原 <code>hotkey</code> 名下的份额池质押与注册押金保留在原账户不随编号转移。</figcaption>
</figure>

如果子网评一次分要一天，而免疫期不到 17 小时，新注册节点会在取得首个评分前被替换出局。子网主调整评分周期时应同步调整免疫期。

<SeatLab />

### 根网席位

根网无矿工排放，席位替换改按验证者质押额排序。设根网已满员、当前可替换席位的最低质押为 `5 TAO` 且其余准入条件均满足：

| 版本 | 新申请者质押同为 5 TAO | 新申请者无根网质押 |
|---|---|---|
| v440 | 须严格高于候选额，同额拒绝 | 低于候选额，拒绝 |
| v441 | 支付注册费即可替换，不比较质押额 | 支付注册费即可替换 |
| v602 | 同额达标，且须另付注册费 | 低于候选额，拒绝替换 |

`v602` 在根网尚有空位时仍允许零质押地址注册；满员时仅从已过免疫期的席位中挑出质押最低者，全员均处免疫期内则拒绝新注册（算例中的 `5 TAO` 为假设现值而非固定常量）。[^root]

## 链上端点发布（`serve_axon`）

Python SDK v11 虽已移除旧版 `axon`、`dendrite` 与 `synapse` 通信封装，链上仍保留 `serve_axon`（及附带 TLS 证书的 `serve_axon_tls`）供已注册热钥在 `Axons`（与 `NeuronCertificates`）映射中登记网络服务地址，供验证者发现推理或算力节点。[^serving]

提交 `serve_axon` 由该席位的 `hotkey` 签名，`serving.rs` 校验四项条件：`ip_type` 必须为 `4`（IPv4）或 `6`（IPv6）；IP 地址必须为合法公网单播地址（拒绝 `0.0.0.0`、回环、私网、链路本地与广播/组播段）；`port` 大于 0；距该席位上次更新端点的区块间隔不低于子网 `serving_rate_limit`（新建子网默认 50 块，设为 0 则不限频）。

## 同一主体注册多席位

链上协议不限制同一 `coldkey` 持有的席位数量，低注册费子网常被单一主体批量注册数十个 UID。常见抑制手段包括上调 `min_burn`、启用注册押金以及在验证端评分逻辑中按提交成果去重；仅按端点 IP 或 `coldkey` 过滤，无法拦住分散代理 IP 与批量派生新钱包的多号提交，具体案例见 [刷排放的手法史](../analysis/gaming.md)。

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
