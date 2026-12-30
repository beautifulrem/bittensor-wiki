<script setup>
import Facts from "../.vitepress/theme/Facts.vue"
import Sequence from "../.vitepress/theme/Sequence.vue"
</script>

# 2021-05 Kusanagi 停摆

> **证据**：基金会回顾、Taostats 历史说明。未找到同期技术复盘。<br>
> **相关**：[出块与终局](../mechanisms/chain-consensus.md)

Bittensor 首条主网 Kusanagi 于 2021 年 1 月 3 日启动，同年 5 月中旬因早期共识故障暂停出块（基金会 2023 年回顾未披露具体故障细节），停机约五个半月后于 2021 年 11 月 2 日以 Nakamoto 链名重启。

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

## 影响与三次换链沿革

从 Kusanagi 到 Finney 的两次换链解决的是两类不同的工程限制。按[基金会 2023 年 9 月回顾](https://blog.bittensor.com/tao-token-economy-explained-17a3a90cd44e)，第一条网络零预挖、无代币销售启动，2021 年 5 月因早期共识问题由团队暂停出块（公开仓库未留存当年微代码级的故障复盘，旧创世文件也已在后续清理中移除）。

2021 年 11 月重启的 Nakamoto 基于重构后的 Substrate 权威证明（Aura 出块加 GRANDPA 终局）恢复运行，但仍只有单一全局张量网络，既没有多子网划分，也不支持原生链上质押到验证者（delegated staking）。随着席位数量增长，链上激励矩阵运算在单网内核中暴露出明显的性能与容量瓶颈，促使团队在 2023 年初推进 Finney 迁移。

### Polkadot 第 36 次插槽竞拍与独立主网路线

在切往 Finney 前夕，Bittensor 曾于 2023 年 1 月中旬以自筹方式锁定 76,148 DOT（当时折合约 4 万美元，无外部众贷奖励，平行链编号 `2097`），赢得 Polkadot 第 36 次平行链插槽拍卖，租期覆盖 2023 年 2 月至 2024 年 12 月共 8 个租赁期。[^parachain]

2023 年 1 月初启动 Finney 测试网时，团队原计划接入中继链借用共享安全与跨链通道。到 2023 年 3 月 20 日正式从 Nakamoto 分叉切换至 Finney 主网时，团队放弃接入 Polkadot，直接以独立 Substrate L1 启动（首批上线质押到验证者与内核性能优化，多子网与根网随后于 2023 年 10 月 2 日上线），拍下的平行链插槽一直未接入出块，直到 2024 年底租期结束。改走独立 L1 主要受两项工程条件制约：高频改动计算密集型 Yuma 共识与经济规则需要自主安排运行时升级节奏，避免受中继链协议升级拖累；独立链还能自行设定整块执行权重上限、12 秒出块周期与免手续费权重提交（`Pays::No`），不受中继链有效性证明（PoV）区块体积限制。[^finney]

### 创世高度重置与跨链余额核对 {#高度从零开始余额怎样核对}

1 月 3 日、5 月中旬和 11 月 2 日这些时间点来自 [Taostats 的历史说明](https://taostats.io/tokenomics)（部分社区资料将 Nakamoto 创世块日期记为 11 月 21 日）。按该页记载，网络停机约五个半月；Nakamoto 从区块 0 重新计数，通过创世快照带入 Kusanagi 时期已挖出的 546,113 TAO（约占 2,100 万发行上限的 2.60%）。该具体迁移总量为单一来源。

即使新链起始总额与旧链停机总额一致，仍须逐户比对两侧快照才能确认每名持有人的迁入余额无误。由于 Kusanagi、Nakamoto 与 Finney 三条链各自从区块 0 独立编号，今天的 Finney 区块高度不能用来反查 2021 年或 2022 年同编号区块上的历史交易。

## 教训

- 网络跨链重启时须同步公开账户余额快照与折算脚本，否则外部观察者事后无法独立复核（如迁入 Nakamoto 的 `546,113 TAO` 总量至今仅见单一二手记录）。
- 2021 年 Kusanagi 停机采取停链并另启新创世块的方式处置，而 [2024 年 7 月安全模式](2024-07-pypi-theft.md)保持连续出块、仅拦截普通外部交易，二者分属不同层级的应急机制。
- Kusanagi、Nakamoto 与 Finney 三条链各自从区块 0 独立计数，引用历史区块高度时须注明所属链名。

## 来源

- 官方：[2023 年 9 月 20 日代币经济回顾](https://blog.bittensor.com/tao-token-economy-explained-17a3a90cd44e)
- 三方：[Taostats：Tokenomics](https://taostats.io/tokenomics)、[Parachains.info：Polkadot Auctions #33–39](https://parachains.info/auctions/polkadot-33-39)、[Polkadot Ecosystem Weekly Digest（2023-01-15）](https://medium.com/polkadot-news/polkadot-ecosystem-weekly-digest-january-9-15-23-e7d8b2267893)、[Blockworks：Bittensor](https://app.blockworks.com/projects/bittensor/about)、[Khala Research：投资史](https://www.khala.io/bittensor-an-investment-history-from-genesis-to-dtao-tao-flow)

[^parachain]: 三方：[Parachains.info 第 36 次插槽拍卖链上汇总](https://parachains.info/details/bittensor)（Para ID `2097-57`，自筹锁定 `76,148 DOT`）、[Polkadot 官方周报（2023-01-15）](https://medium.com/polkadot-news/polkadot-ecosystem-weekly-digest-january-9-15-23-e7d8b2267893)。注：部分后期二手文章误记为第 37 次拍卖，第 37 次实际得主为 Subsocial（`15,000 DOT`）。
[^finney]: 官方与三方：[2023-01-10 TGIFT Finney 测试网访谈记录](https://podscript.ai/videos/the-bittensor-hub/bittensor-tgift-finney-update-01-10-23)、[Messari Bittensor Profile](https://messari.io/project/bittensor/profile)、[TAO Synergies SEC 10-Q 披露（2026-05-13）](https://www.sec.gov/Archives/edgar/data/1571934/000110465926060353/R7.htm)。
