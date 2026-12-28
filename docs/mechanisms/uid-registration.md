# UID 注册与淘汰

> **状态**：现行  
> **核对**：v602 与主网区块 9,805,628（2026-12-26）
> **相关**：[注册押金](collateral.md)、[角色](../start/roles.md)、[刷排放的手法史](../analysis/gaming.md)

一个 UID 是某个子网里的一个席位。矿工和验证者通常付费登记 hotkey，也有少数子网开放工作量证明注册。满员后先确定哪些人可以被替换，再比较他们的排放。

| 参数 | 默认值 | 谁能改 |
|---|---:|---|
| 席位 `max_allowed_uids` | 256（Yuma），Null 子网至多 2,500 | 子网主，不低于 64 |
| 免疫期 `immunity_period` | 5,000 块，约 16.7 小时 | 子网主 |
| 注册费下限 `min_burn` | 0.0005 TAO | 子网主 |
| 注册费上限 `max_burn` | 100 TAO | 子网主 |
| 每次注册涨价 | ×1.26 | 子网主 |
| 价格半衰期 | 360 块 | 子网主 |
| 子网主豁免的 UID 数 | 1，至多 10 | 子网主 |

## 注册费

没有报名窗口，随时能注册，价格由需求决定。价格 1 TAO 时连续来三个人，依次付 1.00、1.26、1.59。之后没人来，360 块后减半，直到 `min_burn`。

注册费不退。TAO 会进子网的池子买 alpha，买到的 alpha 随即回收（recycle：从流通量中扣除，以后可再发行）。设了 [注册押金](collateral.md) 的子网，一部分会变成可赚回的锁定质押。

热门子网抢席位时价格跳得快，v500 起 `btcli` 的注册命令默认带 5% 的价格上限。

### 同一块里谁先成功

假设本块报价已回落到 1 TAO，涨价倍数是 1.26，甲和乙都把注册限价设为 1.05。甲先成功后，乙执行时的完整报价已经涨到约 1.26，触发 `RegistrationPriceLimitExceeded`。即使乙有押金可以抵扣，也先检查完整报价，再算补款。[^price]

工作量证明注册消耗算力，和付费注册争用同一批席位。两条路径分别调难度和价格。主网区块 9,805,628 读到 144 个非根子网都开放普通注册，另有 SN58、SN81 打开工作量证明注册。开关为真不表示当时有空位或本块仍有注册额度。[^pow]

### 同块两种注册，共用计数却不共用检查

假设一个非根子网已开放两种注册，`MaxRegistrationsPerBlock = 1`，本块计数起初为 0。两名新申请人的账户、价格、可用席位等其他条件都满足。v602 的两条路径都会在成功后递增同一个计数，但只有下面的工作量证明入口在注册前检查这个上限。[^perblock]

| 本块的执行顺序 | 第一笔之后 | 第二笔看到的条件 | 最终计数 |
|---|---|---|---:|
| 先付费，再工作量证明 | 已经登记 1 人 | 1 不小于 1，报 `TooManyRegistrationsThisBlock` | 1 |
| 先工作量证明，再付费 | 已经登记 1 人 | 付费路径继续检查报价、押金和席位 | 2，两笔均成功时 |

这解释了为什么把这个参数读成“每块最多新增一个 UID”会和事件数对不上。换到下一块，单块计数清零。费用和难度另算，不会随计数清零。只要还高于各自下限、半衰期大于零，两者会按共同的衰减系数回落。即使工作量证明入口关闭，对应难度仍可继续回落。[^perblock]

另有一只独立的时钟。以块 1,000 为例，工作所依据的块必须早于 1,000，最多早 5 块。994 已过期，995 至 999 才在年龄窗口内。这个检查只说明材料够新，申请者仍要通过其他资格检查。

[^perblock]: 源码：[v602 工作量证明注册检查与成功计数](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/registration.rs#L87-L227)、[付费注册的检查和计数](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/registration.rs#L288-L445)、[新块重置与两条衰减路径](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/registration.rs#L864-L912)。

## 淘汰规则

v3.2.8-320 还在比较专门的淘汰分数。v602 直接取上一轮记录的 `Emission`。判断顺序如下。[^sort]

1. 排除子网主受保护的席位。多个候选按注册块和 UID 升序选，另保证已注册的子网主指定 hotkey 在豁免名单里。
2. 按当前块减注册块分组。小于免疫期的是新席位，恰好等于时已经算老席位。
3. 如果老席位数严格超过 `MinNonImmuneUids`，就在老席位里选；否则只能选新席位。指定组无人可选时可能报 `NoNeuronIdAvailable`。
4. 在候选组中，排放最低者先走。相同则注册早的先走，再相同则 UID 小的先走。

举例说，扣除子网主豁免后，老席位的最低排放是 0，新席位最低为 3。主网取样时所有非根子网的 `MinNonImmuneUids` 都是 10。

| 老席位数 | 被替换的人 | 原因 |
|---:|---|---|
| 11 | 排放为 0 的老席位 | 替换后还能留 10 个老席位 |
| 10 | 排放为 3 的新席位 | 先保留 10 个老席位 |

新人的 UID 可以和旧人相同。链会清掉这个 UID 原来提交的权重和别人投给它的旧权重，旧人的质押不跟着编号走。核对一场比赛时，要同时看子网、UID、当时的 hotkey 和注册块。旧押金的处理见[重新注册](collateral.md#重新注册还要交多少)。[^replace]

免疫期就是新矿工的跑道。如果子网评一次分要一天，而免疫期不到 17 小时，新人会在拿到第一个分数前被挤走。子网主改评分周期时应当同时改免疫期。

<figure class="diagram tenure">
  <strong>第一次评分前，已有 7.3 小时不受免疫期保护</strong>
  <div class="time-edge"><span>注册</span><span>首次评分 · 第 24 小时</span></div>
  <div class="time-band"><b style="flex:16.7">免疫期 16.7 h</b><b class="risk" style="flex:7.3">7.3 h</b></div>
  <figcaption>按一天评一次、刚好错过上次评分举例。橙色区间里，免疫期已结束，新人还没拿到分数，可能被替换。</figcaption>
</figure>

### 根网席位

根网没有矿工，不能按普通子网的矿工排放挑替换对象。假设它已满，最低的可替换质押为 5 TAO，其他条件都满足。

| 版本 | 新人质押也是 5 TAO | 新人没有根网质押 |
|---|---|---|
| v440 | 要严格更多，同额不够 | 不够 |
| v441 | 付注册费，不再比较这笔质押 | 付注册费也能进 |
| v602 | 同额达标，还须付注册费 | 低于候选金额，无法替换 |

v602 在根网未满时仍允许零质押进入。满员时只从免疫期已过的席位中挑最低质押，全部还在免疫期就不接受替换。上表的 5 TAO 是假设值，不能当成固定门槛。[^root]

## 一人多号

链不限制同一个 coldkey 占多少席位。注册费低的子网容易被一个人用几十个 UID 占满。常见对策是调高 `min_burn`、开押金、在验证者代码里按成果去重。按 IP 或 coldkey 去重挡不住认真的人。实例见 [刷排放的手法史](../analysis/gaming.md)。

## 注册前查什么

```bash
btcli query burn --netuid 1 --json                      # 现价
btcli query subnet-hyperparameters --netuid 1 --json    # 免疫期、席位、押金
btcli query metagraph --netuid 1 --json                 # 谁在拿钱
btcli tx burned-register --netuid 1 --dry-run -w <wallet>
```

假设子网主名下有三个已注册 hotkey，豁免名额为一。只有指定 hotkey 得到保护，但三者的矿工奖励都会被销毁或回收。另两个既可能被替换，也拿不到这笔矿工奖励。豁免名单和奖励扣除名单不相同。[^owner]

## 来源

- 官方：[Mining](https://www.bittensor.com/docs/guides/mining)，[Registration burn](https://www.bittensor.com/docs/guides/mining/burn)
- 源码：[`registration.rs`](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/registration.rs)
[^price]: [源码，v602，报价与抵扣](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/registration.rs#L382-L397)、[限价预检](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/registration.rs#L469-L499)、[`execute_registration`](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/registration.rs#L422-L452)。
[^pow]: 链上：`NetworkPowRegistrationAllowed`、`NetworkRegistrationAllowed`。官方：[两种注册路径](https://github.com/RaoFoundation/subtensor/blob/v602/docs/guides/null-consensus.mdx#L129-L153)。
[^sort]: [源码，旧版淘汰分](https://github.com/RaoFoundation/subtensor/blob/v3.2.8-320/pallets/subtensor/src/subnets/registration.rs#L476-L513)、[v602，豁免名单](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/registration.rs#L575-L623)、[`get_neuron_to_prune`](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/registration.rs#L627-L706)、[满员预检](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/registration.rs#L340-L354)。
[^replace]: [复用编号](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/registration.rs#L232-L261)、[源码，v602，成员替换](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/uids.rs#L121-L166)、[`clear_neuron`](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/uids.rs#L27-L68)、[旧押金抵扣](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/collateral.rs#L227-L253)。
[^root]: [v440 的严格比较](https://github.com/RaoFoundation/subtensor/blob/v440/pallets/subtensor/src/coinbase/root.rs#L127-L149)、[v441 的付费注册](https://github.com/RaoFoundation/subtensor/blob/v441/pallets/subtensor/src/coinbase/root.rs#L118-L149)、[v602 的满员判断](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/root.rs#L190-L224)、[源码，v602，`get_root_neuron_to_prune`](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/registration.rs#L709-L741)。
[^owner]: [源码，v602，豁免名单](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/registration.rs#L597-L623)、[奖励名单](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/run_coinbase.rs#L700-L731)、[奖励处理](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/run_coinbase.rs#L771-L807)。
