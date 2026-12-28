# 信念锁与易主

> **状态**：现行。锁定功能 2026-05-28 随运行时 411 上线，易主规则 2026-07-16 随 v432 上线，现行门槛 v447 起（2026-08-14）  
> **核对**：v602 源码；主网参数读于区块 9,805,628（2026-12-26）
> **相关**：[接管成本之争](../events/2026-08-takeover-cost.md)、[Covenant 退出](../events/2026-04-covenant-exit.md)

alpha 持有人可以把仓位锁住，换取**信念值**（conviction）。某个 hotkey 的信念值超过合格 alpha 的 18%，而且子网已满一年，链就会在结算时检查能否把所有权交给它的主人。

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

### 衰减锁同时改变两个数

假设锁 100 alpha，初始信念为 0，指向普通 hotkey。期间不追加，使用本页快照的解锁时间常数 934,866 块、成熟时间常数 311,622 块。前者是后者的三倍。把经过的块数记为 t，忽略取整。[^decay]

```text
剩余锁定量 = 100 × exp(−t / 934866)
信念值 = 150 × [exp(−t / 934866) − exp(−t / 311622)]
```

| 经过时间 | 衰减锁还锁着 | 衰减锁信念值 | 永久锁还锁着 | 永久锁信念值 |
|---|---:|---:|---:|---:|
| 起点 | 100 | 0 | 100 | 0 |
| 311,622 块 | 71.65 | 52.30 | 100 | 63.21 |
| 623,244 块 | 51.34 | 56.71 | 100 | 86.47 |

<figure class="diagram curves">
  <strong>衰减锁的信念值会暂时高于剩余锁量</strong>
  <svg viewBox="-34 -4 354 145" aria-hidden="true">
    <path d="M0 10H300M0 60H300M0 110H300" stroke="var(--line)" fill="none"/>
    <g fill="currentColor" font-size="13">
      <text x="-31" y="14">100</text><text x="-23" y="64">50</text><text x="-16" y="114">0</text>
      <text y="130">0</text><text x="150" y="130" text-anchor="middle">3</text><text x="300" y="130" text-anchor="end">6</text>
    </g>
    <polyline points="0,10.00 10,16.45 20,22.48 30,28.13 40,33.41 50,38.35 60,42.97 70,47.29 80,51.34 90,55.12 100,58.66 110,61.97 120,65.07 130,67.96 140,70.68 150,73.21 160,75.58 170,77.80 180,79.88 190,81.82 200,83.64 210,85.34 220,86.93 230,88.42 240,89.81 250,91.11 260,92.33 270,93.47 280,94.54 290,95.53 300,96.47" fill="none" stroke="var(--blue)" stroke-width="2.5"/>
    <polyline points="0,110.00 10,92.48 20,79.27 30,69.51 40,62.51 50,57.70 60,54.63 70,52.93 80,52.29 90,52.47 100,53.29 110,54.57 120,56.21 130,58.09 140,60.14 150,62.29 160,64.49 170,66.71 180,68.92 190,71.09 200,73.21 210,75.26 220,77.24 230,79.14 240,80.95 250,82.68 260,84.32 270,85.88 280,87.36 290,88.75 300,90.07" fill="none" stroke="var(--teal)" stroke-dasharray="4 2" stroke-width="2.5"/>
    <path d="M100 10V110" stroke="var(--muted)" stroke-dasharray="2 2"/>
    <circle cx="100" cy="58.66" r="3" fill="var(--blue)"/><circle cx="100" cy="53.29" r="3" fill="var(--teal)"/>
  </svg>
  <div class="legend"><span>实线 · 剩余锁量</span><span>虚线 · 信念值</span></div>
  <figcaption>横轴每 1 单位为 311,622 块。初始锁定 100 枚，信念为零。到横轴 2 时，还锁着 51.34 枚，信念值却有 56.71。信念值不是可取出的余额。</figcaption>
</figure>

第二段时间里，锁住的数量还在下降，信念值却继续上升。长期看两项指数都趋近于零，所以衰减锁的信念值最终也会回落。这是**分数**和**剩余锁量**不能互相替代的原因。

同一份质押还要扣除已占用的部分。假设持有 100 alpha，注册押金占 20，信念锁剩 50，没有其他占用，则最多还能追加 30。普通 hotkey 原有的信念保留，新加的 30 从零积累。指向现任子网主 hotkey 时，新增锁量直接计入信念。[^mass]

### 锁定量只剩 50 个最小单位，记录为什么还在

v602 用两个数共同判断一条锁记录是否已经小到可以清理。下表以最小单位表示，100 个单位等于 0.0000001 枚 alpha。阈值对锁定量和信念值分别判断。[^dustlock]

| 更新后的锁定量 | 信念值 | 是否视为空记录 |
|---:|---:|---|
| 99 | 99 | 是，两项都严格小于 100 |
| 100 | 0 | 否，锁定量仍在边界上 |
| 50 | 200 | 否，信念值还没降到阈值以下 |
| 0 | 100 | 否，信念值刚好等于阈值 |

上游测试从锁定 2,730 个单位开始，解锁和成熟时间参数都设为 100。过 400 块，锁定量只剩 50，信念值仍至少有 199。这时试图把锁移向另一所有者的 hotkey，按换主规则信念会清零，新状态就会落到第一行的清理区间。[^dustlock]

代码会比较移动前后的状态。旧记录仍有效、仍有锁定量，而移动会让新记录整体消失时，操作报 `AmountTooLow`。测试随后检查原位置还在、目的位置没有新锁。只看到剩余锁定量低于 100 就把它当成自由质押，会高估可以撤走的数量。

[^dustlock]: 源码：[v602 阈值与双重判断](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/staking/lock.rs#L15-L43)、[移锁前后比较](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/staking/lock.rs#L2172-L2197)、[自然衰减后的移锁测试](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/tests/locks.rs#L5923-L5947)。

## 易主条件

在一次成功结算中，链提取待分金额后、执行本轮评分与发放前检查。延期或跳过的轮次要等到实际处理时。先看三个条件：

1. 子网注册满 2,629,800 块，一年。
2. 信念值最高的那个 hotkey，单独超过合格 alpha 的 18%。合格 alpha = 池外总量 − 协议持有 − 已销毁。
3. 该 hotkey 有有效的 coldkey 主人，且与现任子网主不同。

只算一个 hotkey 自己收到的信念。多人联合要把锁都指向同一个 hotkey。原子网主没有额外的否决权，防守办法是在自己的 hotkey 上锁够量。

若胜者还没有 UID，链先尝试为它注册。成功后才改写子网主 hotkey 和 coldkey，发出 `SubnetOwnerChanged`。中途失败会撤销这次注册和换主。[^change]

### 同一批锁，为什么一天内会有两种结果

v411 已有锁定机制，但主流程里检查易主的调用当时还在注释中。v430 提案代码启用了调用，主网随 v432 执行。2026-08-14 的 v446 和 v447 又连续改了两个不同的条件。[^versions]

假设子网已满一年，池外 1,000 alpha，协议持有 300、已销毁 200，合格量为 500。挑战者有 40 信念，现任有 30，无其他人。双方主人不同，挑战者已有 UID。

| 规则 | 实际拿什么比较 | 是否易主 |
|---|---|---|
| v432、v445 | 总信念 70 与池外 1,000 的 10% 比 | 否，70 小于 100 |
| v446 | 总信念 70 与合格 500 的 10% 比 | 是，70 达标，挑战者以 40 排第一 |
| v447 至 v602 | 最高单个 hotkey 的 40 与合格 500 的 18% 比 | 否，须严格大于 90 |

第二行中，现任的 30 也帮忙凑过了门槛。第三行只看第一名自己的信念。即使第一名恰好有 90，也不会换主。[^quorum]

### 换主当轮的分成

普通、无租约子网假设已经累积了 12 alpha 的子网主分成。链先把这个数记下来，再检查易主，真正分配时才读当前主人。如果这次换主成功，发放步骤读到的是新主人，12 枚都按新主人处理，不按任期天数切开。[^timing]

## 接管要花多少钱

官方在 v446/447 发布前后做过测算，取 88 个子网、区块 8,844,344：[^study]

| 规则 | 中位成本（TAO） | 低于 1,000 TAO 的子网 | 市面上买不到足够 alpha 的 |
|---|---:|---:|---:|
| v446 之前 | 2,182 | 13 | 2 |
| v446 | 1,765 | 23 | 1 |
| v447 | 3,915 | 5 | 21 |

按该区块和官方测算假设，v447 一栏有 5 个子网低于 1,000 TAO。这是成本估算。买到 alpha 后还要积累信念，并承受价格、持仓和竞争者变化。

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

一个能核对的例子是 SN3。2026-08-14（区块 8,843,504）链上发出 `SubnetOwnerChanged`，这次链上换主晚于 4 月的[团队接手和机制重启](../events/2026-04-covenant-exit.md#后续)。[^sn3] 本 wiki 没有扫描其他子网的历史。对持有人来说，这条规则更常见的作用是让“子网主锁了多少”变成公开信息，持有人可以据此判断对方是否打算留下。

它拦不住子网主停更代码、关掉网站，也拦不住子网主出售未锁定的部分。

[^sn3]: 链上事件；三方佐证：[Crucible Labs，2026-08-21](https://cruciblelabs.substack.com/p/a-model-a-vote-and-a-new-owner)。
[^study]: 官方：[Conviction normalization](https://www.bittensor.com/releases/conviction-normalization)，2026-08-14。其余规则见 [Conviction locks 指南](https://www.bittensor.com/docs/guides/conviction) 与源码 [`lock.rs`](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/staking/lock.rs)。
[^decay]: [源码，v602，`calculate_decayed_mass_and_conviction`](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/staking/lock.rs#L293-L345)、[子网主例外](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/staking/lock.rs#L450-L474)。
[^mass]: [源码，v602，`lock_stake_inner`](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/staking/lock.rs#L905-L949)。
[^change]: [源码，v602，执行顺序](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/run_coinbase.rs#L591-L645)、[易主提交与撤销](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/staking/lock.rs#L1455-L1491)。
[^versions]: [源码，v411](https://github.com/RaoFoundation/subtensor/blob/v3.4.0-411/pallets/subtensor/src/coinbase/run_coinbase.rs#L365-L373)、[v430](https://github.com/RaoFoundation/subtensor/blob/v430/pallets/subtensor/src/coinbase/run_coinbase.rs#L442-L451)、[v432 也保留了这一调用](https://github.com/RaoFoundation/subtensor/blob/v432/pallets/subtensor/src/coinbase/run_coinbase.rs#L443-L449)。
[^quorum]: 源码：[v432](https://github.com/RaoFoundation/subtensor/blob/v432/pallets/subtensor/src/staking/lock.rs#L1160-L1185)、[v445](https://github.com/RaoFoundation/subtensor/blob/v445/pallets/subtensor/src/staking/lock.rs#L1165-L1190)、[v446](https://github.com/RaoFoundation/subtensor/blob/v446/pallets/subtensor/src/staking/lock.rs#L1167-L1196)、[v447](https://github.com/RaoFoundation/subtensor/blob/v447/pallets/subtensor/src/staking/lock.rs#L1180-L1221)、[v602](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/staking/lock.rs#L1410-L1453)。
[^timing]: [源码，v602，总调用顺序](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/run_coinbase.rs#L130-L136)、[暂存分成后检查易主](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/run_coinbase.rs#L620-L638)、[发放时读取主人](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/run_coinbase.rs#L733-L768)。
