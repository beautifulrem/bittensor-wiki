# 补贴与真实需求

> **类型**：分析，含作者判断  
> **数据截至**：2026-12-24，12-26 复核 Khala 月表和项目付款规则。<br>
> **相关**：[发行与减半](../mechanisms/issuance.md)、[护城河与退出](moat-and-exit.md)、[头部子网一览](../subnets/overview.md)

协议按[子网份额](../mechanisms/subnet-share.md)分配新发 TAO，矿工按[内部规则](../mechanisms/emission-split.md)获得 alpha。客户为服务另外付费。把协议补贴折成美元后和收入相比，几份报告得出的比值从约 3 倍到近 60 倍。差别既来自取样时间，也来自收入的定义。

## 几组数字

| 来源 | 口径 | 增发 | 收入 | 倍数 |
|---|---|---:|---:|---:|
| Cyber Capital，2026-04-18 | 年化 | 3.28 亿美元 | 1,500 万美元 | 约 22 |
| Khala，2026-12-10 | 11 月增发，收入按年化估计折算 30 天 | 2,180 万美元 | 580 万美元 | 3.76 |
| Own Your Mind，2026-12 | 占增发比例 | | 第三方可核实的至多 1.7%；按子网自报 14.6% | 约 59；约 7 |

以 Khala 一行为例，11 月新发 `3,600 × 30 = 108,000` TAO，按每天收盘价折合约 2,180 万美元。收入则来自 SubConnect 11 月 4 日按团队数据做的年化估计。按 `7,000 万 × 30 / 365` 折合约 575 万美元，报告列 580 万。把报告中的两个约数相除得到 3.76。这一行没有给出客户在 11 月的实付总额。[^src]

<figure class="diagram bars">
  <strong>2026 年 11 月增发与 30 天收入估计 · 万美元</strong>
  <div><span>增发</span><i style="--size: 100%" aria-hidden="true"></i><b>2,180</b></div>
  <div><span>估计收入</span><i style="--size: 26.606%" aria-hidden="true"></i><b>580</b></div>
  <figcaption>Khala 用团队自报的年化数字折算收入。按图中约数，增发估值约为估计收入的 3.76 倍。</figcaption>
</figure>

收入数字几乎都来自团队自报或自有页面。以下几种情况都曾被计入：

- 子网团队用自己的资金回购代币；
- 一个子网买另一个子网的服务，钱最终来自排放；
- 关联账户的购买。SubnetLedger 统计的 SN53 engy Gamma 支付（不含刷卡和 API key 销售）里，一个钱包占 97%，外部只有 373 美元。这个钱包是 engy 团队自己的回购（创始人邮件确认）。[^ledger]

自报数字与链上统计也不能直接相比：SN51 Lium 自报的一段 31 天（11 月中旬见报）租金是 270 万美元；SubnetLedger 只数 11 月 19 日起的 Gamma 支付，记到 27.7 万，其中 6.5 万来自排放以外。[^ledger]

从付款方能核实部分交易。按 SubnetLedger 的[试购记录](https://subnetledger.com/purchases.html)（三方，单一来源），截至 2026-12-22，它用 Gamma 向 23 项服务付过款。12-19 向 SN130 Atlasbox 支付 25 美元后，几秒内就用上了订购的机器。试购能证明这笔服务有交付，无法验证子网整月的收入。

## 一笔客户付款记在哪

**租金和发放。** 按 SN51 Lium 的分成规则，租客付 100 美元，机主分得 95 美元，平台留 5 美元，尚未扣成本。假设机主还得到折合 12 美元的子网发放，机主合计收到 107 美元，外部客户仍只付了 100 美元。即使两笔都以 alpha 结算，资金来源也不同。[^lium]

**充值和使用。** SN4 Targon 允许预充值和转移额度。甲机构从零余额充入 100 美元，用掉 60，转给乙 15。甲剩 25，乙若还没用则剩 15。平台未用余额合计 40，客户充值合计 100，服务用量折合 60。内部转出的 15 没有带来第二笔外部付款。这个例子忽略手续费和退款，未假定平台如何确认会计收入。[^targon]

## 批评者的说法

Justin Bons 在 2026-04-18 的文章中提出三项批评。增发是收入的二十多倍；去中心化推理的真实成本最高可达中心化方案的 3.5 倍，被补贴掩盖；子网主拿 18% 发放之外，还独占全部收入。

最后一条不能推广到所有子网。现在子网主的发放比例可调，甚至可以为零，Lium 也明确把租金分给机主。要分别查客户付了多少、团队留下多少、代币持有人是否有分配权。协议没有统一要求团队把营业收入分给持有人。

## 辩护者的说法

早期用补贴换供给很常见。FalconX 认为，“排放是否过度”带有主观性，同样的问题也可以问风投支持的 AI 实验室。

这个类比有边界。风险投资人通常能分期出资，具体权利由合同约定。持有 TAO 本身不会产生对子网营业收入的索取权。

## 作者的判断

- 看趋势比看倍数有用。收入在涨、补贴在减，方向是好的，但自报数据占大头，不能当成已验证的结论。
- 减半只减少补贴，不会带来客户。对没有客户的子网，它是一次减薪。
- 判断一个子网看三件事：有没有客户重复付款；付款能不能从子网之外核对；去掉排放后服务是否还有人愿意提供。
- 发放给协议自己的买盘也要看到。2026 年下半年约三分之二的新 TAO 用于链上买入 alpha，alpha 价格里有一部分是协议自己撑起来的。

## 回购有没有用

按 Khala 的累计列，Targon 从 3 月 1 日到 11 月 30 日收入约 290 万美元、回购 136 万、矿工发放约 929 万。Vanta 从 2 月 25 日起三项约 59.4 万、44.7 万、313 万，收入只到 11 月 27 日。engy 从 7 月 4 日起约 51.4 万、44.3 万、285 万。各表累计回购除以逐月矿工发放之和，依次约为 14.69%、14.26%、15.53%。[^khala]

### 把分母换成矿工发放

以下只比较 2026 年 11 月，金额为美元。项目名链接到月表，矿工发放按发行时估值。

| 项目 | 披露收入 | 回购 | 矿工发放 | 回购 / 收入 | 回购 / 矿工发放 |
|---|---:|---:|---:|---:|---:|
| [Targon](https://www.khala.io/data/state-of-bittensor-2026-carbon-nova-404gen-reax-targon-vanta-engy/sob-wb15-targon-d5.csv) | 732,067 | 0 | 994,493 | 0% | 0% |
| [Vanta](https://www.khala.io/data/state-of-bittensor-2026-carbon-nova-404gen-reax-targon-vanta-engy/sob-wb15-vanta-d5.csv) | 211,191，至 27 日 | 183,598 | 780,398 | 截止日不同 | 23.5% |
| [engy](https://www.khala.io/data/state-of-bittensor-2026-carbon-nova-404gen-reax-targon-vanta-engy/sob-wb15-engy-d5.csv) | 228,546 | 187,658 | 550,099 | 82.1% | 34.1% |

同一笔 engy 回购，除以收入得到 82.1%，除以矿工发放得到 34.1%。前者不能证明每一笔回购都由客户付款出资，后者也没有统计矿工实际卖出了多少。Khala 的回购栏包含部分 Gamma 购买，直接加到收入上可能重复计算。买入再销毁，也只发生一次买入支出。[^events]

[^src]: [Cyber Capital](https://www.cyber.capital/research/zh/bittensor-subsidies-versus-demand)；[FalconX](https://www.falconx.io/newsroom/state-of-bittensor-subnet-adoption-trends-network-mechanics-and-covenants-departure)（作者持有子网数据公司，已披露）；[Khala Research](https://www.khala.io/state-of-bittensor-2026-carbon-nova-404gen-reax-targon-vanta-engy)；[Own Your Mind](https://ownyourmind.ai/projects/bittensor)。倍数由作者按来源数字换算。
[^ledger]: 三方：[SubnetLedger](https://subnetledger.com)，2026-12 读取。
[^khala]: 三方：[Khala 2026-12-10 报告](https://www.khala.io/state-of-bittensor-2026-carbon-nova-404gen-reax-targon-vanta-engy)及上表三份 CSV。概览列出的 11 月矿工发放比月表分别高 63、34、1,626 美元。逐月求和又比累计列多出 Targon 收入 2 美元、回购 1 美元和 engy 收入 1 美元。原因未核实，计算时按列名区分。
[^lium]: 项目方：[租金分成](https://docs.lium.io/providers/rewards/rental-fees)、[两项结算](https://docs.lium.io/providers/rewards/payouts)。金额为假设。
[^targon]: 项目方：[Targon 充值和额度转移](https://docs.targon.com/guides/how-to-pay)。
[^events]: 项目方：[Targon 的买入与销毁统计](https://stats.targon.com/docs)。月表由 Khala 汇总，本文复算比值，未审计项目流水。
