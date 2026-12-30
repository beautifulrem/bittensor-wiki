<script setup lang="ts">
import SplitLab from "../.vitepress/theme/SplitLab.vue"
</script>

# 子网内部拆分

> **状态**：现行（代号 Etao，v481 起，2026-10-19）  
> **核对**：v602 源码，主网区块 9,805,628（2026-12-26）
> **相关**：[子网份额](subnet-share.md)、[根网与篮子](root.md)、[Gamma](gamma.md)

subtensor 每个区块为非根子网铸造参与者侧 alpha 预算，按子网主设定的六槽位**拆分向量**划入销毁、回收、子网主、验证者、矿工与跨网 Gamma 待发账户，到结算周期（`tempo`）结束时再按共识评分分发（初始默认比例为子网主 18%、验证者 41%、矿工 41%）。调整拆分向量只改变本子网内部 alpha 的归属比例，不影响该子网每块从全网分到的 TAO 份额。

<SplitLab />

## 六个槽位

| 槽位 | 去向 | 现行约束 |
|---|---|---|
| burn | 销毁，仍算在发行量里 | 无单独上限（旧上限常量已弃用） |
| recycle | 从发行量中扣除 | 同上 |
| owner | 子网主 hotkey | 0 至 33%；租约型子网至少 18% |
| validator | 先付根网基线，余下给验证者和 alpha 质押者 | 至多 50%，且必须高于根网基线 |
| miner | 矿工 | 无下限（33% 下限在 v505 取消） |
| gamma | 买入其他子网的 Gamma 积分 | 每个目标至多 10%，最多 16 个目标 |

每次修改都要通过全部约束，违反哪条会返回哪条的错误名。同一子网两次修改至少间隔 360 块（`SubnetEmissionWeightsRateLimit`，链上值）。官方子网指南仍写每周一次，那是 v481 到 v493 的旧值。[^weights]

<figure class="illustration">
  <strong>六槽位拆分向量与根网基线划扣</strong>
  <span class="plate"><img src="/images/emission-six-slots.webp" alt="每块参与者侧新铸 alpha 经六槽位拆分向量按最大余数法划入直接销毁、回收、子网主分成、验证者槽位（先扣根网基线份额、余下归本地验证者分红）、矿工激励槽位与跨网 Gamma 积分六条通道。" width="1536" height="864" loading="lazy" decoding="async" /></span>
  <figcaption>销毁与回收在出块当场扣减，其余槽位逐块记入待发账户；根网基线始终优先从验证者槽位顶部划出。</figcaption>
</figure>

### 五个固定位置和一张目标表

六类去向分两处存储：`SubnetEmissionWeights` 依次存放销毁、回收、子网主、验证者与矿工五项，`SubnetGammaEmission` 另存各目标子网及对应份额。两处权重整数相加固定为 `2⁶⁴ − 1`，仅对第一处的五项求和有时会少算跨网 Gamma 份额。

例如区块 9,805,628，SN33 把约一成划给 SN51，读数是 1,844,674,407,370,955,161。全网有 11 个非根子网的 Gamma 目标表非空。目标必须在白名单里并已启用 Gamma，不能指向自己。经 `pallet-crowdloan` 建立子网租约且处于生效期的来源子网（可由 `SubtensorModule.SubnetUidToLeaseId` 核查）不得将 `owner` 调低至 18% 以下，也不得设置正的 Gamma 份额，以保障众筹出资方的约定分成。[^slots]

链上提供部分更新与整组替换两类修改入口：部分更新保留未指定槽位与原 Gamma 目标表，整组替换则从空表重写全部指定项（漏填的旧目标不会自动保留），核对调参交易前后须先区分调用入口。

### 最大余数法取整

链先把 Gamma 的所有目标合成一项。以 6 个最小单位为例，假设三个非零槽位的比例是 1∶2∶2，满足当时的基线要求。

| 槽位 | 精确值 | 先向下取整 | 余数分完后 |
|---|---:|---:|---:|
| 子网主 | 1.2 | 1 | 1 |
| 验证者 | 2.4 | 2 | 3 |
| 矿工 | 2.4 | 2 | 2 |

先分了 5 个，还剩 1 个。小数部分大的优先，小数相同看权重，权重也相同才看槽位顺序。验证者排在矿工前面，因此拿到第 6 个。这里的取整方法和[按机制拆预算](multi-mechanism.md#预算向机制与矿工的两级切分)、[按 UID 发给矿工](null.md#11-个最小单位的过滤与整数取整算例)都不同。[^round]

### 本块记账与本轮发放

`SubnetAlphaOutEmission` 先记录当块铸造毛额，随后当场扣除销毁或回收槽位，其余槽位各自累加至子网待发账户。中途修改拆分向量仅作用于后续新出区块，不重分已入账的待发余额；若遇结算队列顺延或输入状态未就绪，待发余额可跨过原定结算块继续累积。[^pending]

跨网 Gamma 槽位还需在各目标子网间做二次切分（如 11 个最小单位按 `2∶1` 分得 7 与 3，余 1 留存待分账户）；单个目标兑换失败时对应余额留待下轮重试，若子网主整组替换目标表，则先按旧比例结清存量，再将被移除目标尚未兑出的余额划入待发矿工奖励池。[^gamma]

## 验证者槽位中的根网基线扣减

根网份额先从验证者槽位中划出（算式中采用近似比例，根网 TAO 折算系数取自本页主网快照）：

```text
r = 0.41 × x / (x + A)      x = 根网 TAO × 0.18，A = 该子网池内、池外和协议暂存的 alpha 之和
根网所得 = min(验证者槽位, r)
验证者与 alpha 质押者所得 = 验证者槽位 − 根网所得
```

`r` 每个区块重算一次，不受子网主修改拆分向量的影响。新建子网初期 `A` 极小，`r` 约 39%，验证者槽位几乎全归根网；待 alpha 累计发行量增至 646 万枚后，`r` 降至约 5.7%（根网 TAO 约 577 万，区块 9,791,366）。

### 验证者槽位下限与零分结转

基线用**默认**验证者比例乘根比例。假设基线为总额的 10%，把验证者槽位从 41% 改到 20%，本地验证者和 alpha 质押者的初始预算就从 31% 变成 10%。若提交时想直接改到 10%，会因没有严格高于基线而被拒绝。若以后基线升到 20% 或更高，最多划走原来这个槽位，不会扣矿工和子网主的份额。[^baseline]

根网分红还受全网价格总和门控：只有全体合格子网**打折前**的慢线价格之和严格大于 `1`（2026-12-24 实测约为 `1.11`），链才累计根网分红；若总和小于或等于 `1`，该笔根网份额直接回收，本地验证者不会递补领走，且该门控独立于[第 48 名三次方价格门槛](subnet-share.md#第二步价格门槛)。[^split]

结算时，若累计矿工预算为 40、本地验证者预算为 10，而各机制只算出 36 的矿工激励，则留给本地分红的是 `40 + 10 − 36 = 14`。但已经算给子网主关联 UID、在后续步骤才被扣下的矿工奖励，不能再算一遍给验证者。[^residual]

<details>
<summary>算例：含 10% 直接销毁与 8% 根网基线的 500 枚预算切分</summary>

设某子网当期根网基线 `r = 8%`，子网主将拆分向量设为 `burn = 10%`、`owner = 12%`、`validator = 20%`、`miner = 58%`（无 `recycle` 与 `gamma`）。单轮 `tempo` 累计铸造毛额 `500` 枚 alpha 时，直接销毁 `50` 枚（仍计入 alpha 总发行计数），子网主分到 `60` 枚，矿工总预算 `290` 枚，验证者总槽位 `100` 枚；验证者槽位 `20%` 高于根网基线 `8%`，故先划出 `500 × 8% = 40` 枚归入根网预算（若全网未打折慢线价格之和不大于 `1`，该 `40` 枚直接回收），余下 `100 − 40 = 60` 枚（占毛额 `12%`）作为本地验证者与 alpha 质押者的初始分红预算，五项加总 `50 + 60 + 290 + 40 + 60 = 500` 枚。

</details>

### 1,000 枚毛预算的双机制与验证者分账算例

设一个结算周期内累计给参与者的毛额为 1,000 枚 alpha，所有区块均采用 18%、41%、41% 的近似比例。为隔离各步，设根网基线始终为 10%，根网分红条件满足，无销毁、回收和 Gamma 分配。按实数算到分配环节，忽略最小单位的取整。[^ledger]

| 预算分项 | 算式 | 金额（alpha） |
|---|---|---:|
| 子网主 | 1,000 × 18% | 180 |
| 根网预算 | 1,000 × 10% | 100 |
| 本地分红初始预算 | 1,000 × (41% − 10%) | 310 |
| 矿工预算 | 1,000 × 41% | 410 |

假设子网有两套机制，向量为 `[39321, 26214]`，恰好是 60% 和 40%。两名矿工 A、B 都与子网主无关。机制 0 给 A、B 的奖励比例为 75%、25%，机制 1 为 20%、80%。每列的分母都是本机制的矿工预算。

| 分配去向 | 机制 0 | 机制 1 | 合计 |
|---|---:|---:|---:|
| 矿工预算 | 410 × 60% = 246 | 410 × 40% = 164 | 410 |
| A | 246 × 75% = 184.5 | 164 × 20% = 32.8 | 217.3 |
| B | 246 × 25% = 61.5 | 164 × 80% = 131.2 | 192.7 |

A 占矿工预算的 53%，占毛额的 21.73%。若只看到机制 0 上的 75%，直接乘 410 会多算 90.2 枚。把五项合起来，`180 + 100 + 310 + 217.3 + 192.7 = 1,000`。

余下的 310 枚本地分红与 100 枚根网预算按各自通道结算。设两名有效验证者甲、乙本轮分红占比分别为 60% 与 40%，抽成（`take`）均为 10%：本地分红的 310 枚中，甲分得 `310 × 60% = 186` 枚毛分红，扣除 10% 抽成 18.6 枚归甲本人后，余下 167.4 枚注入甲在该子网的[份额池](staking.md#份额池sharepool记账)（占甲本地池 1% 的质押者分得约 1.674 枚）；乙同理分走 124 枚（抽成 12.4 枚、份额池 111.6 枚）。根网预算的 100 枚同样先按各验证者的 `take` 扣下抽成（直接记为该验证者在本子网的本地 alpha 质押），扣剩的本网 alpha 划入对应根网验证者的[篮子](root.md)铸造 β 份额，由根网 TAO 质押者按比例分享。

真实主网子网未必保留默认的 18 / 41 / 41。以区块 9,805,628 的 GPU 子网 SN51 为例，拆分向量设为子网主 9%、验证者槽位 31%、矿工 60%（单轮 360 枚中，子网主 32.4 枚、矿工 216 枚、验证者槽位 111.6 枚）。

若只把机制 1 改成所有矿工得分为零，按 [Yuma 的零分回退](yuma.md#步骤)，矿工实际只分出 246。于是本地分红预算变为 `410 + 310 − 246 = 474`，合计仍是 1,000。换成 [Null 的空行](null.md#11-个最小单位的过滤与整数取整算例)，矿工预算会在注册 UID 之间均分，不能照搬这个结果。

[^ledger]: 官方：[发行到结算的各层预算](https://www.bittensor.com/docs/concepts/emissions)。源码：[根网基线与上限](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/emission_weights.rs#L376-L417)、[v602 分机制传入预算](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/mechanism.rs#L859-L907)、[按激励比例分配矿工预算](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/epoch/run_epoch.rs#L1195-L1212)。逐笔取整参见[多机制](multi-mechanism.md#预算向机制与矿工的两级切分)。

## 发给子网主 UID 的矿工奖励

验证者把权重投给子网主 `coldkey` 名下任一已注册 `hotkey` 时，对应的矿工奖励不会入账，默认执行销毁，也可由子网配置为 `recycle`。部分处于冷启动或暂停竞赛阶段的子网借此扣留矿工预算；若改在拆分向量中下调 `miner` 槽位、上调 `burn` 槽位，处置结果相近，且比例可直接从链上向量读出。

核查单个子网时，拆分向量显示“销毁 0%”并不保证外部矿工真能拿到激励；部分子网会将权重打给团队控制的非关联普通 UID 后再另行处置，详见 [刷排放的手法史](../analysis/gaming.md)。

## 查询与修改向量

```bash
btcli subnets emission show --netuid 4
btcli subnets emission set --netuid 4 --owner 18% --validator 20% --miner 62% --dry-run
```

`--dry-run` 会列出改动前后的向量、根网基线以及验证者净得；核对输出无误后再去掉 `--dry-run` 提交。

### 移除 Gamma 目标时的待兑余额去向

旧向量给矿工 40%、验证者 32%、子网主 18%，给甲、乙两个 Gamma 目标分别 6%、4%。设两个目标都符合条件，根网基线低于 32%，子网没有租约限制，忽略最小单位取整：[^retarget]

| 调用方式与参数 | 预期目标配置 | 校验结果与余额处理 |
|---|---|---|
| 局部更新，把矿工调到 44%，其他都不动 | 只改一项 | 旧 Gamma 仍占 10%，合计 104%，无法成立 |
| 整组替换，矿工 44%、验证者 32%、子网主 18%、甲 6% | 去掉乙，合计 100% | 旧乙的待兑换量要从单独的账中取出 |
| 整组替换，矿工 44%、验证者 32%、子网主 18%、甲 5%、乙 1% | 两个目标都留下 | 乙的比例虽变小，仍在目标表中 |

假设按旧向量完成最后一次分摊后，甲账上已有 12 枚、乙有 8 枚未兑换的源网 alpha，矿工待发 80 枚：第二种操作后，甲仍保留 12 枚，乙的 8 枚转回矿工待发池使其增至 88 枚；第三种操作后，两笔余额维持 12 枚与 8 枚，矿工待发池仍为 80 枚。**是否留在新目标名单内**决定旧余额的去向，新比例只作用于后续分摊。

这 8 枚从未完成兑换。已经铸成并存入的 [Gamma](gamma.md#跨子网排放购买-gamma) 不在这笔转回里。复盘一次修改要同时留存更新前后的目标表与矿工待发量，单看新向量里的 44% 解释不了这次增加。

[^retarget]: 源码：[v602 局部合并和整组替换](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/emission_weights.rs#L676-L782)、[先按旧表分摊，再取出已移除目标的余额](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/emission_weights.rs#L783-L822)。

## 沿革

| 日期 | 版本 | 变化 |
|---|---|---|
| dTAO 前 | | 固定 18/41/41，全网同一开关 |
| 2026-10-19 | v481 | 子网主可改；burn、recycle 固定为 0，矿工至少 33%，每 50,400 块改一次 |
| 2026-11-05 | v488 | 开放 burn、recycle，合计至多 33% |
| 2026-11-20 | v490 | 增加 gamma 份额（代码 11-10 上主网，目标白名单 11-20 打开） |
| 2026-11-23 | v494 | 修改间隔改成参数，默认 360 块 |
| 2026-12-15 | v505（随 v506 上主网） | 取消矿工 33% 下限和 burn/recycle 上限 |

## 来源

- 官方：[Emissions 概念文档](https://www.bittensor.com/docs/concepts/emissions)、[Etao 发布页](https://www.bittensor.com/releases/etao)、[V488](https://www.bittensor.com/releases/v488-upgrade) / [V494](https://www.bittensor.com/releases/v494-upgrade) / [V505](https://www.bittensor.com/releases/v505-upgrade) 发布页
- 源码：[`v602` `emission_weights.rs`](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/emission_weights.rs)、[`v602` `run_coinbase.rs`](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/run_coinbase.rs)、[`v602` `leasing.rs`](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/leasing/mod.rs)

[^weights]: 源码：[`emission_weights.rs`](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/emission_weights.rs)。官方：[Etao 发布页](https://www.bittensor.com/releases/etao)。
[^split]: 源码：[v602 根网基线](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/emission_weights.rs#L383-L390)、[发行量组成](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/staking/stake_utils.rs#L34-L38)、[`run_coinbase.rs`](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/run_coinbase.rs) 第 375 至 497 行。
[^slots]: 源码：[v602 五个固定槽位](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/emission_weights.rs#L47-L54)、[总和校验](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/emission_weights.rs#L517-L551)、[局部更新](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/emission_weights.rs#L689-L715)、[整组替换与 Gamma 约束](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/emission_weights.rs#L715-L781)。链上：主网区块 9,805,628，`SubnetGammaEmission`。
[^round]: 源码：[v602 `apportion_largest_remainder`](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/run_coinbase.rs#L32-L72)、[六类入账顺序](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/run_coinbase.rs#L407-L428)。
[^pending]: 源码：[v602 每块处理](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/run_coinbase.rs#L428-L490)、[`drain_pending_weighing`](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/run_coinbase.rs#L584-L645)、[实际结算](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/run_coinbase.rs#L656-L677)。
[^gamma]: 源码：[v602 整数除法](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/staking/claim_root.rs#L165-L171)、[v602 `allot_gamma_emission` 和逐目标兑换](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/gamma.rs#L305-L342)、[`set_subnet_emission_split`](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/emission_weights.rs#L784-L800)。
[^baseline]: 源码：[v602 默认向量](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/emission_weights.rs#L243-L269)、[基线](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/emission_weights.rs#L383-L390)、[提交时严格大于](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/emission_weights.rs#L664-L673)、[逐块封顶](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/run_coinbase.rs#L448-L463)。
[^residual]: 源码：[v602 原始价格和](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/subnet_emissions.rs#L452-L458)、[严格大于 1](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/run_coinbase.rs#L684-L688)、[回收](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/run_coinbase.rs#L482-L490)、[本地剩余预算](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/run_coinbase.rs#L1061-L1098)、[未分配额](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/run_coinbase.rs#L997-L1023)、[矿工扣款](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/run_coinbase.rs#L785-L806)。
