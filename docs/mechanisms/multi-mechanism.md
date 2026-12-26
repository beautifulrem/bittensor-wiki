# 多机制

> **状态**：现行（v3.2.8 起，2025-09-25）  
> **核对**：v602，2026-12-24  
> **相关**：[Null 共识](null.md)、[Yuma 共识](yuma.md)

一个子网可以同时跑几条互相独立的评分线，叫**机制**（mechanism）。每条机制有自己的权重表和发放占比，矿工和验证者共用同一个 UID。早期文档称之为 sub-subnet。

典型用途是把两种不同的工作放在一个代币下：一条奖励冠军，一条奖励参与；或者一条跑正式任务，一条试新任务。

| 规则 | 数值 |
|---|---|
| 全网上限 `MaxMechanismCount` | 主网 8，测试网 2，代码硬上限 16 |
| Yuma 子网容量 | UID 数 × 机制数 ≤ 256 |
| Null 子网容量 | UID ≤ 2,500，单行权重 ≤ 2,500 ÷ 机制数 |
| 改机制数、改占比 | 各自每 7,200 块一次 |
| 占比格式 | 每条一个 16 位整数，总和必须恰好 65,535 |

2026 年 12 月有十个主网子网在跑两条机制。

<figure class="diagram bars">
  <strong>Yuma 的 UID 容量上限</strong>
  <div><span>1 条机制</span><i style="--size: 100%" aria-hidden="true"></i><b>256</b></div>
  <div><span>2 条机制</span><i style="--size: 50%" aria-hidden="true"></i><b>128</b></div>
  <div><span>4 条机制</span><i style="--size: 25%" aria-hidden="true"></i><b>64</b></div>
  <figcaption>同一子网的 UID 数乘以机制数不能超过 256。此图不适用于 Null。</figcaption>
</figure>

## 容易踩的地方

- 改机制数会把占比重置成平均分，改完要重新设一次。
- 减少机制会删除被删机制的权重、bonds 和未揭示的提交，不能恢复。
- Yuma 子网从一条机制变两条，UID 上限立刻从 256 变 128。先裁人再改。
- 每个 epoch 前最后 10 块（`AdminFreezeWindow`）不接受子网主改参数。
- v499 之前，多机制 Yuma 子网的 `Emission` 读数偏低，因为占比被乘了两次。实际付款没有错，历史面板可能还留着错误数字。

```bash
btcli hparams mechanisms count --netuid 1 --value 2 -w <owner>
btcli call AdminUtils.sudo_set_mechanism_emission_split \
  --args '{"netuid": 1, "maybe_split": [45874, 19661]}' -w <owner>
```

## 来源

- 官方：[Run multiple mechanisms](https://www.bittensor.com/docs/guides/mechanisms)，[V438](https://www.bittensor.com/releases/v438-upgrade)、[V499](https://www.bittensor.com/releases/v499-upgrade) 发布页
- 链上：`MaxMechanismCount`，2026-12-24
