<script setup lang="ts">
import AllocationLab from "../.vitepress/theme/AllocationLab.vue"
import Plot from "../.vitepress/theme/Plot.vue";
</script>

# 子网份额

> **状态**：现行。资金流门槛已写入代码，主网未启用  
> **核对**：v602 源码；主网区块 9,805,628（2026-12-26）
> **相关**：[排放规则变迁](../history/emission-rules.md)、[刷排放的手法史](../analysis/gaming.md)、[新子网成本与收支测算](../analysis/new-subnet-economics.md)

**子网份额**决定全网每块新铸的 TAO（主网区块 9,805,628 为每块 `0.5 TAO`），如何在各合格非根子网间切分：运行时先按约 13.9 天半衰期的资金成熟度给各子网慢线价格（`SubnetMovingPrice`）打折，再乘第 48 名正份额的三次方价格门槛并归一化（第三步资金流排名门槛 `FlowGateEnabled` 已部署但尚未启用）。由于慢线平滑与未成熟资金折扣同时生效，单笔大额买单即便将池内边际现价推高一倍，下一区块分到的 TAO 份额仍可能不升反降。

```text
权重 = 折扣后的平滑价格 × 价格门槛 × 资金流门槛（主网关闭）
份额 = 权重 / 全部可发放子网的权重之和
```

这一阶段衔接全网铸造与子网入池两套账目：[发行与减半](issuance.md)决定当块全网可分配的 TAO 总额，各子网取得自身份额后，一部分 TAO 配对注入[兑换池](alpha-pool.md)，超出配池上限的余量则由协议在池内直接买入 alpha。

<figure class="illustration">
  <strong>子网 TAO 排放份额的三道计算流水线</strong>
  <span class="plate"><img src="/images/subnet-share-gates.webp" alt="从左至右分四段推进：1. 发放资格初筛（排除根网，校验首发块、Subtoken 与普通注册开关）；2. 按约 13.9 天半衰期给平滑慢线 SubnetMovingPrice 乘上未成熟资金折扣；3. 代入每 360 块刷新缓存的第 48 名正份额三次方价格门槛；4. 全网权重归一化切分当块 0.5 TAO 预算（第三道资金流排名门槛 FlowGate 已部署未启用）。" width="1536" height="864" loading="lazy" decoding="async" /></span>
  <figcaption>平滑慢线先扣减未成熟资金占比，再经过第 48 名三次方价格门槛并归一化（关闭 <code>SubnetEmissionEnabled</code> 的子网在初筛后置零重归一）。</figcaption>
</figure>

## 参与 TAO 分配的子网资格

v602 先排除根网，再检查 `FirstEmissionBlockNumber` 有值、`SubtokenEnabled` 为真、`NetworkRegistrationAllowed` 为真。单开工作量证明注册不能替代最后一项。随后检查管理密钥控制的 `SubnetEmissionEnabled`：关闭该开关会让子网分不到 TAO，但仍可走参与者的 alpha 发放流程。[^emit]

主网区块 9,805,628 共登记 144 个非根子网，剔除 5 个尚无首个发放区块的子网后，余下 139 个通过初筛并共同参与初步份额与价格门槛计算；随后链将 `SubnetEmissionEnabled` 关闭的 SN35、SN95、SN104 三网份额置零并对其余 136 个子网重新归一化，因此这三网当块入池 `SubnetTaoInEmission` 为零，而参与者侧 `SubnetAlphaOutEmission` 仍照常各铸 1 枚 alpha。[^eligible]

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

单位是 TAO/天，保留一位小数；显示为 `0.0` 的子网也可能是极小正值，例如[区块 9,791,011 的 SN140](../analysis/new-subnet-economics.md#冷启动初期的慢线与成熟度约束) 仍有 43 rao/块。SN139 和 SN140 落差大，是因为折扣把它们推到了价格门槛的陡坡下面。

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

### 三个样本子网分摊 0.5 TAO 的分步算例

设全网仅有三个合格子网且价格门槛刚完成刷新，以第 2 名替代主网的第 48 名基准，门槛指数仍取 3；三个子网均开启 TAO 发放，资金流门槛关闭：

| 子网 | 慢线价格 | 未成熟比例 | 折扣后价格 | 价格占比 | 通过比例 | 相乘后 |
|---|---:|---:|---:|---:|---:|---:|
| 甲 | 0.08 | 0 | 0.08 | 4/7 | 8/9 | 32/63 |
| 乙 | 0.04 | 0 | 0.04 | 2/7 | 1/2 | 9/63 |
| 丙 | 0.04 | 50% | 0.02 | 1/7 | 1/9 | 1/63 |

第 2 名乙的占比 2/7 成为门槛。最后一列相加为 42/63，每个数再除以这个合计，甲、乙、丙分别占 32/42、9/42、1/42。乘以本块 0.5 TAO 的预算，约为 **0.38095、0.10714、0.01190 TAO**。

乙、丙原始慢线价格相同，但丙在第一步受五折成熟度扣减后，经第二步三次方价格门槛放大，剩余份额仅为乙的 `1/9`；而乙在价格门槛处的通过系数虽为 `1/2`，归一化后最终占得 `9/42`，高于原价格占比 `2/7` 的一半。[^calc]

### 资金成熟度对份额的影响

沿用甲、乙、丙三张报价，可进一步对比丙的未成熟资金比例降为 `0%`、360 块缓存期内门槛暂不刷新，以及叠加第三步资金流门槛后的全网份额重算结果。

<AllocationLab />

<details>
<summary>丙资金完全成熟后的份额重算明细</summary>

资金完全成熟后，丙与乙的有效价格同为 0.04：三网价格比变为 2∶1∶1，通过系数依次为 8/9、1/2、1/2，相乘后再同乘 18 化简为 32∶9∶9；丙最终分得 `0.5 × 9 ÷ 50 = 0.09 TAO`，是成熟前 `0.5 ÷ 42` 的 7.56 倍。

丙的价格与通过比例一起变化，最后还换了分母。甲乙没有改报价，预算也跟着变了。若丙的资金全部未成熟，有效价格为零，丙在本区块分到 0 TAO。**这个结果不能单独推出丙的矿工收入为零**，还要查本块另发的 alpha。

</details>

### 价格门槛的 360 块缓存周期

主网取第 48 个正份额作为价格门槛（正份额不足 48 个时取最小正值），并将该阈值缓存在链上：常规运行时仅在区块高度能被 360 整除时重算，修改门槛名次或首次开启资金流门槛则会立即清空缓存。主网区块 9,805,628 的缓存门槛约为 0.6121%；在两次刷新之间的窗口内，即便子网排名发生互换，当块排在第 48 名的子网也未必恰好处于 50% 通过点。[^bar]

通过初筛但被单独关掉 TAO 发放的子网，仍参与这一步的价格计算。它们不参与下一步的流量排名，最终分到零。[^rank]

三次方门槛使中尾部子网的排放随名次滑落陡降。取区块 `9,786,220` 的未折扣价格排名估算理论比例（对照区块 `9,791,011` 实测，价格排第 1、48、60、80 名的子网折算日额依次约为 `464`、`14.5`、`4.5`、`1.6 TAO`）：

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

沿用三网算例并假设开启资金流门槛（取教学参数中点 2、温度 1）：若甲、乙、丙流量依次排第 3、2、1，对应乘数约为 0.269、0.500、0.731，与价格步骤的 32∶9∶1 相乘再归一化后分别占约 62.20%、32.52%、5.28%。价格步骤后权重已为零的子网不参与流量排名，丙的流量即便排在首位也仅能按比例放大其既有正份额。[^rank]

启用需要管理密钥调用 `sudo_enable_flow_gate`，且只能开、不能关。主网从区块 9,750,434 开始累计流量数据，所以打开那天就有历史可用。

设计文档承认，这个指标不能证明资金来自真实客户。单独的信念锁不计流量，用 [Gamma](gamma.md) 购入服务额度则立刻计入。[^design]

### v509 原始流量与 v600 池深归一化排序对照

固定价格门槛步骤输出为 `32∶9∶1` 且三网均允许发放，假设流量门槛开关开启（中点取 `2`、温度取 `1`），对比两版流量排序归一化方式：[^depthrank]

| 子网 | R | 池中 TAO | v509 直接排 R | v600 先除以池深平方根 | 新名次 |
|---|---:|---:|---:|---:|---:|
| 甲 | 100 | 10,000 | 1 | 100 ÷ 100 = 1 | 2 |
| 乙 | 60 | 400 | 2 | 60 ÷ 20 = 3 | 1 |
| 丙 | −30 | 900 | 3 | −30 ÷ 30 = −1 | 3 |

旧算法将 32、9、1 依次乘以 0.73106、0.5、0.26894，得约 23.394、4.5、0.269；新算法对调前两个乘数，得约 16、6.580、0.269，各自归一化后：

| 模式 | 甲 | 乙 | 丙 |
|---|---:|---:|---:|
| 不启用资金流门槛 | 76.19% | 21.43% | 2.38% |
| v509 排名 | 83.07% | 15.98% | 0.95% |
| v600 排名 | 70.03% | 28.80% | 1.18% |

丙的名次和乘数都没变，份额仍然上升，因为前两项相加变小了。因此“池小排名靠前”只适用于比较同额正流入。

<details>
<summary>算例：同额负信用流量（R = −100 TAO）下深池与浅池的排序对比</summary>

设 X、Y 两子网当期信用流量同为负值 `R = −100 TAO`，其中深池子网 X 储备 `10,000 TAO`、浅池子网 Y 储备 `400 TAO`。按 `v600` 的 `FlowRankKey` 归一化后，X 的指标为 `−100 / √10,000 = −1`，Y 的指标为 `−100 / √400 = −5`（源码在同为负号时用 512 位整数比较 `100² × 400 < 100² × 10,000`，判定 `−1 > −5`），故深池 X 排在浅池 Y 之前：同样净流出 `100 TAO` 对 `400 TAO` 浅池意味着撤走四分之一储备，相对冲击远大于 `10,000 TAO` 深池的 `1%` 波动。

</details>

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

门槛名次、`λ` 等全网参数也可用仓库根目录下的 `tools/params.py` 批量读取。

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
