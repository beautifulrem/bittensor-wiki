# 2026-04 Covenant AI 退出

> **证据**：双方公开声明、多家媒体；双方说法有直接冲突  
> **相关**：[信念锁与易主](../mechanisms/conviction.md)、[谁控制这条链](../analysis/decentralisation.md)、[护城河与退出](../analysis/moat-and-exit.md)

2026 年 4 月 9 日，运营 SN3 Templar、Grail、Basilica 三个子网的 Covenant AI 宣布离开，创始人 Sam Dare 称 Bittensor 的治理是“decentralization theatre”。TAO 当天跌 15% 到 24%，相关子网代币最多跌约四成。

一个月前，Covenant 刚宣布用 SN3 上至少 70 个节点训练出 72B 参数的 Covenant-72B，是当时网络最常被引用的技术成果。

## 双方说法

| | Covenant AI | Jacob Steeves |
|---|---|---|
| 排放 | 被暂停过 | “I do not have the ability to suspend emissions” |
| 社群 | 管理权限被限制 | 承认暂时移除过删帖权限，后已恢复 |
| 代币 | 对方大额卖出施压 | 否认施压 |
| 治理 | 三人多签受一人实际控制 | 6 月承认 Bittensor 还不是去中心化协议 |

当时还没有专门的发放开关（05-28 的 v411 才加入），管理密钥可以关闭子网的网络注册开关，让它退出 TAO 分配。链上记录是 SN3、SN39、SN81 的 TAO 排放在 04-10 前先后降到 0（SN39 在 04-08 已是 0），净资金流为负，这在 TaoFlow 规则下本来就会归零。多家媒体引用 taostats 数据称 Covenant 卖出了持有的 alpha。是谁在何时出于什么目的操作，外部没有共识。

## 跌幅为什么不一致

The Block 写 15%，Cointelegraph 写 18%，FalconX 写数小时内 24%。取的时间窗口不同。引用时要带来源。

## 后续

| 日期 | 事件 |
|---|---|
| 04-10 | Steeves 发文否认 |
| 04-13 | Const 用 Teutonic 机制重启 SN3；08-14 经 [信念锁](../mechanisms/conviction.md) 规则易主并改名 |
| 05-28 | 信念锁随运行时 411 上线，让持有人能看到并约束子网主的承诺 |
| 06-22 | Steeves 公布 18 个月去中心化路线图 |

## 教训

- **持有人**：子网的价值大半在团队身上。团队走，代码、客户、模型权重都可能带走，代币留在原地。买之前看子网主锁了多少、锁多久。
- **子网主**：把业务放在别人能单方面改规则的平台上，要准备退路。模型、代码、客户合同放在自己手里。
- **平台方**：应急权限要写明范围和触发条件。没有事先约定，每次使用都会变成信任危机。
- **矿工**：主导团队离开时奖励会突然中断，不要把全部机器押在一个子网。
- 后来接手的团队能让 SN3 继续运行，说明 netuid 和池子可以换人经营，这是子网设计里少见的韧性。

## 来源

- [Covenant AI 声明](https://x.com/covenant_ai/status/2042380152831951300)
- The Block：[退出报道](https://www.theblock.co/news/ecosystems/2026-04-09-covenant-ai-exits-bittensor-tao-396959)、[Steeves 否认](https://www.theblock.co/news/ecosystems/2026-04-10-bittensor-co-founder-denies-suspending-subnet-emissions-after-covenant-ai-exit-397028)
- [Cointelegraph](https://cointelegraph.com/news/covenant-ai-leaves-bittensor-decentralization-tao-drops-18)、[FalconX](https://www.falconx.io/newsroom/state-of-bittensor-subnet-adoption-trends-network-mechanics-and-covenants-departure)、[CryptoBriefing](https://cryptobriefing.com/bittensor-decentralization-roadmap-18-months)
- [arXiv 2603.08163](https://arxiv.org/abs/2603.08163)
