# 注册押金

> **状态**：现行，子网主可选（v437 起，2026 年 7 月中下旬）  
> **核对**：v602 与官方文档，2026-12-24  
> **相关**：[UID 注册与淘汰](uid-registration.md)、[刷排放的手法史](../analysis/gaming.md)

普通注册费一付就没了，矿工注册之后再作弊没有东西可失去。押金把注册费的一部分改成锁定的 alpha，要靠挖矿一点点赚回来。

| 参数 | 含义 | 默认 | 范围 |
|---|---|---:|---|
| `collateral_lock_share` p | 注册费中锁定的比例 | 0 | 0 至约 95% |
| `collateral_drain_ratio` k | 每赚 1 alpha 释放多少 | 1 | 0 到 10，不含 0 |

## 计算

设注册费为 T：

```text
销毁 = (1 − p) × T
锁定 = max(0, p × T − 已有押金的价值)
每轮释放 = min(锁定额 − 自设下限, k × 本轮所得)
```

T = 1 TAO、p = 75%、k = 1 时，销毁 0.25，锁定价值 0.75 的 alpha。矿工赚到等值 0.75 的 alpha 后押金全部放出。k = 0.2 则要赚 3.75。

一个打算刷完就跑的人，要在被抓之前至少赚到 `max(T / (1 + k), (1 − p) × T)` 才不亏。k 越小，门槛越高。

<figure class="diagram proportion">
  <strong>注册费 1 TAO 的拆分示例</strong>
  <div class="segments" aria-hidden="true"><i style="flex: 75"></i><i style="flex: 25"></i></div>
  <div class="legend">
    <span>锁为押金 <b>75%</b></span>
    <span>直接销毁 <b>25%</b></span>
  </div>
  <figcaption>假设没有已有押金，p = 75%。锁住的是价值 0.75 TAO 的 alpha，释放速度另由 k 决定。</figcaption>
</figure>

## 规则细节

- k 在注册时记到个人名下，子网主以后改 k 影响不到已有押金。
- 淘汰后押金不退也不罚，挂在 hotkey 上，重新注册时抵用。
- 没有别的出口。不再挖矿的人，押金一直锁着。
- 矿工可以自愿加押（`add_collateral`），并设一个不放出的下限（`set_min_collateral`）。
- 链不会没收押金。验证者可以在链下规定“押金不足就不给分”，由评分代码执行。

官方给的常用组合：标准保证金 p = 75%、k = 1；评分容易被短期刷的子网 p = 83% 至 90%、k = 0.2 至 0.5。官方指南用按机器收押金的 Lium 式市场举例（25 alpha 是示例数字），[Lium 现行文档](https://docs.lium.io/llms-full.txt)写明已不再使用押金。

## 局限

押金按注册时的价格计价。alpha 跌得多，押金的威慑也跟着跌。押金管不到不注册的合谋者，也管不到通过验证者漏洞拿分的人。

SN7 在 2026 年 10 月出过反例：该子网自建的押金由验证者判定赔付，验证者的一次代码回退让对手方伪造事件，把矿工的押金罚走了（单一来源，周报转述），见 [事件页](../events/2026-10-sn7-collateral.md)。那套机制属于子网自己，与本页的链上押金无关。

## 来源

- 官方：[Registration collateral](https://www.bittensor.com/docs/guides/mining/collateral)，[V437 发布页](https://www.bittensor.com/releases/v436-upgrade)
- 源码：[`collateral.rs`](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/collateral.rs)
