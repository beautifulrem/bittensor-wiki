<script setup lang="ts">
import PoolLab from "../.vitepress/theme/PoolLab.vue";
</script>

# alpha 与兑换池

> **状态**：现行  
> **核对**：v602 源码与主网区块 9,805,628（2026-12-26）
> **相关**：[质押与兑换池](staking.md)、[子网份额](subnet-share.md)、[dTAO 之前](../history/root-voting.md)

每个子网有一种自己的代币，统称 **alpha**，和一个 TAO/alpha 兑换池。质押到子网就是用 TAO 向池子买 alpha，撤出就是卖回去。池子只有链在注资，个人不能提供流动性。这套结构由 2025 年 2 月 13 日的 dTAO 升级引入，起始区块 4,920,351。读本页不需要金融数学基础；读完后能手工算出单笔买卖的成交量与滑点、解释协议注资为何会改变池权重、看穿“账面市值”与“实际可提现 TAO”的差距。

<figure>
<div class="wiki-pool">
<img src="../assets/pool.webp" width="1942" height="809" alt="质押时用 TAO 换取子网 alpha，撤出时用 alpha 换回 TAO">
<span>质押</span><strong>兑换池</strong><span>撤出</span>
</div>
<figcaption>质押时用 TAO 换 alpha，撤出时换回 TAO。两次兑换的价格可能不同。</figcaption>
</figure>

## 直观理解：双罐自动柜台、流动性与市值幻觉

传统股票或外汇市场采用订单簿，必须同时有人挂买单、有人挂卖单才能撮合成交。子网的参与者随时可能质押或撤出，很难保证每一秒都有对手方在线，因此 Bittensor 为每个子网设立了一座不需要对手方的自动做市商（AMM）兑换池。

可以把一座兑换池想成摆在链上的两只透明储蓄罐：左罐装 TAO（`SubnetTAO`），右罐装该子网的 alpha（`SubnetAlphaIn`）。任何人拿 TAO 质押，就是往左罐投进 TAO、按数学公式从右罐取走一定数量的 alpha；撤出质押则相反。理解后面所有公式只需先抓牢三条直觉：

1. **为什么买会涨价、卖会跌价**：你往左罐投 TAO、从右罐拿走 alpha 后，池里的 TAO 变多、剩下的 alpha 变少。下一个人再来买时，更少的 alpha 对应更多的 TAO，单价自然变贵；反之连续卖出 alpha 会抽干左罐里的 TAO，单价一路下跌。
2. **什么是流动性（池深）**：两座池子储备分别是 `10 TAO ∶ 100 alpha` 与 `1,000 TAO ∶ 10,000 alpha`，在等权下它们的当前单价都是 `0.10 TAO / alpha`。但向浅池卖 `100 alpha` 会一口气抽走左罐一半的钱（只换出 `5 TAO`，成交均价跌到 `0.05`）；向深池卖同样 `100 alpha` 能换出约 `9.90 TAO`，价格只抖动不到 `2%`。承接同样交易而价格偏离越小，流动性就越好。
3. **为什么市值绝不等于能提走的现金**：网页上常见的“子网市值”只是拿“池外流通的 alpha 总数 × 下一笔极小交易的边际现价”。哪怕池外流通 `2,000` 枚 alpha、现价 `0.10 TAO`（账面市值 `200 TAO`），只要左罐里实际只装着 `100 TAO`，全世界所有持有人加在一起最多也不可能从左罐提走达到 `100 TAO` 的钱。

## 池子里有什么

| 存储项 | 含义 |
|---|---|
| `SubnetTAO` | 池中的 TAO |
| `SubnetAlphaIn` | 池中的 alpha |
| `SubnetAlphaOut` | 池外账面数量，含协议持有和仍计入发行的已销毁部分 |
| `SubnetProtocolAlpha` | 链自己买下并持有的 alpha |
| `AlphaBurned` | 已销毁的 alpha |

### 同一对储备，价格也能不同

动态池的边际价格是下一笔极小兑换的参考价。v602 用带权重的恒定乘积池，给 TAO 和 alpha 两边各设一个权重。[^pools]

```text
每枚 alpha 的价格 = (池中 TAO / 池中 alpha) × (alpha 权重 / TAO 权重)
```

假设储备是 100 TAO 和 1,000 alpha。两边各占 50%，现价就是 0.10 TAO。若 TAO 权重是 40%、alpha 权重是 60%，同样的储备给出 `0.10 × 0.60 / 0.40 = 0.15` TAO。只在两边等权时才能略去后面的比值。成交量一大还要考虑[滑点](staking.md#滑点怎么估)。[^price]

## 一次兑换的两种算法

**流动性**可以从一笔具体的买卖理解。用同样数量的 alpha 去换 TAO，如果只让成交价格偏离一点，就说这个池子对这笔交易的流动性较好。自动做市商（AMM）按照储备和权重计算兑换量。先拿最容易检查的等权情况练手。

### 等权池的乘法

小林在有 99 TAO、1,000 枚 alpha 的池子投入 1 TAO。忽略费用和取整，乘积固定为 99,000。新储备是 100 TAO、990 枚 alpha，因此拿到 10 枚。此时下一笔的参考价已从 0.099 升到约 0.10101 TAO / alpha。

如果中间没有任何变化，立刻把 10 枚全换回去，池中 alpha 恢复到 1,000，TAO 恢复到 99，正好取回 1 TAO。现实中两次兑换可能各收费用，期间还会有其他交易、协议注资和池税。把这道可逆的手算当成无损退出保证会出错。

### 带权池的幂次

v602 的动态池保持加权乘积。固定权重时，输入侧数量增大，输出侧必须减少才能维持这个乘积。指数决定两边配合的幅度。[^weighted]

| 符号 | 含义 | 范围与单位 |
|---|---|---|
| X、Y | 交易前输入侧、输出侧储备 | 均为正，各用对应代币 |
| d | 扣除输入侧兑换费后进入定价的数量 | 非负，与 X 同单位 |
| w | 输入侧权重 | 0 与 1 之间，输出侧为 1 − w |
| q | 用户能取走的数量 | 与 Y 同单位 |

```text
兑换前后相等    X^w × Y^(1−w) = (X+d)^w × (Y−q)^(1−w)
留下的比例      (Y−q) / Y = (X / (X+d))^(w / (1−w))
能取走的数量    q = Y × [1 − (X / (X+d))^(w / (1−w))]
```

把权重改成 2/3 与 1/3 来练习平方，纯数学例子，不代表主网实际权重。设输入侧有 90 TAO，输出侧有 1,000 枚 alpha，净投入 10 TAO。池子留下的比例是 `(90 ÷ 100)² = 0.81`，所以取走 190 枚。若只改为等权，指数变成 1，只能取走 100 枚。反向卖出时，X、Y 要交换，输入侧权重也随之变为原输出侧权重。

这条式子描述一次固定权重的完整成交。v602 源码在执行单笔兑换时还有四项协议细节：

- **输入侧先扣兑换费**：默认费率 `DefaultFeeRateStore = 33`，按 `33 / 65,535`（约 `0.05035%`）在输入代币上先扣费（自 `v601` 起作为 `fee_to_block_author` 结给出块节点），剩下的 `d` 才进入储备公式；若交易撞上限价保护而只部分成交，费用按实际成交输入重算。
- **两套精度路径**：两边恰好 `50% ∶ 50%` 等权时直接走 `128` 位整数乘除向下取整；非等权时用 `Q96`（96 位小数）算幂函数，并把留存比例向上加 `POW_ERR_Q96` 误差上界，使池子至多截留 `1 rao` 尾差，确保池不变量永不因舍入受损。
- **永不抽空输出罐**：即使输入极大（单笔上限为输入侧储备的 `1,000` 倍），输出量若触及输出侧储备也会被截断到至少留下 `1 rao`。
- **跨块不能套单笔公式**：协议每块注资会动态改写权重，不能把相隔几个区块的两组储备直接代入同一对固定权重重算。[^weighted]

<details>
<summary>练习。为什么市值不能当作可取走的 TAO？</summary>

假设等权池有 100 TAO、1,000 枚 alpha，池外另有 2,000 枚可卖。按现价 0.1 计算，池外市值为 200 TAO。若一次卖回全部池外代币，忽略费用与限制，取走 `100 × 2,000 ÷ 3,000 ≈ 66.67 TAO`。越卖池中 TAO 越少，不可能每枚都按第一笔的价格成交。再试[同价不同池深](../start/one-tao.md#先预测再把池子缩小)。

</details>

### 交互实验：调整权重、滑点、池税与市值兑现

跟着下面两步动手试算，先预测再拖动滑块：

1. 点“平方手算例（`2/3 ∶ 1/3`）”，确认不扣费投入 `10 TAO` 恰好换出 `190 alpha`；再把 `w_TAO` 拖回 `50%`，观察为什么储备不变、仅改权重会让现价与换出量同时跳变。
2. 点“恢复等权示例”，切到“卖 alpha 换 TAO”卖出 `100 alpha`，记下换出的 TAO；勾选“先经历一年 18% 池税”，观察为什么**交易前边际现价一分没变**，实际换出的 TAO 却变少了。

<PoolLab />

[^weighted]: 源码：[v602 swap_out 的等权与带权分支](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/swap/src/pallet/balancer.rs#L345-L388)、[边际价格](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/swap/src/pallet/balancer.rs#L416-L438)、[费用与 `1 rao` 保底](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/swap/src/pallet/swap_step.rs#L87-L120)、[默认费率测试](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/swap/src/pallet/tests.rs#L51-L80)。官方：[加权池的乘积及兑换公式](https://www.bittensor.com/docs/concepts/staking-pools)。

## 每块的注资

子网本块分到 `e` 个 TAO 后，链这样处理：[^inject]

1. 按现价算出要配多少 alpha：`e / 价格`。
2. 给这个数设上限：`根比例 × 本块 alpha 发行量`。根比例等于 `x / (x + A)`，`x` 是根网 TAO × 0.18（取自主网快照），`A` 是该子网 alpha 总量。
3. 没超上限就把 TAO 和 alpha 一起注入，价格不变。
4. 超出部分对应的 TAO 拿去市价买 alpha，叫**链上买入**（chain buy），买到的 alpha 归协议持有。

子网刚开时根比例接近 1，几乎全是注资。alpha 越发越多，根比例下降，更多 TAO 变成买盘。一家研究机构统计，2026 年 6 月 1 日到 11 月 9 日链上买入合计 383,802 TAO，约占新发 TAO 的三分之二。[^oym] 现在多数子网 alpha 的买方里有协议自己。

<figure class="diagram tracks">
  <strong>子网分到的 TAO 去哪里</strong>
  <div><i data-art="pool" aria-hidden="true"></i><b>配得上 alpha</b><span>按现价配对</span><span>一起注入池子</span></div>
  <div><i data-art="alpha" aria-hidden="true"></i><b>超出配额</b><span>市价买 alpha</span><span>协议持有</span></div>
  <figcaption>两条路径可以在同一块内同时发生。根比例越低，可用于配对的 alpha 上限越低。</figcaption>
</figure>

### 预算减半，哪一笔先变

按 v602 举例。现价每枚 0.10 TAO，根比例 25%，该子网这一块给参与者铸 1 枚 alpha。配池上限是 0.25 枚 alpha，最多能配 0.025 TAO。保持这些条件不动，只改分到的 TAO。

| 子网 TAO 预算 | 按现价需要的 alpha | 实际配对的 alpha | 配池 TAO | 用于买入的 TAO |
|---:|---:|---:|---:|---:|
| 0.060 | 0.60 | 0.25 | 0.025 | 0.035 |
| 0.030 | 0.30 | 0.25 | 0.025 | 0.005 |
| 0.020 | 0.20 | 0.20 | 0.020 | 0 |

第一行到第二行，TAO 预算减半，两个池内配对的数字却没动。第三行预算才低于配额，买入归零。表中假定成交成功、没有暂存、忽略取整。真实读数见[一个区块的两条路径](../reference/block-audit.md#再把两条路径分开)。

### 计算顺序、改权重公式与水库暂存

链在块初按**买入前现价** `P₀` 算出配池额 `(ΔT, ΔA)` 与多余买入预算。真正落地时却**先执行协议买入**（实际买出的 alpha 记入 `SubnetProtocolAlpha`），把池子现价推高到 `P₁ > P₀`；接着再把按旧价 `P₀` 配好的 `(ΔT, ΔA)` 注入池子。

由于 `ΔT / ΔA = P₀ < P₁`，若保持旧权重不变，注资会把刚涨上去的现价拉低。`update_weights_for_added_liquidity` 通过微调 18 位十进制精度的 `Perquintill` 权重，让注资前后的边际价格严格等于买入后的 `P₁`：[^execute]

```text
q₁ = w_alpha × T × (A + ΔA)
q₂ = w_TAO   × A × (T + ΔT)
新 TAO 权重   w'_TAO   = q₂ / (q₁ + q₂)
新 alpha 权重 w'_alpha = q₁ / (q₁ + q₂)
```

把新权重代回现价公式，`(T + ΔT)` 与 `(A + ΔA)` 在分子分母中恰好约掉：

```text
注资后现价 P' = (w'_alpha / w'_TAO) × ((T + ΔT) / (A + ΔA))
             = [w_alpha × T × (A + ΔA)] / [w_TAO × A × (T + ΔT)] × ((T + ΔT) / (A + ΔA))
             = (w_alpha / w_TAO) × (T / A) = P₁
```

这样“协议买入推高价格”和“随后的双边注资不改变价格”就能在同一区块内同时成立。

两边权重都受 `MIN_WEIGHT = 1%`（即 `[1%, 99%]`）约束。长期在买入后注资会让权重朝单侧漂移；一旦新权重越界，`adjust_protocol_liquidity` 会把上次暂存量与本次新增量合并，依次尝试“双边一起入池 → 只进 alpha → 只进 TAO”，仍会越界的部分留在 `BalancerTaoReservoir` 或 `BalancerAlphaReservoir` 水库里等后续区块消化。已铸出的水库 alpha 计入减半总发行量，暂不参与池价计算。[^reservoir]

<details>
<summary>协议单元测试如何验证“单边注资也能保持现价不变”</summary>

v602 的 [`pallets/swap/src/pallet/tests.rs`](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/swap/src/pallet/tests.rs#L114-L181)（`test_adjust_protocol_liquidity_happy`）在一个 `1,000 TAO`、`4,000 alpha` 的初始等权池（现价 `0.25 TAO`）上连续测试了 38 组不成比例的 `(ΔT, ΔA)`，包括极端单边注资 `(1,000 TAO, 0)` 与 `(0, 1,000 alpha)`。例如只注入 `1,000 TAO`、`0 alpha` 时：

1. `q₁ = 0.5 × 1,000 × 4,000 = 2,000,000`，`q₂ = 0.5 × 4,000 × 2,000 = 4,000,000`。
2. 新权重变为 `w'_TAO = 2/3`、`w'_alpha = 1/3`（仍在 `[1%, 99%]` 界内）。
3. 注资后现价 `((1/3) / (2/3)) × (2,000 / 4,000) = 0.5 × 0.5 = 0.25 TAO`，测试断言前后相对误差不超过 `10⁻¹²`。

</details>

### 三个历史口径

| 版本证据 | 配池 alpha 的上限 |
|---|---|
| v2.0.0 | 该子网的单块 alpha 曲线值 |
| v419 | 曲线值与全网单块 TAO 发行数取较小者 |
| v421 起 | 曲线值乘根比例。v432 删去份额公式中的根比例，配池上限仍用它 |

这三行列的是能在标签中直接复查的实现。要重算某次[减半](../events/2025-12-first-halving.md)对池子的影响，先确定当时使用哪种上限。[^caps]

### 同样分到 0.12 TAO，换三代代码会怎样

用同一个假设输入隔离配池规则。子网符合发放条件，普通注册开启。预算 0.12 TAO，现价每枚 0.10 TAO，参与者曲线值 1 枚。需要全网单块发行数的版本取 0.5，使用根比例的版本取 25%。按现价配足原本需要 1.2 枚。各行采用对应标签的实现，忽略取整。[^caps]

| 版本 | 配池上限 | 新铸配池 alpha | 写入配池的 TAO | 单列的额外买入预算 |
|---|---:|---:|---:|---:|
| v2.0.0 | 1 | 1 | 0.12 | 此处没有该分项 |
| v419 | min(1, 0.5) = 0.5 | 0.5 | 0.05 | 0.07 |
| v421 的上限规则，v602 仍用 | 1 × 25% = 0.25 | 0.25 | 0.025 | 0.095 |

第一行容易算错。旧代码把 alpha 截到 1，却保留原来的 TAO 注入量。假设一个等权池原有 10 TAO、100 枚 alpha，直接加完变成 10.12 和 101，储备比升到约 0.100198。不能从这行凭空补出一笔 0.02 TAO 的单独买入。

后两行在达到上限后，用截短的 alpha 乘现价重算配池 TAO，差额才列作买入预算。要继续核对实付，还需要当时的成交记录。表中的三个版本各用自己的历史规则，0.12 是人为固定的预算，不代表它们在同一市场下都会给这个子网相同的份额。

## 池税

v508 起，链按比例减少两边储备。TAO 按 `RemovalMode` 处理，本次主网读数为 Burn。alpha 则走回收路径，会减少发行计数。两边等比例减少，理论价格不变，能承接的交易量变小。[^tax]

主网年率 18%，测试网为 0，代码上限 50%。年率用复利折到每一块：`f = 1 − (1 − r)^(1 / 每年块数)`，在 `Q64` 下向上加 `1 ULP`。单块扣减时，代码先对两边向下取整，再用整数除法把比例偏大的一侧向下缩减到接近 `burn_tao × alpha ≈ burn_alpha × tao`（余数截断误差小于 `1 rao`），使扣税本身几乎不拨动边际现价。若没有其他变动，忽略取整与储备下限，100 TAO 和 1,000 alpha 一年后各剩约 82 和 820。某边扣不到 `1 rao` 或储备已触及 `POOL_LIQUIDITY_TAX_FLOOR = 1,000,000 rao`（0.001 枚）时，该池本块不扣。[^taxcode]

池税对持有人的影响体现在滑点和注销清算上：其他条件不变，同样卖 100 个 alpha，一年后的滑点更大。

## 平滑价格

链记录两条平滑价格：

- **慢线** `SubnetMovingPrice`。每块向现价靠拢 `α × b/(b+h)`，`b` 是启动后经过的块数，`h` 默认 201,600 块（28 天），`α` 在主网是 0.0003。价格从 0 起步。子网越年轻靠得越慢。现价超过 1 TAO 的部分按 1 计。子网在调用 `start` 之前，慢线不走。它决定排放份额、注销排序和押金估值。
- **快线** `SubnetFastMovingPrice`。半衰期两小时，用在根网篮子的交易保护上。

慢线走得慢，是为了让一次大额买入很难立刻换来排放。代价是新子网的真实需求要几周才反映出来。

快线在子网启动前就可以更新，第一次取现价，也不套用慢线的 1 TAO 上限。慢线等到启动才动。每块先用已有慢线计算发放，处理买入、注资和池税，再更新价格。用块末的慢线反推本块初始份额，会差一个更新步骤。[^order]

## 流通量的几种口径

查市值时要看清用了哪一种：

- 池外 alpha × 价格：最常见；
- 池内加池外再乘价格：包含池中储备。若要核对减半用的总发行量，还要加[暂存的 alpha](issuance.md#回收会改变下次计算的基数)；
- 合格 alpha：池外减去协议持有和已销毁，用于 [易主门槛](conviction.md)。

任何一种都按现价估算，没有计入卖出的冲击。要知道真能换回多少，用 `btcli query quote-unstake`。

## 自测练习

<details>
<summary>练习：某池当前储备为 200 TAO、1,000 alpha，当前权重为 w_TAO = 50%、w_alpha = 50%（现价 0.20 TAO）。若协议本块向该池注入 ΔT = 0 TAO、ΔA = 1,000 alpha，为保持现价 0.20 TAO 不变，新的 TAO 权重 w'_TAO 会变成多少？</summary>

会变成 `1/3`（约 `33.33%`），新的 alpha 权重变为 `2/3`（约 `66.67%`）。逐步复算：`q₁ = 0.5 × 200 × (1,000 + 1,000) = 200,000`；`q₂ = 0.5 × 1,000 × (200 + 0) = 100,000`。因此 `w'_TAO = 100,000 / (200,000 + 100,000) = 1/3`，`w'_alpha = 2/3`。代回验算现价：`(200 / 2,000) × ((2/3) / (1/3)) = 0.10 × 2 = 0.20 TAO`，价格严格不变。

</details>

[^pools]: 官方：[Staking and pools](https://www.bittensor.com/docs/concepts/staking-pools)。源码：[`balancer.rs`](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/swap/src/pallet/balancer.rs)。
[^inject]: 源码：[`run_coinbase.rs`](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/run_coinbase.rs) 的 `get_subnet_terms`。
[^oym]: 三方：[Own Your Mind](https://ownyourmind.ai/projects/bittensor) 更新记录，2026-12-11。
[^tax]: 官方：[V508 发布页](https://www.bittensor.com/releases/v508-upgrade)。链上：`PoolLiquidityTaxBps` = 1800。
[^price]: 源码：[v602 `current_price` 传入的储备顺序](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/swap/src/pallet/impls.rs#L37-L48)、[`calculate_price`](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/swap/src/pallet/balancer.rs#L416-L437)。
[^execute]: 源码：[v602 `get_subnet_terms`](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/run_coinbase.rs#L327-L372)、[v602 买入并记实际成交](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/run_coinbase.rs#L180-L213)、[再调整流动性](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/run_coinbase.rs#L240-L270)、[`update_weights_for_added_liquidity`](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/swap/src/pallet/balancer.rs#L451-L496)。
[^reservoir]: 源码：[v602 默认权重和下限](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/swap/src/pallet/balancer.rs#L96-L133)、[v602 `adjust_protocol_liquidity`](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/swap/src/pallet/impls.rs#L111-L184)、[储备和实际买入的入账口径](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/run_coinbase.rs#L272-L306)。
[^caps]: 源码：[v2.0.0 配池量](https://github.com/RaoFoundation/subtensor/blob/v2.0.0/pallets/subtensor/src/coinbase/run_coinbase.rs#L68-L97)、[v419 上限](https://github.com/RaoFoundation/subtensor/blob/v3.4.5-419/pallets/subtensor/src/coinbase/run_coinbase.rs#L190-L220)、[v421 新上限](https://github.com/RaoFoundation/subtensor/blob/v3.4.6-421/pallets/subtensor/src/coinbase/run_coinbase.rs#L205-L222)、[v432 配池量](https://github.com/RaoFoundation/subtensor/blob/v432/pallets/subtensor/src/coinbase/run_coinbase.rs#L239-L255)、[v432 份额](https://github.com/RaoFoundation/subtensor/blob/v432/pallets/subtensor/src/coinbase/subnet_emissions.rs#L354-L382)。
[^taxcode]: 源码：[v602 税率和复利](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/pool_liquidity_tax.rs#L33-L76)、[`tax_subnet_pool`](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/pool_liquidity_tax.rs#L138-L179)。链上：主网区块 9,805,628，测试网区块 8,743,980，`PoolLiquidityTaxBps` 与 `RemovalMode`。
[^order]: 源码：[v602 `block_step_for` 的顺序](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/block_step.rs#L23-L52)、[快慢线更新](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/staking/stake_utils.rs#L107-L152)。
