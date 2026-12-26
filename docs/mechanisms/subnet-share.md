# 子网份额

> **状态**：现行。资金流门槛已写入代码，主网未启用  
> **核对**：v602 源码；主网区块 9,805,628（2026-12-26）
> **相关**：[排放规则变迁](../history/emission-rules.md)、[刷排放的手法史](../analysis/gaming.md)、[新子网的账](../analysis/new-subnet-economics.md)

每块新发的 TAO 怎么在符合条件的子网之间分，由三步算出：平滑价格打折扣，过价格门槛，再过资金流门槛。第三步现在关着。算完以后把所有子网的结果归一化，总和为 1。

```text
权重 = 折扣后的平滑价格 × 价格门槛 × 资金流门槛（主网关闭）
份额 = 权重 / 全部可发放子网的权重之和
```

## 谁有资格

v602 先排除根网，再检查 `FirstEmissionBlockNumber` 有值、`SubtokenEnabled` 为真、`NetworkRegistrationAllowed` 为真。单开工作量证明注册不能替代最后一项。之后再看管理密钥控制的 `SubnetEmissionEnabled`，关闭它会让该子网分不到 TAO，仍可走参与者的 alpha 发放流程。[^emit]

区块 9,805,628 有 144 个非根子网，其中 5 个没有首个发放区块。其余 139 个通过初筛，一起算初步份额。SN35、SN95、SN104 的 TAO 发放开关处于关闭状态，链把它们的份额置零，再把其余份额按比例放大。这个区块有 136 个子网的 `SubnetTaoInEmission` 大于零。三个关闭发放的子网该项都为零，`SubnetAlphaOutEmission` 却各为 1 枚 alpha。[^eligible]

## 第一步：资金成熟度折扣

池子里刚进来的 TAO 先不算数。链为每个子网维护一笔“未成熟资金”，包括最近的买入和开子网时的锁定金。这笔钱占池子 TAO 的比例越高，平滑价格打的折越狠：

```text
折扣后价格 = 平滑价格 × (1 − λ × 未成熟资金 / 池中 TAO)
```

主网 λ = 1，全额打折；测试网 λ = 0，不打折。未成熟资金按两个时钟一起衰减，成熟周期 216,000 块，流量衰减周期 432,000 块，合起来半衰期约 13.9 天。卖出、销毁或回收 alpha 时，先冲销最近买入的部分，来回倒手不会让老资金变新，也不会让新资金变老。锁定金单独记，从注册那一刻起算年龄，卖出冲销不到它。[^flow]

这一步 2026-12-18 21:27 UTC 起在主网生效（区块 9,752,064）。对新子网影响很大：[^chain]

| 子网 | 当时年龄 | 不打折应得 | 打折后应得 | 链上实发 |
|---|---:|---:|---:|---:|
| SN141 | 4.5 天 | 49.2 | 30.6 | 29.8 |
| SN136 | 14.6 天 | 30.6 | 15.2 | 14.1 |
| SN139 | 8.7 天 | 10.3 | 0.4 | 0.3 |
| SN140 | 6.1 天 | 13.7 | 0.0 | 0.0 |

单位是 TAO/天。SN139 和 SN140 落差大，是因为折扣把它们推到了价格门槛的陡坡下面。

## 第二步：价格门槛

令 `s` 为子网打折后的价格占比，`θ` 为第 48 名的占比，门槛函数是

```text
g(s) = 1 / (1 + (θ / s)^3)
```

正好在第 48 名时拿一半；占比是门槛两倍的拿 89%；只有门槛一半的拿 11%；再往下接近零。θ 每 360 块更新一次，在上述区块约为 0.6121%。

<figure class="diagram trend">
  <strong>价格门槛的通过比例 · v602</strong>
  <div class="plot">
    <svg viewBox="0 0 600 100" preserveAspectRatio="none" aria-hidden="true">
      <path d="M0 100L30 99.9L60 99.206L90 97.371L120 93.985L150 88.889L180 82.237L210 74.46L240 66.138L270 57.837L300 50L330 42.9L360 36.657L390 31.279L420 26.709L450 22.857L480 19.623L510 16.912L540 14.637L570 12.724L600 11.111V100H0Z" fill="currentColor" opacity=".09"/>
      <path d="M0 100L30 99.9L60 99.206L90 97.371L120 93.985L150 88.889L180 82.237L210 74.46L240 66.138L270 57.837L300 50L330 42.9L360 36.657L390 31.279L420 26.709L450 22.857L480 19.623L510 16.912L540 14.637L570 12.724L600 11.111" fill="none" stroke="currentColor" stroke-width="2.5" vector-effect="non-scaling-stroke"/>
    </svg>
    <span style="left: 25%; --level: 88.889%"><b>11%</b>门槛一半</span>
    <span style="left: 50%; --level: 50%"><b>50%</b>正好达标</span>
    <span style="left: 100%; --level: 11.111%"><b>89%</b>门槛两倍</span>
  </div>
  <figcaption>横轴表示折扣后的价格占比相当于门槛的几倍。通过比例还要乘以折扣后的价格并归一化。</figcaption>
</figure>

门槛让收入随排名急降。区块 9,786,220 按价格排名、不考虑资金折扣的估算（区块 9,791,011 时，价格排第 1、48、60、80 的子网实得 464、14.5、4.5、1.6）：

| 排名 | 1 | 10 | 30 | 48 | 60 | 80 |
|---|---:|---:|---:|---:|---:|---:|
| TAO/天 | 453 | 94 | 36 | 12.6 | 4.5 | 1.4 |

门槛名次由管理密钥设定。2026-07-27 上线时在第 32 名左右，11 月 23 日改成 48。改动只用了一笔调用，没有查到公开提案，见 [上限扩到 160](../events/2026-11-limit-160.md)。

## 第三步：资金流门槛（未启用）

代码在 v509 加入，v600 改了排名口径。每个子网有一个“信用流量” R，买入加、卖出减，过去的部分以 60 天周期衰减，新买入要成熟后才计入。子网按 `R / √池中 TAO` 排名，通过比例为

```text
g(r) = 1 / (1 + exp((r − 48) / 50))
```

第 1 名通过 72%，第 48 名 50%，第 132 名 16%。曲线平缓，不会像价格门槛那样把尾部清零。

启用需要管理密钥调用 `sudo_enable_flow_gate`，且只能开、不能关。主网从区块 9,750,434 开始累计流量数据，所以打开那天就有历史可用。

设计文档承认，这个指标不能证明资金来自真实客户。单独的信念锁不计流量，用 [Gamma](gamma.md) 买单则立刻计入。[^design]

## 哪些事不影响份额

- **烧掉矿工奖励**。2026-12-15（v505 的改动随运行时 506 上主网）起不再减少份额。此前半年会，见 [烧毁惩罚](../history/burn-penalty.md)。源码把 `MinerBurned` 标为仅供观察。
- **alpha 总量或市值**。只看价格，不看发行量。
- **根比例**。只影响注资方式和根网基线，2026-07-16（v432 上主网）起不再进入份额公式。
- **营收**。链不读取任何收入数据。

## 自己查

```bash
btcli query alpha-price --netuid 1 --json       # 现价
btcli query subnet-emission-enabled --netuid 1  # 根权限开关
```

门槛名次、λ 等链级参数用仓库里的 `tools/params.py` 读。

[^emit]: 源码：[`subnet_emissions.rs`](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/subnet_emissions.rs)，`get_subnets_to_emit_to` 与 `evaluate_emission_gate`。
[^eligible]: 链上：主网区块 9,805,628，读取上述六个存储项。源码：[初筛与二次分配](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/subnet_emissions.rs#L64-L127)、[注册开关的读取](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/utils/misc.rs#L705-L707)。
[^flow]: 源码：[`credited_flow.rs`](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/credited_flow.rs)。
[^chain]: 链上：区块约 9,790,900，按 v602 公式重算后与 `SubnetTaoInEmission` 加 `SubnetExcessTao` 对照。
[^design]: 官方：[Credited flow 设计文档](https://github.com/RaoFoundation/subtensor/blob/v602/docs/design/credited-flow.md)，[V600 发布页](https://www.bittensor.com/releases/v600-upgrade)。
