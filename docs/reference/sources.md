# 来源与证据等级

> **核对**：2026-12-24  
> **相关**：[未核实清单](unverified.md)、[写作规范](style-guide.md)

## 标签

脚注里的来源带以下标签之一：

| 标签 | 含义 | 可信用途 |
|---|---|---|
| 链上 | 从公开 RPC 直接读取，注明区块 | 参数、余额、份额 |
| 源码 | 对应版本标签的代码 | 规则怎么执行 |
| 官方 | 文档、发布页、公告 | 意图、流程、时间；数值要再核对 |
| 三方 | 媒体、研究机构、社群 | 事件、统计、观点 |
| 推断 | 作者根据以上得出 | 需要读者自行判断 |
| 未核实 | 只有单一来源或互相矛盾 | 线索 |

<figure class="diagram objects sequence">
  <strong>从发布说明追到实际生效的规则</strong>
  <div>
    <span><i data-art="files" aria-hidden="true"></i><b>官方发布页</b>找版本和日期</span>
    <span><i data-art="lens" aria-hidden="true"></i><b>对应源码</b>看计算规则</span>
    <span><i data-art="layers" aria-hidden="true"></i><b>主网区块</b>核对启用状态</span>
  </div>
  <figcaption>发布日和生效日可能不同。要判断某一时点的状态，需要匹配当时部署的版本与区块。</figcaption>
</figure>

## 官方来源

- 源码：[RaoFoundation/subtensor](https://github.com/RaoFoundation/subtensor)。链、SDK、`btcli`、文档在同一个仓库。旧地址 `opentensor/subtensor` 会跳转。
- 文档：[bittensor.com/docs](https://www.bittensor.com/docs)
- 发布页：[bittensor.com/releases](https://www.bittensor.com/releases)，[GitHub Releases](https://github.com/RaoFoundation/subtensor/releases)
- 安全公告：[security/advisories](https://github.com/RaoFoundation/subtensor/security/advisories)
- 旧博客：[blog.bittensor.com](https://blog.bittensor.com)，2023 至 2024 年的公告
- 旧文档站 `docs.bittensor.com` 仍能搜到，描述的是 Senate 时期，不要使用

## 三方来源

| 来源 | 适合查 | 注意 |
|---|---|---|
| [taostats](https://taostats.io) | 浏览器、历史数据、概念说明 | 旧文章可能描述已被取代的规则 |
| [Khala Research](https://www.khala.io) | 年度综述、收入统计 | 收入多为团队自报 |
| [FalconX](https://www.falconx.io/newsroom/state-of-bittensor-subnet-adoption-trends-network-mechanics-and-covenants-departure) | 2026 年 5 月的数据快照 | 合著方经营子网数据产品 |
| [Own Your Mind](https://ownyourmind.ai/projects/bittensor) | 治理和密钥变更、逐条核查 | 结论偏审慎 |
| [Grey Area Labs](https://greyarealabs.co) | 减半与质押集中度 | |
| [Cyber Capital](https://www.cyber.capital/research/zh/bittensor-subsidies-versus-demand) | 主要批评意见 | 立场鲜明 |
| [tao.media](https://www.tao.media) | 升级解读 | 写于功能上线前的解读可能与最终实现不同 |
| [1t1b.ai](https://www.1t1b.ai) | Discord 每日摘要 | 社群消息的二次整理，引用前核实 |
| [Bittensor Weekly](https://newsletter.bittensor.quest) | 子网事件 | |
| [SubnetLedger](https://subnetledger.com) | 独立的购买记录 | 覆盖有限 |

## 核对方法

机制页以 v602 标签（提交 `2b776f21d01e`，2026-12-22）的源码为准。参数用官方 SDK 11.3.17 从公开节点读取。份额公式用 v602 逻辑重算后与链上实发对照。历史规则到对应的版本标签里读源码，没有用提交记录推断上线时间。

没有做的事：没有运行 subtensor 的测试；没有逐行读完兑换池、借贷和篮子的实现；没有独立审计任何子网的收入。
