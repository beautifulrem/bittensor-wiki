<script setup>
import CaseSwitch from "../.vitepress/theme/CaseSwitch.vue"
import Facts from "../.vitepress/theme/Facts.vue"
import Sequence from "../.vitepress/theme/Sequence.vue"
</script>

# 2026-04 Covenant AI 退出

> **证据**：双方公开声明、多家媒体；双方说法有直接冲突  
> **相关**：[信念锁与易主](../mechanisms/conviction.md)、[链级权限与质押集中度](../analysis/decentralisation.md)、[护城河与退出](../analysis/moat-and-exit.md)

2026 年 4 月 9 日，同时运营 SN3 Templar、SN81 Grail 与 SN39 Basilica 三个子网的 Covenant AI 宣布退出 Bittensor，创始人 Sam Dare 将协议治理批评为“去中心化剧场（decentralization theatre）”；当日 TAO 二级市场跌幅在 15% 至 24% 之间（因统计窗口而异），三个关联子网代币最高回撤约四成。

<Facts :of='[["宣布退出", "04-09", "运营三个子网"], ["TAO 当天", "跌 15% 到 24%", "各家窗口不同"], ["SN3 重启", "4 天后", "换成 Teutonic 机制"], ["链上易主", "127 天后", "08-14"]]' />

退出前一个月，团队刚发表 [Covenant-72B 训练报告](https://arxiv.org/html/2603.08163v2#S4.F5)：全程采纳过至少 70 个不同节点的更新，平均每步有 24.4 个活跃节点、实际合入 16.9 个，训练分工与计算细节见 [Templar](../subnets/templar.md)。

## 双方说法

| | Covenant AI | Jacob Steeves |
|---|---|---|
| 排放 | 被暂停过 | “I do not have the ability to suspend emissions” |
| 社群 | 管理权限被限制 | 承认暂时移除过删帖权限，后已恢复 |
| 代币 | 对方大额卖出施压 | [承认卖出三个子网的部分 alpha](https://x.com/const_reborn/status/2042508660723581079)，否认施压 |
| 治理 | 三人多签受一人实际控制 | 6 月承认 Bittensor 还不是去中心化协议 |

## 三次排放归零

三次归零都符合当时的 [TaoFlow 规则](../history/taoflow.md)。按 v393 源码，用前一区块的流量均值和净流量重算，结果逐位吻合。三个子网的流量均值都在排放归零的同一块从正数降到零以下。[^flow]

| 子网 | 时间（2026 年，UTC） | 归零区块 | 入池 TAO（rao） | 参与者侧 alpha（枚） |
|---|---|---:|---:|---:|
| SN39 | 04-08 15:03:00 | 7,924,104 | 9,102 → 0 | 1 → 1 |
| SN3 | 04-09 23:04:00 | 7,933,708 | 274,201 → 0 | 1 → 1 |
| SN81 | 04-09 23:06:12 | 7,933,719 | 966,552 → 0 | 1 → 1 |

<CaseSwitch id="covenant-emission" />

入池 TAO 与参与者侧 alpha 两列均按“前一块 → 归零块”对比列出。v393 对每个符合条件的子网先算 TAO 份额，再按该子网自己的发行计数算参与者侧的 alpha。六个区块中，`SubnetAlphaOutEmission` 都是 1,000,000,000 个最小单位。即使入池 TAO 降到 0，矿工和验证者仍有待分的 alpha，个人到账另看结算。[^separate]

当时只要两种注册开关中至少一种开启，就能通过这项筛选。六个区块的普通注册开关都开着，未见 `Sudo` 或 `AdminUtils` 事件。可以单独关闭 TAO 发放的 `SubnetEmissionEnabled` 到 5 月 28 日的 v411 才加入。不能把后来才有的开关倒推到 4 月。[^switch]

多家媒体引用 Taostats 数据称 Covenant 也卖出过持有的 alpha。净流量无法揭示每一笔卖出的动机；区块流量复算仅覆盖上述三个归零时点，不能排除其他时段的人工干预。

## 媒体跌幅统计窗口差异

事件当日 TAO 跌幅在各家报道中差异明显：The Block 记为 15%，Cointelegraph 记为 18%，FalconX 研报则记录声明发布后数小时内最大回撤达 24%；差异源于各机构截取的起止报价窗口不同，引用时须注明具体来源。

## 后续

<Sequence>

| 日期 | 事件 |
|---|---|
| 04-09 | Covenant AI 宣布退出 |
| 04-10 | Steeves 发文否认 |
| 04-13 | Const 用 [Teutonic](../subnets/teutonic.md) 机制重启 SN3 |
| 05-28 | 信念锁随运行时 411 上线，让持有人能看到并约束子网主的承诺 |
| 06-22 | Steeves 公布 18 个月去中心化路线图 |
| 08-14 | SN3 经[信念锁](../mechanisms/conviction.md)规则易主，改名 Teutonic |

</Sequence>

离开 Bittensor 后，原 Covenant 团队于 2026 年 8 月独立推出分布式训练平台 **Crucible**，11 月在 32 张 A100 上完成 30B 混合专家（MoE）模型训练测试，并自 11 月 26 日起扩展至 64 张 A100 训练 122B 参数模型（截至 12 月 2 日跨过 300 亿 token）；由新团队接手的 [SN3 Teutonic](../subnets/teutonic.md) 则留在链上转向循环语言模型训练。

## 教训

| 参与方 | 暴露风险 | 应对原则 |
|---|---|---|
| 代币持有人 | 子网核心资产往往系于运营团队，团队离场会一并带走私有代码、客户与模型权重 | 买入前核查子网主自身的信念锁规模与锁定期；后续团队接手重启 SN3，也表明 `netuid` 与兑换池具备团队更替后继续运营的机制条件 |
| 子网运营方 | 业务依赖外部可单方改规则的底层协议时，排放公式突变会直接冲击现金流 | 模型检查点、评测代码与商业客户合同在链外保留独立备份与迁移预案 |
| 协议治理方 | 缺乏预先成文的干预边界时，任何参数调整或大额卖盘都易引发人为停发的信任争议 | 应急开关与参数调整均应公开触发条件、链上调用路径与提案记录 |
| 算力矿工 | 主导团队撤离会导致子网在交接窗口内暂停发奖或重置训练规则 | 算力跨多个子网或外部云市场分散部署，避免单点押注 |

## 来源

- [Covenant AI 声明](https://x.com/covenant_ai/status/2042380152831951300)
- The Block：[退出报道](https://www.theblock.co/news/ecosystems/2026-04-09-covenant-ai-exits-bittensor-tao-396959)、[Steeves 否认](https://www.theblock.co/news/ecosystems/2026-04-10-bittensor-co-founder-denies-suspending-subnet-emissions-after-covenant-ai-exit-397028)
- [Cointelegraph](https://cointelegraph.com/news/covenant-ai-leaves-bittensor-decentralization-tao-drops-18)、[FalconX](https://www.falconx.io/newsroom/state-of-bittensor-subnet-adoption-trends-network-mechanics-and-covenants-departure)、[CryptoBriefing](https://cryptobriefing.com/bittensor-decentralization-roadmap-18-months)
- [arXiv 2603.08163](https://arxiv.org/abs/2603.08163)

[^flow]: 链上：表中各块及前一块的 `SubnetTaoInEmission`、`SubnetTaoFlow`、`SubnetEmaTaoFlow`、`NetworkRegistrationAllowed` 和 `System.Events`。源码：v393 [流量更新和份额计算](https://github.com/RaoFoundation/subtensor/blob/v3.3.13-393/pallets/subtensor/src/coinbase/subnet_emissions.rs#L58-L219)，[截断值和更新系数](https://github.com/RaoFoundation/subtensor/blob/v3.3.13-393/pallets/subtensor/src/lib.rs#L1459-L1492)均用默认值，截断值为 0。
[^separate]: 链上：表中各块及前一块的 `SubnetAlphaOutEmission` 与 `SubnetTaoInEmission`，2026-12-26 复查。源码：[v393 两种预算](https://github.com/RaoFoundation/subtensor/blob/v3.3.13-393/pallets/subtensor/src/coinbase/run_coinbase.rs#L132-L162)、[写入发放](https://github.com/RaoFoundation/subtensor/blob/v3.3.13-393/pallets/subtensor/src/coinbase/run_coinbase.rs#L183-L194)。
[^switch]: 源码：[v393 发放名单](https://github.com/RaoFoundation/subtensor/blob/v3.3.13-393/pallets/subtensor/src/coinbase/subnet_emissions.rs#L9-L21)、[v411 控制开关与重分配](https://github.com/RaoFoundation/subtensor/blob/v3.4.0-411/pallets/subtensor/src/coinbase/subnet_emissions.rs#L24-L62)。
