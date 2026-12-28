# 角色

> **状态**：现行  
> **核对**：v602，参数取自主网区块 9,805,628（2026-12-26），历史调查另注
> **相关**：[网络概览](overview.md)、[UID 注册与淘汰](../mechanisms/uid-registration.md)、[质押与兑换池](../mechanisms/staking.md)、[按角色汇总的教训](../lessons/index.md)

一笔显卡租赁订单背后有四种角色。矿工提供机器，验证者检查服务，子网主制定评分规则。质押者把资金放在选定的验证者名下，参与分红。一个人可以兼任几种角色。

例如，[小林把 1 TAO 投进子网](one-tao.md)，委托给已有的验证者。她是质押者，无需注册矿工席位。要是她也想出租自己的显卡，就得另按矿工的规则报名。

操作账户时，先看谁有权签名。

- **资金密钥**（`coldkey`）管理资金和所有权。转账、增减质押、转让子网都要用它签名。
- **工作密钥**（`hotkey`）用于注册席位、提交评测权重和签发服务请求。即使有人控制了服务器上的 hotkey，也不能直接转走 coldkey 名下的 TAO。不过，拿到验证者的 hotkey 就能提交废票，损害历史评分记录（`bonds`）。详见[账户、密钥与权限](../mechanisms/wallets.md)。

| | 矿工 | 子网验证者 | 子网主 | 质押者 |
|---|---|---|---|---|
| 做什么 | 按子网规则交付成果 | 评测矿工，提交权重 | 设计规则，维护代码，设定参数 | 把 TAO 换成 alpha 或存入根网 |
| 进场花费 | 一次注册费，默认最低 0.0005 TAO（各子网可改，高的约 1 TAO），按需求浮动 | 注册费，普通 Yuma 验证者还要达到质押门槛并取得许可 | 锁定金，按[注册时的报价](../mechanisms/subnet-lifecycle.md#锁定金)支付，新注册不退 | 最低 0.002 TAO |
| 收入 | alpha，默认占子网发放的 41% | 分红，默认从 41% 里先扣根网部分 | 默认 18% | 分红扣除验证者抽成 |
| 主要风险 | 被淘汰、规则改动、alpha 下跌 | 掉出许可名单会清空 bonds | 子网价格垫底被注销、被接管 | alpha 价格、滑点、子网注销 |
| 怎么离场 | 停机不退注册费，能换回多少看可用的 alpha 和池子报价 | 撤出可用质押，注意押金与锁定 | 可转让，能否退锁定金取决于注册时间 | 子网看滑点和可用余额，根网看持有期与借贷锁定 |

<figure class="diagram objects">
  <strong>四种角色的分工</strong>
  <div>
    <span><i data-art="pen" aria-hidden="true"></i><b>子网主</b>制定规则</span>
    <span><i data-art="chip" aria-hidden="true"></i><b>矿工</b>交付成果</span>
    <span><i data-art="check" aria-hidden="true"></i><b>验证者</b>评测并打分</span>
    <span><i data-art="tau" aria-hidden="true"></i><b>质押者</b>选择质押对象</span>
  </div>
  <figcaption>同一人可以承担多种角色，例如一边提供算力，一边把 TAO 质押给验证者。</figcaption>
</figure>

## 矿工

矿工在目标子网注册 hotkey，获得一个 UID。新子网默认有 256 个席位，默认免疫期为 5,000 块，约 17 小时。先看有多少老席位已过免疫期；人数没有超过保留下限时，仍可能从新人里选一个替换。见[相差一个席位的例子](../mechanisms/uid-registration.md#淘汰规则)。

注册成功也可能拿不到奖励。2026-12-23 的 142 个子网里，只看机制 0，有 28 个的非零激励全部指向子网主名下。合并有正预算的各机制后，至少有 10 个外部 coldkey 分到激励的子网有 44 个。[^survey] 评估一项任务时要核对参与人数、头名占比和最近的规则变化。

### 有席位却没收到奖励，先查哪一项

| 看到的现象 | 接着查 |
|---|---|
| 看不到自己的 UID | 核对注册块、是否已被替换，不能只按旧编号找 |
| 有 UID，没有被投票 | 验证者是否完成评测，是否还在等[揭示期](../mechanisms/commit-reveal.md#两个时钟) |
| 有投票，但 `incentive` 是零 | 评分是否通过过滤和共识，任务是否只奖励冠军，是否查错了机制 |
| 有奖励记录，能取出的量较少 | 核对押金补足、[信念锁](../mechanisms/conviction.md)和子网主关联 UID 的处理 |

例如同一个子网有两场比赛，甲只在第二场获奖。只查第一场的 `incentive` 会看到零。先查各机制的发放事件，按同一 hotkey 相加，再查[押金](../mechanisms/collateral.md)与实际入账。[^balance]

## 子网验证者

普通 Yuma 子网先过滤低于质押门槛的人，再从非零权重中选前 K 名。子网主 UID 有例外。[Null](../mechanisms/null.md) 每轮则只有一名评分者。主网的 1,000 是 Yuma 普通验证者的质押权重门槛，进入前 K 名可能需要更多。官方指南还提到社区的收益经验值，那不是许可条件。[^validating]

假设没有父子委托，一位验证者在本子网有 820 枚 alpha，在根网有 1,000 TAO。按取样时的近似系数 0.18 计算，质押权重约为 `820 + 1,000 × 0.18 = 1,000`。数量不同、单位不同，不能直接相加。若有委托，先分别扣掉委托出去的部分、加上父节点借来的部分。临界值要用链上精度复核。[^permit]

默认活跃窗口是 `floor(13,889 × 360 / 1,000) = 5,000` 块。上次在 10,000 更新，到 15,000 仍算活跃，15,001 才算不活跃。周期若改成 720，系数不变时窗口也变成 10,000 块。提交也能刷新时间，所以最新的更新时间不保证新评分已揭示。[^window]

不活跃会把该行质押排除在本轮通常的 Yuma 汇总之外。失去许可则会在结算写回时清掉这一行的 bonds；重新拿到许可后从头积累。见[评分前的过滤](../mechanisms/yuma.md#哪些票会被排除)。

小验证者可以向大验证者要一个 childkey 委托，借用对方的质押权重。官方建议新子网主也走这条路：找一位有声誉的验证者为自己的子网运行验证。

### 分数怎样变成能提交的整数

一名验证者已经在本地评完分，准备给三个不同的矿工投票。假设没有自评，最大单项占比允许到 100%，至少要有三项非零。按 v602 所附 Python SDK 的普通路径，用最大值作分母，乘 65,535 后取最近整数，删去零项，再检查剩几项。[^quantize]

| 输入分数 | 放大后的数 | 删除零项后 | 结果 |
|---|---|---|---|
| 3、1、0 | 65,535、21,845、0 | 两项 | 不够三项 |
| 3、1、0.00001 | 65,535、21,845、约 0.218 | 两项 | 原来有三项正分，量化后仍不够 |
| 3、1、0.0001 | 65,535、21,845、约 2.185 | 三项 | 通过这一项检查 |

原始分数同时乘十，最大值也乘十，救不回被舍去的那一格。整数加起来可以大于 65,535。到了 [Yuma 结算](../mechanisms/yuma.md#步骤)，还会在过滤后按行和重新计算比例。

若子网限制单项占比，普通路径先调整分数，再做上述换算。[Null](../mechanisms/null.md) 还允许直接给出精确整数。比如只要求两项，传 3 和 1，最大一项占 75%。若上限为 `32,767 / 65,535`，原始整数路径会拒绝，保留比例与满足上限无法同时做到。两项非负数中至少一项占到一半，这时只改两数大小也无解。[^quantize]

排查一张消失的票，依次对照[本地成绩](../analysis/verification.md#从一道题追到一行票)、量化后实际提交的 UID、该机制最终揭示的行和结算时留下的格子。某一步丢掉了 UID，后面的归一化不会把它补回来。

[^quantize]: 源码：[v602 随附 SDK 的取整](https://github.com/RaoFoundation/subtensor/blob/v602/sdk/python/bittensor/intents/weights.py#L116-L142)、[两条提交路径及最小项数](https://github.com/RaoFoundation/subtensor/blob/v602/sdk/python/bittensor/intents/weights.py#L304-L369)、[精确比例测试](https://github.com/RaoFoundation/subtensor/blob/v602/sdk/python/tests/unit/test_null_weights.py#L13-L39)。官方：[权重提交说明](https://www.bittensor.com/docs/tx/set-weights)。

### 父子委托（childkey）怎样借权重、怎样分账

假设某 Yuma 子网的普通许可门槛 `StakeThreshold` 为 1,000，新验证者小周名下只有 300 枚本子网 alpha（根网为 0），单独参选拿不到许可。大验证者老陈在同一子网有 1,600 枚 alpha（根网也为 0），将 50% 的比例委托给小周作为 childkey，小周设定 childkey 抽成为 10%（区块 9,805,628 主网跨冷钥协议销毁率 `CKBurn` 为 0）：

1. **合并投票权重**：老陈留给自己的质押权重变为 `1,600 × (1 − 50%) = 800`；小周的质押权重变为 `300 + 1,600 × 50% = 1,100`，跨过 1,000 门槛，可以独立跑评测并提交权重。
2. **反推分红归属**：假设本轮结算小周靠这套评测拿到了 110 枚 alpha 的验证者毛分红。链按两份权重的来源比例拆账：小周自有权重占 `300 / 1,100`，对应 30 枚归小周这边；借来的权重占 `800 / 1,100`，对应 80 枚原本归老陈那边。
3. **两层抽成**：小周先从老陈那 80 枚里按 10% 扣走 8 枚 childkey 抽成（前提是双方不属于同一个 `coldkey`，同一 `coldkey` 下不扣这笔抽成），剩下 72 枚回到老陈名下，再按老陈自己的验证者抽成（`take`）在老陈与老陈的质押者之间分配；小周这边的 `30 + 8 = 38` 枚，则按小周自己的验证者抽成分给小周与小周的质押者。[^childkey]

## 子网主

子网主拿到的是一个 netuid、一个初始兑换池和一组可调参数。规则、验证者代码、矿工文档、网站都要自己写。完整流程见 [子网生命周期](../mechanisms/subnet-lifecycle.md)，成本估算见 [新子网的账](../analysis/new-subnet-economics.md)。

子网主可以自己定发放比例，也可以把给矿工的部分导向自己的 UID，这部分默认会被销毁。满一年以后，所有权可能被别人用 [信念锁](../mechanisms/conviction.md) 拿走。

## 质押者

质押者有两条路。把 TAO 存进根网，本金保持 TAO 计价，收益进入所选验证者的篮子；把 TAO 换成某个子网的 alpha，本金和分红都面临该子网 alpha 的价格变化。两者对比见 [根网与篮子](../mechanisms/root.md)。

假设同一子网有 100 枚 alpha，20 枚用于信念锁，15 枚用于押金。若没有其他限制，最多有 65 枚可用。对具体 hotkey 还有单独的押金检查，不能因为别处的余额充足就从这个 hotkey 撤出担保所需的那份。[^lock]

官方文档里有时出现 slashing 一词，指的是验证者损失 bonds 和分红。质押者的本金不会因为验证者作恶而被扣。

## 其他身份

- **根网验证者**：在 netuid 0 注册，管理一篮子 alpha，见 [根网与篮子](../mechanisms/root.md)。
- **Gamma 服务商和买家**：用美元计价的积分买卖子网服务，见 [Gamma](../mechanisms/gamma.md)。
- **授权出块节点**：名单由管理密钥决定，外人无法申请。

## 自测练习

<details>
<summary>练习 1：质押者把 50 枚 alpha 质押给验证者乙。乙服务器宕机三天，掉出了子网验证者许可名单。质押者的 50 枚 alpha 本金会被链罚没吗？</summary>

不会被罚没。Bittensor 没有针对质押本金的链上罚没（slashing）。乙超过活跃窗口停机时，本轮有效质押先置零（在 Yuma 2 下刚停机的那一轮仍可能凭衰减后的旧 `bonds` 分到余温分红，Yuma 3 下正常分红归零）；一旦在结算写回时因失去下一轮许可被清掉历史 `bonds`，后续轮次就不再产生分红。质押者名下的 50 枚 alpha 份额始终仍在，只承受该子网 alpha 自身的市场价格波动。

</details>

<details>
<summary>练习 2：上文 childkey 算例中，若老陈把委托比例从 50% 降到 40%，其他数字不变，小周还能继续提交有效权重吗？</summary>

不能。老陈委托 40% 时，小周借到的权重为 `1,600 × 40% = 640`，加上自有的 300 合计 940，低于普通 Yuma 验证者的质押权重门槛 1,000（除非小周恰好是该子网免检的子网主 UID）。小周失去许可后，下轮结算写回时其 `bonds` 也会被清空。

</details>

[^survey]: 链上：主网区块 9,786,638，详见[矿工激励的统计口径](../subnets/overview.md#全网情况)。
[^childkey]: 源码：[v602 `split_parent_child_dividends`](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/run_coinbase.rs#L1125-L1250)、[`get_ck_burn`](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/staking/stake_utils.rs#L273-L277)。链上：主网区块 9,805,628，`SubtensorModule.CKBurn = 0`。
[^validating]: 官方：[Validating](https://www.bittensor.com/docs/guides/validating)。
[^balance]: 源码：[每机制的激励和事件](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/epoch/run_epoch.rs#L125-L142)、[合并金额](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/mechanism.rs#L923-L938)、[押金与入账](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/run_coinbase.rs#L809-L841)。
[^permit]: 源码：[v602 `get_stake_weights_for_network`](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/staking/stake_utils.rs#L408-L499)、[门槛和许可](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/epoch/run_epoch.rs#L745-L807)、[提交权重的许可检查](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/weights.rs#L1551-L1558)。
[^window]: 源码：[v602 默认系数](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/lib.rs#L2981-L2993)、[期限计算](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/utils/misc.rs#L680-L690)、[严格比较](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/epoch/run_epoch.rs#L713-L729)、[提交即更新](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/weights.rs#L653-L669)。
[^lock]: 源码：[v602 `stake_availability`](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/staking/lock.rs#L796-L819)、[撤出限制](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/staking/stake_utils.rs#L2250-L2298)、[根网持有期检查](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/staking/stake_utils.rs#L1183-L1198)。
