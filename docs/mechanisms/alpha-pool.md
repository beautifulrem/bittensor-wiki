# alpha 与兑换池

> **状态**：现行  
> **核对**：v602 源码与主网区块 9,805,628（2026-12-26）
> **相关**：[质押与兑换池](staking.md)、[子网份额](subnet-share.md)、[dTAO 之前](../history/root-voting.md)

每个子网有一种自己的代币，统称 **alpha**，和一个 TAO/alpha 兑换池。质押到子网就是用 TAO 向池子买 alpha，撤出就是卖回去。池子只有链在注资，个人不能提供流动性。这套结构由 2025 年 2 月 13 日的 dTAO 升级引入，起始区块 4,920,351。

<figure>
<div class="wiki-pool">
<img src="../assets/pool.webp" width="1942" height="809" alt="质押时用 TAO 换取子网 alpha，撤出时用 alpha 换回 TAO">
<span>质押</span><strong>兑换池</strong><span>撤出</span>
</div>
<figcaption>质押时用 TAO 换 alpha，撤出时换回 TAO。两次兑换的价格可能不同。</figcaption>
</figure>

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

这条式子描述一次固定权重的完整成交。源码对等权走整数计算，其他权重使用定点幂函数；实际报价还有最小单位、费用、限价、可用储备等约束。协议注资可以重新调整权重。不能拿两次注资之间的储备直接套一次兑换公式。

<details>
<summary>练习。为什么市值不能当作可取走的 TAO？</summary>

假设等权池有 100 TAO、1,000 枚 alpha，池外另有 2,000 枚可卖。按现价 0.1 计算，池外市值为 200 TAO。若一次卖回全部池外代币，忽略费用与限制，取走 `100 × 2,000 ÷ 3,000 ≈ 66.67 TAO`。越卖池中 TAO 越少，不可能每枚都按第一笔的价格成交。再试[同价不同池深](../start/one-tao.md#先预测再把池子缩小)。

</details>

[^weighted]: 源码：[v602 swap_out 的等权与带权分支](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/swap/src/pallet/balancer.rs#L349-L391)、[边际价格](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/swap/src/pallet/balancer.rs#L416-L438)。官方：[加权池的乘积及兑换公式](https://www.bittensor.com/docs/concepts/staking-pools)。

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

### 计算顺序和执行顺序

链先计算能配多少，得到买入预算。执行时先买入，按实际成交增加 `SubnetProtocolAlpha`，再加流动性。注资会调整两边的权重，尽量维持**买入后**的边际价格，所以“注资不改变价格”和“本块买入推高价格”可以同时成立。[^execute]

两边权重都不能低于 1%。遇到越界时，链合并上次暂存和本次新增量，先试两边一起加入，再试只加 alpha，最后试只加 TAO。仍放不进去的继续暂存。已铸出的暂存 alpha 算在发行量里，尚不参与池价计算。[^reservoir]

### 三个历史口径

| 版本证据 | 配池 alpha 的上限 |
|---|---|
| v2.0.0 | 该子网的单块 alpha 曲线值 |
| v419 | 曲线值与全网单块 TAO 发行数取较小者 |
| v421 起 | 曲线值乘根比例。v432 删去份额公式中的根比例，配池上限仍用它 |

这三行列的是能在标签中直接复查的实现。要重算某次[减半](../events/2025-12-first-halving.md)对池子的影响，先确定当时使用哪种上限。[^caps]

## 池税

v508 起，链按比例减少两边储备。TAO 按 `RemovalMode` 处理，本次主网读数为 Burn。alpha 则走回收路径，会减少发行计数。两边等比例减少，理论价格不变，能承接的交易量变小。[^tax]

主网年率 18%，测试网为 0，代码上限 50%。年率用复利折到每一块。若没有其他变动，忽略取整与储备下限，100 TAO 和 1,000 alpha 一年后各剩约 82 和 820。每块扣除比例约为 `1 − 0.82^(1 / 每年块数)`。某边扣不到一个最小单位或已到储备下限时，该池本块不扣。[^taxcode]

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
