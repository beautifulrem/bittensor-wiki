<script setup lang="ts">
import PoolLab from "../.vitepress/theme/PoolLab.vue";
</script>

# alpha 与兑换池

> **状态**：现行  
> **核对**：v602 源码与主网区块 9,805,628（2026-12-26）
> **相关**：[质押与兑换池](staking.md)、[子网份额](subnet-share.md)、[dTAO 之前](../history/root-voting.md)

两个子网的 alpha 都标价 0.10 TAO。各卖出 100 枚，一个池子只付 5 TAO，另一个能付约 9.90 TAO。差别在于池子里原本有多少储备。

自 2025 年 2 月 13 日 dTAO 升级（区块 4,920,351）起，每个非根子网都有独立的 alpha 与 TAO/alpha 兑换池。质押时用 TAO 买入 alpha，撤出时再卖回兑换池；只有协议本身能向池内注入双边流动性。

## 储备深度与成交滑点

卖出 alpha 时，兑换池直接按储备与定价公式付出 TAO，无需等待对手方挂单，这套机制即**自动做市商**（AMM）。

取两个暂不计手续费的等权兑换池，TAO 与 alpha 储备比均为 1∶10：

| 卖出 100 枚 alpha | 浅池 | 深池 |
|---|---:|---:|
| 交易前的 TAO | 10 | 1,000 |
| 交易前的 alpha | 100 | 10,000 |
| 换回的 TAO | 5 | 约 9.90 |
| 每枚成交均价（TAO） | 0.05 | 约 0.099 |

浅池中，这一笔卖单取走了一半 TAO；深池中，同样规模的卖单只取走约 1%。同额交易对成交价的偏离越小，兑换池的**流动性**越好。买入方向相反：池内 TAO 增多、alpha 减少，后续买单的单价随之抬高。

账面市值不等于可提现金额。假设池外流通 2,000 枚 alpha，按每枚 0.10 TAO 现价估值，账面市值为 200 TAO；若池内仅有 100 TAO 且无新资金流入，全体持有人悉数卖出所得总和也低于 100 TAO。

## 兑换池存储项

| 存储项 | 含义 |
|---|---|
| `SubnetTAO` | 兑换池中的 TAO 储备 |
| `SubnetAlphaIn` | 兑换池中的 alpha 储备 |
| `SubnetAlphaOut` | 池外账面流通量，含协议自持与仍计入发行的已销毁部分 |
| `SubnetProtocolAlpha` | 协议通过市价买入并持有的 alpha |
| `AlphaBurned` | 已销毁的 alpha |
| `Swap.AlphaWeight` | 带权池中 alpha 一侧的 18 位定点权重（`Perquintill`） |
| `BalancerTaoReservoir` / `BalancerAlphaReservoir` | 因权重触及 `[1%, 99%]` 边界暂未入池的双边水库余额 |

### 加权边际价格公式

动态池的边际价格是下一笔极小兑换的参考价。v602 采用带权恒定乘积池，为 TAO 与 alpha 两侧分别维护权重：[^pools]

```text
每枚 alpha 的价格 = (池中 TAO / 池中 alpha) × (alpha 权重 / TAO 权重)
```

假设储备为 100 TAO 与 1,000 alpha：两侧各占 50% 时，现价为 0.10 TAO；若 TAO 权重为 40%、alpha 权重为 60%，同一对储备对应的现价升至 `0.10 × 0.60 / 0.40 = 0.15` TAO。仅在两侧等权时才能省去权重比。大额成交的实际均价还受[滑点](staking.md#滑点怎么估)影响。[^price]

## 一次兑换的两种算法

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

取权重 2/3 与 1/3 作算例（非主网实际权重）。设输入侧有 90 TAO，输出侧有 1,000 枚 alpha，净投入 10 TAO。池内留存比例为 `(90 ÷ 100)² = 0.81`，换出 190 枚；若改为等权，指数变为 1，只能换出 100 枚。反向卖出时，X、Y 对调，输入侧权重也换为原输出侧权重。

v602 在执行单笔兑换时按序叠加三项约束：首先在输入代币上按 `DefaultFeeRateStore = 33`（`33 / 65,535`，约 0.05035%）扣除兑换费，自 v601 起记入 `fee_to_block_author` 付给出块节点，余下的 `d` 才代入储备公式（若交易因限价保护只部分成交，费用按实际成交输入重算）。其次，两侧恰好 `50% ∶ 50%` 等权时直接走 128 位整数乘除向下取整；非等权时用 `Q96`（96 位小数）计算幂函数，并将留存比例向上加 `POW_ERR_Q96` 误差上界，至多截留 1 rao 尾差以保证乘积不变量不因舍入受损。最后，单笔输入上限为输入侧储备的 1,000 倍，输出量触及输出侧储备上限时截断，池内至少保留 1 rao。此外，协议每块注资都会改写池权重，相隔若干区块的两组储备不能直接套用同一对固定权重重算。[^weighted]

<details>
<summary>练习。为什么市值不能当作可取走的 TAO？</summary>

假设等权池有 100 TAO、1,000 枚 alpha，池外另有 2,000 枚可卖。按现价 0.1 计算，池外市值为 200 TAO。若一次卖回全部池外代币，忽略费用与限制，取走 `100 × 2,000 ÷ 3,000 ≈ 66.67 TAO`。越卖池中 TAO 越少，不可能每枚都按第一笔的价格成交。另见 [同价不同池深](../start/one-tao.md#先预测再把池子缩小)。

</details>

### 交互实验：调整权重、滑点、池税与市值兑现

1. 往右拖角点，投入 40 TAO。斜线那一条是大单抬价后少拿的 alpha。按“成交”，同样的 40 TAO 第二次能换多少？
2. 恢复开盘储备，把投入改成 10 TAO，选“平方 2∶1”，不扣费能换到 190 枚 alpha。换成“等权 1∶1”，同一笔钱还能换多少？
3. 往左拖，卖出 100 枚 alpha。再到下面勾选“先经历一年 18% 池税”，比较两次换出的 TAO。

<PoolLab />

[^weighted]: 源码：[v602 swap_out 的等权与带权分支](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/swap/src/pallet/balancer.rs#L345-L388)、[边际价格](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/swap/src/pallet/balancer.rs#L416-L438)、[费用与 `1 rao` 保底](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/swap/src/pallet/swap_step.rs#L87-L120)、[默认费率测试](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/swap/src/pallet/tests.rs#L51-L80)。官方：[加权池的乘积及兑换公式](https://www.bittensor.com/docs/concepts/staking-pools)。

## 每块的注资

子网本块分到 `e` 个 TAO 后，链这样处理：[^inject]

1. 按现价算出要配多少 alpha：`e / 价格`。
2. 给这个数设上限：`根比例 × 本块 alpha 发行量`。根比例等于 `x / (x + A)`，`x` 是根网 TAO × 0.18（取自主网快照），`A` 是该子网 alpha 总量。
3. 没超上限就把 TAO 和 alpha 一起注入，价格不变。
4. 超出部分对应的 TAO 拿去市价买 alpha，叫**协议买入**（chain buy），买到的 alpha 归协议持有。

子网刚开时根比例接近 1，几乎全是注资。alpha 越发越多，根比例下降，更多 TAO 变成买盘。一家研究机构统计，2026 年 6 月 1 日到 11 月 9 日协议买入合计 383,802 TAO，约占新发 TAO 的三分之二。[^oym] 现在多数子网 alpha 的买方里有协议自己。

### 预算变化对配池与买入的影响

按 v602 举例。现价每枚 0.10 TAO，根比例 25%，该子网这一块给参与者铸 1 枚 alpha。配池上限是 0.25 枚 alpha，最多能配 0.025 TAO。保持这些条件不动，只改分到的 TAO。

| 子网 TAO 预算 | 按现价需要的 alpha | 实际配对的 alpha | 配池 TAO | 用于买入的 TAO |
|---:|---:|---:|---:|---:|
| 0.060 | 0.60 | 0.25 | 0.025 | 0.035 |
| 0.030 | 0.30 | 0.25 | 0.025 | 0.005 |
| 0.020 | 0.20 | 0.20 | 0.020 | 0 |

<figure class="diagram">
  <strong>总预算减半，先缩的是买入部分</strong>
  <b>预算 0.060</b>
  <div class="slabs loose">
    <span class="rest" style="flex-grow: 25" data-k="1"><i>配池 0.025</i></span>
    <span class="paid" style="flex-grow: 35" data-k="2"><i>协议买入 0.035</i></span>
    <u style="--at: 41.667"></u>
  </div>
  <b>预算 0.030</b>
  <div class="slabs loose">
    <span class="rest" style="flex-grow: 25" data-k="1"><i>配池 0.025</i></span>
    <span class="paid thin" style="flex-grow: 5" data-k="2"><i></i>买入 0.005</span>
    <span style="flex-grow: 30"></span>
    <u style="--at: 41.667"></u>
  </div>
  <b>预算 0.020</b>
  <div class="slabs loose">
    <span class="rest" style="flex-grow: 20" data-k="1"><i>配池 0.020</i></span>
    <span style="flex-grow: 40"></span>
    <u style="--at: 41.667"></u>
  </div>
  <figcaption>同一刻度，单位为 TAO。虚线是配池上限 0.025。前两行都能配满，买入从 0.035 降到 0.005。第三行连配池都不够，买入为零。</figcaption>
</figure>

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

### 三代配池上限算例

用同一个假设输入隔离配池规则。子网符合发放条件，普通注册开启。预算 0.12 TAO，现价每枚 0.10 TAO，参与者曲线值 1 枚。需要全网单块发行数的版本取 0.5，使用根比例的版本取 25%。按现价配足原本需要 1.2 枚。各行采用对应标签的实现，忽略取整。[^caps]

| 版本 | 配池上限 | 新铸配池 alpha | 写入配池的 TAO | 单列的额外买入预算 |
|---|---:|---:|---:|---:|
| v2.0.0 | 1 | 1 | 0.12 | 此处没有该分项 |
| v419 | min(1, 0.5) = 0.5 | 0.5 | 0.05 | 0.07 |
| v421 的上限规则，v602 仍用 | 1 × 25% = 0.25 | 0.25 | 0.025 | 0.095 |

第一行容易算错。旧代码把 alpha 截到 1，却保留原来的 TAO 注入量。假设一个等权池原有 10 TAO、100 枚 alpha，直接加完变成 10.12 和 101，储备比升到约 0.100198。不能从这行凭空补出一笔 0.02 TAO 的单独买入。

后两行在达到上限后，用截短的 alpha 乘现价重算配池 TAO，差额才列作买入预算。要继续核对实付，还需要当时的成交记录。表中的三个版本各用自己的历史规则，0.12 是人为固定的预算，不代表它们在同一市场下都会给这个子网相同的份额。

## 池税

自 v508（2026-12-16，主网区块 9,737,440 激活）起，链在每块对所有非根子网按比例同步扣减双边储备。TAO 按全局 `RemovalMode` 处理（主网读数为 Burn，扣减 `Balances.TotalIssuance` 并累加 `TotalTaoBurned`，不改变减半发行计数）；alpha 走回收核销路径（`recycle_subnet_alpha`），同步冲减发行计数。双边等比例缩减后边际现价不变，兑换池能承接的交易深度下降。[^tax]

主网 `PoolLiquidityTaxBps` 为 1,800（年化 18%），测试网为 0，源码上限 `MAX_POOL_LIQUIDITY_TAX_BPS` 为 5,000（年化 50%）。年率按复利折算到单块：`f = 1 − (1 − r)^(1 / 每年块数)`，在 `Q64` 定点数下向上加 1 ULP。单块扣减时，`matched_burns` 先对两边向下取整，再把比例偏大的一侧向下缩放以满足 `burn_tao × alpha == burn_alpha × tao`（截断误差小于 1 rao），使扣税不拨动边际现价。若无其他变动且忽略取整，100 TAO 与 1,000 alpha 的兑换池一年后各剩约 82 与 820。任一侧扣不到 1 rao 或储备不高于 `POOL_LIQUIDITY_TAX_FLOOR = 1,000,000 rao`（0.001 枚）时，本块跳过扣税。v508 初版每块发出扣税事件，自 2026-12-18 合入的 PR #3504 起改为平时累加至 `PendingPoolLiquidityTax`，仅在子网结算块汇总发出一次 `PoolLiquidityTaxed`。[^taxcode]

池税对持有人的影响体现在滑点和注销清算上：其他条件不变，同样卖出 100 枚 alpha，一年后的滑点更大。

## 平滑价格

链同时维护慢、快两条平滑价格线：

| 存储项 | 更新规则与起点 | 用途与上限 |
|---|---|---|
| 慢线 `SubnetMovingPrice` | 从 0 起步，子网调用 `start` 前静止；启动后每块向现价靠拢 `α × b/(b+h)`（`b` 为启动后块数，`h` 默认 201,600 块即 28 天，主网 `α = 0.0003`） | 现价超 1 TAO 的部分按 1 计；决定排放份额、注销排序与押金估值 |
| 快线 `SubnetFastMovingPrice` | 首次取当前现价，子网未启动前即开始更新；半衰期 2 小时 | 无 1 TAO 上限；用于根网篮子的交易保护 |

慢线更新极慢，单笔大额买入难以立刻换来排放份额，代价是新子网的真实需求要经过数周才能反映到慢线上。每个区块先读取已有慢线计算发放，依次处理协议买入、双边注资与池税，最后再更新快慢线；若用块末慢线反推本块初始份额，会相差一次更新步长。[^order]

## 流通量的几种口径

查市值时须区分三种流通量口径：最常见的是“池外 alpha × 现价”；“（池内 + 池外）× 现价”包含池内储备，若要对齐减半总发行量还需加上水库中[暂存的 alpha](issuance.md#回收会改变下次计算的基数)；“合格 alpha”（`SubnetAlphaOut − SubnetProtocolAlpha − AlphaBurned`）剔除了协议自持与已销毁部分，专用于计算[易主门槛](conviction.md#易主条件)。三种口径均按边际现价折算，未计入卖出冲击。

## 储备与滑点查询

预估实际撤出可得 TAO 用 `btcli` 报价命令；核对兑换池底层储备、权重与水库余额可直接读取 `SubtensorModule` 与 `Swap` 存储项：

```bash
# 按当前池深与权重模拟撤出报价（含滑点与兑换费）
btcli query quote-unstake --netuid 1 --amount 100 --json
```

```python
import bittensor as bt

sub = bt.Subtensor(network="finney")
netuid = 1
tao_in = sub.substrate.query("SubtensorModule", "SubnetTAO", [netuid]).value
alpha_in = sub.substrate.query("SubtensorModule", "SubnetAlphaIn", [netuid]).value
alpha_w = sub.substrate.query("Swap", "AlphaWeight", [netuid]).value / 1e18
tao_res = sub.substrate.query("Swap", "BalancerTaoReservoir", [netuid]).value
alpha_res = sub.substrate.query("Swap", "BalancerAlphaReservoir", [netuid]).value
print(f"TAO={tao_in/1e9:.4f}, alpha={alpha_in/1e9:.4f}, w_alpha={alpha_w:.6f}, reservoir=({tao_res}, {alpha_res})")
```

## 自测练习

<details>
<summary>练习：某池当前储备为 200 TAO、1,000 alpha，当前权重为 w_TAO = 50%、w_alpha = 50%（现价 0.20 TAO）。若协议本块向该池注入 ΔT = 0 TAO、ΔA = 1,000 alpha，为保持现价 0.20 TAO 不变，新的 TAO 权重 w'_TAO 会变成多少？</summary>

会变成 `1/3`（约 `33.33%`），新的 alpha 权重变为 `2/3`（约 `66.67%`）。逐步复算：`q₁ = 0.5 × 200 × (1,000 + 1,000) = 200,000`；`q₂ = 0.5 × 1,000 × (200 + 0) = 100,000`。因此 `w'_TAO = 100,000 / (200,000 + 100,000) = 1/3`，`w'_alpha = 2/3`。代回验算现价：`(200 / 2,000) × ((2/3) / (1/3)) = 0.10 × 2 = 0.20 TAO`，价格严格不变。

</details>

## 来源

- 官方：[Staking and pools](https://www.bittensor.com/docs/concepts/staking-pools)、[V508 发布页](https://www.bittensor.com/releases/v508-upgrade)
- 源码：[`v602` `pallets/swap/src/pallet/balancer.rs`](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/swap/src/pallet/balancer.rs)、[`v602` `run_coinbase.rs`](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/run_coinbase.rs)、[`v602` `pool_liquidity_tax.rs`](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/pool_liquidity_tax.rs)、[PR #3504](https://github.com/RaoFoundation/subtensor/pull/3504)
- 三方：[Own Your Mind](https://ownyourmind.ai/projects/bittensor)（2026-12-11 更新记录）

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
