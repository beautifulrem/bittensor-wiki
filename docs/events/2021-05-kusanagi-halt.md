# 2021-05 Kusanagi 停摆

> **证据**：官方博客与 Taostats 历史页，经第三方转引；没有找到公开的技术复盘  
> **相关**：[出块与终局](../mechanisms/chain-consensus.md)

第一条网络 Kusanagi 于 2021 年 1 月 3 日启动，5 月中旬停机，原因是官方所说的“早期共识问题”。11 月 2 日以 Nakamoto 之名从区块 0 重启，此前挖出的 546,113 TAO 全部带入新链。

## 经过

| 日期 | 事件 |
|---|---|
| 2021-01-03 | Kusanagi 启动，没有预挖和代币销售 |
| 2021-05 中旬 | 基金会主动停链 |
| 2021-11-02 | Nakamoto 启动 |
| 2023-03-20 | 再次分叉到 Finney，理由是内核性能问题 |

## 影响

网络停了约五个半月。余额没有损失。区块高度从零重计过两次，现在的 Finney 链上只能查到 2023-03-20 之后的交易，更早的历史只能靠官方说法。

<figure class="diagram tracks">
  <strong>2021 年 11 月重启时，什么从零开始</strong>
  <div><i data-art="layers" aria-hidden="true"></i><b>区块高度</b><span>重新计数</span><span>从 0 开始</span></div>
  <div><i data-art="tau" aria-hidden="true"></i><b>账户余额</b><span>沿用快照</span><span>带入旧余额</span></div>
  <figcaption>据历史资料，带入约 546,113 TAO。现有 Finney 链无法独立验证这一数字。</figcaption>
</figure>

## 教训

- 早期网络重启时，把余额快照和计算方法一起公开，后人才能核对。546,113 这个数现在无法独立验证。
- 链能由基金会停下、改掉、再启动，这一点从第一年就是如此。2024 年 7 月的安全模式用的是同一种权力。
- 选区块高度做时间参考要注明是哪条链。

## 来源

- [Taostats：Tokenomics](https://taostats.io/tokenomics)
- [Blockworks：Bittensor](https://app.blockworks.com/projects/bittensor/about)
- [Khala Research：投资史](https://www.khala.io/bittensor-an-investment-history-from-genesis-to-dtao-tao-flow)
