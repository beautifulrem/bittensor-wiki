<script setup lang="ts">
import AllocationLab from "../.vitepress/theme/AllocationLab.vue"
import Plot from "../.vitepress/theme/Plot.vue";
</script>

# 子网份额

> **状态**：现行。资金流门槛已写入代码，主网未启用  
> **核对**：v602 源码；主网区块 9,805,628（2026-12-26）
> **相关**：[排放规则变迁](../history/emission-rules.md)、[刷排放的手法史](../analysis/gaming.md)、[新子网的账](../analysis/new-subnet-economics.md)

主网在区块 9,805,628 新发了 0.5 TAO。一个子网能分到多少，取决于它在所有合格子网中占多少权重。哪怕池里的现价翻了一倍，下一块的份额也可能下降。

链先按资金成熟度给平滑价格打折，再应用价格门槛。v602 还支持资金流门槛，但在本页核对的区块上，这道门槛处于关闭状态。只要总权重大于零，各子网的份额合计就是 100%。

```text
权重 = 折扣后的平滑价格 × 价格门槛 × 资金流门槛（主网关闭）
份额 = 权重 / 全部可发放子网的权重之和
```

这一步连接了两笔账。[发行与减半](issuance.md)决定全网有多少 TAO 可分。子网拿到自己的份额后，一部分 TAO 可以注入[兑换池](alpha-pool.md)，另一部分可由协议用来买入 alpha。

## 谁有资格

v602 先排除根网，再检查 `FirstEmissionBlockNumber` 有值、`SubtokenEnabled` 为真、`NetworkRegistrationAllowed` 为真。单开工作量证明注册不能替代最后一项。之后再看管理密钥控制的 `SubnetEmissionEnabled`，关闭它会让该子网分不到 TAO，仍可走参与者的 alpha 发放流程。[^emit]

区块 9,805,628 有 144 个非根子网，其中 5 个没有首个发放区块。其余 139 个通过初筛，一起算初步份额。SN35、SN95、SN104 的 TAO 发放开关处于关闭状态，链把它们的份额置零，再把其余份额按比例放大。这个区块有 136 个子网的 `SubnetTaoInEmission` 大于零。三个关闭发放的子网该项都为零，`SubnetAlphaOutEmission` 却各为 1 枚 alpha。[^eligible]

## 第一步：资金成熟度折扣

刚进入兑换池的 TAO 不立即计入有效价格。链为每个子网维护一笔“未成熟资金”，包括近期买入与建网锁定金；这笔资金占池中 TAO 的比例越高，平滑价格折扣越大：

```text
未成熟比例 = min(1, 未成熟资金 / 池中 TAO)    池中没有 TAO 时取 1
折扣后价格 = 平滑价格 × (1 − λ × 未成熟比例)
```

主网 λ = 1，按未成熟比例全额打折；测试网 λ = 0，不打折。若一半资金尚未成熟，主网这里就只保留一半价格。未成熟额由两只时钟共同决定，半衰期约 13.9 天。建网锁定金和后来买入的钱分开记，普通卖出只能冲减后者；`v603` 另新增了默认休眠（`0`）的池深爬坡分母参数 `FlowPriceLiquidityK`，详见[信用流量与成熟度](credited-flow.md)。[^flow]

若所有有效价格都为零，初始份额全部为零，不会给各子网均分。代码会对未用完的 TAO 额度执行销毁或回收。另一种情况是原本有正份额，乘门槛后由于精度限制全部归零，这时会退回乘门槛之前的份额。[^empty]

这一步 2026-12-18 21:27 UTC 起在主网生效（区块 9,752,064）。对新子网影响很大：[^chain]

| 子网 | 当时年龄 | 不打折应得 | 打折后应得 | 链上实发 |
|---|---:|---:|---:|---:|
| SN141 | 4.5 天 | 49.2 | 30.6 | 29.8 |
| SN136 | 14.6 天 | 30.6 | 15.2 | 14.1 |
| SN139 | 8.7 天 | 10.3 | 0.4 | 0.3 |
| SN140 | 6.1 天 | 13.7 | 0.0 | 0.0 |

单位是 TAO/天，显示一位小数。表中的 0.0 也可能是很小的正值，例如[区块 9,791,011 的 SN140](../analysis/new-subnet-economics.md#开头几周为什么可能没有收入) 仍有 43 rao/块。SN139 和 SN140 落差大，是因为折扣把它们推到了价格门槛的陡坡下面。

## 第二步：价格门槛

令 `s` 为子网打折后的价格占比，`θ` 为最近一次计算时取出的门槛占比，门槛函数是

```text
g(s) = 1 / (1 + (θ / s)^3)
```

占比等于门槛时，先保留一半权重；是门槛两倍时保留约 89%；只有门槛一半时保留约 11%。这些是通过比例，**还要和所有子网一起归一化**。

<figure class="diagram">
  <strong>价格门槛的通过比例 · v602</strong>
  <Plot :to="2" :step="0.05" :start="1" :top="100"
    :solids="[{ f: (s) => (s ? 100 / (1 + (1 / s) ** 3) : 0), tone: 'paid' }]"
    :x="[[0, '0'], [0.5, '门槛一半'], [1, '正好达标'], [2, '门槛两倍']]"
    :y="[[50, '50%'], [100, '100%']]"
    :say="(s) => `门槛的 ${s} 倍，通过 ${s ? Math.round(100 / (1 + (1 / s) ** 3)) : 0}%`"
  />
  <figcaption>横轴表示折扣后的价格占比相当于门槛的几倍。通过比例还要乘以折扣后的价格并归一化。</figcaption>
</figure>

### 从三张报价算到 0.5 TAO

为方便手算，假设全网只有三个合格子网，价格门槛刚刷新，用第 2 名代替主网的第 48 名，指数仍为 3。三个子网都允许领 TAO，资金流门槛关闭。

| 子网 | 慢线价格 | 未成熟比例 | 折扣后价格 | 价格占比 | 通过比例 | 相乘后 |
|---|---:|---:|---:|---:|---:|---:|
| 甲 | 0.08 | 0 | 0.08 | 4/7 | 8/9 | 32/63 |
| 乙 | 0.04 | 0 | 0.04 | 2/7 | 1/2 | 9/63 |
| 丙 | 0.04 | 50% | 0.02 | 1/7 | 1/9 | 1/63 |

第 2 名乙的占比 2/7 成为门槛。最后一列相加为 42/63，每个数再除以这个合计，甲、乙、丙分别占 32/42、9/42、1/42。乘以本块 0.5 TAO 的预算，约为 **0.38095、0.10714、0.01190 TAO**。

乙和丙原价相同。丙在第一步打了五折，经过第二步后只剩乙的 1/9。反过来看，乙虽然只通过一半，最终份额却是 9/42，超过原来 2/7 的一半。[^calc]

### 只改丙的资金年龄

1. 保持三张报价不变，把斜线下沿的把手拖到顶，让丙的未成熟比例从 `50%` 降到 `0%`。折扣后价格翻倍，预算也恰好翻倍吗？
2. 按下“门槛先不刷新”，让门槛停在 2/7，模拟两次 360 块刷新之间的窗口，观察丙成熟后的通过比例为何低于 `50%`。
3. 点“恢复原例”，再打开折叠栏加上资金流门槛，对照下文第三步的 `62.20% / 32.52% / 5.28%` 手算结果。

<AllocationLab />

<details>
<summary>用一张纸核对结果</summary>

丙和乙的有效价格现在都为 0.04。三网价格比为 2∶1∶1，通过比例分别是 8/9、1/2、1/2。相乘后同乘 18 得 32∶9∶9。丙分到 `0.5 × 9 ÷ 50 = 0.09 TAO`，是原来 `0.5 ÷ 42` 的 7.56 倍。

丙的价格与通过比例一起变化，最后还换了分母。甲乙没有改报价，预算也跟着变了。若丙的资金全部未成熟，有效价格为零，丙这一块分不到 TAO。**这个结果不能单独推出丙的矿工收入为零**，还要查本块另发的 alpha。

</details>

### 名次变了，门槛不一定马上变

主网把第 48 个正份额作为门槛。正份额不足 48 个时取最小的正值。链缓存的是这个数，通常在区块高度能被 360 整除时才重算。修改名次或首次开启资金流门槛会清掉缓存。区块 9,805,628 的门槛约为 0.6121%。两次刷新之间，即使排名互换，眼下第 48 名也未必正好通过一半。[^bar]

通过初筛但被单独关掉 TAO 发放的子网，仍参与这一步的价格计算。它们不参与下一步的流量排名，最终分到零。[^rank]

门槛让收入随排名急降。区块 9,786,220 按价格排名、不考虑资金折扣的估算（区块 9,791,011 时，价格排第 1、48、60、80 的子网实得 464、14.5、4.5、1.6）：

| 排名 | 1 | 10 | 30 | 48 | 60 | 80 |
|---|---:|---:|---:|---:|---:|---:|
| TAO/天 | 453 | 94 | 36 | 12.6 | 4.5 | 1.4 |

门槛名次由管理密钥设定。2026-07-27 上线时在第 32 名左右，11 月 23 日改成 48。改动只用了一笔调用，没有查到公开提案，见 [上限扩到 160](../events/2026-11-limit-160.md)。

## 第三步：资金流门槛（未启用）

v509 的原始排名直接用[信用流量 R](credited-flow.md)，v600 改成按 `R / √池中 TAO` 从高到低排。为避免开平方的浮点误差，源码 `FlowRankKey::compare` 先比较正负号，同号时直接用 512 位无符号整数交叉相乘比较 `R_a² × TAO_b` 与 `R_b² × TAO_a`（负数时反向比较，并列时按 `netuid` 升序打破平局）。假设其他条件不变，R 同为正数时池子小的排前面；R 同为负数时池子大的排前面。按取样时名次参数 48、温度 50，开启后名次 r 的通过比例为

```text
g(r) = 1 / (1 + exp((r − 48) / 50))
```

如果启用，第 1 名约通过 72%，第 48 名通过 50%，第 132 名约通过 16%。主网取样时，查询结果可以有流量名次，实际通过系数仍为 1。

继续上面的三网例子，假设开启该门槛，为便于观察取中点 2、温度 1。若甲、乙、丙流量排第 3、2、1，系数约为 0.269、0.500、0.731。把 32∶9∶1 乘上相应系数再归一，约为 62.20%、32.52%、5.28%。丙的流量即使排第一，也只能放大已有份额的相对占比。价格步骤后为零的子网不参加排名。[^rank]

启用需要管理密钥调用 `sudo_enable_flow_gate`，且只能开、不能关。主网从区块 9,750,434 开始累计流量数据，所以打开那天就有历史可用。

设计文档承认，这个指标不能证明资金来自真实客户。单独的信念锁不计流量，用 [Gamma](gamma.md) 买单则立刻计入。[^design]

### 用三张相同的账比较 v509 和 v600

固定价格步骤输出为 32∶9∶1，假设三网都允许发放。只替换资金流排名算法，中点和温度仍取教学值 2 和 1。两次都假设开关已打开，方便对照。[^depthrank]

| 子网 | R | 池中 TAO | v509 直接排 R | v600 先除以池深平方根 | 新名次 |
|---|---:|---:|---:|---:|---:|
| 甲 | 100 | 10,000 | 1 | 100 ÷ 100 = 1 | 2 |
| 乙 | 60 | 400 | 2 | 60 ÷ 20 = 3 | 1 |
| 丙 | −30 | 900 | 3 | −30 ÷ 30 = −1 | 3 |

旧算法把 32、9、1 分别乘 0.73106、0.5、0.26894，得到约 23.394、4.5、0.269。新算法交换前两个乘数，得到约 16、6.580、0.269。分别除以各自的总和：

| 模式 | 甲 | 乙 | 丙 |
|---|---:|---:|---:|
| 不启用资金流门槛 | 76.19% | 21.43% | 2.38% |
| v509 排名 | 83.07% | 15.98% | 0.95% |
| v600 排名 | 70.03% | 28.80% | 1.18% |

丙的名次和乘数都没变，份额仍然上升，因为前两项相加变小了。再把甲乙的 R 改成同样的 −100，甲得 −1，乙得 −5，浅池反而落后。因此“池小排名靠前”只适用于比较同额正流入。

若启用后所有排名乘积都为零，代码会尝试对仍允许发放的价格权重重新归一。这个回退要求这些权重之和仍为正，不能替没有权重的子网凭空造出一份预算。

[^depthrank]: 官方：[v509 发布说明](https://www.bittensor.com/releases/v509-upgrade)、[v600 排序变更](https://github.com/RaoFoundation/subtensor/pull/3511)。源码：[v602 计算排名、应用乘数和零和回退](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/subnet_emissions.rs#L555-L614)。

## 不进入份额公式的四项指标

| 指标 | 是否影响子网 TAO 份额 | 实际作用与沿革 |
|---|---|---|
| 销毁矿工奖励 | 不影响 | 自 2026-12-15（v505 随运行时 506 上主网）起取消扣分；此前半年的历史见 [烧毁惩罚](../history/burn-penalty.md)，现行源码将 `MinerBurned` 标为仅供观察 |
| alpha 总量或市值 | 不影响 | 份额公式只读慢线价格，不乘流通量 |
| 根比例 | 不影响 | 自 2026-07-16（v432 上主网）起移出份额公式，现仅决定配池上限与根网基线 |
| 子网链下营收 | 不影响 | 链不读取任何外部收入数据，仅在团队用营收买币或买家铸造 Gamma 时通过池价与资金流间接体现 |

## 份额输入查询

`btcli query alpha-price` 返回的是兑换池边际现价，而份额公式代入的是慢线价格 `SubnetMovingPrice`、未成熟资金折扣与缓存门槛 `EmissionGateBar`：

```bash
# 查询兑换池边际现价与根权限发放开关
btcli query alpha-price --netuid 1 --json
btcli query subnet-emission-enabled --netuid 1
```

```python
import bittensor as bt

sub = bt.Subtensor(network="finney")
netuid = 1
moving_raw = sub.substrate.query("SubtensorModule", "SubnetMovingPrice", [netuid]).value
# SubnetMovingPrice 为 I96F32 定点数（字典含 bits 字段）
moving_price = (moving_raw["bits"] if isinstance(moving_raw, dict) else moving_raw) / (2**32)
gate_bar = sub.substrate.query("SubtensorModule", "EmissionGateBar").value
bar_pct = ((gate_bar["bits"] if isinstance(gate_bar, dict) else gate_bar) / (2**32)) * 100
print(f"SN{netuid} moving_price={moving_price:.6f} TAO, cached EmissionGateBar={bar_pct:.4f}%")
```

门槛名次、`λ` 等全网参数亦可用仓库根目录下的 `tools/params.py` 批量读取。

## 自测练习

<details>
<summary>练习：两个子网当前的信用流量都是负数 R = −100 TAO。子网 X 池中有 10,000 TAO，子网 Y 池中有 400 TAO。按 v600 的 FlowRankKey 排序，谁排在更前面？为什么这样设计？</summary>

子网 X 排在更前面。逐步复算：X 的比值为 `−100 / √10,000 = −100 / 100 = −1`；Y 的比值为 `−100 / √400 = −100 / 20 = −5`。因为 `−1 > −5`（源码在同为负号时比较 `100² × 400 < 100² × 10,000`，判定 X 更大），深池子网 X 名次更高。这样设计是因为同样流出 100 TAO，对只有 400 TAO 储备的浅池意味着撤走了四分之一资金，冲击远大于 10,000 TAO 深池的百分之一波动。

</details>

## 来源

- 官方：[Credited flow 设计文档](https://www.bittensor.com/docs/design/credited-flow)、[V509](https://www.bittensor.com/releases/v509-upgrade) / [V600](https://www.bittensor.com/releases/v600-upgrade) 发布页
- 源码：[`v602` `subnet_emissions.rs`](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/subnet_emissions.rs)、[`credited_flow.rs`](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/credited_flow.rs)

[^emit]: 源码：[`subnet_emissions.rs`](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/subnet_emissions.rs)，`get_subnets_to_emit_to` 与 `evaluate_emission_gate`。
[^eligible]: 链上：主网区块 9,805,628，读取上述六个存储项。源码：[初筛与二次分配](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/subnet_emissions.rs#L64-L127)、[注册开关的读取](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/utils/misc.rs#L705-L707)。
[^flow]: 源码：[`credited_flow.rs`](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/credited_flow.rs)。
[^chain]: 链上：区块约 9,790,900，按 v602 公式重算后与 `SubnetTaoInEmission` 加 `SubnetExcessTao` 对照。
[^design]: 官方：[Credited flow 设计文档](https://github.com/RaoFoundation/subtensor/blob/v602/docs/design/credited-flow.md)，[V600 发布页](https://www.bittensor.com/releases/v600-upgrade)。
[^empty]: 源码：[v602 `evaluate_emission_gate`](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/subnet_emissions.rs#L501-L528)、[处理剩余 TAO](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/run_coinbase.rs#L302-L307)、[零和回退](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/subnet_emissions.rs#L832-L846)。
[^calc]: 源码：[v602 先算价格占比](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/subnet_emissions.rs#L522-L552)、[门槛后归一化](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/subnet_emissions.rs#L809-L846)、[乘区块预算](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/subnet_emissions.rs#L111-L127)。
[^bar]: 源码：[v602 修改名次](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/utils/misc.rs#L1091-L1095)、[开启资金流门槛](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/admin-utils/src/lib.rs#L3033-L3044)、[v602 `effective_emission_gate_bar`](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/subnet_emissions.rs#L710-L792)。
[^rank]: 源码：[v602 `evaluate_emission_gate` 的排名与再分配](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/subnet_emissions.rs#L555-L619)、[只读系数及 `flow_multiplier`](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/subnet_emissions.rs#L669-L707)。链上：区块 9,805,628，`FlowGateEnabled = false`、`FlowGateTemperature = 50`。官方：[v600 排名](https://www.bittensor.com/releases/v600-upgrade)。
