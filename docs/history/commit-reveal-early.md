# 早期手动提交揭示

> **状态**：已失效（2024-06-11 至 2024-12-16；v602 仍保留 CRv2 接口但受版本门控拒绝）<br>
> **核对**：v1.1.1（2024-06-11）、v1.1.7（2024-11-07）、v602（2026-12-22），主网区块 9,805,628（2026-12-26）<br>
> **相关**：[提交揭示与承诺](../mechanisms/commit-reveal.md)、[Yuma 共识](../mechanisms/yuma.md)、[动态更新率](../mechanisms/liquid-alpha.md)、[刷排放的手法史](../analysis/gaming.md)

2024 年 6 月至 12 月，Bittensor 先后启用两代手动哈希提交揭示协议（CRv1、CRv2）抑制验证者抄袭共识权重：验证者先提交加盐后的 `BlakeTwo256` 摘要，待延迟窗口开启后再自行广播第二笔明文揭示交易。由于单槽存储易被新提交覆盖、进程重启丢失本地盐值会导致整批权重作废，且验证者可在观察市场走势后免费弃权不揭示，主网于 2024 年 12 月 `v1.2.2` 改用 Drand 时间锁自动揭示。

| 版本 | 发布标签与日期 | 存储结构 | 延迟计量单位 | 队列容量 | 核心改动 |
|---|---|---|---|---:|---|
| CRv1 | `v1.1.1`（2024-06-11） | `WeightCommits: (netuid, who) -> (H256, u64)` | 固定块间隔（默认 1,000 块） | 1 | 首次将权重提交拆分为摘要提交与明文揭示两步 |
| CRv2 | `v1.1.7`（2024-11-07） | `WeightCommits: (netuid, who) -> VecDeque<(H256, u64, u64, u64)>` | 子网轮次（`RevealPeriodEpochs`，默认 1） | 10 | 改为队列支持跨轮流水线提交，对齐子网 `tempo` 并增加批量揭示 |

## 抄权重的搭便车收益

Yuma 共识按验证者评分与质押加权中位数（共识权重）的贴合程度发放分红。未开启提交揭示时，链上权重矩阵完全公开，验证者可以跳过全部矿工推理评测，直接读取上一轮的共识权重并原样提交。Opentensor Foundation（现 Rao Foundation）在 2024 年 5 月 29 日发表官方博客与工作论文，将这一现象称为抄袭者优势（copier advantage）：诚实验证者独立评估存在测量噪声，抄袭者直接复制群体中位数，省去 GPU 与推理开销，单枚 TAO 质押分红率反而可能高于诚实验证者。[^wc-paper]

复制上一轮共识的收益取决于矿工排名的变化速度。假设某子网有两名矿工，抄袭者的质押占比很小、不足以改变共识，且忽略 bonds 历史积累、只看单轮削平后的验证者信任度（validator trust）：

| 情景 | 上一轮共识 | 本轮真实共识 | 抄袭者提交 | 抄袭者削平后得分 | 诚实验证者得分 |
|---|---|---|---|---:|---:|
| 共识未变 | `[0.8, 0.2]` | `[0.8, 0.2]` | `[0.8, 0.2]` | `0.8 + 0.2 = 1.0` | `1.0` |
| 共识翻转 | `[0.8, 0.2]` | `[0.2, 0.8]` | `[0.8, 0.2]` | `0.2 + 0.2 = 0.4` | `1.0` |

共识未变时，抄袭者零成本拿到满分 `1.0`。共识翻转时，按 [Yuma 削平规则](../mechanisms/yuma.md#步骤)，第一项从 `0.8` 削平到 `0.2`，第二项仍为 `0.2`，总信任度跌至 `0.4`。Opentensor 2024 年 5 月基于历史子网数据的模拟显示，大多数子网的抄袭者相对分红率 `G` 在延迟达到 1,800 块（5 个默认 `tempo`）时趋于收敛；在 SN10、SN16、SN24、SN31、SN32 上，拉长延迟后 `G` 可压低至约 0.95，而在矿工排名稳定的 SN30 上抄袭策略依然有利可图。[^wc-blog]

2024 年 7 月，后续工作论文提出用 [动态更新率](../mechanisms/liquid-alpha.md)（Liquid Alpha）放大延迟带来的惩罚，压缩所需的隐藏周期；同月 Inference Labs 对早期机制做独立评估并记录到，SN1 与 SN23 在 CRv1 上线初期尝试开启提交揭示时，都因验证者软件未同步适配或运行出错，很快关掉了开关。[^wc-la]

## CRv1 的单槽哈希与覆盖冲突

`v1.1.1` 在 `pallets/subtensor/src/lib.rs` 中新增了三个存储项：单槽映射 `WeightCommits`、块间隔 `WeightCommitRevealInterval`（默认 1,000 块）与子网开关 `CommitRevealWeightsEnabled`（默认关闭）。[^v111-storage]

### 摘要字段与盐值

验证者先在本地生成随机盐值 `salt: Vec<u16>`，按固定六元组做 SCALE 编码后计算 `BlakeTwo256` 哈希，调用 `commit_weights(netuid, commit_hash)` 上链。揭示时调用 `reveal_weights(netuid, uids, values, salt, version_key)`，链上用调用者签名账户 `who` 重算摘要并比对：[^v111-hash]

```text
commit_hash = BlakeTwo256(who, netuid, uids, values, salt, version_key)
```

六元组同时绑定了提交者 `who`、子网编号 `netuid`、目标 `uids`、权重 `values`、随机盐 `salt` 以及评分版本号 `version_key`。即使权重向量在子网内很容易猜到（例如全投给排名第一的矿工），加入 `salt` 后外部观察者也无法通过穷举明文反推哈希原像。

### 固定块间隔窗口与单槽覆盖算例

`v1.1.1` 不使用子网的 `tempo` 边界，而按 `interval = WeightCommitRevealInterval` 将区块划分为对齐到整数倍的固定区间。设当前块为 `b`、提交块为 `b_c`，区间起点为 `s(x) = x − (x mod interval)`：[^v111-window]

- 允许再次提交的条件（`can_commit`）：无历史记录，或 `s(b) > s(b_c)`。
- 允许揭示的窗口（`is_reveal_block_range`）：`s(b_c) + interval ≤ b < s(b_c) + 2 × interval`，即提交所在区间的下一个完整区间。

单槽结构在跨轮次操作时会直接发生覆盖冲突。取默认 `interval = 1,000`、`tempo = 360`：

| 区块 | 区间号 | 验证者操作 | `WeightCommits` 单槽内容 | 结果 |
|---:|---:|---|---|---|
| 1,200 | 1 | 提交第 1 批权重 `H1` | `(H1, 1,200)` | 入槽成功，揭示窗口为 `[2,000, 2,999]` |
| 1,560 | 1 | 经过 1 个 `tempo`，尝试提交第 2 批 `H2` | `(H1, 1,200)` | `s(1,560) = 1,000 == s(1,200)`，`can_commit` 返回假，被拒 |
| 2,100 | 2 | 进入区间 2，若先交 `H2` 再揭示 `H1` | `(H2, 2,100)` | `WeightCommits::insert` 直接覆盖 `H1`，第 1 批永久失效 |
| 2,200 | 2 | 揭示 `H1` | `(H2, 2,100)` | 槽内提交块已变为 `2,100`（窗口 `[3,000, 3,999]` 尚未开启），先报 `InvalidRevealCommitTempo`；即便等到区间 3 也会因摘要不匹配失败 |

<figure class="diagram">
  <strong>CRv1 单槽存储中提前提交新摘要覆盖旧批次</strong>
  <b>先揭示 H1，再交 H2</b>
  <div class="slabs">
    <span class="said" style="flex-grow: 1"><i>H1</i></span>
    <span class="paid" style="flex-grow: 1"><i>H1 已揭示</i></span>
    <span class="said" style="flex-grow: 1"><i>H2</i></span>
  </div>
  <b>先交 H2，再揭示 H1</b>
  <div class="slabs" style="align-items: end">
    <span class="said" style="flex-grow: 1"><i>H1</i></span>
    <span class="said" style="flex-grow: 1"><i class="cut" style="margin-bottom: 20px"><span style="padding: 1px 7px; background: var(--paper)">H1 被覆写</span></i><i>H2</i></span>
    <span class="said" style="flex-grow: 1"><i>H2</i></span>
  </div>
  <div class="axis"><span style="--at: 0">执行前</span><span style="--at: 33.33">第一笔后</span><span style="--at: 66.67">第二笔后</span></div>
  <figcaption>从第 2,100 块起标出单槽中保存的哈希摘要：上行先揭示 H1 再写入 H2，顺序正常；下行提前写入 <code>(H2, 2,100)</code> 覆写了旧槽，第 2,200 块尝试揭示 H1 时因第 2,100 块批次的揭示窗口尚未开启而报 <code>InvalidRevealCommitTempo</code>（仅限 CRv1）。</figcaption>
</figure>

子网主若将 `interval` 设为大于 `tempo`（例如 1,000 块对应近 3 个 `tempo`），验证者在整个 1,000 块区间内最多只能提交一次，且进入下一个区间后必须先完成上一批揭示，才能提交下一批，否则新提交会覆盖旧槽。代码中的 `do_reveal_weights` 在 `try_mutate_exists` 内部也没有将已揭示的槽位显式清零，只能依赖下一个区间的 `can_commit` 覆写。

## CRv2 的队列与轮次窗口

`v1.1.7` 用队列替换了单槽，并用按子网轮次计量的 `RevealPeriodEpochs`（默认 `1`）替代固定块数 `WeightCommitRevealInterval`。存储项 `WeightCommits` 的值变为 `VecDeque<(H256, u64, u64, u64)>`，四元组依次存放摘要、提交块、最早揭示块与最晚揭示块，单名验证者在单个子网最多保留 10 笔未揭示提交（`commits.len() < 10`，超限返回 `TooManyUnrevealedCommits`）。[^v117-queue]

### 窗口公式与跨轮算例

`v1.1.7` 将区块映射到子网的轮次编号（与子网错峰结算偏移量 `netuid + 1` 一致），并据此计算揭示起止块：[^v117-formula]

```text
commit_epoch       = floor((commit_block + netuid + 1) / (tempo + 1))
reveal_epoch       = commit_epoch + reveal_period
first_reveal_block = reveal_epoch × (tempo + 1) − (netuid + 1)
last_reveal_block  = first_reveal_block + tempo
```

- 揭示条件（`is_reveal_block_range`）：`current_epoch == commit_epoch + reveal_period`。
- 过期条件（`is_commit_expired`）：`current_epoch > commit_epoch + reveal_period`。每次提交或揭示前，链都会先从队首弹出所有已过期记录。

以 `netuid = 1`、`tempo = 360`（`tempo + 1 = 361`）、`reveal_period = 2` 为例，两笔跨轮流水线提交的起止块号推算如下：

| 提交批次 | `commit_block` | `commit_epoch` | `reveal_epoch` | `first_reveal_block` | `last_reveal_block` | 首个过期块 |
|---|---:|---:|---:|---:|---:|---:|
| 第 1 批（`H1`） | 14,440 | `floor(14,442 / 361) = 40` | 42 | `42 × 361 − 2 = 15,160` | `15,160 + 360 = 15,520` | 15,521（epoch 43） |
| 第 2 批（`H2`） | 14,800 | `floor(14,802 / 361) = 41` | 43 | `43 × 361 − 2 = 15,521` | `15,521 + 360 = 15,881` | 15,882（epoch 44） |

复核边界块：`epoch(15,160) = floor(15,162 / 361) = 42`，`epoch(15,520) = floor(15,522 / 361) = 42`，`epoch(15,521) = floor(15,523 / 361) = 43`。两笔提交同时存在于 `VecDeque` 中，验证者可以在第 40 轮交 `H1`、第 41 轮交 `H2`、第 42 轮揭示 `H1`、第 43 轮揭示 `H2`，不再互相覆盖。

`v1.1.7` 同步引入了两项行为细节：`do_commit_weights` 入队时即更新该 UID 的 `LastUpdate`；`do_reveal_weights` 在队列中找到匹配摘要的索引 `position` 后，会把队首至 `position` 之间的全部更早提交一并弹出（`0..=position`），并新增 `do_batch_reveal_weights` 支持一次揭示多笔提交。[^v117-behavior]

## 手动揭示的两个问题

CRv2 解决了单槽阻塞与轮次对齐，但只要第二笔揭示交易仍需提交者自行发送，便存在两项结构局限。

### 进程重启丢盐与漏发第二笔交易

`salt` 只保存在提交者本地内存或文件中，链上只有 `BlakeTwo256` 摘要。若验证者进程在等待揭示窗口期间崩溃、迁移或磁盘丢失 `salt`，或者节点在揭示窗口的 360 块内离线错过发送 `reveal_weights`，已提交的摘要便在进入下一个 epoch 时过期作废。提交哈希时链上已经刷新了 `LastUpdate`；外部监控只看活跃度字段，很难及时发现当轮其实没有新权重生效。

### 免费选择性弃权

提交者不发送揭示交易不会受罚：提交哈希只付普通交易费，没有押金罚没机制。揭示窗口打开后，若其他验证者率先发送 `reveal_weights` 暴露明文，后揭示的验证者可以先比对本轮共识走势；一旦发现自己先前承诺的权重偏离共识太多、揭示后会拉低验证者信任度或 `bonds`，提交者可以直接放弃第二笔交易，让旧提交静默过期，保留上一轮的权重或 `bonds` 状态。

这两类漏洞促使 Bittensor 在一个多月后的 `v1.2.2`（2024-12-16）引入基于 Drand 的时间锁加密（CRv3），将何时揭示、是否揭示的控制权从提交者移交给链上自动解密。在 `v602` 主网（全局 `CommitRevealWeightsVersion = 4`）下，虽然运行时代码中仍保留 `commit_weights` / `reveal_weights` 分发入口，但在开启提交揭示的子网调用旧手动哈希接口时，会因协议版本不匹配返回 `IncorrectCommitRevealVersion` 错误。现行机制见 [提交揭示与承诺](../mechanisms/commit-reveal.md)。

## 来源

- 官方：[Weight Copying in Bittensor（2024-05-29 博客）](https://blog.bittensor.com/weight-copying-in-bittensor-422585ab8fa5)、[Weight Copying in Bittensor 工作论文（PDF）](https://guides.learnbittensor.org/papers/BT_Weight_Copier-29May2024.pdf)、[Amplifying the Weight-copying Penalty 工作论文（PDF）](https://learnbittensor.org/assets/liquid_alpha_weight_copying_b7fcab533907ba4e.pdf)
- 三方：[Inference Labs 对早期缓解方案的分析（2024-07-24）](https://blog.inferencelabs.com/analysis-of-weight-copying-mitigations-in-bittensor-e91d43d334c7)
- 源码：[`v1.1.1`](https://github.com/RaoFoundation/subtensor/releases/tag/v1.1.1)、[`v1.1.7`](https://github.com/RaoFoundation/subtensor/releases/tag/v1.1.7)

[^wc-paper]: 官方：[Weight Copying in Bittensor（2024-05-29）](https://guides.learnbittensor.org/papers/BT_Weight_Copier-29May2024.pdf)，Abstract 与 Section 1；三方：[Clipped to Consensus（Blokz，2026-06-20）](https://www.blokz.dev/articles/clipped-to-consensus)。
[^wc-blog]: 官方：[Weight Copying in Bittensor 博客（2024-05-29）](https://blog.bittensor.com/weight-copying-in-bittensor-422585ab8fa5)，Analysis 节对 1,800 块收敛及 SN10/16/24/30/31/32 的模拟数据。
[^wc-la]: 官方：[Amplifying the Weight-copying Penalty（2024-07-12）](https://learnbittensor.org/assets/liquid_alpha_weight_copying_b7fcab533907ba4e.pdf)，Section 4.2；三方，单一来源：[Inference Labs 分析（2024-07-24）](https://blog.inferencelabs.com/analysis-of-weight-copying-mitigations-in-bittensor-e91d43d334c7) 记录了 SN1 与 SN23 的早期开启回退经历。
[^v111-storage]: 源码：[v1.1.1 单槽存储与默认 1,000 块间隔](https://github.com/RaoFoundation/subtensor/blob/v1.1.1/pallets/subtensor/src/lib.rs#L921-L950)。
[^v111-hash]: 源码：[v1.1.1 提交与揭示哈希校验](https://github.com/RaoFoundation/subtensor/blob/v1.1.1/pallets/subtensor/src/weights.rs#L24-L49)、[摘要六元组计算](https://github.com/RaoFoundation/subtensor/blob/v1.1.1/pallets/subtensor/src/weights.rs#L82-L124)。
[^v111-window]: 源码：[v1.1.1 `can_commit` 与 `is_reveal_block_range`](https://github.com/RaoFoundation/subtensor/blob/v1.1.1/pallets/subtensor/src/weights.rs#L451-L493)。
[^v117-queue]: 源码：[v1.1.7 `VecDeque` 队列存储与 `RevealPeriodEpochs`](https://github.com/RaoFoundation/subtensor/blob/v1.1.7/pallets/subtensor/src/lib.rs#L1258-L1272)、[默认延迟 1 轮](https://github.com/RaoFoundation/subtensor/blob/v1.1.7/pallets/subtensor/src/lib.rs#L578-L580)、[队列上限 10 笔](https://github.com/RaoFoundation/subtensor/blob/v1.1.7/pallets/subtensor/src/subnets/weights.rs#L70-L96)。
[^v117-formula]: 源码：[v1.1.7 轮次编号、过期判断与起止块公式](https://github.com/RaoFoundation/subtensor/blob/v1.1.7/pallets/subtensor/src/subnets/weights.rs#L758-L801)。
[^v117-behavior]: 源码：[v1.1.7 入队即更新 `LastUpdate`](https://github.com/RaoFoundation/subtensor/blob/v1.1.7/pallets/subtensor/src/subnets/weights.rs#L97-L105)、[揭示时弹出队首至匹配位置](https://github.com/RaoFoundation/subtensor/blob/v1.1.7/pallets/subtensor/src/subnets/weights.rs#L201-L234)。
