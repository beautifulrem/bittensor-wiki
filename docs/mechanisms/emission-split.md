# 子网内部拆分

> **状态**：现行（代号 Etao，v481 起，2026-10-19）  
> **核对**：v602 源码，2026-12-24  
> **相关**：[子网份额](subnet-share.md)、[根网与篮子](root.md)、[Gamma](gamma.md)

子网每个 tempo 铸出的 alpha 怎么分给子网主、验证者和矿工，由一个**拆分向量**决定。子网主可以自己改。默认值是子网主 18%、验证者 41%、矿工 41%。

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

## 根网先拿走一块

根网质押者的收入从验证者槽位里先扣：

```text
r = 0.41 × x / (x + A)      x = 根网 TAO × 0.18，A = 该子网 alpha 总量
根网所得 = min(验证者槽位, r)
验证者与 alpha 质押者所得 = 验证者槽位 − 根网所得
```

`r` 每块重算，与子网主怎么改向量无关。刚开的子网 A 很小，r 约 39%，验证者槽位几乎全归根网。随着 alpha 增发，r 下降，发行 646 万 alpha 的子网约为 5.7%（根网 TAO 约 577 万，区块 9,791,366）。

只有全部合格子网的平滑价格之和大于 1 时，根网那份才会发放，否则回收。2026 年 12 月 24 日这个和是 1.11，离门槛不远。[^split]

## 发给子网主 UID 的矿工奖励

验证者把权重打给子网主 coldkey 名下任一已注册的 hotkey 时，对应的矿工奖励不会到账，默认销毁，也可以设成 recycle。这是子网常用的“暂时不发矿工奖励”的办法。直接把 miner 槽位调低、burn 槽位调高，效果相近而且更透明，任何人都能从向量里读出来。

看一个子网时，“销毁 0%”并不保证矿工真拿到了钱。有的子网把奖励打给团队控制的另一个 UID 再转手，见 [刷排放的手法史](../analysis/gaming.md)。

## 改向量

```bash
btcli subnets emission show --netuid 4
btcli subnets emission set --netuid 4 --owner 18% --validator 20% --miner 62% --dry-run
```

`--dry-run` 会列出改动前后的向量、根网基线以及验证者净得。先看一遍再去掉这个参数。

## 沿革

| 日期 | 版本 | 变化 |
|---|---|---|
| dTAO 前 | | 固定 18/41/41，全网同一开关 |
| 2026-10-19 | v481 | 子网主可改；burn、recycle 固定为 0，矿工至少 33%，每 50,400 块改一次 |
| 2026-11-05 | v488 | 开放 burn、recycle，合计至多 33% |
| 2026-11-20 | v490 | 增加 gamma 份额（代码 11-10 上主网，目标白名单 11-20 打开） |
| 2026-11-23 | v494 | 修改间隔改成参数，默认 360 块 |
| 2026-12-15 | v505（随 v506 上主网） | 取消矿工 33% 下限和 burn/recycle 上限 |

[^weights]: 源码：[`emission_weights.rs`](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/emission_weights.rs)。官方：[Etao 发布页](https://www.bittensor.com/releases/etao)。
[^split]: 源码：[`run_coinbase.rs`](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/run_coinbase.rs) 第 375 至 497 行。
