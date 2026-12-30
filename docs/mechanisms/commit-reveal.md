<script setup lang="ts">
import RevealLab from "../.vitepress/theme/RevealLab.vue"
</script>

# 提交揭示与承诺

> **状态**：现行，时间锁权重协议第 4 版为主网默认，保留手动揭示队列接口  
> **核对**：v602（2026-12-22），主网区块 9,805,628（2026-12-26）  
> **相关**：[早期手动提交揭示](../history/commit-reveal-early.md)、[Yuma 共识](yuma.md)、[MEV 防护与限价单](mev-and-orders.md)、[刷排放的手法史](../analysis/gaming.md)

subtensor 通过两套独立模块处理链上延迟揭示与元数据存证：**权重提交揭示**（现行默认第 4 版 CRv4）要求验证者先提交绑定自身热钥的 Drand 时间锁密文，到期后由链自动解密写入权重；**成果承诺模块**（`pallets/commitments`）则供矿工登记模型摘要、仓库地址或付费频道载荷。主网区块 9,805,628 上 `CommitRevealWeightsVersion` 为 4，144 个非根子网中有 103 个启用权重提交揭示（11 个 Null 子网中 SN37、SN116 开启，SN3、SN120 关闭），替代了早期的两代[手动哈希提交揭示](../history/commit-reveal-early.md)（CRv1、CRv2）。

| 机制对象 | 提交阶段上链数据 | 生效前置条件 | 揭示触发方 |
|---|---|---|---|
| 手动揭示权重（CRv2 队列） | `BlakeTwo256` 摘要、`commit_epoch`、`commit_block` | 原提交者在目标轮次交出匹配原值 | 原提交者发第二笔交易 |
| 时间锁权重（CRv3 / CRv4） | BLS12-381 IBE 密文、`commit_block`、目标 Drand 轮次 | 目标轮次 Drand 脉冲上链、解密并通过全部业务校验 | 链在逐块步进中自动执行 |
| 成果承诺（`pallets/commitments`） | 明文、摘要或时间锁密文（独立于权重队列） | 明文即刻可读；时间锁承诺需对应 Drand 脉冲上链后自动解密 | 链在 `on_initialize` 自动解密 |

## Drand 时间锁工作流（CRv3 与 CRv4）

`v1.2.2`（2024-12-16）引入第三代提交揭示（CRv3），用 Drand Quicknet 的基于身份加密（IBE）替代验证者手动发送第二笔交易；`v3.2.4` 与 `v3.2.5`（2025-08）升级为第四代（CRv4），把提交者 `hotkey` 封入密文并将默认协议版本升至 4。[^versions]

<figure class="illustration">
  <strong>Drand 时间锁加密与自动揭示流程</strong>
  <span class="plate"><img src="/images/commit-reveal-drand.webp" alt="上路为验证者将 hotkey 与权重向量按目标轮次 round_number 时间锁加密并送入链上 Commits 队列；下路为 Drand Quicknet 每 3 秒产生一轮脉冲经出块节点写入 pallet_drand::Pulses；两路在到期区块 block_step 汇合，自动解密并校验 CRv4 内嵌 hotkey 身份后写入子网权重矩阵。" width="1536" height="864" loading="lazy" decoding="async" /></span>
  <figcaption>验证者仅需提交一次时间锁密文；到期区块收到对应 Drand 脉冲后在 <code>block_step</code> 内自动解密，并核对密文内嵌的 <code>hotkey</code> 阻断重放抄袭。</figcaption>
</figure>

### Quicknet 信标参数与脉冲入链

`pallet-drand` 接入 League of Entropy 的 Drand Quicknet 主网（非链式模式，BLS12-381 曲线，`TinyBLS381`：公钥在 G₂ 群占 96 字节，签名在 G₁ 群占 48 字节）。链上默认信标配置写死在 `DefaultBeaconConfig` 中：[^drand-config]

| 参数 | 数值 | 说明 |
|---|---|---|
| `beacon_id` | `quicknet` | 非链式随机信标，消息只包含轮次号 |
| `genesis_time` | `1,692,803,367` | Unix 秒，对应 2023-08-23 14:49:27 UTC |
| `period` | 3 秒 | 每 3 秒产生一轮新签名，按现实墙钟推进 |
| `MAX_KEPT_PULSES` | 216,000 | 链上保留约 7.5 天的历史脉冲，每次写脉冲最多清理 100 条旧记录 |

脉冲入链由出块节点的链下工作线程（`offchain_worker`）完成：节点定期拉取最新 Quicknet 脉冲，构造免手续费的未签名交易 `write_pulse`。运行时调用 `QuicknetVerifier::verify` 执行两项密码学核验：检查 `pulse.randomness == SHA-256(pulse.signature)`，并验证 BLS12-381 双线性配对等式 `e(sig, g₂) = e(H(SHA-256(round)), pk)`。锚定首个脉冲后，后续脉冲必须严格逐轮递增（`pulse.round == last_stored_round + 1`）；一旦跳轮，指定该轮次的密文将永远等不到对应脉冲。[^drand-verify]

### 加密、入队与自动解密步骤

1. 客户端读取子网当前的 `tempo`、`RevealPeriodEpochs` 与当前块号，推算目标揭示轮次（`commit_epoch + reveal_period`）大约落在未来多少个区块之后，再按 12 秒/块换算为未来 Unix 时间戳 `t_target`，按公式 `round = ⌊(t_target − 1,692,803,367) / 3⌋ + 1` 选出目标 Drand 轮次。
2. 客户端把明文载荷序列化，用 Quicknet 公钥与目标 `reveal_round` 做 BLS12-381 IBE 时间锁加密（对称流密码为 `AES-GCM`），调用 `commit_timelocked_weights`（或机制变体 `commit_timelocked_mechanism_weights`）上链。`v602` 依次检查版本等于 `CommitRevealWeightsVersion`（主网为 4）、速率限制、单笔密文体积上限（Yuma 子网 5,000 字节；Null 子网按机制数平分 `MAX_CRV3_COMMIT_SIZE_BYTES = 32,768` 字节）及单 `hotkey` 同轮队列上限（默认 10 笔），通过后将 `(who, cur_block, commit, reveal_round)` 写入 `TimelockedWeightCommits(netuid_index, cur_epoch)`，并发出 `TimelockedWeightsCommitted` 事件。[^commit-entry]
3. 每个区块的 `block_step` 调用 `reveal_crv3_commits_for`，跳过因 `MaxEpochsPerBlock` 上限被延期的子网，对其余子网遍历所有机制执行 `reveal_crv3_commits_for_subnet`。链取出 `reveal_epoch = cur_epoch - reveal_period` 批次的全部密文，逐条查询 `pallet_drand::Pulses(round_number)`；签名已到时校验证书头长度（`v.len() == 32` 且 `w.len() == 32`），执行 `tld::<TinyBLS381, AESGCMStreamCipherProvider>(commit, sig)` 解密，再解码载荷并调用 `do_set_mechanism_weights` 写入权重，成功则发出 `TimelockedWeightsRevealed`。[^reveal-flow]

## CRv3 与 CRv4 的关键差异：密文抄袭漏洞与身份绑定

CRv3 上线后虽然消除了手动丢盐与选择性弃权，但早期载荷 `LegacyWeightsTlockPayload` 只包含三个字段：`uids`、`values`、`version_key`，没有绑定提交者身份。[^payload-diff]

2025 年 7 月至 8 月，Inference Labs 在 SN2 实战测试 Yuma 3 时发现，即便开启了 CRv3，仍有搭便车验证者持续拿满共识权重。联合排查定位出三项缺陷：客户端库 `bittensor-drand` 的加密密钥随机性不足导致密文可提前解开、揭示轮次计算偏早使密文在提交当轮即已可解，以及载荷缺少 `hotkey` 绑定。由于缺少身份绑定，攻击者无需破解密文，只要监听交易池或区块中诚实验证者的提交，原样重放相同的 `(commit, reveal_round)` 字节即可；待目标轮次脉冲入链，运行时会用同一 Drand 签名将两份密文解出完全相同的权重向量，使重放者直接取得与诚实验证者一致的共识得分。[^il-yuma3]

2025 年 8 月发布的 `v3.2.4`（2025-08-12）与 `v3.2.5`（2025-08-19）连同 SDK `v9.9.0` 修复了上述问题，并将默认协议版本升至 4（CRv4）：

| 对比项目 | CRv3（`v1.2.2`） | CRv4（`v3.2.4` / `v3.2.5` 及 `v602`） |
|---|---|---|
| 密文载荷结构 | `LegacyWeightsTlockPayload { uids, values, version_key }` | `WeightsTlockPayload { hotkey, uids, values, version_key }` |
| 密文原样复制攻击 | 抄袭者提交他人密文可同步解密并生效 | 解密后逐字节比对 `decoded_hotkey == who`，不匹配直接丢弃 |
| 旧格式兼容路径 | 无 | `v602` 解码时仍保留 `LegacyWeightsTlockPayload` 回退分支 |
| `commit_block` 记录 | `v1.2.2` 队列不存提交块 | 队列记录 `commit_block`，供结算期屏蔽提交后才新注册的矿工 |

`v602` 的 `reveal_crv3_commits_for_subnet` 先尝试按 `WeightsTlockPayload` 解码：若解码成功且 `hotkey` 解析为合法 `AccountId` 但不等于队列记录的提交者 `who`，直接丢弃该笔提交；若无法按新结构解码，仍会回退尝试 `LegacyWeightsTlockPayload`。由于主网 `CommitRevealWeightsVersion` 为 4，提交入口已拒绝旧版本号客户端，新提交统一使用带 `hotkey` 的 CRv4 格式。[^payload-diff]

### 揭示后逐项业务校验与新矿工屏蔽

密文解密且 `hotkey` 匹配后，链立即调用 `do_set_mechanism_weights`（内部进入 `internal_set_weights`），按序执行三组校验，任一失败即整笔丢弃：[^weight-checks]

1. `uids` 与 `values` 长度一致、无重复 UID、所有 UID 在子网有效范围内、不超过子网 `SubnetworkN` 及 Null 机制行预算。
2. `hotkey` 仍在子网注册、质押达到最低门槛、持有许可（`check_validator_permit`）、评分版本符合子网 `version_key`。
3. 权重向量长度满足最低要求，缩放后每项不超过子网 `MaxWeightsLimit`（`max_weight_limited`）。

提交与揭示之间若发生席位更替，为防止新注册矿工继承投给旧矿工的延迟权重，`v602` 在 `run_epoch.rs` 中额外执行一道提交块列掩码：开启提交揭示后，收集每名验证者在 `WeightCommits`（CRv2）和 `TimelockedWeightCommits`（CRv4）中未过期提交的最早 `commit_block`，若目标矿工的注册块号晚于提交块（`commit_block < block_at_registration`），将该验证者给该 UID 的权重清零。[^col-mask]

## 双时钟模型与三种揭示结局

时间锁揭示受两个相互独立的时钟共同约束：**子网轮次时钟**（`SubnetEpochIndex`，按区块和 `tempo` 推进）决定链在何时取出哪一批密文；**Drand 脉冲时钟**（按 3 秒墙钟推进）决定取出的密文能否解开。

以 `tempo = 360` 块（约 4,320 秒，合 1,440 个 Drand 轮次）、`RevealPeriodEpochs = 2` 为例，设某笔提交在子网第 40 轮入队：

- 若在第 40 轮第 1 块提交，距离第 42 轮开始还有约 720 块（8,640 秒，约 2,880 个 Drand 轮次）；
- 若在第 40 轮第 350 块提交，距离第 42 轮开始只剩约 370 块（4,440 秒，约 1,480 个 Drand 轮次）。

<RevealLab />

`RevealPeriodEpochs`（范围 1 至 100，默认 1）是轮次号之差，并非固定秒数。第 40 轮入队后，各后续子网轮次下链上的队列流转与清理行为依次为：[^window]

| 子网轮次 `cur_epoch` | 处理批次 `reveal_epoch` | 清理阈值 | 结局分类 | 链上行为 |
|---:|---:|---:|---|---|
| 41 | 39 | `< 39` | 等待到期 | 留在 `TimelockedWeightCommits(_, 40)` 队列中等待 |
| 42（第 1 块，脉冲未到） | 40 | `< 40` | 缺签名留队重试 | `Pulses(round)` 返回 `None`，推入 `unrevealed` 并写回第 40 批，下一块继续重试 |
| 42（第 180 块，脉冲已到，校验失败） | 40 | `< 40` | 校验失败直接丢弃 | 解密后若 `hotkey` 不符、许可失效、UID 越界或 `version_key` 过期，直接跳过，不再写回队列 |
| 42（第 180 块，脉冲已到，校验通过） | 40 | `< 40` | 成功揭示 | 写入 `Weights`，发出 `TimelockedWeightsRevealed` |
| 43（首块） | 41 | `< 41` | 跨窗口过期清理 | 第 40 批满足 `40 < 41`，整批未揭示记录永久删除 |

### `LastUpdate` 在入队时即更新的影响

`do_commit_timelocked_weights` 在密文入队时就会调用 `set_last_update_for_uid(netuid_index, neuron_uid, commit_block)`，而 `internal_set_weights` 在开启提交揭示时跳过了末尾的 `LastUpdate` 更新。[^last-update]

入队即刷新活跃度可防止验证者在等待揭示期间被误判为离线，但单凭链上 `LastUpdate` 已无法区分“仅密文入队、揭示时因校验失败被丢弃”与“新权重已成功落盘”。核实一次权重提交是否真正生效，须同时查验入队事件 `TimelockedWeightsCommitted`、揭示成功事件 `TimelockedWeightsRevealed` 及目标机制的 `Weights` 存储行。

### 结算延期时的自动揭示时序

沿用第 40 轮提交、延迟 2 轮（目标第 42 轮脉冲）的算例。设区块 999 结束时链上已写入脉冲轮次 41，区块 1,000 原定触发该子网结算，因当块并发结算配额耗尽而顺延至区块 1,001，且所需第 42 轮脉冲在区块 1,000 前已到达：[^schedule]

| 区块 | 调度器判定状态 | 自动揭示执行动作 |
|---|---|---|
| 999 | 尚未到期，按第 41 轮看 | 目标为 39，第 40 批继续等 |
| 1,000 | 已到期，排入延期集合 | 整个子网跳过，连第 40 批都没有取出 |
| 1,001 | 到期且获分配名额 | 预读为 42，逐机制取第 40 批，随后进入结算 |
| 1,002 | 假设上一块结算成功，本块仍处于第 42 轮 | 目标仍为 40，已成功揭示的条目不再重复写入 |

核对批次号时需区分两处递增时点：读取当前轮次的辅助函数一旦判定本区块已达结算条件，会在存储计数基础上预先加 `1` 返回；而轮次计数加 `1` 实际写回存储，则发生在自动揭示之后的结算阶段。若某子网在该块因单块结算上限被延期，自动揭示会一并跳过，顺延至区块 `1,001` 执行时不会重复跳轮。

如果两套机制共用这个 tempo，目标批次号都为 40，队列却各自存放。同一块中，第一套可以写入新票，第二套仍可能等待自己的脉冲。查不到某一行时，先查[是否轮到这个子网](../start/one-tempo.md#子网结算错峰与延期调度)，再查机制编号、目标批次和这一笔的揭示结果。

[^schedule]: 源码：[v602 块内执行顺序](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/block_step.rs#L20-L38)、[延期集合](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/run_coinbase.rs#L520-L545)、[跳过延期子网](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/block_step.rs#L183-L195)、[轮次预读](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/weights.rs#L1664-L1679)、[逐机制选批](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/reveal_commits.rs#L39-L89)。

## 成果承诺与频道费用（`pallets/commitments`）

`pallets/commitments` 供矿工和子网参与者登记非权重元数据（模型哈希、Hugging Face 仓库、评测端点等），与权重提交揭示完全独立。

### 普通承诺与 `ResetBondsFlag`

调用 `set_commitment(netuid, info)` 由已注册的 `hotkey` 签名，手续费标记为 `Pays::No`（受每轮 `MaxSpace` 空间配额限制，默认 3,100 字节，每次提交至少计 100 字节）。子网主在主机制 0 号频道启用销毁费用后，`validate_set_commitment` 会返回 `FreeCommitmentDisabled`，调用方须改走付费频道接口。[^comm-legacy]

`CommitmentInfo` 的 `Data` 枚举支持 `Raw`（上限 128 字节）、`BigRaw`（上限 512 字节）、四种 32 字节哈希、`TimelockEncrypted`（上限 1,024 字节，由 `on_initialize` 在目标 Drand 脉冲到达后自动解密并写入 `RevealedCommitments`；解密失败则转为 `TimelockRevealFailed` 留档且不再重试）以及特殊标志 `ResetBondsFlag`。若 `info.fields` 包含 `ResetBondsFlag`，链会触发 `ResetBondsOnCommit::on_metadata_commitment` 调用 `reset_bonds_for_subnet`：仅在子网开启 `BondsResetOn` 且采用 `Yuma` 共识（Null 子网跳过）时，遍历该子网全部机制，把所有验证者 `Bonds` 向量中指向该提交者 UID 的条目清零，用于矿工更新模型后让验证者重新积累历史份额。[^comm-types]

### v494 频道承诺与动态销毁费用

`v494`（2026-11-21）新增 `set_commitment_to(netuid, mecid, channel, hotkey, info, max_burn)`（SDK 封装为 `SetChannelCommitment`），引入按 `(netuid, mecid, channel)` 隔离的频道命名空间。两套承诺接口的规则差异如下：[^comm-channel]

| 对比项目 | 普通承诺 `set_commitment` | 频道承诺 `set_commitment_to` |
|---|---|---|
| 签名与付费账户 | 已注册 `hotkey` 签名，成功执行免交易费（`Pays::No`） | 拥有该 `hotkey` 的 `coldkey` 签名，支付交易费、押金与销毁费 |
| 命名空间与标志 | 单子网每 hotkey 仅一条 `CommitmentOf`；允许携带 `ResetBondsFlag` | 按 `(netuid, mecid, channel)` 隔离，互不覆写；禁止携带 `ResetBondsFlag` |
| 限流机制 | 受每轮 `MaxSpace` 字节配额约束；0 号频道开收费后禁用 | 免费频道受 `MaxSpace` 约束；开启销毁费的频道跳过字节配额，按动态销毁价限流 |

同一付费频道内的所有提交者共享动态销毁报价。子网主可为单个 `(netuid, mecid, channel)` 配置 `min_burn`、`max_burn`、`half_life` 与 `increase_mult`；报价采用惰性衰减（读取时按距上次更新的块数 `Δb` 折算）与成交涨价，与子网注册费共用同一套 Q32 定点算法：[^comm-burn]

```text
当前执行价 P_now  = clamp(P_stored × 0.5^(Δb / half_life), min_burn, max_burn)
提交后新价 P_next = clamp(P_now × max(increase_mult, 1),   min_burn, max_burn)
```

`max_burn` 是滑点限价，并非额外小费：执行时若 `P_now <= max_burn`，只扣除 `P_now`（通过兑换池买回并回收 alpha，TAO 不退还），差额留在用户账户；若排队期间他人提交把价格推高至超过 `max_burn`，交易返回 `BurnPriceLimitExceeded` 失败。

以 `min_burn = 0.10 TAO`、`max_burn = 10 TAO`、`half_life = 360` 块、`increase_mult = 1.26` 为例，同一频道连续操作的报价与扣费变化如下：

| 区块 | 距上次更新 `Δb` | 操作与限价 `max_burn` | 计算过程与执行价 `P_now` | 结果与更新后存储价 |
|---:|---:|---|---|---|
| 10,000 | 0 | 甲提交，`max_burn = 0.25` | `P_now = 0.20 <= 0.25` | 实扣 `0.20 TAO`，涨价至 `0.20 × 1.26 = 0.252 TAO` |
| 10,001 | 1 | 乙提交，`max_burn = 0.25` | `0.252 × 0.5^(1/360) ≈ 0.251515 > 0.25` | 失败（`BurnPriceLimitExceeded`），价格不变 |
| 10,360 | 360 | 无人提交，查询报价 | `0.252 × 0.5^(360/360) = 0.126` | 当前报价回落至 `0.126 TAO` |
| 10,720 | 720 | 无人提交，查询报价 | `0.252 × 0.25 = 0.063 < 0.10` | 触底钳位至 `min_burn = 0.10 TAO` |

## 提交揭示四代沿革

| 版本 | 发布标签与日期 | 核心机制 | 解决的问题 | 遗留限制 |
|---|---|---|---|---|
| CRv1 | `v1.1.1`（2024-06-11） | 单槽 `BlakeTwo256` 摘要，固定块间隔（默认 1,000 块） | 首次隐藏待上链权重 | 单槽跨轮覆写、与 `tempo` 错位、丢盐作废、选择性弃权 |
| CRv2 | `v1.1.7`（2024-11-05） | `VecDeque` 10 槽队列，按 `RevealPeriodEpochs` 对齐轮次 | 支持跨轮流水线提交与批量揭示 | 仍需手动发第二笔交易，丢盐与选择性弃权未解 |
| CRv3 | `v1.2.2`（2024-12-16） | Drand Quicknet BLS12-381 IBE 时间锁自动揭示 | 消除丢盐与选择性弃权 | 载荷不含 `hotkey`，存在原样复制密文攻击与早期客户端随机性漏洞 |
| CRv4 | `v3.2.4`（2025-08-12）、`v3.2.5`（2025-08-19） | `WeightsTlockPayload` 封入 `hotkey`，默认版本升至 4，加 `commit_block` 列掩码 | 封堵密文原样复制与新注册席位继承旧权重 | 依赖 Drand 脉冲按时入链；矿工排名不变时延迟本身无法拉开差距 |

## 链上状态核查

使用 Python SDK 读取当前已入链的最新 Drand 轮次、某子网待揭示密文队列及矿工公开承诺：

```python
import bittensor as bt

sub = bt.Subtensor(network="finney")
last_round = sub.substrate.query("Drand", "LastStoredRound").value
# 读取子网 1 主机制（netuid_index = 1）各轮待揭示队列条目数
pending = [
    (epoch.value, len(commits.value))
    for epoch, commits in sub.substrate.query_map("SubtensorModule", "TimelockedWeightCommits", [1])
]
# 读取子网 1 全部已公开的普通承诺（hotkey -> 明文字符串）
commits_map = sub.get_all_commitments(netuid=1)
print("Drand round:", last_round, "pending batches:", pending, "commitments:", len(commits_map))
```

## MEV 防护与限价单

权重之外，质押兑换交易也可在交易池阶段通过后量子加密防抢跑，或通过链上限价单与联动订单执行。详见 [MEV 防护与限价单](mev-and-orders.md)。

## 来源

- 官方：[Validating](https://www.bittensor.com/docs/guides/validating)、[Timelock 指南](https://www.bittensor.com/docs/guides/timelock)、[揭示周期参数](https://www.bittensor.com/docs/hyperparameters/commit-reveal-period)、[V494 发布页](https://www.bittensor.com/releases/v494-upgrade)、[V495 发布页](https://www.bittensor.com/releases/v495-upgrade)、[Drand Quicknet 发布说明](http://docs.drand.love/blog/2023/10/16/quicknet-is-live)
- 三方：[Battle-testing Yuma3（Inference Labs，2025-08-14）](https://inference-labs.medium.com/battle-testing-yuma3-a8136c797d1f)
- 源码：[`v602` `pallets/drand`](https://github.com/RaoFoundation/subtensor/tree/v602/pallets/drand)、[`v602` `reveal_commits.rs`](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/reveal_commits.rs)、[`v602` `pallets/commitments`](https://github.com/RaoFoundation/subtensor/tree/v602/pallets/commitments)

[^versions]: 源码：[v1.2.2 两类队列并存](https://github.com/RaoFoundation/subtensor/blob/v1.2.2/pallets/subtensor/src/lib.rs#L1305-L1332)、[v3.2.4 新旧载荷定义](https://github.com/RaoFoundation/subtensor/blob/v3.2.4/pallets/subtensor/src/coinbase/reveal_commits.rs#L14-L35)、[v3.2.5 默认版本改为 4](https://github.com/RaoFoundation/subtensor/blob/v3.2.5/pallets/subtensor/src/lib.rs#L774-L777)、[v602 手动揭示队列核验](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/guards/check_weights.rs#L279-L307)。
[^drand-config]: 源码：[v602 Quicknet 链哈希与保留常量](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/drand/src/lib.rs#L91-L98)、[v602 默认信标参数（period=3、genesis_time=1,692,803,367）](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/drand/src/lib.rs#L202-L230)。
[^drand-verify]: 源码：[v602 `QuicknetVerifier` 随机数摘要与配对校验](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/drand/src/verifier.rs#L64-L110)、[v602 `write_pulse` 逐轮递增约束与旧脉冲清理](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/drand/src/lib.rs#L343-L421)、[`prune_old_pulses`](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/drand/src/lib.rs#L739-L756)。
[^commit-entry]: 源码：[v602 密文大小与每 hotkey 上限常量](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/lib.rs#L120-L128)、[`ensure_timelocked_commit_size`](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/weights.rs#L189-L205)、[v602 时间锁提交入队](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/weights.rs#L583-L672)。
[^reveal-flow]: 源码：[v602 逐块调度与延期跳过](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/block_step.rs#L183-L196)、[v602 取批次、解密与重新入队](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/reveal_commits.rs#L39-L137)、[写入权重与事件](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/reveal_commits.rs#L188-L207)。
[^payload-diff]: 源码：[v602 新旧载荷结构](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/reveal_commits.rs#L19-L35)、[解码与 `hotkey` 身份核对及回退分支](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/reveal_commits.rs#L142-L183)。
[^il-yuma3]: 三方，单一来源：[Battle-testing Yuma3（Inference Labs，2025-08-14）](https://inference-labs.medium.com/battle-testing-yuma3-a8136c797d1f) 披露了 SN2 实测中的提前解密、密钥随机性缺陷与密文原样复制问题，对应 `bittensor v9.9.0` 与 `subtensor v3.2.4` 修复。
[^weight-checks]: 源码：[v602 `internal_set_weights` 全部校验项](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/weights.rs#L1154-L1274)。
[^col-mask]: 源码：[v602 结算期 `commit_block < block_at_registration` 列掩码](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/epoch/run_epoch.rs#L874-L920)。
[^window]: 源码：[v602 揭示延迟范围 `1..=100`](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/lib.rs#L433-L435)、[v602 轮次计数与过期判断](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/weights.rs#L1645-L1708)、[缺签名写回 `unrevealed` 与过期清除](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/reveal_commits.rs#L53-L89)。
[^last-update]: 源码：[v602 入队即更新 `LastUpdate`](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/weights.rs#L631-L668)、[开启提交揭示时写入阶段跳过更新 `LastUpdate`](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/weights.rs#L1271-L1274)。
[^comm-legacy]: 源码：[v602 `MaxSpace` 默认 3,100 与 `set_commitment`](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/commitments/src/lib.rs#L521-L620)、[`validate_set_commitment` 禁用免费接口与配额检查](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/commitments/src/lib.rs#L976-L1026)。
[^comm-types]: 源码：[v602 `Data` 枚举与字节上限常量](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/commitments/src/types.rs#L41-L74)、[1,024 与 512 字节常量](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/commitments/src/types.rs#L420-L422)、[`ResetBondsOnCommit` 绑定](https://github.com/RaoFoundation/subtensor/blob/v602/runtime/src/lib.rs#L1410-L1419)、[`reset_bonds_for_subnet` Yuma 条件与清零循环](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/epoch/run_epoch.rs#L1950-L1987)。
[^comm-channel]: 源码：[v602 `set_commitment_to` 入口与扣款事件](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/commitments/src/lib.rs#L641-L708)、[`put_channel_commitment` 禁 `ResetBondsFlag` 与免费/付费分支](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/commitments/src/lib.rs#L1060-L1151)。官方：[V494 发布页](https://www.bittensor.com/releases/v494-upgrade)。
[^comm-burn]: 源码：[v602 `CommitBurnInterface` 扣款与涨价调用](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/registration.rs#L15-L84)、[`get_commit_burn` 惰性半衰期衰减与 `bumped_registration_price`](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/registration.rs#L958-L1040)。
