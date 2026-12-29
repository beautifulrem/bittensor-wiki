<script setup lang="ts">
import ChildkeyLab from "../.vitepress/theme/ChildkeyLab.vue"
</script>

# 角色

> **状态**：现行<br>
> **核对**：v602，参数取自主网区块 9,805,628（2026-12-26），席位统计另补区块 9,820,880（2026-12-28）<br>
> **相关**：[网络概览](overview.md)、[UID 注册与淘汰](../mechanisms/uid-registration.md)、[质押与兑换池](../mechanisms/staking.md)、[按角色汇总的教训](../lessons/index.md)

一笔显卡租赁订单背后有四种角色。矿工提供机器，验证者检查服务，子网主制定评分规则。质押者把资金放在选定的验证者名下，参与分红。一个人可以兼任几种角色。

例如，[小林把 1 TAO 投进子网](one-tao.md)，质押到已有的验证者名下。她是质押者，无需注册矿工席位。要是她也想出租自己的显卡，就得另按矿工的规则报名。

链上操作按两把密钥分权。`coldkey` 管理资金和所有权，转账、增减质押、转让子网都要用它签名。`hotkey` 放在服务器上，用于注册席位、提交评测权重和签发服务请求。攻击者即使拿到了服务器上的 `hotkey`，也不能直接转走 `coldkey` 名下的 TAO，但可以替验证者提交废票、破坏历史评分记录（`bonds`）。详见 [钱包、代理与后量子](../mechanisms/wallets.md)。

| | 矿工 | 子网验证者 | 子网主 | 质押者 |
|---|---|---|---|---|
| 做什么 | 按子网规则交付成果 | 评测矿工，提交权重 | 设计规则，维护代码，设定参数 | 把 TAO 换成 alpha 或存入根网 |
| 进场花费 | 一次注册费，默认最低 0.0005 TAO（主网中位数约 0.012 TAO，高的约 1 TAO），按需求浮动 | 注册费，普通 Yuma 验证者还要达到质押门槛并取得许可 | 锁定金，按 [注册时的报价](../mechanisms/subnet-lifecycle.md#锁定金) 支付，新注册不退 | 最低 0.002 TAO |
| 收入 | alpha，默认占子网发放的 41% | 分红，默认从 41% 里先扣根网部分 | 默认 18%（可在 0–33% 内调整） | 分红扣除验证者抽成 |
| 主要风险 | 席位淘汰、规则改动、alpha 下跌 | 掉出许可名单会清空 bonds | 子网价格垫底注销、遭信念锁接管 | alpha 价格、兑换池滑点、子网注销 |
| 怎么离场 | 停机不退注册费，能换回多少看可用 alpha 和兑换池报价 | 撤出可用质押，受押金与信念锁约束 | 可转让，能否退锁定金看注册区块 | 子网看滑点和可用余额，根网看持有期与借贷锁定 |

## 矿工

矿工在目标子网注册 `hotkey`，获得一个 UID。新子网默认有 256 个席位，默认免疫期为 5,000 块（约 16.7 小时）。满员替换时先统计已过免疫期的老席位；老席位数量没有超过保留下限时，链仍会从免疫期内的新人里挑出最弱的一个替换。见 [相差一个席位的例子](../mechanisms/uid-registration.md#淘汰规则)。

注册成功不代表能分到奖励。区块 9,786,638（2026-12-23）的 142 个子网里，单看机制 0，有 28 个的非零激励全部指向子网主名下；合并有正预算的各机制后，至少有 10 个外部 `coldkey` 分到激励的子网有 44 个。到区块 9,820,880（2026-12-28，145 个子网，其中 120 个满员），全网 35,949 个已占用席位里仅 5,162 个拿到非零激励（14.4%），单个子网拿到奖励的外部钱包中位数仅 2 个。[^survey] 进场前应核对活跃外部地址数、头名占比和近期规则变动。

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

原始分数同时乘十，最大值也乘十，救不回舍掉的那一格。整数加起来可以大于 65,535。到了 [Yuma 结算](../mechanisms/yuma.md#步骤)，还会在过滤后按行和重新计算比例。

若子网限制单项占比，普通路径先调整分数，再做上述换算。[Null](../mechanisms/null.md) 还允许直接给出精确整数。比如只要求两项，传 3 和 1，最大一项占 75%。若上限为 `32,767 / 65,535`，原始整数路径会拒绝，保留比例与满足上限无法同时做到。两项非负数中至少一项占到一半，这时只改两数大小也无解。[^quantize]

排查一张消失的票，依次核对 [本地成绩](../analysis/verification.md#从一道题追到一行票)、量化提交的 UID、本机制揭示出来的那一行，以及结算留下的格子。某一步丢掉了 UID，后面的归一化不会把它补回来。

### childkey 权重借用与分账 {#父子委托childkey怎样借权重怎样分账}

老陈名下有 1,600 枚本子网 alpha，小周有 300 枚。老陈把一半质押权重通过 `childkey` 借给小周，**两人的代币都留在原处，投票时有 800 的权重改由小周使用**。假设两人都没有根网质押，也没有其他借用关系。[^permit]

生效后，小周有 1,100 的权重，老陈只剩 800。普通许可的最低门槛（`StakeThreshold`）是 1,000。小周还要排进前 K 名，老陈自己则跌到了门槛下。两人都按普通验证者算，不考虑子网主例外。

<ChildkeyLab />

**子密钥抽成只算借来的那部分。** 按图中 50% 借用、两个 `hotkey` 分属不同 `coldkey` 的情形，假设小周已获得许可，某轮毛分红为 110 枚 alpha。老陈贡献的权重对应 `110 × 800 ÷ 1,100 = 80` 枚，小周按 10% 从这 80 枚里抽走 8 枚。小周自有权重对应的 30 枚不用再抽一次。[^childkey]

老陈这边剩 72 枚，小周这边有 38 枚。两边再各按自己的抽成（`take`）与名下质押者分账，详见 [份额池记账](../mechanisms/staking.md#分红怎样落到个人账户份额池sharepool)。本例沿用区块 9,805,628 的 `CKBurn = 0`，忽略定点取整。

## 子网主

子网主支付锁定金后拿到一个 `netuid`、一个初始兑换池和一组可调超参数。任务协议、验证者评分代码、矿工接入文档与基础设施都由团队自行维护。多数子网超参数的修改冷却期为 2 个 tempo（修改 `tempo` 本身固定间隔 360 块），结算前最后 10 块（`AdminFreezeWindow`）禁止改参数。完整流程见 [子网生命周期](../mechanisms/subnet-lifecycle.md)，经营测算见 [新子网的账](../analysis/new-subnet-economics.md)。

子网主可每隔 360 块调整一次 [拆分向量](../mechanisms/emission-split.md)，其中子网主自身分成上限为 33%，也可在拆分向量中直接配置销毁或回收，或把矿工激励指向子网主关联 UID（按 `RecycleOrBurn` 销毁或回收）。子网注册满 365 天（`2,629,800` 块）后，满足 18% 单 `hotkey` 门槛的挑战者可通过 [信念锁](../mechanisms/conviction.md) 接管所有权。

## 质押者

质押者有两条路径：把 TAO 存进根网，本金保持 TAO 计价，收益进入所选验证者的篮子；或者把 TAO 换成某个子网的 alpha，本金和分红都承受该子网 alpha 的价格波动。两者对比见 [根网与篮子](../mechanisms/root.md)。

假设同一子网名下有 100 枚 alpha，其中 20 枚占在信念锁，15 枚占在注册押金。没有借贷等其他限制时，最多可撤出 65 枚。每个 `hotkey` 还有独立的押金检查：别处余额再多，也不能撤走当前 `hotkey` 担保押金所需的那份。[^lock]

官方文档有时用 slashing 指代验证者损失 `bonds` 和分红。验证者停机或提交废票时，链不会扣罚质押者的本金。

## 其他网络身份

除单个子网内的四类参与者外，链上还有三类特殊身份。根网验证者在 `netuid 0` 注册席位并管理一篮子子网 alpha，见 [根网与篮子](../mechanisms/root.md)。Gamma 服务商和买家以美元锚定的链上服务积分结算调用费用，见 [Gamma 服务积分](../mechanisms/gamma.md)。打包区块与确认终局的 20 个授权出块节点由管理密钥指定，外部参与者无法自行注册，见 [出块与终局](../mechanisms/chain-consensus.md)。

## 自测练习

<details>
<summary>练习 1：质押者把 50 枚 alpha 质押到验证者乙。乙服务器宕机三天，掉出了子网验证者许可名单。质押者的 50 枚 alpha 本金会被链罚没吗？</summary>

不会。Bittensor 没有针对质押本金的链上罚没（slashing）。乙超过活跃窗口停机时，本轮有效质押先置零；Yuma 2 下刚停机的那一轮仍可能凭衰减后的旧 `bonds` 分到余温分红，Yuma 3 下正常分红当轮归零。结算写回时一旦失去下一轮许可，乙的历史 `bonds` 清空，后续轮次不再产生分红。质押者名下的 50 枚 alpha 份额保持不变，仅承受该子网 alpha 的市场价格波动。

</details>

<details>
<summary>练习 2：上文 childkey 算例中，若老陈把借出比例从 50% 降到 40%，其他数字不变，小周还能继续提交有效权重吗？</summary>

不能。老陈借出 40% 时，小周借到的权重为 `1,600 × 40% = 640`，加上自有的 300 合计 940，低于普通 Yuma 验证者的质押权重门槛 1,000（子网主免检席位除外）。小周失去许可后，下轮结算写回时其 `bonds` 一并清空。

</details>

[^survey]: 链上：主网区块 9,786,638（142 个子网）与区块 9,820,880（145 个子网，`SubnetworkN`、`MaxAllowedUids`、`Incentive`、`Keys`、`Owner`），统计口径见 [头部子网一览](../subnets/overview.md#全网情况)。
[^quantize]: 源码：[v602 随附 SDK 的取整](https://github.com/RaoFoundation/subtensor/blob/v602/sdk/python/bittensor/intents/weights.py#L116-L142)、[两条提交路径及最小项数](https://github.com/RaoFoundation/subtensor/blob/v602/sdk/python/bittensor/intents/weights.py#L304-L369)、[精确比例测试](https://github.com/RaoFoundation/subtensor/blob/v602/sdk/python/tests/unit/test_null_weights.py#L13-L39)。官方：[权重提交说明](https://www.bittensor.com/docs/tx/set-weights)。
[^childkey]: 源码：[v602 `split_parent_child_dividends`](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/run_coinbase.rs#L1125-L1250)、[`get_ck_burn`](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/staking/stake_utils.rs#L273-L277)。链上：主网区块 9,805,628，`SubtensorModule.CKBurn = 0`。
[^validating]: 官方：[Validating](https://www.bittensor.com/docs/guides/validating)。
[^balance]: 源码：[每机制的激励和事件](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/epoch/run_epoch.rs#L125-L142)、[合并金额](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/mechanism.rs#L923-L938)、[押金与入账](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/run_coinbase.rs#L809-L841)。
[^permit]: 源码：[v602 `get_stake_weights_for_network`](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/staking/stake_utils.rs#L408-L499)、[门槛和许可](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/epoch/run_epoch.rs#L745-L807)、[提交权重的许可检查](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/weights.rs#L1551-L1558)。
[^window]: 源码：[v602 默认系数](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/lib.rs#L2981-L2993)、[期限计算](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/utils/misc.rs#L680-L690)、[严格比较](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/epoch/run_epoch.rs#L713-L729)、[提交即更新](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/weights.rs#L653-L669)。
[^lock]: 源码：[v602 `stake_availability`](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/staking/lock.rs#L796-L819)、[撤出限制](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/staking/stake_utils.rs#L2250-L2298)、[根网持有期检查](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/staking/stake_utils.rs#L1183-L1198)。
