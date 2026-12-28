<script setup>
import Facts from "../.vitepress/theme/Facts.vue"
import Sequence from "../.vitepress/theme/Sequence.vue"
</script>

# 2021-05 Kusanagi 停摆

> **证据**：基金会回顾、Taostats 历史说明。未找到同期技术复盘。<br>
> **相关**：[出块与终局](../mechanisms/chain-consensus.md)

第一条网络 Kusanagi 于 2021 年 1 月启动，5 月停摆。基金会在 2023 年的回顾中把原因归为早期共识问题，未说明具体故障。11 月网络以 Nakamoto 的名称重启。

<Facts :of='[["启动", "2021-01-03", "没有预挖"], ["停摆", "5 月中旬", "归因于早期共识问题"], ["重启", "11 月 2 日", "约五个半月后"], ["带入新链", "546,113 TAO", "单一来源"]]' />

## 经过

<Sequence>

| 日期 | 事件 |
|---|---|
| 2021-01-03 | Kusanagi 启动，没有预挖和代币销售 |
| 2021-05 中旬 | Kusanagi 停摆 |
| 2021-11-02 | Nakamoto 启动 |
| 2023-03-20 | 再次分叉到 Finney，理由是内核性能问题 |

</Sequence>

## 影响

两次分叉的原因不同。按[基金会 2023 年回顾](https://blog.bittensor.com/tao-token-economy-explained-17a3a90cd44e)，Kusanagi 遇到共识问题，Nakamoto 到 Finney 的迁移则涉及内核性能。第一条网络启动时没有预挖或首次代币发行。

### 高度从零开始，余额怎样核对

1 月 3 日、5 月中旬和 11 月 2 日这些更具体的时间来自 [Taostats 的历史说明](https://taostats.io/tokenomics)。按该页记载，网络停了约五个半月。Nakamoto 从区块 0 启动，带入此前挖出的 546,113 TAO。具体迁移量为单一来源。

即使新链起始总额与旧链末尾总额相同，仍要逐项对照两边的余额分配，才能确认每位持有人都收到了正确数量。今天的 Finney 高度不能直接用来查 2021 年同一高度的交易。

## 教训

- 早期网络重启时，把余额快照和计算方法一起公开，后人才能核对。546,113 这个数现在无法独立验证。
- 2021 年停机后另起一条链。[2024 年的安全模式](2024-07-pypi-theft.md)仍在出块，主要限制交易。没有证据证明两次使用了同一项管理权限。
- 选区块高度做时间参考要注明是哪条链。

## 来源

- 官方：[2023 年 9 月 20 日代币经济回顾](https://blog.bittensor.com/tao-token-economy-explained-17a3a90cd44e)。
- [Taostats：Tokenomics](https://taostats.io/tokenomics)
- [Blockworks：Bittensor](https://app.blockworks.com/projects/bittensor/about)
- [Khala Research：投资史](https://www.khala.io/bittensor-an-investment-history-from-genesis-to-dtao-tao-flow)
