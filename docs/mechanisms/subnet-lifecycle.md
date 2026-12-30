<script setup lang="ts">
import PriceLab from "../.vitepress/theme/PriceLab.vue"
</script>

# 子网生命周期

> **状态**：现行  
> **核对**：v602 源码；[参数速查](parameters.md)取自主网区块 9,805,628，测试网区块 8,743,980（2026-12-26）
> **相关**：[新子网成本与收支测算](../analysis/new-subnet-economics.md)、[信念锁与易主](conviction.md)、[官方文档与代码不一致处](../reference/docs-vs-code.md)

新子网从注册到淘汰涉及三个相互独立的链上时点：提交申请入队时按当块报价锁定建网费用，建网交易成交时起算 60 天主网免疫期（`432,000` 块），显式调用启动接口后才开始逐块累积排放。免疫期到期只意味着该子网进入满员替换候选集，到期当块不会自动注销。

| 参数 | 主网 | 测试网 |
|---|---:|---:|
| 名额上限（不含根网） | 160 | 1,024 |
| 免疫期 | 432,000 块，60 天 | 864,000 块 |
| 最低锁定金 | 1 TAO | 1 TAO |
| 最近一次锁定金 | 144.91 TAO | 1 TAO |
| 两次注册的最短间隔 | 10,800 块，1.5 天 | 720 块 |
| 启动等待 | 0 | 0 |
| 现有子网 | 144 | 790 |

官方子网指南里的 128 个名额、180 天免疫期、1,000 TAO 最低锁定金都是旧值。

<figure class="illustration">
  <strong>子网注册、启动与满员注销状态转移</strong>
  <span class="plate"><img src="/images/subnet-lifecycle-states.webp" alt="从左至右分四阶段：1. 按成交翻倍、每块 1/14400 线性回落的动态锁定金入队，所付锁定金成为新池初始 TAO 储备；2. 建网成交分配 netuid 并即刻起算 432,000 块（60 天）免疫期（未启动前慢线保持 0 且照常消耗免疫期）；3. 调用 start-call 写入首发块，开启 alpha 交易、慢线累积与逐块排放；4. 满 160 个非根子网且新网成交时，在已过免疫期子网中淘汰原始慢线最低者并进入分块清算。" width="1536" height="864" loading="lazy" decoding="async" /></span>
  <figcaption>60 天免疫期自建网成交起算，平滑慢线则要等显式调用 <code>start-call</code> 后才从零累积；满员替换按未打成熟度折扣的原始平滑价格升序淘汰。</figcaption>
</figure>

## 锁定金

每次注册后价格翻倍，再线性回落：

```text
每块降幅 = ⌊上次价格（rao）/ 14,400⌋
报价 = max(最低价, 2 × 上次价格 − 每块降幅 × 经过块数)
```

试算曲线按连续值估算，链上实际先取每块降幅的整数部分：例如上次成交价为 100 TAO 时，每块降 `⌊100,000,000,000 ÷ 14,400⌋ = 6,944,444` rao，若期间无人注册，经过 14,400 块后报价落到 100.0000064 TAO（尚无历史注册块时起价不翻倍）。2026 年 12 月 24 日前取样的 26 次注册中，实付锁定金介于 86 至 262 TAO 之间。[^price]

新注册的锁定金进入本子网的兑换池，成为初始 TAO。旧资料说的“注销时退款”只涉及特定时期注册的子网，取决于[按注册块分界的清算公式](#按注册块分界的清算公式)。

<PriceLab />

## 建网初始化项

建网成交时，链分配一个新的 `netuid` 并将子网主 `hotkey` 记归注册者所有，同时建立初始兑换池（TAO 侧等于实际支付的锁定金，alpha 侧按入队时记录的全网子网价格中位数折算配出，池外初始流通量为 0）并写入[参数速查](parameters.md)所列的默认超参数。链还会尝试为子网主 `hotkey` 自动关联根网验证者作为父节点；即使自动关联未成功，建网本身仍照常完成，不能将建网成功视为已从父节点借入权重。[^added]

### 编号还在清理时

v3.2.8-320 的旧流程能在注册时直接复用被注销子网的编号。v602 把清理中的编号也算作占位。假设上限为 4，已经有 3 个子网和 1 个正在清理的编号。若无人排队，新申请等这个编号即可；若已有 1 笔申请排队，这个编号已被占用，再提交新申请就需要另选可注销的子网。没有合格候选时返回 `SubnetLimitReached`。[^queue]

取缩短后的 20 块教学免疫期演示四个关键高度（主网实际参数列于页首参数表）：

| 区块 | 链上事件与状态变更 | 启动的计时或报价效果 |
|---:|---|---|
| 100 | 发出 `NetworkRegistrationQueued`，锁定金被托管，记下价格中位数 | 下一位申请人的报价已经更新 |
| 110 | 建网成功，发出 `NetworkAdded` | 开始算假设的 20 块免疫期，报价不再翻倍 |
| 118 | 主动启动，交易开启 | 首个发放块记为 119 |
| 130 | 免疫结束 | 满员注册时可以成为候选，即使一直未启动也一样 |

队首若仍缺名额，会继续等。若因其他错误建网失败，链尝试退款，退款成功才从队列撤销申请。[^process]

### 排队时的价格和建网时的价格

接前例，假设块 100 入队时记录的价格中位数为 0.025 TAO、实际托管 100 TAO，到块 110 建网时中位数已升至 0.04 TAO，建池初始储备仍按入队记录换算：[^queuedprice]

| 储备项 | 取值口径 | 本例数值 |
|---|---|---:|
| 初始 TAO 储备 | 实际支付的锁定金 | 100 TAO |
| 初始 alpha 储备 | 用入队时记录的中位数换算，最小单位向下取整 | 约 100 ÷ 0.025 = 4,000 枚 |
| 若误用建网时的中位数 | 100 ÷ 0.04 | 只会算出 2,500 枚 |

再设新编号为 7、tempo 为 360，建网时写入的 `LastEpochBlock` 为 `110 − (7 mod 360) = 103`（早于该子网的创建高度 110）：该初值仅用于错开各子网的调度起点，不能当作新网已完成首轮结算的证据，构建历史索引时须同时关联注册块高度与 `netuid`。[^queuedprice]

[^queuedprice]: 源码：[v602 保存入队信息](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/subnet.rs#L305-L337)、[队首取出建网](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/dissolution.rs#L1183-L1229)、[初始储备](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/subnet.rs#L461-L483)、[错开调度起点](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/subnet.rs#L560-L564)。

## 启动

`btcli tx start-call --netuid <n>` 打开 alpha 交易与排放。主网不设启动等待期与截止日期；由于 60 天免疫期自建网成交起算，推迟启动会直接消耗免淘汰保护期，且慢线平滑价格仅在启动后才开始从零累积。

启动后头几周 TAO 收入可能接近零，取决于能否过价格门槛。原因在 [子网份额](subnet-share.md#第一步资金成熟度折扣)：锁定金也算未成熟资金，折扣要几周才消退。

以 SN134 为例，主网区块 9,805,628 读到其在 9,660,010 注册、首个发放块为 9,763,166，两者相隔 103,156 块（按每块 12 秒折算约 14.3 天），期间已消耗免疫期的约四分之一；仅凭这两个区块高度无法推断运营方推迟启动的原因。[^start]

### 启动前后的快慢线更新差异

每块的价格更新循环遍历全部动态子网，并在读取 `FirstEmissionBlockNumber` 时分流：尚未写入首发高度的子网，只更新根网篮子价格保护所用的快线便提前返回，慢线在启动前不积累任何报价历史；调用 `start` 写入下一块高度作为首发块后，慢线才从该首发块起算年龄与步长。[^beforestart]

因此在上例中，块 110 至 117 即使观察到快线在变化，也不能把这段时间加到慢线的年龄上；这 8 块期间，建网免疫期仍照常消耗。要判断是否有排放，还得看该块是否符合[发放资格](subnet-share.md#参与-tao-分配的子网资格)。

[^beforestart]: 源码：[v602 每块更新入口](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/block_step.rs#L106-L128)、[缺少首发高度时的提前返回](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/staking/stake_utils.rs#L100-L126)、[启动时写入下一块](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/subnet.rs#L632-L660)。

## 注销

子网注销仅在两类情形下触发：总名额已满时有新子网注册成交，或管理密钥以根权限主动移除（单纯下调名额上限参数不会立即清理存量子网）。满员淘汰候选集仅限已过 60 天免疫期的子网，按**未叠加资金成熟度折扣**的原始平滑价格升序淘汰，平滑价格并列最低时优先淘汰注册更早的子网。

`NetworkRemoved` 表示已经从活跃名单移除。状态先到 `PendingDissolution`，轮到清理后进入 `Dissolving`。当块处理额度不够时，工作会延续到后面几个块。看到移除事件不代表持有人已收到清算款。[^dissolve]

1. 池中的 TAO 按持有量分给持有人与协议自持 alpha；2026-06-04（区块 8,334,450）之后注册的子网，池内储备 alpha 也计入分母，协议自持份额对应的 TAO 收回链上。
2. 持有人应得的 TAO 直接划入各自 `coldkey` 可用余额。
3. 注册押金、信念锁记录、Gamma 余额及子网超参数一并清理删除。
4. 释放出的 `netuid` 可供后续新注册子网复用，新子网所有者与历史旧子网无继承关系。

### 按注册块分界的清算公式

| 判定事项 | 分界区块条件 | 恰好在分界块注册 |
|---|---|---|
| 旧子网主能否计退款 | 注册块严格早于 6,573,966 | 不计 |
| 分配给持有人时，池内 alpha 是否计入分母 | 注册块严格晚于 8,334,450 | 不计入 |

旧子网主的退款基数按原锁定金计算，扣去累计分成按清算价折算的 TAO 额，最低为零；缺少累计分成记录时走旧算法回退，实际到账额还受尾差与可转余额约束。[^refund]

假设没有待处理的借贷和篮子仓位，可分配池额为 120 TAO。普通持有人合计 80 alpha，甲有 10，协议另有 20，池内还有 50。比较两次假设的注册日期，清算时的储备完全相同。

- 在区块 8,334,450 注册，甲分到 `120 × 10 ÷ (80 + 20) = 12` TAO。
- 晚一块注册，甲分到 `120 × 10 ÷ (80 + 20 + 50) = 8` TAO。

分界取决于注册日。实际要用结算时可分配的金额，不能直接把注销前行情页显示的市值按比例分掉。先卖出和等待清算也有不同的滑点与分母。[^pot]

## 子网主权限边界与众筹租约

子网主可修改的超参数及冷却间隔见[参数速查](parameters.md)；协议不允许子网主凭空增发 alpha、暂停持有人卖出、退回建网锁定金或阻止他人注册同类业务子网。所有权跟随子网主 `coldkey`：执行 `swap_coldkey` 会把子网所有权连同账户资产整体迁走，而更换子网主 `hotkey` 不改变所有权归属。[ORO 失窃事件](../events/2026-07-oro-theft.md)后，通行做法是将所有权 `coldkey` 迁入硬件多签，日常调参改走受限 `Owner` 代理。

建网锁定金也可通过 `pallet-crowdloan` 与子网租约（Subnet Leasing）众筹筹集：发起人设定目标金额、出资分成比例与租约期限（固定到期区块或永续），募集满额结项后由协议自动完成子网注册并建立租约记录（`SubtensorModule.SubnetLeases`）。租约存续期内，协议代理账户持有链上子网主身份，授权指定受益人调用日常参数管理，同时强制锁定 `owner` 排放槽位不低于 18% 且禁止配置跨子网 Gamma 排放份额，每轮把约定比例的子网主分成按出资份额发给众筹贡献者；定期租约到期后所有权可正式移交受益人，若租约期内子网被淘汰注销，清算所得中归属租约方的部分按出资比例退还贡献者。

## 锁定金与免疫期查询

```bash
# 查询当前开立新子网所需的实时锁定金报价
btcli query subnet-lock-cost --json
```

```python
import bittensor as bt

sub = bt.Subtensor(network="finney")
cur_block = sub.get_current_block()
immunity = sub.substrate.query("SubtensorModule", "NetworkImmunityPeriod").value
reg_at = sub.substrate.query("SubtensorModule", "NetworkRegisteredAt", [134]).value
queue = sub.substrate.query("SubtensorModule", "NetworkRegistrationQueue").value
print(f"block={cur_block}, SN134 immune_until={reg_at + immunity}, queued={len(queue or [])}")
```

## 建网前准备事项

启动主网子网前应完成七项工程准备：

1. 在测试网完整跑通席位注册、评测打分与奖励结算流程。
2. 公开验证者评测代码，写明评分公式、数据集来源与权重更新周期。
3. 联系至少一名独立外部验证者提前部署评测节点。
4. 根据目标席位规模调高 `min_burn` 或启用注册押金，防止单一主体低价占满席位。
5. 写入链上子网身份元数据（名称、代码仓库、站点与技术联络渠道）。
6. 将子网主 `coldkey` 存入硬件钱包或 2-of-3 多签，日常调参仅用 `Owner` 代理。
7. 预先确定尚无合格矿工阶段的排放处理策略（销毁、回收或保底发放）。

## 沿革

| 日期 | 变化 |
|---|---|
| 2023-10-02 | 主网开放子网，名额 12 个（发布前由 9 改为 12），同月提到 32，由根网投票分配排放 |
| 2025-02-13 | dTAO：每个子网有代币；同时取消按排放注销 |
| 2025-09-25 | v3.2.8：恢复注销，按价格排序；名额 128，免疫 4 个月 |
| 2026-10-13 | 免疫期由 120 天缩为 60 天，管理密钥直接修改 |
| 2026-11-09 至 16 | 锁定金回落加快，注册间隔缩为 1.5 天 |
| 2026-11-23 | 名额 128 改为 160，见 [事件页](../events/2026-11-limit-160.md) |

## 来源

- 源码：[`subnets/subnet.rs`](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/subnet.rs)，[`coinbase/root.rs`](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/root.rs)，[`staking/remove_stake.rs`](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/staking/remove_stake.rs)
- 官方：[Subnets](https://www.bittensor.com/docs/guides/subnets)
- 链上：区块 9,805,628 的 `SubnetLimit`、`NetworkImmunityPeriod`、`NetworkLastLockCost`、`NetworkRegistrationStartBlock` 和 `TaoInRefundDeploymentBlock`。
[^price]: 源码：[v602 `get_network_lock_cost`](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/root.rs#L303-L327)。
[^added]: 源码：[父节点与建网事件](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/subnet.rs#L514-L539)。
[^queue]: 源码：[旧版直接复用](https://github.com/RaoFoundation/subtensor/blob/v3.2.8-320/pallets/subtensor/src/subnets/subnet.rs#L177-L186)、[v602 `do_register_network`](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/subnet.rs#L260-L303)。
[^process]: 源码：[v602 入队](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/subnet.rs#L305-L337)、[队首处理](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/dissolution.rs#L1183-L1235)、[建网计时与初始储备](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/subnet.rs#L419-L484)、[建网事件](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/subnet.rs#L534-L539)。
[^start]: 源码：[v602 `do_start_call`](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/subnet.rs#L632-L660)、[`get_network_to_prune`](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/root.rs#L394-L425)。链上：`NetworkRegisteredAt`、`FirstEmissionBlockNumber`，netuid 134。
[^dissolve]: 源码：[v602 `do_dissolve_network`](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/dissolution.rs#L185-L212)、[`remove_data_for_dissolved_networks`](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/dissolution.rs#L726-L775)。
[^refund]: 源码：[v602 退款计算与实际可付上限](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/staking/remove_stake.rs#L617-L692)、[分母分界](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/staking/remove_stake.rs#L710-L753)。
[^pot]: 源码：[v602 累计实际仓位](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/staking/remove_stake.rs#L796-L815)、[按比例分配与尾差](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/staking/remove_stake.rs#L940-L1013)。
