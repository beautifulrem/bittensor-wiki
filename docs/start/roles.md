# 角色

> **状态**：现行  
> **核对**：v602，参数取自主网区块 9,805,628（2026-12-26），历史调查另注
> **相关**：[UID 注册与淘汰](../mechanisms/uid-registration.md)、[质押与兑换池](../mechanisms/staking.md)、[按角色汇总的教训](../lessons/index.md)

链上有四种常见身份：矿工、子网验证者、子网主、质押者。一个人可以同时担任几种。coldkey 管资金与所有权，hotkey 负责日常操作。持币人委托给已有验证者时，不需要再给自己注册一个矿工席位。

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

不要假设注册了就有收入。2026 年 12 月 24 日前后的一次全网统计显示，142 个子网里有 29 个把矿工奖励全部发给子网主自己的 UID，另有 24 个最多只付给一个外部地址；付给十个以上外部地址的只有 43 个。[^survey] 注册前应当看这几项：过去几天有多少外部 coldkey 拿到奖励、头名占比多少、规则最近改过几次。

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

[^survey]: 链上：基于区块 9,786,638 前后主网 metagraph 的统计，只看机制 0，所以会漏掉经机制 1 付款的子网。
[^validating]: 官方：[Validating](https://www.bittensor.com/docs/guides/validating)。
[^balance]: 源码：[每机制的激励和事件](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/epoch/run_epoch.rs#L125-L142)、[合并金额](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/mechanism.rs#L923-L938)、[押金与入账](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/run_coinbase.rs#L809-L841)。
[^permit]: 源码：[v602 `get_stake_weights_for_network`](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/staking/stake_utils.rs#L408-L499)、[门槛和许可](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/epoch/run_epoch.rs#L745-L807)、[提交权重的许可检查](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/weights.rs#L1551-L1558)。
[^window]: 源码：[v602 默认系数](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/lib.rs#L2981-L2993)、[期限计算](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/utils/misc.rs#L680-L690)、[严格比较](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/epoch/run_epoch.rs#L713-L729)、[提交即更新](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/weights.rs#L653-L669)。
[^lock]: 源码：[v602 `stake_availability`](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/staking/lock.rs#L796-L819)、[撤出限制](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/staking/stake_utils.rs#L2250-L2298)、[根网持有期检查](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/staking/stake_utils.rs#L1183-L1198)。
