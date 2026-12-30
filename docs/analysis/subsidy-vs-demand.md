# 补贴与真实需求

> **状态**：分析，含作者判断<br>
> **核对**：2026-12-29，复核 Khala 月表、链上发行与项目付款规则<br>
> **相关**：[发行与减半](../mechanisms/issuance.md)、[护城河与退出](moat-and-exit.md)、[头部子网一览](../subnets/overview.md)

协议按[子网份额](../mechanisms/subnet-share.md)分配新发 TAO，矿工按[子网内部拆分](../mechanisms/emission-split.md)获得 alpha，外部客户则为算力或推理服务另行付费。将协议增发折算为美元并与业务收入对照，不同研究报告给出的比值介于约 3.8 倍至近 60 倍之间，悬殊差距主要源于取样时间窗口与收入核验口径。

## 多份研究报告的比值对照

| 来源 | 口径 | 增发 | 收入 | 倍数 |
|---|---|---:|---:|---:|
| Cyber Capital，2026-04-18 | 年化 | 3.28 亿美元 | 1,500 万美元 | 约 22 |
| Khala，2026-12-10 | 11 月增发，收入按年化估计折算 30 天 | 2,180 万美元 | 580 万美元 | 3.76 |
| Own Your Mind，2026-12 | 占增发比例 | | 第三方可核实的至多 1.7%；按子网自报 14.6% | 约 59；约 7 |

以 Khala 一行为例，2026 年 11 月（首次减半后按每块 `0.5 TAO`、每日约 `3,600 TAO` 计）30 天共新发 `7,200 × 0.5 × 30 = 108,000` TAO，按每日收盘价折合约 2,180 万美元。收入项引自 SubConnect 在 11 月 4 日按各团队自报数字汇总的 7,000 万美元年化估计，按 `7,000 万 × 30 / 365` 折合约 575 万美元（报告取整列 580 万美元），两数相除得 `3.76`。该表并未统计外部客户在 11 月当月的实付流水。[^src]

<figure class="diagram">
  <strong>三份报告四种口径下的增发与收入倍数</strong>
  <div class="bars plain" style="--tall: 34px; --room: 76px">
    <div style="--end: 1.69"><span>收入</span><i class="said" style="--size: 1.69"></i><b>1</b></div>
    <div style="--end: 6.37"><span>Khala</span><i class="paid" style="--size: 6.37"></i><b>3.76</b></div>
    <div style="--end: 11.86"><span>Own Your Mind<br>子网自报</span><i class="paid" style="--size: 11.86"></i><b>约 7</b></div>
    <div style="--end: 37.29"><span>Cyber Capital</span><i class="paid" style="--size: 37.29"></i><b>约 22</b></div>
    <div style="--end: 100"><span>Own Your Mind<br>可核实</span><i class="paid" style="--size: 100"></i><b>约 59</b></div>
  </div>
  <figcaption>黑色短条代表 1 单位业务收入，蓝色长条代表各口径下的同期协议增发倍数；只计第三方可独立核实的收入时，增发与收入比值最高。</figcaption>
</figure>

市面上流传的子网收入大多来自团队海报或自建面板，常混入三类内部资金往来：

- 子网团队动用自有国库回购代币；
- 甲子网用自身分到的排放去采购乙子网的服务；
- 关联钱包自买自卖。SubnetLedger 统计的 SN53 engy 链上 Gamma 支付（不含银行卡与直售 API key）中，单一钱包占 `97%`，其余外部地址合计仅 373 美元；engy 创始人随后通过邮件确认该大额钱包属于团队自己的回购地址。[^ledger]

项目方自报开票额与链上积分划拨也不能直接相减。[SN51 Lium](../subnets/lium.md) 在 11 月中旬自报过一段 31 天租金 270 万美元（12 月 29 日公开统计接口显示近 30 天开票总额 344.5 万美元）；SubnetLedger 只统计 11 月 19 日起的链上 Gamma 消费，记到 27.7 万美元，其中 6.5 万美元来自排放以外的充值。其他子网在拆分向量中划给 SN51 的 Gamma 也默认停在对方子网主押金账户，默认每日消费限额为 `0`，未实际执行 `gamma spend` 前资金并未进入 Lium。[^ledger]

少数项目在公开账本上完整披露收支差额。SN8 Vanta 截至 2026 年 12 月 29 日的透明接口与逐笔奖金账本显示：2 月下旬以来挑战赛报名费净销售额为 `90.4` 万美元，同期向过关交易员发放奖金 `164.9` 万美元（734 笔中有 558 笔附 Base 链 USDC 交易哈希），倒挂的 `74.5` 万美元差额全部由子网排放通过债务账本补足。[^vanta]

从买方视角只能抽样验货。据 SubnetLedger 的[试购记录](https://subnetledger.com/purchases.html)（三方，单一来源），截至 2026 年 12 月 22 日该站用 Gamma 实测购买过 23 项子网服务，例如 12 月 19 日向 SN130 Atlasbox 支付 25 美元后数秒内即拿到可用机器。小额试购能证实服务正常交付，但无法核验整月总营收。

## 核实商业收入的四级证据

评估某个子网对外披露的商业收入时，可按证据独立性由弱到强逐级核查：

| 证据层级 | 常见呈现形式 | 可证实范围 | 未排除盲区 |
|---|---|---|---|
| 1. 团队自报数字 | 官方账号海报、自建面板上的年化经常性收入（ARR）或 30 天 GMV | 团队声称存在付费业务 | 单周峰值按年化放大、赠金抵扣折算、关联地址内部转账 |
| 2. 链上回购或销毁总额 | 公开回购地址买入并销毁 alpha，或展示总 `GammaSpent` | 真有 TAO 进入兑换池并减少了流通 alpha | 资金来自外部客户实付，还是来自团队国库与排放回流（如 SN53 单一团队地址占 `97%`） |
| 3. 穿透付款地址的持续消费 | 独立机构下单验货，且链上可见多个非关联地址按周重复付费 | 服务可正常交付，且存在分散的重复买方 | 链下刷卡渠道全貌、场外返点或补贴协议 |
| 4. 独立第三方结算平台账单 | 买卖双方以外的聚合平台公开调用量与单价（如 Own Your Mind 核对 OpenRouter 上的 [SN64 Chutes](../subnets/chutes.md) token 调用记录） | 存在经独立网关撮合、按市场价真实结算的外部需求 | 子网在该聚合平台以外的自营直销流水仍需另查 |

<figure class="illustration">
  <strong>协议链上增发补贴与外部商业现金流的记账边界</strong>
  <span class="plate"><img src="/images/subsidy-vs-demand-loop.webp" alt="左右分界对照：左侧为按 TAO 与 alpha 计价的链上协议增发补贴（逐块铸造经慢线与第 48 名门槛切分，矿工与验证者变现覆盖电费，随币价或排名下滑而缩水）；右侧为按法币、稳定币或 Gamma 计价的外部客户商业现金流（客户采购推理或算力，按约定向机主分账或经 OpenRouter 等独立网关结算），中间经团队自愿二级市场回购销毁与客户购入核销 Gamma 两条可选渠道回流链上，协议层无强制分红绑定。" width="1536" height="864" loading="lazy" decoding="async" /></span>
  <figcaption>协议排放补贴与外部客户付款分属两套账目；核验真实商业需求须穿透单一团队回购地址，区分自持国库回流与分散外部买方的持续结算。</figcaption>
</figure>

## 补贴退潮与币价下行时的存续边界

计价单位在两端并不对称：客户账单与机房电费按美元结算，协议补贴则按 TAO 与 alpha 铸造。

补贴缩水不会只发生在四年一次的减半日。价格门槛采用连续的三次方曲线，刚跨过第 48 名时系数只平滑过渡；即便全网每块 `0.5 TAO` 发行速率不变，只要 TAO 对美元市价跌去一半，或者子网折扣后的慢线滑落到第 48 名下方的陡坡区，几周内折算成美元的协议补贴就会缩减过半。

纯靠排放维持算力的子网，一旦矿工变现所得低于机房电费，诚实算力便率先撤离，场内只剩近乎零硬件成本的刷分脚本瓜分剩余 alpha。已有正毛利外部订单的子网则有不同走向：补贴退潮迫使边缘闲置机器退出后，留存机器的真实订单利用率反而上升；只要客户支付的美元单价高于机器边际电费与折旧（如 Lium 将 `95%` 实收租金结给机主），即便链上补贴降到零，核心供给仍有商业现金流支撑。衡量抗跌能力时，需按收入分账比例拆开核对，分别看矿工与评测节点分到的经核实外部收入，能否覆盖各自的月度最低硬成本，也可在 [新子网成本与收支测算](new-subnet-economics.md#第-486080-名与减半情景下的外部订单补缺) 中代入参数测算。

## 客户实付款与协议补贴的分账口径

[SN51 Lium](../subnets/lium.md) 的分成规则里，租客支付 100 美元，机主分得 95 美元，平台留存 5 美元（未扣运营成本）。若机主同期还拿到折合 12 美元的子网排放，机主账面合计入账 107 美元，但外部客户注入网络的资金仍只有 100 美元。即便租金与排放都折成 alpha 发放，两笔钱的源头也必须分开记账。[^lium]

[SN4 Targon](../subnets/targon.md) 支持预充值与站内额度划转。设甲机构从零余额充入 100 美元，实际消耗 60 美元后向乙机构划转 15 美元；此时甲剩 25 美元、乙剩 15 美元，平台待履约余额合计 40 美元，累计充值 100 美元，已消耗服务折合 60 美元。内部划转的 15 美元并未带来第二笔外部收入（此处忽略手续费与退款，不预设平台的会计确认时点）。[^targon]

## Cyber Capital 的三项补贴质疑

Cyber Capital 的 Justin Bons 在 2026 年 4 月 18 日撰文提出三项批评：全网增发是实际收入的二十余倍；去中心化推理的真实成本最高可达中心化方案的 `3.5` 倍，补贴掩盖了差价；子网主在拿走 `18%` 排放之外还独占全部营业收入。[^bons]

第三条已不能概括现行规则。2026 年 10 月 `v481` 起子网主分成可在上限内下调甚至设为零，Lium 等算力市场也将绝大部分租金分给机主。[^etao] 分析单个子网时需分别核对客户实付额、团队留存比例以及 alpha 持有人是否享有收益权；协议层并未强制团队向代币持有人分红。

## FalconX 的冷启动类比与产权边界

早期用增发换取供给冷启动在基础设施网络中并不罕见。FalconX 在研究报告中认为，“排放是否过度”带有主观判断；中心化 AI 实验室靠风险投资补贴推理单价，同样面对这一追问。[^falconx]

这一类比存在产权边界：风险投资机构按轮次分期出资，股权与清算优先权受法律合同保护；买入并持有 TAO 或子网 alpha，本身并不附带对子网链下营业收入的法定索取权。

## 链上回购规模与矿工发放额对比

按 Khala 汇总表的累计列，Targon 自 2026 年 3 月 1 日至 11 月 30 日披露收入约 290 万美元、回购 136 万美元、同期矿工发放约 929 万美元；Vanta 自 2 月 25 日至 11 月底三项依次约 59.4 万、44.7 万、313 万美元（收入统计截至 11 月 27 日）；engy 自 7 月 4 日起依次约 51.4 万、44.3 万、285 万美元。三家累计回购除以逐月矿工发放之和，比例高度接近，依次约为 `14.69%`、`14.26%`、`15.53%`。[^khala]

### 以当月矿工发放额为分母对照

单看 2026 年 11 月单月数据（单位：美元，项目名链接至原始 CSV，矿工发放按出块当时市价折算）：

| 项目 | 披露收入 | 回购 | 矿工发放 | 回购 / 收入 | 回购 / 矿工发放 |
|---|---:|---:|---:|---:|---:|
| [Targon](https://www.khala.io/data/state-of-bittensor-2026-carbon-nova-404gen-reax-targon-vanta-engy/sob-wb15-targon-d5.csv) | 732,067 | 0 | 994,493 | 0% | 0% |
| [Vanta](https://www.khala.io/data/state-of-bittensor-2026-carbon-nova-404gen-reax-targon-vanta-engy/sob-wb15-vanta-d5.csv) | 211,191（至 27 日） | 183,598 | 780,398 | 截止日不同 | 23.5% |
| [engy](https://www.khala.io/data/state-of-bittensor-2026-carbon-nova-404gen-reax-targon-vanta-engy/sob-wb15-engy-d5.csv) | 228,546 | 187,658 | 550,099 | 82.1% | 34.1% |

同一笔 engy 回购，除以披露收入得 `82.1%`，除以当月矿工发放则只有 `34.1%`。`82.1%` 不能证明回购资金全部来自外部客户回款，`34.1%` 也未记录矿工实际向池内抛售的比例。Khala 的回购栏已包含部分 Gamma 兑换销毁，若再与链下收入简单相加会造成重复计算；买入后再执行销毁，在兑换池里也只发生过一次买盘支出。[^events]

<details>
<summary>算例：链下营业收款与链上回购销毁的双重计入排查</summary>

设某推理子网单月收到外部企业客户信用卡付款 `10 万美元`，团队随后拿其中 `6 万美元` 购入 TAO，在链上铸造 Gamma 并销毁对应数量的本网 alpha。此时外部客户注入该子网的新增营业资金仅为 `10 万美元`，后续的 `6 万美元` Gamma 铸造属于对已收营业款的内部划转与回购，并未产生第二笔外部订单；若将两项相加计为 `16 万美元` 总收入即构成双重计入，规范口径应记外部营业收入 `10 万美元`，另注明其中 `6 万美元` 已用于链上回购销毁。

</details>

## 作者的判断

- 看趋势比看静态倍数更有效。外部实付收入上升、增发占比下降代表业务向正循环靠拢，但公开汇总中团队自报口径仍占多数，不能直接当作经审计结论。
- 减半只削减协议补贴，不会自动转化为外部客户订单；没有外部付费收入的子网在减半后只会单向缩减算力补贴。
- 评估子网商业可持续性可核验三项指标：是否有外部客户持续复购；付款流水能否在子网控制面之外独立核对；抽掉排放补贴后是否仍有矿工愿意接单。
- 协议自身的买盘同样托住了池价。2026 年下半年主网每块向非根子网分配的新发 TAO 中，池内直接注资（`SubnetTaoInEmission`）受价格增速封顶，其余约三分之二作为超额排放（`SubnetExcessTao`）由协议直接在兑换池买入 alpha 发给参与者；alpha 账面市值里有相当比例由协议自动买盘支撑。[^excess]

[^src]: 三方：[Khala Research（2026-12-10）](https://www.khala.io/state-of-bittensor-2026-carbon-nova-404gen-reax-targon-vanta-engy)、[Own Your Mind](https://ownyourmind.ai/projects/bittensor)。倍数按各报告披露原值复算。
[^ledger]: 三方：[SubnetLedger](https://subnetledger.com)（2026-12 读取）。官方：[Lium 公开统计接口 `api/public/v1/stats`](https://lium.io/api/public/v1/stats)（2026-12-29）、[Lium Gamma 支付说明](https://docs.lium.io/developers/gamma-payments)。
[^vanta]: 官方实时账本：[Vanta 透明接口 `api/transparency`](https://www.vantatrading.io/api/transparency) 与 [逐笔奖金账本 `verify.json`](https://www.vantatrading.io/verify.json)（截至 2026-12-29 06:00 UTC）。
[^lium]: 项目方：[Lium 租金分成](https://docs.lium.io/providers/rewards/rental-fees)、[两项结算规则](https://docs.lium.io/providers/rewards/payouts)。算例金额为教学假设。
[^targon]: 项目方：[Targon 充值与额度划转](https://docs.targon.com/guides/how-to-pay)。
[^bons]: 三方：[Justin Bons / Cyber Capital *Bittensor: Subsidies Versus Demand*（2026-04-18）](https://www.cyber.capital/research/zh/bittensor-subsidies-versus-demand)。
[^etao]: 官方：[Etao 发布页（v481，2026-10-19）](https://www.bittensor.com/releases/etao)。源码：[`v602` `emission_weights.rs`](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/emission_weights.rs)，详见[子网内部拆分](../mechanisms/emission-split.md)。
[^falconx]: 三方：[FalconX *State of Bittensor: Subnet Adoption Trends, Network Mechanics, and Covenant's Departure*](https://www.falconx.io/newsroom/state-of-bittensor-subnet-adoption-trends-network-mechanics-and-covenants-departure)（作者披露持有子网数据公司权益）。
[^excess]: 源码与链上：[v602 `run_coinbase.rs` 池内注资与超额买入拆分](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/run_coinbase.rs)，对照主网区块 9,786,638 与 9,805,628 全网 `SubnetTaoInEmission` 及 `SubnetExcessTao` 汇总（如 SN51 单块折算两项分别为 `98.54` 与 `359.88 TAO/天`，全网合计超额买入占新发非根 TAO 约三分之二）。
[^khala]: 三方：[Khala 2026-12-10 报告](https://www.khala.io/state-of-bittensor-2026-carbon-nova-404gen-reax-targon-vanta-engy)及所引三份分月 CSV。概览页列出的 11 月矿工发放比分月 CSV 分别高 63、34、1,626 美元；分月求和又比累计列多出 Targon 收入 2 美元、回购 1 美元及 engy 收入 1 美元，本文按 CSV 列名原值复算。
[^events]: 项目方：[Targon 回购与销毁接口 `api/buybacks`](https://stats.targon.com/api/buybacks) 及 [统计文档](https://stats.targon.com/docs)。月表由 Khala 汇总，未对项目银行流水做独立财务审计。
