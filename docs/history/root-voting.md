# 根网投票时代

> **状态**：已失效（2023-10-02 至 2025-02-13）  
> **核对**：v1.2.5、v2.0.0 及归档区块，2026-12-26
> **相关**：[根网与篮子](../mechanisms/root.md)、[SN28 事件](../events/2025-02-sn28-meme.md)

dTAO 之前没有子网代币。当时根网最多容纳 64 位注册验证者。他们对子网投票，链汇总后决定各子网分到多少 TAO。质押者把 TAO 委托给验证者，拿 TAO 分红。

## 怎么运作

根网验证者提交一组子网权重，链按质押加权取共识，得出子网份额。矿工、验证者、子网主直接拿 TAO，比例 41/41/18。排放最低的子网在免疫期后会被新注册者顶掉。

2023 年 10 月开放时名额 12 个，10 月 10 日前提到 32。首笔注册锁定 1,000 TAO，之后每注册一次翻倍、再随时间回落；10 月 10 日前最低价设为 100 TAO。[^oct]

<figure class="diagram objects sequence">
  <strong>dTAO 之前，投票决定各子网拿多少</strong>
  <div>
    <span><i data-art="check" aria-hidden="true"></i><b>根网验证者</b>提交子网权重</span>
    <span><i data-art="layers" aria-hidden="true"></i><b>根网汇总</b>加权分数乘共识系数</span>
    <span><i data-art="tau" aria-hidden="true"></i><b>分配 TAO</b>直接付给参与者</span>
  </div>
  <figcaption>2023-10 至 2025-02 的旧机制。当时没有子网 alpha。</figcaption>
</figure>

### 64 个席位和 12 个席位

v1.2.5 的根网和参议院分别维护名单。根网设有 64 个 UID，满员后申请者要**超过**已有成员中的最低质押才能替换。参议院的成员上限为 12。前者牵涉子网间分配，后者参与当时的链上治理。把根网的 64 人全叫作参议员，会把两种权力混在一起。[^seats]

### 两个子网同分，分到的 TAO 却不同

以 v1.2.5 的 `root_epoch` 为例。先把每位验证者的票归一化。某个子网得到的加权分数记作 R，给过它正分的验证者合计占多少质押记作 T。两者一起决定排放权重。[^votes]

```text
共识系数 = 1 / (1 + exp(−ρ × (T − κ)))
排放权重 = R × 共识系数
子网份额 = 排放权重 ÷ 各子网排放权重总和
```

假设两位验证者占 60% 和 40% 的质押。第一人把票按 5∶1 投给甲、乙，第二人全投乙。只考虑这两个子网，取 κ = 0.5、ρ = 10。

| 子网 | 加权分 R | 支持度 T | 共识系数 | TAO 份额 |
|---|---:|---:|---:|---:|
| 甲 | 0.6 × 5/6 = 0.5 | 0.6 | 0.731 | 约 42.4% |
| 乙 | 0.6 × 1/6 + 0.4 = 0.5 | 1 | 0.993 | 约 57.6% |

乙得到了两人的支持。这里与[早期共识的支持度](yuma-1.md#早期论文如何给分)思路相近。今天的 Yuma 在子网内部逐列削平高分，不能拿今天的算法重算当年的根网投票。

## 问题

大验证者自己也开子网，或与子网主有关系，票投给谁没有约束。小子网要花时间游说少数几个验证者。质押者不满意只能换验证者，影响不到具体子网。

## 怎么结束的

2025 年 2 月 13 日切换到 dTAO。v2.0.0 在迁移时把旧单块排放额除以 10⁹，写成各老子网的初始慢线价格。例如旧排放为 20,000,000 rao，慢线从 0.02 起步。池中却按等量 TAO 和 alpha 初始化，初始现价可以和慢线差很远。旧票的影响由此留在起点里。之后每块按慢线分 TAO，计算后才更新价格。[^handoff]

根网质押仍可影响子网内的评分权重和分红。这个比例不能直接当作根网决定子网之间 TAO 份额的票数。见 [SN28 的两种权重](../events/2025-02-sn28-meme.md#为什么能压下去)。

原来的 `set_root_weights` 在 v2.0.0（2025-02-13）改名为 `set_tao_weights` 并改成空操作，v3.2.7（2025-09-10）删除。2026-08-27 到 09-17 有过一个同名的 `set_root_weights`，管的是篮子配置，与投票无关。

## 读旧资料时的提示

读到“根网验证者决定子网排放”，先核对它讨论的是 2025 年 2 月以前的子网间投票，还是之后的子网内评分。旧术语今天也可能被沿用。

[^oct]: 链上：归档节点的 `SubnetLimit`、`NetworkLastLockCost`、`NetworkMinLockCost`，区块 1,405,000 至 1,460,000。
[^seats]: 源码：[v1.2.5 根网初值](https://github.com/RaoFoundation/subtensor/blob/v1.2.5/pallets/subtensor/src/migrations/migrate_create_root_network.rs#L60-L70)、[`do_root_register`](https://github.com/RaoFoundation/subtensor/blob/v1.2.5/pallets/subtensor/src/coinbase/root.rs#L525-L568)、[参议院上限](https://github.com/RaoFoundation/subtensor/blob/v1.2.5/runtime/src/lib.rs#L512-L515)、[成员配置](https://github.com/RaoFoundation/subtensor/blob/v1.2.5/runtime/src/lib.rs#L633-L645)。
[^votes]: 源码：[v1.2.5 `root_epoch` 的加权与正票统计](https://github.com/RaoFoundation/subtensor/blob/v1.2.5/pallets/subtensor/src/coinbase/root.rs#L370-L420)、[共识系数及归一化](https://github.com/RaoFoundation/subtensor/blob/v1.2.5/pallets/subtensor/src/coinbase/root.rs#L423-L464)。示例参数用于解释公式。
[^handoff]: 源码：[v2.0.0 `migrate_rao`](https://github.com/RaoFoundation/subtensor/blob/v2.0.0/pallets/subtensor/src/migrations/migrate_rao.rs#L63-L106)、[`run_coinbase` 分配](https://github.com/RaoFoundation/subtensor/blob/v2.0.0/pallets/subtensor/src/coinbase/run_coinbase.rs#L40-L73)、[更新慢线](https://github.com/RaoFoundation/subtensor/blob/v2.0.0/pallets/subtensor/src/coinbase/run_coinbase.rs#L201-L205)、[v2.0.0 `run_coinbase` 的根网分红](https://github.com/RaoFoundation/subtensor/blob/v2.0.0/pallets/subtensor/src/coinbase/run_coinbase.rs#L133-L198)、[`set_tao_weights` 直接返回成功](https://github.com/RaoFoundation/subtensor/blob/v2.0.0/pallets/subtensor/src/macros/dispatches.rs#L418-L430)。链上：区块 4,920,350 与 4,920,351，后者已写入约 0.18 的 `TaoWeight`。
