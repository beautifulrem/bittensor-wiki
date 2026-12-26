# 提交揭示与承诺

> **状态**：时间锁权重协议第 4 版，保留手动揭示接口
> **核对**：v602，主网区块 9,805,628（2026-12-26）
> **相关**：[Yuma 共识](yuma.md)、[刷排放的手法史](../analysis/gaming.md)

验证者想先交评分、晚点公布，矿工想先登记模型、之后才开放下载。两人都可能说自己在“提交”，但链上登记的东西、由谁揭示、失败后会怎样都不同。

| 观察对象 | 提交时链上有什么 | 生效还缺什么 |
|---|---|---|
| 手动揭示权重 | 权重摘要及批次 | 原提交者在窗口内交出匹配的原值 |
| 时间锁权重 | 密文及目标 Drand 轮次 | 目标轮次的随机信标到达，解码并通过权重校验 |
| 成果承诺 | 内容、摘要或指向文件的地址等 | 由子网规则核对提交人、文件和比赛条件 |

## 为什么要藏权重

如果上一轮的共识是 `[0.8, 0.2]`，本轮变成 `[0.2, 0.8]`，照抄旧票的人会怎样？假设他的质押不足以改变共识。按 [Yuma 削平规则](yuma.md#步骤)，第一项从 0.8 降到 0.2，第二项仍是 0.2。两项之和只有 0.4，跟上变化的人可以得到 1。这里算的是验证者信任度，分红还要看 bonds。

如果两个矿工的相对表现一直没变，抄旧票和认真重测都可能得到 1。延迟公开的作用取决于任务在等待期间变化得有多快。参见 [SN100 停摆](../events/2026-10-sn100-validator.md)。[^val]

## 现在怎么做

1. 验证者选一个未来的 Drand 轮次，把权重加密后交给链。Drand 是按轮次公布随机信标的外部网络。
2. 当前子网的揭示期到来，链取出对应批次，再查目标 Drand 轮次的签名是否已到。
3. 条件满足后，链解密并检查权重。校验通过才写入，提交者无需另发揭示交易。

<figure class="diagram objects sequence">
  <strong>第 4 版提交揭示</strong>
  <div>
    <span><i data-art="lock" aria-hidden="true"></i><b>提交密文</b>验证者提交权重</span>
    <span><i data-art="clock" aria-hidden="true"></i><b>等待目标轮次</b>Drand 公布随机数</span>
    <span><i data-art="layers" aria-hidden="true"></i><b>链上揭示</b>校验通过后写入</span>
  </div>
  <figcaption>默认延迟 1 个 tempo。验证者只需提交一次，不用再发交易揭示。</figcaption>
</figure>

### 两个时钟

子网的 epoch 号决定**取哪一批**，Drand 轮次决定**能不能解密**。以提交计入第 40 轮、延迟固定为 2 轮为例。[^window]

| 子网轮次 | 链在处理的提交批次 | 第 40 轮那笔提交 |
|---|---:|---|
| 41 | 39 | 留在队列 |
| 42 | 40 | 有签名则尝试写入，缺签名则保留，在该窗口内再试 |
| 43 | 41 | 第 40 批已过期，未处理的旧记录清除 |

`RevealPeriodEpochs` 默认 1，允许 1 到 100。它是轮次之差。同一轮第一块和最后一块提交，等的时间并不一样。改变周期或遇到结算排队时，要按实际 epoch 号判断。默认 360 块一轮、延迟 2 轮时，可以据此检查 UID 的免疫期是否给首次评分留足了时间。[^period]

### 入队和写入怎么区分

时间锁提交时就会更新 `LastUpdate`。要核对一份评分是否真正生效，先看 `TimelockedWeightsCommitted`，再看同一机制、同一提交者的 `TimelockedWeightsRevealed` 和权重行。目标 UID 已失效、权重长度不符、许可或评分版本检查失败的提交，不能指望像“缺少 Drand 签名”一样留队重试。[^write]

区块 9,805,628，主网 `CommitRevealWeightsVersion` 为 4。144 个非根子网中，103 个把 `CommitRevealWeightsEnabled` 设为真。11 个 Null 子网里，SN37 和 SN116 开启，SN3 和 SN120 关闭。只凭“每轮只有一位评分者”推不出开关状态。

## 提交揭示的演变

下表给出能核对的发布标签，日期指发布日。手动队列和时间锁队列在代码中仍可并存。

| 标签 | 主要变化 | 对使用者的影响 |
|---|---|---|
| [v1.1.1](https://github.com/RaoFoundation/subtensor/releases/tag/v1.1.1)，2024-06-11 | 一名提交者在一个子网留一份摘要 | 另交 UID、权重、盐和版本号 |
| [v1.1.7](https://github.com/RaoFoundation/subtensor/releases/tag/v1.1.7)，2024-11-07 | 改成队列，记录多笔提交 | 各自在允许窗口内手动揭示 |
| [v1.2.2](https://github.com/RaoFoundation/subtensor/releases/tag/v1.2.2)，2024-12-16 | CR3 使用时间锁 | 已交密文后，提交者不再决定要不要补交明文 |
| v3.2.4、v3.2.5，2025 年 8 月 | 载荷加入 hotkey，默认协议版本改为 4 | 新格式核对提交者身份，兼容旧格式的解码路径仍在 |

第 4 版的协议号和子网要求的评分版本 `version_key` 是两个检查。手动揭示只查手动摘要队列，不能用来催促一笔时间锁提交。[^versions]

## 承诺

矿工可用 `set_commitment` 留下成果摘要和文件位置。链能证明何时记下这条内容，作品归属还得靠比赛规则确认。例如，规则可以要求把 hotkey 一起放进摘要，公开文件时按同一约定复核。

### 频道与费用

v494 引入频道。一名矿工可以用频道 0 记录模型摘要，频道 1 记录评测说明。重写频道 1 不会覆盖频道 0，也不会覆盖原来独立的 `set_commitment` 记录。写入空明文会用空值覆盖该频道，存储项仍在。频道写入由拥有该 hotkey 的 coldkey 签名。[^channel]

普通 `Raw` 字段上限 128 字节，`BigRaw` 上限 512 字节，时间锁加密字段上限 1,024 字节。这里的长度约束针对成果承诺。验证者提交权重密文另有[Yuma 与 Null 的大小限制](null.md)。

若子网启用频道销毁费用，同一频道的提交者共用一个报价。假设设定上限为 0.25 TAO，执行时为 0.18，按 0.18 计；若排队期间涨至 0.27，写入失败。上限不含交易费。报价随使用上升、随时间回落，应看执行时的当前价格。[^charge]

## MEV 防护

权重之外，质押交易也可以藏。见 [质押与兑换池](staking.md#mev-防护)。

[^val]: 官方：[Validating](https://www.bittensor.com/docs/guides/validating)。频道承诺见 [V494 发布页](https://www.bittensor.com/releases/v494-upgrade)。
[^window]: 源码：[v602 批次编号和过期](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/weights.rs#L1645-L1708)、[取队列、过期清理与缺签名重试](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/reveal_commits.rs#L39-L88)、[逐块调度和延期例外](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/block_step.rs#L183-L196)。
[^period]: 源码：[延迟范围](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/lib.rs#L433-L435)，官方：[揭示周期](https://www.bittensor.com/docs/hyperparameters/commit-reveal-period)。
[^write]: 源码：[v602 入队即记录更新时间](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/weights.rs#L609-L669)、[常规检查](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/weights.rs#L1154-L1269)、[成功事件及重新入队](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/reveal_commits.rs#L186-L207)。
[^versions]: 源码：[v1.1.1 单条存储](https://github.com/RaoFoundation/subtensor/blob/v1.1.1/pallets/subtensor/src/lib.rs#L921-L940)、[v1.1.7 队列字段与周期](https://github.com/RaoFoundation/subtensor/blob/v1.1.7/pallets/subtensor/src/lib.rs#L1258-L1272)、[v1.2.2 两类队列并存](https://github.com/RaoFoundation/subtensor/blob/v1.2.2/pallets/subtensor/src/lib.rs#L1305-L1330)、[v3.2.4 两种载荷](https://github.com/RaoFoundation/subtensor/blob/v3.2.4/pallets/subtensor/src/coinbase/reveal_commits.rs#L14-L35)、[v3.2.5 默认版本为 4](https://github.com/RaoFoundation/subtensor/blob/v3.2.5/pallets/subtensor/src/lib.rs#L775-L777)、[v602 协议版本检查](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/weights.rs#L583-L593)、[新旧解码与身份核对](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/reveal_commits.rs#L139-L183)、[核对哈希与时段](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/guards/check_weights.rs#L287-L307)。
[^channel]: 官方：[v602 频道的作用域](https://github.com/RaoFoundation/subtensor/blob/v602/docs/guides/channel-commitments.mdx#L12-L31)、[空值覆盖](https://github.com/RaoFoundation/subtensor/blob/v602/docs/guides/channel-commitments.mdx#L65-L69)。源码：[数据类型](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/commitments/src/types.rs#L35-L70)、[载荷长度常量](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/commitments/src/types.rs#L421-L422)、[频道键和写入](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/commitments/src/lib.rs#L1087-L1151)。
[^charge]: 源码：[执行时检查与扣款](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/commitments/src/lib.rs#L641-L680)。官方：[v602 费用与限价](https://github.com/RaoFoundation/subtensor/blob/v602/docs/guides/channel-commitments.mdx#L34-L39)、[延迟计价](https://github.com/RaoFoundation/subtensor/blob/v602/docs/guides/channel-commitments.mdx#L93-L103)。
