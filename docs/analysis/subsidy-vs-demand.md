# 补贴与真实需求

> **类型**：分析，含作者判断  
> **数据截至**：2026-12-24  
> **相关**：[发行与减半](../mechanisms/issuance.md)、[护城河与退出](moat-and-exit.md)、[头部子网一览](../subnets/overview.md)

全网靠增发 TAO 付钱给矿工。外部客户付的钱比增发少得多，具体少几倍，各家统计从 3 倍到 60 倍都有。差别主要来自什么算收入。

## 几组数字

| 来源 | 口径 | 增发 | 收入 | 倍数 |
|---|---|---:|---:|---:|
| Cyber Capital，2026-04-18 | 年化 | 3.28 亿美元 | 1,500 万美元 | 约 22 |
| Khala，2026-12-10 | 11 月单月 | 2,180 万美元 | 580 万美元 | 3.76 |
| Own Your Mind，2026-12 | 占增发比例 | | 第三方可核实的至多 1.7%；按子网自报 14.6% | 约 59；约 7 |

三行不能直接比较，时间、TAO 价格、统计对象都不同。[^src]

<figure class="diagram bars">
  <strong>2026 年 11 月的增发与收入 · 万美元</strong>
  <div><span>增发</span><i style="--size: 100%" aria-hidden="true"></i><b>2,180</b></div>
  <div><span>收入</span><i style="--size: 26.606%" aria-hidden="true"></i><b>580</b></div>
  <figcaption>只取 Khala 同月口径。每统计到 1 美元收入，对应约 3.76 美元增发。</figcaption>
</figure>

收入数字几乎都来自团队自报或自有页面。以下几种情况都曾被计入：

- 子网团队用自己的资金回购代币；
- 一个子网买另一个子网的服务，钱最终来自排放；
- 关联账户的购买。SubnetLedger 统计的 SN53 engy Gamma 支付（不含刷卡和 API key 销售）里，一个钱包占 97%，外部只有 373 美元。这个钱包是 engy 团队自己的回购（创始人邮件确认）。[^ledger]

自报数字与链上统计也不能直接相比：SN51 Lium 自报的一段 31 天（11 月中旬见报）租金是 270 万美元；SubnetLedger 只数 11 月 19 日起的 Gamma 支付，记到 27.7 万，其中 6.5 万来自排放以外。[^ledger]

从付款方能核实部分交易。按 SubnetLedger 的[试购记录](https://subnetledger.com/purchases.html)（三方，单一来源），截至 2026-12-22，它用 Gamma 向 23 项服务付过款。12-19 向 SN130 Atlasbox 支付 25 美元后，几秒内就用上了订购的机器。试购能证明这笔服务有交付，无法验证子网整月的收入。

## 批评者的说法

Justin Bons 的文章把问题归为三条：增发是收入的二十多倍；去中心化推理的真实成本最高可达中心化方案的 3.5 倍，被补贴掩盖；子网主拿 18% 发放之外，还独占全部收入。

三条里，第三条最难反驳。协议没有任何规则要求子网把收入分给代币持有人，回购全凭自愿。

## 辩护者的说法

早期用补贴换供给很常见。FalconX 认为，“排放是否过度”带有主观性，同样的问题也可以问风投支持的 AI 实验室。

这个类比只成立一半。风投拿到股权，能分期付款，能停投，公司被收购时有份。TAO 持有人以稀释出钱，对子网收入没有索取权，也不能对某个子网停投，只能卖出。

## 作者的判断

- 看趋势比看倍数有用。收入在涨、补贴在减，方向是好的，但自报数据占大头，不能当成已验证的结论。
- 减半只减少补贴，不会带来客户。对没有客户的子网，它是一次减薪。
- 判断一个子网看三件事：有没有客户重复付款；付款能不能从子网之外核对；去掉排放后服务是否还有人愿意提供。
- 发放给协议自己的买盘也要看到。2026 年下半年约三分之二的新 TAO 用于链上买入 alpha，alpha 价格里有一部分是协议自己撑起来的。

## 回购有没有用

Targon 在 2026 年 3 月到 11 月收入 290 万美元，回购 136 万，矿工发放 929 万。Vanta 自 2 月 25 日起三项是 59.4 万、44.7 万、313 万。engy 自 7 月 4 日起是 51.4 万、44.3 万、约 285 万。[^khala]

回购提供了买盘，但按 Khala 的数字，这三家的回购都小于同期矿工发放额。

[^src]: [Cyber Capital](https://www.cyber.capital/research/zh/bittensor-subsidies-versus-demand)；[FalconX](https://www.falconx.io/newsroom/state-of-bittensor-subnet-adoption-trends-network-mechanics-and-covenants-departure)（作者持有子网数据公司，已披露）；[Khala Research](https://www.khala.io/state-of-bittensor-2026-carbon-nova-404gen-reax-targon-vanta-engy)；[Own Your Mind](https://ownyourmind.ai/projects/bittensor)。倍数由作者按来源数字换算。
[^ledger]: 三方：[SubnetLedger](https://subnetledger.com)，2026-12 读取。
[^khala]: 三方：Khala Research，同上。
