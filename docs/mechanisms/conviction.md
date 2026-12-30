<script setup lang="ts">
import LockLab from "../.vitepress/theme/LockLab.vue"
</script>

# 信念锁与易主

> **状态**：现行。锁定功能 2026-05-28 随运行时 411 上线，易主规则 2026-07-16 随 v432 上线，现行门槛 v447 起（2026-08-14）  
> **核对**：v602 源码；主网参数读于区块 9,805,628（2026-12-26）
> **相关**：[接管成本之争](../events/2026-08-takeover-cost.md)、[Covenant 退出](../events/2026-04-covenant-exit.md)

**信念锁**（conviction lock）允许子网 alpha 持有人锁定质押仓位，按指数时间常数逐步积累链上**信念值**（conviction）；锁定功能于 2026 年 5 月（`v411`）上线，现行易主门槛在 7 月（`v432`）至 8 月（`v447`）定型。在建网满一年（`2,629,800` 块）的非根子网上，若排名第一的单个目标 `hotkey` 信念值严格超过合格流通 alpha 的 `18%`，且绑定有效外部 `coldkey`、通过席位校验（未注册时须自动注册成功），运行时会在结算块移交超参数控制权与子网主分成，供外部持币人在原团队离场或停更后从链上接手。

## 锁定

每个 `coldkey` 在单个子网内至多持有一把信念锁，且只能指向一个目标 `hotkey`；后续追加锁量只能叠加在同一目标上。锁定划定的是质押余额的不可撤出下限，处于锁期内的 alpha 照常累积验证者分红，也可更换质押的目标验证者。新建信念锁默认为按指数衰减的衰减锁，也可切换为不随时间缩减的永久锁；将永久锁改回衰减锁会在链上发出公开事件，外部观察者可即时获知解锁意向。

| 参数 / 存储常量 | 主网数值（区块 9,805,628） | 作用 |
|---|---|---|
| `MaturityRate` | 311,622 块（约 43 天） | 信念值向锁定量逼近的时间常数 |
| `UnlockRate` | 934,866 块（约 130 天） | 衰减锁剩余锁定量的自然衰减时间常数 |
| 子网年龄下限 | 2,629,800 块（满 1 年） | 触发信念锁易主检查的最短建网时长 |
| 单 hotkey 易主门槛 | 严格大于合格 alpha 的 18% | 排名第一的单个 hotkey 必须独自跨过的信念阈值 |
| 空记录清理阈值 | 锁定量与信念值均 `< 100` rao | 低于该双阈值时存储项视为可清理空记录 |

永久锁的信念值从零起步，按指数逐步接近锁定量：

```text
c = m − (m − c₀) × e^(−Δt / 311,622)
```

311,622 块约合 43 天：锁满 43 天获得约 63.2% 信念权重，满三个月约 88%。衰减锁在累积信念的同时锁定量自身也在衰减，新锁的信念值在 43 天时约为初始锁量的 52.3%，约三个月时达峰值 56.7%，随后回落。锁向现任子网主自身 hotkey 的仓位属于例外，新增锁量即时全额计为信念值。

### 衰减锁同时改变两个数

设锁定 100 枚 alpha，初始信念为 0，指向普通 `hotkey` 且中途不追加；代入本页快照参数，解锁时间常数为 934,866 块，成熟时间常数为 311,622 块（恰为 3∶1），记经过的块数为 `t` 并忽略取整：[^decay]

```text
剩余锁定量 = 100 × exp(−t / 934866)
信念值 = 150 × [exp(−t / 934866) − exp(−t / 311622)]
```

| 经过时间 | 衰减锁剩余锁量 | 衰减锁信念值 | 永久锁剩余锁量 | 永久锁信念值 |
|---|---:|---:|---:|---:|
| 起点 | 100 | 0 | 100 | 0 |
| 311,622 块 | 71.65 | 52.30 | 100 | 63.21 |
| 623,244 块 | 51.34 | 56.71 | 100 | 86.47 |

<LockLab />

在第二段窗口内，衰减锁的剩余锁量已降至 `51.34`，信念值却继续爬升至 `56.71`；时间继续拉长后，两项指数因子同步衰减趋零，信念值随后回落。**信念得分**与**剩余锁量**在链上分属两项独立状态，不能互相折算。

同一份质押的各模块占用按不同规则叠加：注册押金（`Collateral`）与信念锁互斥扣减可用额，假设持有 100 alpha、注册押金占 20、信念锁剩 50 且无其他占用，则最多还能追加 30（普通 hotkey 原有信念保留、新加的 30 从零积累，指向现任子网主 hotkey 则即时计满）。借贷模块则区分仓位类型：现金抵押借款（`cash long`）拒绝使用锁定 alpha，而自 v601 起，杠杆买入做多（`buy-long`）允许直接用信念锁下的 alpha 作担保品，由独立侧表 `BuyLongLockedCollateral` 追踪锁状态。[^mass]

### 极小锁记录的清理阈值

v602 按两项指标共同判定锁记录是否小到可清理（按最小单位计，100 个单位等于 0.0000001 枚 alpha），对锁定量和信念值分别核对阈值：[^dustlock]

| 更新后的锁定量 | 信念值 | 是否视为空记录 |
|---:|---:|---|
| 99 | 99 | 是，两项都严格小于 100 |
| 100 | 0 | 否，锁定量仍在边界上 |
| 50 | 200 | 否，信念值还没降到阈值以下 |
| 0 | 100 | 否，信念值刚好等于阈值 |

上游测试从锁定 2,730 个单位开始，解锁和成熟时间参数都设为 100。过 400 块，锁定量只剩 50，信念值仍至少有 199。这时试图把锁移向另一所有者的 hotkey，按换主规则信念会清零，新状态就会落到第一行的清理区间。[^dustlock]

运行时会对比移锁前后的记录状态：若原记录仍有效且保有正锁量，跨所有者转移后新记录因信念归零，落入粉尘清理区间而整条消失，交易即回滚并报错 `AmountTooLow`（断言原锁保留、目标侧不生成新锁）。因此剩余锁量即便低于 `100`，也不能直接当作可自由转出的未锁定质押。

[^dustlock]: 源码：[v602 阈值与双重判断](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/staking/lock.rs#L15-L43)、[移锁前后比较](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/staking/lock.rs#L2172-L2197)、[自然衰减后的移锁测试](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/tests/locks.rs#L5923-L5947)。

## 易主条件

在一次成功结算中，链提取待分金额后、执行本轮评分与发放前检查易主。延期或跳过的轮次等到实际结算块再处理。同时满足三项条件时触发换主：

1. 子网注册满 2,629,800 块（1 年）。
2. 信念值最高的单个 hotkey，自身信念严格超过合格 alpha 的 18%（`合格 alpha = 池外总量 − 协议持有 − 已销毁`）。
3. 该 hotkey 绑定的所属 `coldkey` 有效，且与现任子网主不同。

门控只统计单个 hotkey 自身收到的信念总和，多人联合支持同一挑战者时须把锁全部指向该挑战者 hotkey。现任子网主没有额外否决权，防守手段是在自己的主 hotkey 上补锁更高份额（主 hotkey 锁仓瞬时成熟）。

若胜出 hotkey 尚未持有该子网 UID，链先尝试为它自动注册席位，注册成功后才改写子网主 hotkey 与 coldkey 并发出 `SubnetOwnerChanged`；中途任一步失败则整笔回滚。[^change]

<figure class="illustration">
  <strong>信念锁指数累积与链上易主三项门控</strong>
  <span class="plate"><img src="/images/conviction-handover.webp" alt="从左至右分三段：1. 对比永久锁（锁量不变，按约 43 天时间常数指数逼近 100% 信念）与衰减锁（锁量按约 130 天常数衰减，约 3 个月达 56.7% 峰值后回落，锁向现任子网主主热钥则瞬时成熟）；2. 结算块检查三项易主门控（建网满 365 天、头名单个 hotkey 信念严格超过合格流通 alpha 的 18%、绑定有效外部 coldkey 且通过席位校验）；3. 发出 SubnetOwnerChanged 并移交超参数权限与当轮已快照的子网主分成。" width="1536" height="864" loading="lazy" decoding="async" /></span>
  <figcaption>链上易主仅统计排名第一的单个 <code>hotkey</code> 信念值是否严格跨过合格流通 alpha 的 <code>18%</code>；同轮换主成功时，已快照的当轮子网主分成全额划归新任所有者。</figcaption>
</figure>

### 三版易主门槛算例

v411 已有锁定机制，但主流程里检查易主的调用当时还在注释中。v430 提案代码启用了调用，主网随 v432 执行。2026-08-14 的 v446 和 v447 又连续改了两个不同的条件。[^versions]

设某子网注册已满一年，池外总量 `1,000 alpha`、协议自持 `300`、已销毁 `200`，合格分母为 `500`；挑战者持有 `40` 信念、现任子网主持有 `30`（无其他锁仓者，双方归属不同 `coldkey` 且挑战者已在册）：

| 规则 | 门槛比较口径 | 易主判定 |
|---|---|---|
| v432、v445 | 总信念 70 与池外 1,000 的 10% 比 | 否，70 小于 100 |
| v446 | 总信念 70 与合格 500 的 10% 比 | 是，70 达标，挑战者以 40 排第一 |
| v447 至 v602 | 最高单个 hotkey 的 40 与合格 500 的 18% 比 | 否，须严格大于 90 |

在 `v446` 中，现任子网主的 `30` 信念也被并入总参评信念而推过门槛；`v447` 起仅比较头名单个 `hotkey` 自身的信念值，且恰好等于 `90` 仍不触发易主。[^quorum]

### 换主当轮的分成

设某无租约普通子网已累积 `12 alpha` 的子网主分成：结算流程先快照待发总额，随后执行信念易主检查，最后到实际划拨步骤才读取当时的 `SubnetOwner`。若当轮易主成功，这 `12` 枚分成全额划归新任子网主，不按新旧任期区块比例拆分。[^timing]

## 接管成本测算

官方在 v446 / v447 发布前后取区块 8,844,344 快照，对全部 88 个已满一年的子网，按真实兑换池滑点模拟了单笔买齐接管筹码的成本：[^study]

| 规则 | 中位成本（TAO） | 低于 1,000 TAO 的子网 | 单笔买单耗尽池可售上限的子网 |
|---|---:|---:|---:|
| v446 之前（`10% × 池外总量`，全子网总和） | 2,182 | 13 | 2 |
| v446（`10% × 合格 alpha`，全子网总和） | 1,765 | 23 | 1 |
| v447（`18% × 合格 alpha`，单 hotkey） | 3,915 | 5 | 21 |

按该区块快照，v447 规则下仍有 5 个浅池子网的估算买币成本低于 1,000 TAO，另有 21 个子网因池内可售 alpha 不足而无法靠单笔兑换买齐筹码。买齐筹码后挑战者还需等待约 43 天信念成熟，期间须承受币价波动与现任子网主即时补锁防守。

## 移锁、转让与自动锁

将信念锁改指他人名下的 hotkey 时，已积累的信念值当场清零；在同一 coldkey 名下的不同 hotkey 之间移锁则保留原信念。跨 coldkey 转让超出自由可用额的 alpha 时，锁定关系随代币一并转移；接收方账户默认拒收带锁 alpha，须先执行 `btcli conviction accept --allow` 开启接收开关。子网主可开启分成自动锁（`OwnerCutAutoLockEnabled`，默认关闭），将每轮 18% 子网主分成自动追加锁入主 hotkey；一旦子网被注销，名下全部信念锁随子网一并删除，已积累的信念不作折价补偿。

```bash
# 查询指定子网各 hotkey 的信念排名与预计达标时间
btcli query subnet-convictions --netuid 7 --json
# 查看本地钱包在各子网的信念锁仓位
btcli conviction list
```

## 实际换主案例与局限

主网可核对的一起链上换主发生在 SN3：2026-08-14（区块 8,843,504）链上发出 `SubnetOwnerChanged` 事件，时间晚于该网同年 4 月的[团队交接与机制重启](../events/2026-04-covenant-exit.md#后续)。[^sn3] 日常运行中，信念锁更常用来在链上公开子网主的锁仓规模与锁定期类型，供质押者核验运营方是否长期留守；但它无法阻止子网主停止维护链下评测代码、关闭前端服务或出售未锁定的自由份额。

## 来源

- 官方：[Conviction locks 指南](https://www.bittensor.com/docs/guides/conviction)、[Conviction normalization 发布页](https://www.bittensor.com/releases/conviction-normalization)（2026-08-14）、[V601 发布页](https://www.bittensor.com/releases/v601-upgrade)
- 源码：[`v602` `pallets/subtensor/src/staking/lock.rs`](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/staking/lock.rs)、[`v602` `run_coinbase.rs`](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/run_coinbase.rs)
- 三方：[Crucible Labs: A Model, A Vote, and A New Owner](https://cruciblelabs.substack.com/p/a-model-a-vote-and-a-new-owner)（2026-08-21）

[^sn3]: 链上事件；三方佐证：[Crucible Labs，2026-08-21](https://cruciblelabs.substack.com/p/a-model-a-vote-and-a-new-owner)。
[^study]: 官方：[Conviction normalization](https://www.bittensor.com/releases/conviction-normalization)，2026-08-14。其余规则见 [Conviction locks 指南](https://www.bittensor.com/docs/guides/conviction) 与源码 [`lock.rs`](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/staking/lock.rs)。
[^decay]: 源码：[v602 `calculate_decayed_mass_and_conviction`](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/staking/lock.rs#L293-L345)、[子网主例外](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/staking/lock.rs#L450-L474)。
[^mass]: 源码：[v602 `lock_stake_inner`](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/staking/lock.rs#L905-L949)。
[^change]: 源码：[v602 执行顺序](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/run_coinbase.rs#L591-L645)、[易主提交与撤销](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/staking/lock.rs#L1455-L1491)。
[^versions]: 源码：[v411](https://github.com/RaoFoundation/subtensor/blob/v3.4.0-411/pallets/subtensor/src/coinbase/run_coinbase.rs#L365-L373)、[v430](https://github.com/RaoFoundation/subtensor/blob/v430/pallets/subtensor/src/coinbase/run_coinbase.rs#L442-L451)、[v432 也保留了这一调用](https://github.com/RaoFoundation/subtensor/blob/v432/pallets/subtensor/src/coinbase/run_coinbase.rs#L443-L449)。
[^quorum]: 源码：[v432](https://github.com/RaoFoundation/subtensor/blob/v432/pallets/subtensor/src/staking/lock.rs#L1160-L1185)、[v445](https://github.com/RaoFoundation/subtensor/blob/v445/pallets/subtensor/src/staking/lock.rs#L1165-L1190)、[v446](https://github.com/RaoFoundation/subtensor/blob/v446/pallets/subtensor/src/staking/lock.rs#L1167-L1196)、[v447](https://github.com/RaoFoundation/subtensor/blob/v447/pallets/subtensor/src/staking/lock.rs#L1180-L1221)、[v602](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/staking/lock.rs#L1410-L1453)。
[^timing]: 源码：[v602 总调用顺序](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/run_coinbase.rs#L130-L136)、[暂存分成后检查易主](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/run_coinbase.rs#L620-L638)、[发放时读取主人](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/run_coinbase.rs#L733-L768)。
