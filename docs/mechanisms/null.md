# Null 共识

> **状态**：现行，子网主可选（v475 起，2026-10-07）  
> **核对**：v602 源码与官方文档，2026-12-24  
> **相关**：[Yuma 共识](yuma.md)、[多机制](multi-mechanism.md)、[谁控制这条链](../analysis/decentralisation.md)

Null 是 Yuma 之外的另一种结算方式。每轮只有质押最高的一个验证者有许可，矿工奖励完全照它的权重发。没有中位数，没有 bonds。换来的是最多 2,500 个 UID 和精确的整数权重。

| | Yuma | Null |
|---|---|---|
| 决定矿工收入的人 | 全体有许可的验证者 | 质押最高的一个 |
| UID 上限 | 256 ÷ 机制数 | 2,500，与机制数无关 |
| 单行权重条数 | 不超过 UID 数 | 2,500 ÷ 机制数 |
| 权重处理 | 按最大值缩放 | 原样使用 16 位整数 |
| 验证者分红 | 看 bonds | 所有有质押的 UID 按质押比例分 |
| 单条加密提交上限 | 5,000 字节 | 32 KiB ÷ 机制数 |

## 规则细节

- 每轮预算按子网的拆分向量走：矿工份额发给矿工，验证者与根网份额按质押比例发给所有有质押的 UID。只有默认向量下两边才各半。
- 质押相同时 UID 小的当选。子网主没有豁免权。
- 当选者没交有效权重时，矿工预算平均分给**所有**已注册 UID。空交权重等于撒钱，运维上要盯紧。
- 从 Yuma 切过去不会自动扩容，要另设 `max_allowed_uids`。切回来要先把人数裁到 ⌊256 ÷ 机制数⌋ 以内，每笔交易最多裁 64 个。
- 切换前要等未揭示的提交清空。

<figure class="diagram tracks">
  <strong>Null 的矿工预算怎么分</strong>
  <div><i data-art="check" aria-hidden="true"></i><b>提交有效</b><span>用当选者权重</span><span>按权重分配</span></div>
  <div><i data-art="files" aria-hidden="true"></i><b>没有有效权重</b><span>覆盖所有 UID</span><span>平均分配</span></div>
  <figcaption>两种结果都只涉及矿工预算。验证者分红另按质押比例计算。</figcaption>
</figure>

## 适合谁

任务有唯一正确答案、评测一次成本很高、参与者很多的子网，用 Null 比较合适。区块 9,791,781 时有 11 个子网在用，例如 SN3 Teutonic 和 SN120 Affine，分别有 1,300 和 1,000 个 UID，两者都只有一个验证者在工作。

代价很直接：谁的质押最多谁说了算。验证者停机、被盗或作恶，没有第二个人能拦。要让外人放心，子网得另外提供办法，例如公开评测代码、数据和种子，让任何人能重算一遍结果。链不会要求这样做。

## 命令

```bash
btcli hparams set --netuid 1 --name epoch_consensus --value Null
btcli hparams set --netuid 1 --name max_allowed_uids --value 2500
btcli hparams trim-null --netuid 1 --switch-to-yuma    # 逐批裁员后切回
```

## 来源

- 官方：[Null consensus 指南](https://www.bittensor.com/docs/guides/null-consensus)，[Null 发布页](https://www.bittensor.com/releases/null-consensus)，[V495 发布页](https://www.bittensor.com/releases/v495-upgrade)
- 代码：[PR #3206](https://github.com/RaoFoundation/subtensor/pull/3206)
