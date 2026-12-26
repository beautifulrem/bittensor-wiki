# 烧毁惩罚

> **状态**：已失效（2026-06-23 至 2026-12-15）  
> **核对**：v421、v430、v440、v501、v505、v602 源码，2026-12-24  
> **相关**：[子网份额](../mechanisms/subnet-share.md)、[子网内部拆分](../mechanisms/emission-split.md)

2026 年下半年，子网烧掉多少矿工奖励，就按比例少分多少 TAO。规则从 v421（6 月 23 日）执行到 v502，v505（12 月 14 日打标签）的内容在 12 月 15 日随运行时 506 上线后取消。

```text
权重 = 平滑价格份额 × (1 − MinerBurned)，再归一化
```

`MinerBurned` 是上一轮矿工奖励中被销毁或回收的比例。子网主把矿工奖励导向自己的 hotkey 就会触发。全烧的子网权重为零。如果所有子网的权重都变成零，公式退回到不打折的份额。

<figure class="diagram bars">
  <strong>旧规则下的剩余权重 · 归一化前</strong>
  <div><span>不烧毁</span><i style="--size: 100%" aria-hidden="true"></i><b>100</b></div>
  <div><span>烧毁一半</span><i style="--size: 50%" aria-hidden="true"></i><b>50</b></div>
  <div><span>全部烧毁</span><i style="--size: 0%" aria-hidden="true"></i><b>0</b></div>
  <figcaption>假设原权重为 100，其他子网仍有正权重。2026-12-15 起取消这一步。</figcaption>
</figure>

## 来由

TaoFlow 时期，烧掉矿工奖励成了普遍做法，2026 年 4 月过半子网烧 99% 以上。官方希望排放流向真正付钱给矿工的子网。

## 效果与绕法

子网不再公开烧毁，但“付给矿工”不等于“付给外部矿工”。2026 年 12 月的统计里，142 个子网有 29 个把奖励全部打给子网主 UID，另有 21 个打了一半以上。也有子网发给团队控制的普通 UID，再在链下转付或自留，从烧毁数据里看不出来。

它也误伤合理用法。新子网没有合格矿工时，把奖励烧掉比乱发更负责，惩罚让这种做法变贵。

## 取消

Etao（v481，10 月 19 日）让子网主可以自定拆分。burn、recycle 两栏起初必须为 0，后续版本才放开。v505 去掉了折扣，并取消“矿工至少 33%”的下限。v602 源码仍记录 `MinerBurned`，注释写着只供观察。

## 一处容易查错的地方

GitHub 仓库里 2026 年 8 月有过一对提交，先删掉烧毁折扣再加回来。两者都在 v445 标签之前，主网没有跑过没有惩罚的版本。只看提交记录会得出“8 月曾经取消”的错误结论。

## 现在烧不烧

对份额没有直接影响。间接影响还在：烧掉的 alpha 不会被卖出，有助于价格；但矿工拿不到钱，子网的产出也没有了来源。

## 来源

- 源码：[v440 `subnet_emissions.rs`](https://github.com/RaoFoundation/subtensor/blob/v440/pallets/subtensor/src/coinbase/subnet_emissions.rs)、[v602 同文件](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/subnet_emissions.rs)
- 源码：[v505 同文件](https://github.com/RaoFoundation/subtensor/blob/v505/pallets/subtensor/src/coinbase/subnet_emissions.rs)（发布页没有提到这项改动）
- 官方：[V505 发布页](https://www.bittensor.com/releases/v505-upgrade)，[PR #2781](https://github.com/RaoFoundation/subtensor/pull/2781)
