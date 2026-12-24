# 2025-12 首次减半

> **证据**：链上区块、第三方逐块核对  
> **相关**：[发行与减半](../mechanisms/issuance.md)、[补贴与真实需求](../analysis/subsidy-vs-demand.md)

2025 年 12 月 15 日 13:31:24 UTC，发行量越过 1,050 万，区块 7,103,975 是最后一个发 1 TAO 的块，下一块起每块 0.5。每天新增从 7,200 降到 3,600。

## 影响

- 每个子网分到的 TAO 同时减半。发给矿工、验证者、子网主的 alpha 不变；注入池子的 alpha 上限在当时随 TAO 块发行一起减半（v3.3.1）。
- 子网池里 TAO 注入变少，而 alpha 照旧往外发，价格承压。
- 媒体当时普遍预期价格上涨。当天价格下跌（ForkLog 记约 8%），CriptoNoticias 在 12-17 称影响为负、7 天跌 17.4%。[^price]

减半前三天发了 v3.3.1 热修，处理减半相关逻辑。

## 教训

- 减半由发行量触发，回收的 TAO 会推迟日期。2025 年流传的多个倒计时相差数天到数周，就是因为各家对回收的处理不同。
- 供给减少是确定的，需求不会因此增加。靠排放过日子的子网，收入直接砍半。
- `BlockEmission` 存储在减半后没有更新，至今显示 1 TAO。依赖它的脚本会把年化收益算高一倍。换算收益要用发行公式或实际铸造量。
- 下一次大约在 2029 年底到 2030 年初。

[^price]: 三方：[CriptoNoticias](https://www.criptonoticias.com/mercados/bittensor-tao-primer-halving)、[ForkLog](https://forklog.com/en/bittensor-token-drops-8-following-first-halving)；逐块核对见 [Grey Area Labs](https://greyarealabs.co/2026/03/23/bittensor-halving-tokenomics)。
