# 运行时版本表

> **核对**：GitHub Releases，2026-12-24，共 147 个版本  
> **相关**：[排放规则变迁](emission-rules.md)、[治理与升级](../mechanisms/governance.md)

GitHub 上全部正式发布，按月排列。日期是发布日，链上启用可能早或晚几小时到几天。v432 之后，发布条目多数对应主网运行时。例外两类：v471、v476、v489、v496、v500 发布后没有在主网运行；455 至 458、472 在主网运行过却没有发布条目。更早的版本没有这个对应关系。

v505 于 2026-12-14 打了标签，没有单独的发布条目，内容包括借贷模块、取消烧毁惩罚和矿工下限，12 月 15 日随运行时 506 生效。

## 重要版本

表里的 v2.0.0、v3.0.0 是软件发布标签。[Yuma 2](../mechanisms/yuma-2.md) 和 [Yuma 3](../mechanisms/yuma-3.md) 是评分规则的版本，两套编号各自递增。旧论文、历史实现与回顾性命名的对应关系见 [Yuma 1 与早期共识](yuma-1.md)。

| 日期 | 版本 | 主要变化 |
|---|---|---|
| 2024-05-22 | [v1.0.0](https://github.com/RaoFoundation/subtensor/releases/tag/v1.0.0) | 当前仓库的第一个正式版本 |
| 2024-11-25 | [v1.1.9](https://github.com/RaoFoundation/subtensor/releases/tag/v1.1.9) | EVM |
| 2024-12-16 | [v1.2.2](https://github.com/RaoFoundation/subtensor/releases/tag/v1.2.2) | 提交揭示改为 Drand 时间锁 |
| 2025-02-13 | [v2.0.0](https://github.com/RaoFoundation/subtensor/releases/tag/v2.0.0) | dTAO：子网代币与兑换池 |
| 2025-05-21 | [v3.0.0](https://github.com/RaoFoundation/subtensor/releases/tag/v3.0.0) | 发布说明写明修复严重漏洞 |
| 2025-05-28 | [v3.1.0](https://github.com/RaoFoundation/subtensor/releases/tag/v3.1.0) | Yuma 3 可按子网选择，加入逐对调速的 Liquid Alpha 2.0 |
| 2025-09-25 | [v3.2.8-320](https://github.com/RaoFoundation/subtensor/releases/tag/v3.2.8-320) | 多机制；恢复子网注销，名额 128 |
| 2025-11-04 | [v3.2.10-334](https://github.com/RaoFoundation/subtensor/releases/tag/v3.2.10-334) | TaoFlow |
| 2025-11-05 | [v3.2.11-338](https://github.com/RaoFoundation/subtensor/releases/tag/v3.2.11-338) | TaoFlow 当日回退后重新启用 |
| 2025-12-09 | [v3.3.0-361](https://github.com/RaoFoundation/subtensor/releases/tag/v3.3.0-361) | MEV 防护 |
| 2025-12-12 | [v3.3.1-362](https://github.com/RaoFoundation/subtensor/releases/tag/v3.3.1-362) | 减半前热修 |
| 2026-03-19 | [v3.3.12-391](https://github.com/RaoFoundation/subtensor/releases/tag/v3.3.12-391) | 新的兑换池权重算法 |
| 2026-06-23 | [v3.4.7-422](https://github.com/RaoFoundation/subtensor/releases/tag/v3.4.7-422) | 新子网默认关闭发放开关 |
| 2026-06-23 | [v3.4.6-421](https://github.com/RaoFoundation/subtensor/releases/tag/v3.4.6-421) | 回到价格分配，加入烧毁惩罚 |
| 2026-07-13 | [v430](https://github.com/RaoFoundation/subtensor/releases/tag/v430) | 去掉根比例项（仅发布，内容随 v432 于 07-16 上主网） |
| 2026-07-14 | [v431](https://github.com/RaoFoundation/subtensor/releases/tag/v431) | 信念锁易主；单一仓库（仅发布，内容随 v432 于 07-16 上主网） |
| 2026-07-22 | [v437](https://github.com/RaoFoundation/subtensor/releases/tag/v437) | 注册押金 |
| 2026-07-27 | [v440](https://github.com/RaoFoundation/subtensor/releases/tag/v440) | 价格门槛 |
| 2026-08-03 | [v441](https://github.com/RaoFoundation/subtensor/releases/tag/v441) | Root Reborn |
| 2026-08-12 | [v445](https://github.com/RaoFoundation/subtensor/releases/tag/v445) | 交易费改为回收 |
| 2026-08-14 | [v447](https://github.com/RaoFoundation/subtensor/releases/tag/v447) | 易主改看单个 hotkey |
| 2026-08-14 | [v446](https://github.com/RaoFoundation/subtensor/releases/tag/v446) | 易主门槛改用合格 alpha |
| 2026-08-21 | [v448](https://github.com/RaoFoundation/subtensor/releases/tag/v448) | 移动质押的价格保护；联动限价单 |
| 2026-08-27 | [v450](https://github.com/RaoFoundation/subtensor/releases/tag/v450) | 开放篮子权重（后删除） |
| 2026-08-29 | [v452](https://github.com/RaoFoundation/subtensor/releases/tag/v452) | 修复 EVM 委托调用漏洞 |
| 2026-09-14 | 456、457（无发布条目） | 多数钱包约两小时无法发交易，458 修复 |
| 2026-09-17 | [v464](https://github.com/RaoFoundation/subtensor/releases/tag/v464) | 加入 `swap_basket`（默认关闭），移除篮子权重调用 |
| 2026-09-21 | [v468](https://github.com/RaoFoundation/subtensor/releases/tag/v468) | 主网开放篮子交易 |
| 2026-10-07 | [v475](https://github.com/RaoFoundation/subtensor/releases/tag/v475) | Null 共识 |
| 2026-10-19 | [v481](https://github.com/RaoFoundation/subtensor/releases/tag/v481) | Etao：自定拆分向量 |
| 2026-11-20 | [v493](https://github.com/RaoFoundation/subtensor/releases/tag/v493) | Gamma 改由 hotkey 花费 |
| 2026-11-23 | [v494](https://github.com/RaoFoundation/subtensor/releases/tag/v494) | 拆分修改间隔参数化；频道承诺 |
| 2026-11-24 | [v495](https://github.com/RaoFoundation/subtensor/releases/tag/v495) | 排放开出的 Gamma 存款取消默认上限；Null 容量放宽 |
| 2026-11-25 | [v496](https://github.com/RaoFoundation/subtensor/releases/tag/v496) | 根参数写入仓库 |
| 2026-12-02 | [v498](https://github.com/RaoFoundation/subtensor/releases/tag/v498) | Gamma 可转让；EVM 接口 |
| 2026-12-05 | [v499](https://github.com/RaoFoundation/subtensor/releases/tag/v499) | 修正多机制 Emission 读数；解除 hotkey 关联 |
| 2026-12-09 | [v500](https://github.com/RaoFoundation/subtensor/releases/tag/v500) | 后量子账户；换 coldkey 立即生效（未在主网启用，由 v501 取代） |
| 2026-12-10 | [v501](https://github.com/RaoFoundation/subtensor/releases/tag/v501) | v500 的内容上线 |
| 2026-12-15 | [v502](https://github.com/RaoFoundation/subtensor/releases/tag/v502) | 加固 |
| 2026-12-16 | [v508](https://github.com/RaoFoundation/subtensor/releases/tag/v508) | 池税；借贷利率随使用率 |
| 2026-12-18 | [v600](https://github.com/RaoFoundation/subtensor/releases/tag/v600) | 资金流改按池深平方根排名 |
| 2026-12-18 | [v509](https://github.com/RaoFoundation/subtensor/releases/tag/v509) | 资金流门槛代码与资金成熟度折扣 |
| 2026-12-21 | [v601](https://github.com/RaoFoundation/subtensor/releases/tag/v601) | 交易费重新付给出块节点 |
| 2026-12-22 | [v602](https://github.com/RaoFoundation/subtensor/releases/tag/v602) | 篮子可直接赎回为 TAO |

## 标签、写入与执行

以 v602 为例，标签先固定提交，链上 9,781,144 写入新代码，9,781,145 才能从 `System.LastRuntimeUpgrade` 读到新版。发布日和主网生效日有时还会跨天。复盘某笔交易时，应优先确定执行该块的版本，见[升级事件实读](../mechanisms/governance.md#一次升级三个可核对的信号)。

## 全部版本

<figure class="diagram">
  <strong>2026 年每月正式发布数</strong>
  <div class="columns piled" style="--unit: 13px">
    <span class="said" style="--n: 5"><b>5</b><i></i><small>1<span> 月</span></small></span>
    <span class="said" style="--n: 4"><b>4</b><i></i><small>2<span> 月</span></small></span>
    <span class="said" style="--n: 3"><b>3</b><i></i><small>3<span> 月</span></small></span>
    <span class="said" style="--n: 1"><b>1</b><i></i><small>4<span> 月</span></small></span>
    <span class="said" style="--n: 2"><b>2</b><i></i><small>5<span> 月</span></small></span>
    <span class="said" style="--n: 9"><b>9</b><i></i><small>6<span> 月</span></small></span>
    <span class="paid" style="--n: 7"><b>7</b><i></i><small>7<span> 月</span></small></span>
    <span class="paid" style="--n: 9"><b>9</b><i></i><small>8<span> 月</span></small></span>
    <span class="paid" style="--n: 10"><b>10</b><i></i><small>9<span> 月</span></small></span>
    <span class="paid" style="--n: 11"><b>11</b><i></i><small>10<span> 月</span></small></span>
    <span class="paid" style="--n: 10"><b>10</b><i></i><small>11<span> 月</span></small></span>
    <span class="paid" style="--n: 12"><b>12</b><i></i><small>12<span> 月</span></small></span>
  </div>
  <figcaption>一块是一次发布，蓝色是下半年。上半年共 24 个，下半年截至 12 月 22 日已有 59 个。只计 GitHub 发布条目。</figcaption>
</figure>

| 月份 | 数量 | 版本（日） |
|---|---:|---|
| 2024-05 | 3 | v1.0.0（22）、v1.0.1（23）、v1.1.0-pre-release（29） |
| 2024-06 | 4 | v1.1.1-pre-release（5）、v1.1.1（11）、v1.1.2（14）、v1.2.1-pre-release（26） |
| 2024-07 | 1 | v1.1.3（1） |
| 2024-09 | 3 | v1.1.4（9）、v1.1.5（19）、v1.1.6（25） |
| 2024-11 | 5 | v1.1.7（7）、v1.1.8（13）、v1.1.9（25）、v1.1.10（27）、v1.1.11（29） |
| 2024-12 | 2 | v1.2.2（16）、v1.2.3（29） |
| 2025-01 | 1 | v1.2.4（8） |
| 2025-02 | 6 | v1.2.5（7）、v2.0.1（13）、v2.0.0（13）、v2.0.2（16）、v2.0.3（17）、v2.0.4（24） |
| 2025-03 | 5 | v2.0.5（5）、v2.0.6（6）、v2.0.7（12）、v2.0.8（19）、v2.0.9（28） |
| 2025-04 | 2 | v2.0.10（4）、v2.0.11（11） |
| 2025-05 | 2 | v3.0.0（21）、v3.1.0（28） |
| 2025-06 | 4 | v3.1.2（10）、v3.1.3（14）、v3.1.4（16）、v3.1.6（30） |
| 2025-07 | 5 | v3.1.7（1）、v3.2.0（7）、v3.2.1（10）、v3.2.2（24）、v3.2.3（29） |
| 2025-08 | 3 | v3.2.4（12）、v3.2.5（19）、v3.2.6（28） |
| 2025-09 | 3 | v3.2.7（10）、v3.2.8-320（25）、v3.2.9-323（30） |
| 2025-10 | 1 | v3.2.9-326（7） |
| 2025-11 | 7 | v3.2.10-334（4）、v3.2.11-338（5）、v3.2.12-342（7）、v3.2.13-343（8）、3.2.14-345（11）、v3.2.15-347（18）、v3.2.15-348（24） |
| 2025-12 | 7 | v3.2.16-349（2）、v3.2.17-350（5）、v3.2.18-351（8）、v3.3.0-361（9）、v3.2.19-352（9）、v3.3.1-362（12）、v3.3.2-365（19） |
| 2026-01 | 5 | v3.3.3-366（6）、v3.3.4-367（9）、v3.3.5-372（21）、v3.3.6-372（27）、v3.3.7-373（29） |
| 2026-02 | 4 | v3.3.7-374（2）、v3.3.8-374（6）、v3.3.9-377（12）、v3.3.10-380（20） |
| 2026-03 | 3 | v3.3.11-385（11）、v3.3.12-391（19）、v3.3.13-393（26） |
| 2026-04 | 1 | v3.3.14-401（23） |
| 2026-05 | 2 | v3.3.15-402（8）、v3.4.0-411（28） |
| 2026-06 | 9 | v3.4.1-413（1）、v3.4.2-415（3）、v3.4.3-416（8）、v3.4.4-417（10）、v3.4.5-419（17）、v3.4.7-422（23）、v3.4.6-421（23）、v3.4.8-423（25）、v3.4.9-424（29） |
| 2026-07 | 7 | v430（13）、v431（14）、v432（16）、v437（22）、v438（23）、v439（24）、v440（27） |
| 2026-08 | 9 | v441（3）、v443（4）、v442（4）、v445（12）、v447（14）、v446（14）、v448（21）、v450（27）、v452（29） |
| 2026-09 | 10 | v453（3）、v454（4）、v459（15）、v464（17）、v467（18）、v466（18）、v468（21）、v469（22）、v470（24）、v471（25） |
| 2026-10 | 11 | v473（5）、v475（7）、v477（8）、v476（8）、v478（13）、v481（19）、v482（21）、v484（23）、v486（26）、v483（26）、v479（26） |
| 2026-11 | 10 | v488（5）、v490（10）、v489（10）、v491（16）、v492（19）、v493（20）、v494（23）、v495（24）、v497（25）、v496（25） |
| 2026-12 | 12 | v498（2）、v499（5）、v500（9）、v501（10）、v507（15）、v506（15）、v502（15）、v508（16）、v600（18）、v509（18）、v601（21）、v602（22） |

按年合计：2024 年 5 月起 18 个，2025 年 46 个，2026 年到 12 月 22 日 83 个。

## 更早的版本

2024 年 5 月以前的运行时没有对应的 GitHub 发布条目。2021 至 2023 年的 Kusanagi、Nakamoto 使用另外的仓库和链，见 [事件总表](../events/index.md)。
