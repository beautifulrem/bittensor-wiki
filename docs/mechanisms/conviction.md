# 信念锁与易主

> **状态**：现行。锁定功能 2026-05-28 随运行时 411 上线，易主规则 2026-07-16 随 v432 上线，现行门槛 v447 起（2026-08-14）  
> **核对**：v602 源码；主网参数读于区块 9,790,995  
> **相关**：[接管成本之争](../events/2026-08-takeover-cost.md)、[Covenant 退出](../events/2026-04-covenant-exit.md)

alpha 持有人可以把仓位锁住，换取**信念值**（conviction）。某个 hotkey 的信念值超过合格 alpha 的 18%，而且子网已满一年，它的主人就自动成为新的子网主。

这个功能在 Covenant 事件之后推出，针对的是子网主卖掉代币走人、持有人毫无办法的局面。

## 锁定

- 每个 coldkey 在每个子网只有一把锁，指向一个 hotkey。追加只能指向同一个。
- 锁定的是“不能撤出的下限”。锁着的 alpha 照常拿分红，也可以换验证者。
- 默认是衰减锁，锁定量按 934,866 块（约 130 天）的时间常数衰减。可以改成永久锁。
- 从永久改回衰减会发出公开事件，等于提前告诉别人要走。

永久锁的信念值不会立刻等于锁定量，而是逐渐靠近：

```text
c = m − (m − c₀) × e^(−Δt / 311,622)
```

311,622 块约 43 天。锁 43 天得到约 63%，三个月约 88%。默认的衰减锁另有公式，因为锁定量本身在减少：新锁的信念值 43 天时约为初始锁量的 52%，约三个月时 56%，之后回落。锁在子网主 hotkey 上的，信念值立刻等于锁定量。

<figure class="diagram trend">
  <strong>永久锁的信念值 · 占初始锁定量</strong>
  <div class="plot">
    <svg viewBox="0 0 600 100" preserveAspectRatio="none" aria-hidden="true">
      <path d="M0 100L30 90.125L60 81.225L90 73.204L120 65.975L150 59.46L180 53.589L210 48.297L240 43.528L270 39.229L286.667 37.027L300 35.355L330 31.864L360 28.717L390 25.882L420 23.326L450 21.022L480 18.946L510 17.075L540 15.389L570 13.87L600 12.5V100H0Z" fill="currentColor" opacity=".09"/>
      <path d="M0 100L30 90.125L60 81.225L90 73.204L120 65.975L150 59.46L180 53.589L210 48.297L240 43.528L270 39.229L286.667 37.027L300 35.355L330 31.864L360 28.717L390 25.882L420 23.326L450 21.022L480 18.946L510 17.075L540 15.389L570 13.87L600 12.5" fill="none" stroke="currentColor" stroke-width="2.5" vector-effect="non-scaling-stroke"/>
    </svg>
    <span style="left: 0%; --level: 100%"><b>0%</b>起点</span>
    <span style="left: 47.778%; --level: 37.027%"><b>约 63%</b>43 天</span>
    <span style="left: 100%; --level: 12.5%"><b>约 88%</b>90 天</span>
  </div>
  <figcaption>按文中公式，初始信念值为零，期间不追加。子网主 hotkey 的即时计入规则除外。</figcaption>
</figure>

## 易主条件

每个 epoch 后链检查一次，三条同时满足就换主：

1. 子网注册满 2,629,800 块，一年。
2. 信念值最高的那个 hotkey，单独超过合格 alpha 的 18%。合格 alpha = 池外总量 − 协议持有 − 已销毁。
3. 该 hotkey 有真实的 coldkey 主人。

只算一个 hotkey 自己收到的信念。多人联合要把锁都指向同一个 hotkey。原子网主没有额外的否决权，防守办法是在自己的 hotkey 上锁够量。

## 接管要花多少钱

官方在 v446/447 发布前后做过测算，取 88 个子网、区块 8,844,344：[^study]

| 规则 | 中位成本（TAO） | 低于 1,000 TAO 的子网 | 市面上买不到足够 alpha 的 |
|---|---:|---:|---:|
| v446 之前 | 2,182 | 13 | 2 |
| v446 | 1,765 | 23 | 1 |
| v447 | 3,915 | 5 | 21 |

也就是说，2026 年 8 月仍有几个子网一千 TAO 以内就能拿下。价格和持仓变化后要重算。

## 其他细节

- 把锁移到别人名下的 hotkey，信念值清零；同一主人的 hotkey 之间移动则保留。
- 转让超过自由额度的 alpha，锁会跟着走。接收方默认拒收锁定 alpha，要先运行 `btcli conviction accept --allow`。
- 子网注销会删除锁，已积累的信念不补偿。
- 子网主可以打开自动锁，把自己的分成直接锁进去（默认关）。

```bash
btcli query subnet-convictions --netuid 7 --json   # 排名和预计达标时间
btcli conviction list
```

## 有没有用

第一例确认的易主发生在 SN3：2026-08-14（区块 8,843,504）链上发出 `SubnetOwnerChanged`，该子网随后以 Teutonic 的名字重新运行。[^sn3] 本 wiki 没有扫描其他子网的历史。对持有人来说，这条规则更常见的作用是让“子网主锁了多少”变成公开信息，持有人可以据此判断对方是否打算留下。

它拦不住子网主停更代码、关掉网站，也拦不住子网主出售未锁定的部分。

[^sn3]: 链上事件；三方佐证：[Crucible Labs，2026-08-21](https://cruciblelabs.substack.com/p/a-model-a-vote-and-a-new-owner)。
[^study]: 官方：[Conviction normalization](https://www.bittensor.com/releases/conviction-normalization)，2026-08-14。其余规则见 [Conviction locks 指南](https://www.bittensor.com/docs/guides/conviction) 与源码 [`lock.rs`](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/staking/lock.rs)。
