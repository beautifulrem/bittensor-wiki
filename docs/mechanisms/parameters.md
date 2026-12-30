# 参数速查

> **状态**：快照（随链上治理与超参数调用动态更新）<br>
> **核对**：主网 9,829,430，测试网 8,767,776，均为 v603（2026-12-29 15:20:12 UTC）<br>
> **相关**：[官方文档与代码不一致处](../reference/docs-vs-code.md)、[治理与升级](governance.md)

subtensor 的链上超参数分为全局存储参数与子网级超参数两类，当前数值取自运行时 `v603` 在 Finney 主网（区块 9,829,430）与测试网（区块 8,767,776）的链上实测快照（按每块 12 秒折算，1 天约 7,200 块）。全局参数由链级管理密钥（`sudo`）修改，子网级超参数除少数根权限保留项外由各子网主调整；批量刷新全网快照可运行仓库内的 `tools/params.py`，查询单网配置可执行 `btcli query subnet-hyperparameters --netuid <n>`。

## 跨工具读数对齐与缓存刷新

`tools/params.py` 适合批量拉取近期参数，但脚本先读取最新区块高度再并发查询各存储项，未将该区块哈希绑定到每笔 RPC 请求，因此输出顶部的区块号仅代表采样起点，不能保证整表来自同一区块状态快照；部分运行时开关（如 `PriceGateEnabled`）也未列入脚本默认输出，须单独查询。[^gatefield]

| 核查目标 | 应锁定的链上状态 | 交叉核验方法 |
|---|---|---|
| 指定区块的参数开关状态 | 固定同一网络、区块哈希和运行时版本 | 用[归档节点示例](#子网实际采用的共识)中的同一区块视图读取各存储项 |
| 单区块净增发行量 | 同一条链上的目标块与父块 | 取[两块发行计数之差](../reference/block-audit.md#总发行增量与双账本恒等式)，并核对当块回收事件 |
| 权重矩阵单行有效性 | 结算前的许可、行更新高度与目标注册块 | 对照[五道前置过滤规则](yuma.md#权重矩阵的五道前置过滤)，不直接套用结算后新许可 |
| 运行时升级的实际生效高度 | 写入新代码的区块及其后首个执行块 | 对照[升级事件与版本记录](governance.md#运行时切换的三项核对信号) |

例如全网参数中的 `EmissionBarRank = 48` 是配置项，`EmissionGateBar ≈ 0.5119%` 是缓存值。即使从同一区块重新排序，得到的第 48 项不同，也要先查[上次刷新时间](subnet-share.md#价格门槛的-360-块缓存周期)，再判断公式是否有误。不同网络还需各取自己的区块，不能把主网高度用于测试网。

[^gatefield]: 源码：[v602 价格与流量开关的读取位置](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/subnet_emissions.rs#L437-L455)。实际查询字段见仓库根目录下的 `tools/params.py`。

## 全网参数

### 发行与份额

| 存储项 | 主网 | 测试网 | 说明 |
|---|---:|---:|---|
| `TotalIssuance`，TAO | 11,883,645.06 | 18,821,097.18 | 决定减半（主网累计已销毁 `TotalTaoBurned` 达 13,415.64 TAO） |
| 实际每块发行 | 0.5 | 按发行量算 | `BlockEmission` 存储仍是旧值 1，现行铸币不再读取 |
| `TaoWeight` | 0.18 | 0.018 | 根网 TAO 折算 |
| `SubnetMovingAlpha` | 0.0003 | 0.000003 | 慢线速度 |
| `EmissionBarRank` | 48 | 32 | 价格门槛名次 |
| `EmissionGateExponent` | 3 | 3 | 门槛陡峭度 |
| `EmissionGateBar` | 0.5119% | 1.9092% | 当前门槛占比 |
| `FlowPriceMaturityLambda` | 1 | 0 | 资金成熟度折扣 |
| `FlowMaturityRate` / `FlowDecayRate` | 216,000 / 432,000 块 | 同 | 成熟与衰减时钟 |
| `PriceGateEnabled` | 开 | 开 | 价格门槛 |
| `FlowGateEnabled` | 关 | 关 | 资金流门槛 |
| `PoolLiquidityTaxBps` | 1,800（18%/年） | 0 | 池税 |

### 子网注册

| 存储项 | 主网 | 测试网 |
|---|---:|---:|
| `SubnetLimit` | 160 | 1,024 |
| `TotalNetworks`（含根网） | 146 | 817 |
| `NetworkImmunityPeriod` | 432,000 块 | 864,000 块 |
| `NetworkMinLockCost` | 1 TAO | 1 TAO |
| `NetworkLastLockCost` | 147.66 TAO | 1 TAO |
| `NetworkLockReductionInterval` | 28,800（实际按一半，14,400） | 100 |
| `NetworkRateLimit` | 10,800 块 | 720 块 |
| `StartCallDelay` | 0 | 0 |

`TotalNetworks` 包含根网（`netuid 0`），核算非根子网占用名额时须先减 1：区块 `9,829,430` 已注册 145 个非根子网，剩余 15 个空位。

### 质押、验证与信念

| 存储项 | 主网 | 测试网 |
|---|---:|---:|
| `StakeThreshold` | 1,000 | 0 |
| `MaxDelegateTake` | 18% | 18% |
| `TxDelegateTakeRateLimit` | 216,000 块 | 216,000 块 |
| `MaxMechanismCount` | 8 | 2 |
| `MaxEpochsPerBlock` | 2 | 8 |
| `CommitRevealWeightsVersion` | 4 | 4 |
| `MaturityRate`（信念） | 311,622 块 | 934,866 块 |
| `UnlockRate`（解锁） | 934,866 块 | 934,866 块 |
| `SubnetEmissionWeightsRateLimit` | 360 块 | 360 块 |
| `AdminFreezeWindow` | 10 块 | 10 块 |
| `OwnerHyperparamRateLimit` | 2 个 tempo | 2 个 tempo |

### 篮子与做空

| 项目 | 主网 | 测试网 |
|---|---:|---:|
| 单一持仓上限 | 65,535/65,535，100%（区块 9,814,877 由约 12% 放宽） | 4,096/65,535，约 6.25% |
| 日换手上限 | 10% | 10% |
| 单一持仓占池上限 | 10% | 10% |
| 最大滑点 | 500 bps | 200 bps |
| 做空开关 | 开 | 开 |
| 做空担保倍数 | 2（区块 9,814,877 由 4 下调） | 4 |
| 单子网可做空比例 | 20% | 50% |
| 做空和做多的到期窗口起点 | 2,628,000 块 | 50,400 块 |
| 最小名义额 | 0.25 TAO | 10 TAO |
| 做空基础年利率 / 上限 | 实测质押收益 / 100%（区块 9,814,877 由 200% 下调） | 实测质押收益 / 200% |
| 做空最短计息期（`FlowShortMinHold`） | 0 块（区块 9,814,877 由 50,400 块清零） | 50,400 块 |
| 抵押借 TAO 开关（`IsLongingEnabled`） | 关 | 关 |
| 杠杆做多开关（`IsBuyLongingEnabled`） | 开 | 关 |
| 单子网做多可借比例 | 10% | 50% |
| 做多抛售担保系数 | 75% | 100% |
| 做多基础年利率 / 上限 | 18% / 18% | 18% / 200% |
| 定期扣息窗口 | 1,800 块 | 1,800 块 |
| 每个 coldkey 的仓位上限 | 256 | 256 |

两项做多开关分别独立控制[现金抵押借款与杠杆买入做多](lending.md#做多)；仅凭 `open_buy_long` 处于开启状态，不能推断链上允许抵押 alpha 借出自由支配的 TAO。

### 交易、Gamma 与账户安全

| 存储项或常量 | 主网 | 测试网 | 说明 |
|---|---:|---:|---|
| `DefaultFeeRateStore` | 33 | 33 | 后备兑换费率，`33 / 65,535 ≈ 0.0504%` |
| `RemovalMode` | Burn | Burn | v508 起的全局 TAO 移除模式 |
| `GammaEnabled` / `TAO_USD_PRICE_MAX_AGE` | 开 / 300 块 | 开 / 300 块 | 全网 Gamma 开关与预言机喂价有效期 |
| `LimitOrdersEnabled` / `MaxOrdersPerBatch` | 开 / 100 | 开 / 100 | 链上限价单开关与单批上限 |
| `LimitOrdersLinkedOutputTtl` | 180 天 | 180 天 | 联动订单产出记录保留时长 |
| `HashedAccountRegistrationDeposit` | 0.2 TAO | 0.2 TAO | 哈希保护账户别名登记押金 |
| `PqKeys.EcFrozen` / `SafeMode.EnteredUntil` | 关 / `None` | 关 / `None` | 椭圆曲线紧急冻结与安全模式状态 |

## 子网实际采用的共识

三个配置存储项虽可同时读取，执行时则按严格优先级分流：先读 `SubnetEpochConsensus`，值为 `Null` 时直接走 [Null](null.md) 结算；值为 `Yuma` 时继续读 `Yuma3On`（关闭走 Yuma 2，开启走 Yuma 3），且仅在 Yuma 3 分支下才会检查 `LiquidAlphaOn`。[^branch]

| 区块 9,829,430 的配置 | 非根子网数 | 其中已启动 | 其中打开 Liquid Alpha 标志 |
|---|---:|---:|---:|
| Yuma 2 | 84 | 84 | 2 |
| Yuma 3 | 50 | 44 | 6 |
| Null | 11 | 11 | 0 |

这里的“启动”只看是否有首个发放区块。按子网计数，同一个子网有两套评分机制仍算一个。145 个子网中有 55 个把 `Yuma3On` 设为真，但其中 5 个选择了 Null。例如 SN46，单看版本号就会分错类。SN74、SN111 虽然打开了 Liquid Alpha 标志，Yuma 2 分支不会使用它。

<details>
<summary>用归档节点复算版本分布</summary>

将示例脚本保存为 `count_modes.py`，用 `uv run --no-project --with bittensor==11.3.17 python count_modes.py` 执行。程序只读公开数据，不需要钱包。脚本先输出 `spec_version`，再按 `(共识类型, Yuma3On, LiquidAlphaOn)` 汇总非根子网数量。这里统计配置，单次结算是否实际启用动态更新率还要查共识向量。

```python
import asyncio
from collections import Counter

import bittensor as bt

async def count_modes():
    block = 9_829_430
    s = bt.storage.SubtensorModule
    async with bt.Client(network="archive") as client:
        version = bt.storage.System.LastRuntimeUpgrade
        print(await client.query(version, block=block))
        networks = await client.query_map(s.NetworksAdded, block=block)
        ids = sorted(n for n, exists in networks if n != 0 and exists)

        async def read(field):
            values = []
            for start in range(0, len(ids), 48):
                keys = [[n] for n in ids[start:start + 48]]
                batch = await client.query_batch(field, keys, block=block)
                values.extend(batch)
                await asyncio.sleep(1)
            return values

        modes = await read(s.SubnetEpochConsensus)
        yc3 = await read(s.Yuma3On)
        liquid = await read(s.LiquidAlphaOn)
        print(len(ids), Counter(zip(modes, yc3, liquid, strict=True)))

asyncio.run(count_modes())
```

本次读数中，Yuma 的四组 `(关, 关)`、`(关, 开)`、`(开, 关)`、`(开, 开)` 分别为 82、2、44、6。Null 的两组 `(关, 关)`、`(开, 关)` 分别为 6、5。复查启动状态时，按同一批编号读 `FirstEmissionBlockNumber`，只保留值非空的子网。

</details>

## 子网参数

新建子网的默认超参数中，多数项目的调参冷却间隔为 2 个 tempo（修改 `tempo` 本身固定间隔 360 块，自动锁开关无间隔限制），且在结算前最后 10 个区块的冻结窗内禁止修改。

### 子网主可改

| 参数 | 默认 | 说明 |
|---|---:|---|
| `tempo` | 360 | 360 至 50,400 块 |
| `max_allowed_uids` | 256 | 不低于 64；Null 子网至多 2,500 |
| `immunity_period` | 5,000 | UID 免疫期 |
| `min_burn` / `max_burn` | 0.0005 / 100 TAO | 注册费上下限 |
| `burn_half_life` | 360 | 注册费半衰期 |
| `burn_increase_mult` | 1.26 | 每次注册涨价倍数 |
| `registration_allowed` | 开 | 付费注册 |
| `network_pow_registration_allowed` | 关 | 工作量证明注册 |
| `activity_cutoff_factor` | 13,889 | 约 5,000 块不提交即不活跃 |
| `serving_rate_limit` | 50 | 发布端点的间隔 |
| `commit_reveal_weights_enabled` / `period` | 开 / 1 | 见 [提交揭示](commit-reveal.md) |
| `epoch_consensus` | Yuma | 可改为 Null |
| `yuma3_enabled` / `liquid_alpha_enabled` | 开 / 关 | 见 [Yuma](yuma.md) |
| `bonds_moving_avg` | 900,000 | 固定更新率下保留旧值的比例，除以 1,000,000 |
| `liquid_alpha_consensus_mode` | Auto | [动态更新率](liquid-alpha.md)选用的参考共识轮次模式 |
| `bonds_penalty` | 65,535 | 除以 65,535 后为 1，按削平后的权重更新 bonds |
| `alpha_low`、`alpha_high` | 45,875、58,982 | 除以 65,535 后约 0.7、0.9，只用于动态更新率 |
| `alpha_sigmoid_steepness` | 1,000 | 计算曲线时除以 100 |
| `transfers_enabled` | 开 | alpha 转让 |
| `recycle_or_burn` | burn | 子网主关联席位扣回奖励的移除模式 |
| `owner_cut_auto_lock_enabled` | 关 | 子网主分成自动锁定 |
| `owner_immune_neuron_limit` | 1 | 至多 10 |
| `collateral_lock_share` / `drain_ratio` | 0 / 1 | 见 [注册押金](collateral.md) |
| `gamma_enabled` | 关 | 见 [Gamma](gamma.md) |
| `min_difficulty` | 10,000,000 | 工作量证明难度下限（初始难度同为 10,000,000，上限 `⌊2⁶⁴/4⌋`） |
| `adjustment_alpha` | 0 | 早期工作量证明难度平滑权重残留字段（v602 改按 `burn_increase_mult` 与 `burn_half_life` 调难度） |

拆分向量另用 `btcli subnets emission` 修改，见 [子网内部拆分](emission-split.md)。

### 只有根权限可改

`kappa`、`max_weights_limit`、`weights_rate_limit`（100 块）、`max_validators`（64）、`adjustment_interval`、`subnet_emission_enabled`。`max_weights_limit` 目前没有对应的设置调用。

## 来源

- 链上：公开 RPC 直接读取存储
- 官方：[Hyperparameters](https://www.bittensor.com/docs/hyperparameters)，[`sudo/mainnet.toml`](https://github.com/RaoFoundation/subtensor/blob/v602/sudo/mainnet.toml)

[^branch]: 源码：[共识与版本字段](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/rpc_info/subnet_info.rs#L567-L581)、[结算分支](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/epoch/run_epoch.rs#L930-L1128)、[初值](https://github.com/RaoFoundation/subtensor/blob/v602/runtime/src/lib.rs#L1465-L1525)、[注册时显式设值](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/subnet.rs#L565-L582)。链上：表头快照，按 `NetworksAdded` 过滤非根子网。
