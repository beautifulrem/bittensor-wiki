# 子网内部拆分

> **状态**：现行（代号 Etao，v481 起，2026-10-19）  
> **核对**：v602 源码，主网区块 9,805,628（2026-12-26）
> **相关**：[子网份额](subnet-share.md)、[根网与篮子](root.md)、[Gamma](gamma.md)

链每块铸出参与者的 alpha，按子网主设定的**拆分向量**分账。到子网结算时，链把累计的预算按评分分给参与者。默认比例约为子网主 18%、验证者 41%、矿工 41%。

向量管的是 alpha 的内部分配，对子网能从全网分到多少 TAO 没有影响。

<figure class="diagram proportion">
  <strong>默认拆分下，每 100 枚 alpha 的去向</strong>
  <div class="segments" aria-hidden="true"><i style="flex: 18"></i><i style="flex: 41"></i><i style="flex: 41"></i></div>
  <div class="legend">
    <span>子网主 <b>18%</b></span>
    <span>验证者槽位 <b>41%</b></span>
    <span>矿工 <b>41%</b></span>
  </div>
  <figcaption>根网部分先从验证者的 41% 里扣。子网主可改比例，实际分配要看该子网的向量。</figcaption>
</figure>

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

### 五个固定位置和一张目标表

六类去向分两处存。`SubnetEmissionWeights` 顺序为销毁、回收、子网主、验证者、矿工。`SubnetGammaEmission` 另存目标子网及各自的份额。把两处的权重整数相加，应当正好是 `2⁶⁴ − 1`。只把第一处的五项加起来，有时会少一截。

例如区块 9,805,628，SN33 把约一成划给 SN51，读数是 1,844,674,407,370,955,161。全网有 11 个非根子网的 Gamma 目标表非空。目标必须在白名单里并已启用 Gamma，不能指向自己。有有效租约的来源子网不能设置正的 Gamma 份额。[^slots]

部分更新保留没指定的固定位置和原 Gamma 表。整组替换从零开始，要求各项按顺序写入。漏掉的旧项不会自动保留。检查变更前后，先弄清调用走哪种入口。

### 余下一个最小单位给谁

链先把 Gamma 的所有目标合成一项。以 6 个最小单位为例，假设三个非零槽位的比例是 1∶2∶2，满足当时的基线要求。

| 槽位 | 精确值 | 先向下取整 | 余数分完后 |
|---|---:|---:|---:|
| 子网主 | 1.2 | 1 | 1 |
| 验证者 | 2.4 | 2 | 3 |
| 矿工 | 2.4 | 2 | 2 |

先分了 5 个，还剩 1 个。小数部分大的优先，小数相同看权重，权重也相同才看槽位顺序。验证者排在矿工前面，因此拿到第 6 个。这里的取整方法和[按机制拆预算](multi-mechanism.md#一笔预算怎样拆两次)、[按 UID 发给矿工](null.md#手算一笔-11-个单位的预算)都不同。[^round]

### 本块记账与本轮发放

`SubnetAlphaOutEmission` 记录本块毛额，随后才销毁或回收。其他部分分别进入待发账户。某块之后改了向量，只影响后面新记的金额，不会重分已累计的部分。排队或输入状态不一致导致结算延期时，待发额可以跨过原定的结算点。[^pending]

Gamma 还要在目标之间分一次。例如待分 11 个单位，两个目标按 2∶1 得到 7 和 3，剩余 1 还在待分账户里。目标兑换失败时，对应余额留待再试。若整组换掉目标，先按旧比例分账，再把被移除目标尚未兑换的余额转入待发矿工奖励。[^gamma]

## 根网先拿走一块

根网部分先从验证者槽位里划出。以下用近似比例，根网 TAO 折算系数取自本页主网快照。

```text
r = 0.41 × x / (x + A)      x = 根网 TAO × 0.18，A = 该子网池内、池外和协议暂存的 alpha 之和
根网所得 = min(验证者槽位, r)
验证者与 alpha 质押者所得 = 验证者槽位 − 根网所得
```

`r` 每块重算，与子网主怎么改向量无关。刚开的子网 A 很小，r 约 39%，验证者槽位几乎全归根网。随着 alpha 增发，r 下降，发行 646 万 alpha 的子网约为 5.7%（根网 TAO 约 577 万，区块 9,791,366）。

### 改小验证者槽位会怎样

基线用**默认**验证者比例乘根比例。假设基线为总额的 10%，把验证者槽位从 41% 改到 20%，本地验证者和 alpha 质押者的初始预算就从 31% 变成 10%。若提交时想直接改到 10%，会因没有严格高于基线而被拒绝。若以后基线升到 20% 或更高，最多划走原来这个槽位，不会扣矿工和子网主的份额。[^baseline]

根网那一份还要过另一道条件。合格子网**打折前**的慢线价格之和严格大于 1 才累计根网分红，等于 1 也要回收，本地验证者不会补拿。该条件与[第 48 名的价格门槛](subnet-share.md#第二步价格门槛)不同。2026-12-24 的旧读数约为 1.11。[^split]

结算时，若累计矿工预算为 40、本地验证者预算为 10，而各机制只算出 36 的矿工激励，则留给本地分红的是 `40 + 10 − 36 = 14`。但已经算给子网主关联 UID、在后续步骤才被扣下的矿工奖励，不能再算一遍给验证者。[^residual]

### 从 1,000 枚 alpha 算到两个矿工

以下是一个完整的教学账本。假设一个结算周期内累计给参与者的毛额为 1,000 枚 alpha，所有区块都用 18%、41%、41% 的近似比例。为隔离各步，假设根网基线始终为 10%，根网分红条件满足，无销毁、回收和 Gamma 分配。按实数算到分配环节，忽略最小单位的取整。[^ledger]

| 先算哪个数 | 算式 | 金额 |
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

<figure class="diagram distribution">
  <strong>把 410 枚矿工预算沿两场比赛分下去</strong>
  <div class="grouping"><b style="flex:246">机制 0 · 246</b><b style="flex:164">机制 1 · 164</b></div>
  <svg viewBox="0 0 410 102" preserveAspectRatio="none" aria-hidden="true">
    <path fill="var(--blue)" d="M0 0H184.5V102H0Z"/>
    <path fill="var(--teal)" d="M278.8 0H410V102H278.8Z"/>
    <path fill="var(--blue)" d="M184.5 0H246C246 55 278.8 47 278.8 102H217.3C217.3 47 184.5 55 184.5 0"/>
    <path fill="var(--teal)" d="M246 0H278.8C278.8 55 217.3 47 217.3 102H184.5C184.5 47 246 55 246 0"/>
  </svg>
  <div class="grouping"><span style="flex:217.3">A　217.3</span><span style="flex:192.7">B　192.7</span></div>
  <div class="time-edge"><span>184.5 + 32.8</span><span>61.5 + 131.2</span></div>
  <figcaption>蓝色来自机制 0，绿色来自机制 1。A 拿到了蓝带的 75%，却只拿到绿带的 20%。两笔合起来占全部矿工预算的 53%。</figcaption>
</figure>

A 占矿工预算的 53%，占毛额的 21.73%。若只看到机制 0 上的 75%，直接乘 410 会多算 90.2 枚。把五项合起来，`180 + 100 + 310 + 217.3 + 192.7 = 1,000`。

继续把剩下的 `310` 枚本地分红和 `100` 枚根网预算走完最后两步（假设两位有效验证者甲、乙全部质押在本地或同时参评根网，本轮分红占比为 `60%` 与 `40%`，验证者抽成均为 `10%`）：

1. **本地验证者与子网质押者（`310` 枚）**：验证者甲拿到 `310 × 60% = 186` 枚毛分红，先扣 `10%` 抽成 `18.6` 枚归甲本人，余下 `167.4` 枚注入甲在该子网的 [份额池](staking.md#分红怎样落到个人账户份额池sharepool)；若某质押者占甲本地池的 `1%`，当轮分到约 `1.674` 枚 alpha。验证者乙同理分走 `124` 枚（抽成 `12.4` 枚、质押者池 `111.6` 枚）。
2. **根网验证者与根网质押者（`100` 枚）**：各验证者同样先按各自的 `take` 扣下抽成（直接记为该验证者在本子网的本地 alpha 质押），扣剩的本网 alpha 排入对应根网验证者的 [篮子](root.md) 铸造 `β` 份额，由根网 TAO 质押者按比例分享。

真实主网子网未必保留默认的 `18 / 41 / 41`。例如区块 `9,805,628` 的 GPU 子网 SN51 就把拆分向量设成了子网主 `9%`、验证者槽位 `31%`、矿工 `60%`（一轮 `360` 枚中子网主 `32.4` 枚、矿工 `216` 枚、验证者槽位 `111.6` 枚）。

若只把机制 1 改成所有矿工得分为零，按 [Yuma 的零分回退](yuma.md#步骤)，矿工实际只分出 246。于是本地分红预算变为 `410 + 310 − 246 = 474`，合计仍是 1,000。换成 [Null 的空行](null.md#手算一笔-11-个单位的预算)，矿工预算会在注册 UID 之间均分，不能照搬这个结果。

[^ledger]: 官方：[发行到结算的各层预算](https://www.bittensor.com/docs/concepts/emissions)。源码：[根网基线与上限](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/emission_weights.rs#L376-L417)、[v602 分机制传入预算](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/mechanism.rs#L859-L907)、[按激励比例分配矿工预算](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/epoch/run_epoch.rs#L1195-L1212)。逐笔取整参见[多机制](multi-mechanism.md#一笔预算怎样拆两次)。

## 发给子网主 UID 的矿工奖励

验证者把权重打给子网主 coldkey 名下任一已注册的 hotkey 时，对应的矿工奖励不会到账，默认销毁，也可以设成 recycle。这是子网常用的“暂时不发矿工奖励”的办法。直接把 miner 槽位调低、burn 槽位调高，效果相近而且更透明，任何人都能从向量里读出来。

看一个子网时，“销毁 0%”并不保证矿工真拿到了钱。有的子网把奖励打给团队控制的另一个 UID 再转手，见 [刷排放的手法史](../analysis/gaming.md)。

## 改向量

```bash
btcli subnets emission show --netuid 4
btcli subnets emission set --netuid 4 --owner 18% --validator 20% --miner 62% --dry-run
```

`--dry-run` 会列出改动前后的向量、根网基线以及验证者净得。先看一遍再去掉这个参数。

### 换掉 Gamma 目标，之前积下的 alpha 去哪了

旧向量给矿工 40%、验证者 32%、子网主 18%，给甲、乙两个 Gamma 目标分别 6%、4%。设两个目标都符合条件，根网基线低于 32%，子网没有租约限制。下面忽略最小单位取整。[^retarget]

| 操作 | 提交后想得到的结果 | 要检查的地方 |
|---|---|---|
| 局部更新，把矿工调到 44%，其他都不动 | 只改一项 | 旧 Gamma 仍占 10%，合计 104%，无法成立 |
| 整组替换，矿工 44%、验证者 32%、子网主 18%、甲 6% | 去掉乙，合计 100% | 旧乙的待兑换量要从单独的账中取出 |
| 整组替换，矿工 44%、验证者 32%、子网主 18%、甲 5%、乙 1% | 两个目标都留下 | 乙的比例虽变小，仍在目标表中 |

假设按旧向量完成最后一次分摊后，甲账上已有 12 枚、乙有 8 枚未兑换的源网 alpha，矿工待发 80 枚。第二种操作后，甲仍有 12，乙的 8 转回矿工待发使其变成 88。第三种操作后，两笔余额仍是 12 和 8，矿工待发仍为 80。**是否留在新目标表中**决定旧余额的去向。新比例只管后续分摊。

这 8 枚从未完成兑换。已经铸成并存入的 [Gamma](gamma.md#用排放买别家的-gamma) 不在这笔转回里。复盘一次修改要同时留存更新前后的目标表与矿工待发量，单看新向量里的 44% 解释不了这次增加。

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

## 自测练习

<details>
<summary>练习：某子网当前根网基线 r = 8%，子网主把拆分向量改为 burn = 10%、owner = 12%、validator = 20%、miner = 58%（无 recycle 与 gamma）。一个 tempo 累计铸造毛额 500 枚 alpha，各槽位和本地分红初始预算分别是多少？</summary>

按比例依次为：直接销毁 `50` 枚（仍计入 alpha 总发行量），子网主 `60` 枚，矿工总预算 `290` 枚，验证者总槽位 `100` 枚。由于验证者槽位 `20%` 高于根网基线 `8%`，根网先切走 `500 × 8% = 40` 枚（前提是全网合格子网未打折慢线价格之和严格大于 `1`，否则这 `40` 枚被回收），留给本地验证者与子网 alpha 质押者的初始分红预算为 `100 − 40 = 60` 枚（占毛额的 `12%`）。五项加总 `50 + 60 + 290 + 40 + 60 = 500` 枚。

</details>

[^weights]: 源码：[`emission_weights.rs`](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/emission_weights.rs)。官方：[Etao 发布页](https://www.bittensor.com/releases/etao)。
[^split]: 源码：[v602 根网基线](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/emission_weights.rs#L383-L390)、[发行量组成](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/staking/stake_utils.rs#L34-L38)、[`run_coinbase.rs`](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/run_coinbase.rs) 第 375 至 497 行。
[^slots]: 源码：[v602 五个固定槽位](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/emission_weights.rs#L47-L54)、[总和校验](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/emission_weights.rs#L517-L551)、[局部更新](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/emission_weights.rs#L689-L715)、[整组替换与 Gamma 约束](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/emission_weights.rs#L715-L781)。链上：主网区块 9,805,628，`SubnetGammaEmission`。
[^round]: 源码：[v602 `apportion_largest_remainder`](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/run_coinbase.rs#L32-L72)、[六类入账顺序](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/run_coinbase.rs#L407-L428)。
[^pending]: 源码：[v602 每块处理](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/run_coinbase.rs#L428-L490)、[`drain_pending_weighing`](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/run_coinbase.rs#L584-L645)、[实际结算](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/run_coinbase.rs#L656-L677)。
[^gamma]: 源码：[v602 整数除法](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/staking/claim_root.rs#L165-L171)、[v602 `allot_gamma_emission` 和逐目标兑换](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/gamma.rs#L305-L342)、[`set_subnet_emission_split`](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/emission_weights.rs#L784-L800)。
[^baseline]: 源码：[v602 默认向量](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/emission_weights.rs#L243-L269)、[基线](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/emission_weights.rs#L383-L390)、[提交时严格大于](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/emission_weights.rs#L664-L673)、[逐块封顶](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/run_coinbase.rs#L448-L463)。
[^residual]: 源码：[v602 原始价格和](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/subnet_emissions.rs#L452-L458)、[严格大于 1](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/run_coinbase.rs#L684-L688)、[回收](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/run_coinbase.rs#L482-L490)、[本地剩余预算](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/run_coinbase.rs#L1061-L1098)、[未分配额](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/run_coinbase.rs#L997-L1023)、[矿工扣款](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/run_coinbase.rs#L785-L806)。
