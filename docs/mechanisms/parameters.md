# 参数速查

> **状态**：快照，随时会变  
> **核对**：主网区块 9,790,995，测试网区块 8,729,347（2026-12-24）  
> **相关**：[官方文档与代码不一致处](../reference/docs-vs-code.md)、[治理与升级](governance.md)

全网参数由管理密钥修改，子网参数大部分由子网主修改。1 天 = 7,200 块。重新读取用 `tools/params.py`，单个子网用 `btcli query subnet-hyperparameters --netuid <n>`。

## 全网参数

### 发行与份额

| 存储项 | 主网 | 测试网 | 说明 |
|---|---:|---:|---|
| `TotalIssuance` | 11,864,427.56 TAO | 约 1,880 万 | 决定减半 |
| 实际每块发行 | 0.5 | 按发行量算 | `BlockEmission` 存储仍是旧值 1，不要用 |
| `TaoWeight` | 0.18 | 0.018 | 根网 TAO 折算 |
| `SubnetMovingAlpha` | 0.0003 | 0.000003 | 慢线速度 |
| `EmissionBarRank` | 48 | 32 | 价格门槛名次 |
| `EmissionGateExponent` | 3 | 3 | 门槛陡峭度 |
| `EmissionGateBar` | 0.565% | 2.10% | 当前门槛占比 |
| `FlowPriceMaturityLambda` | 1 | 0 | 资金成熟度折扣 |
| `FlowMaturityRate` / `FlowDecayRate` | 216,000 / 432,000 块 | 同 | 成熟与衰减时钟 |
| `FlowGateEnabled` | 关 | 关 | 资金流门槛 |
| `PoolLiquidityTaxBps` | 1,800（18%/年） | 0 | 池税 |

### 子网注册

| 存储项 | 主网 | 测试网 |
|---|---:|---:|
| `SubnetLimit` | 160 | 1,024 |
| `TotalNetworks`（含根网） | 144 | 771 |
| `NetworkImmunityPeriod` | 432,000 块 | 864,000 块 |
| `NetworkMinLockCost` | 1 TAO | 1 TAO |
| `NetworkLastLockCost` | 115.94 TAO | 1 TAO |
| `NetworkLockReductionInterval` | 28,800（实际按一半，14,400） | 100 |
| `NetworkRateLimit` | 10,800 块 | 720 块 |
| `StartCallDelay` | 0 | 0 |

<figure class="diagram proportion">
  <strong>主网子网名额 · 不含根网</strong>
  <div class="segments" aria-hidden="true"><i style="flex: 143"></i><i style="flex: 17"></i></div>
  <div class="legend">
    <span>已用 <b>143</b></span>
    <span>剩余 <b>17</b></span>
  </div>
  <figcaption>区块 9,790,995。总网络数 144 含根网，计算 160 个子网名额的使用量时要先减 1。</figcaption>
</figure>

### 质押、验证与信念

| 存储项 | 主网 | 测试网 |
|---|---:|---:|
| `StakeThreshold` | 1,000 | 0 |
| `MaxDelegateTake` | 18% | 18% |
| `TxDelegateTakeRateLimit` | 216,000 块 | 216,000 块 |
| `MaxMechanismCount` | 8 | 2 |
| `MaxEpochsPerBlock` | 2 | 8 |
| `MaturityRate`（信念） | 311,622 块 | 934,866 块 |
| `UnlockRate`（解锁） | 934,866 块 | 934,866 块 |
| `SubnetEmissionWeightsRateLimit` | 360 块 | 360 块 |
| `AdminFreezeWindow` | 10 块 | 10 块 |
| `OwnerHyperparamRateLimit` | 2 个 tempo | 2 个 tempo |

### 篮子与做空

| 项目 | 主网 | 测试网 |
|---|---:|---:|
| 单一持仓上限 | 7,865/65,535，约 12% | 4,096/65,535，约 6.25% |
| 日换手上限 | 10% | 10% |
| 单一持仓占池上限 | 10% | 10% |
| 最大滑点 | 500 bps | 200 bps |
| 做空开关 | 开 | 开 |
| 做空担保倍数 | 4 | 4 |
| 单子网可做空比例 | 20% | 50% |
| 最长持仓 | 2,628,000 块 | 50,400 块 |
| 最小名义额 | 0.25 TAO | 10 TAO |
| 做空基础年利率 / 上限 | 实测质押收益 / 200% | 实测质押收益 / 200% |
| 抵押借 TAO 开关（`IsLongingEnabled`） | 关 | 关 |
| 杠杆做多开关（`IsBuyLongingEnabled`） | 开 | 关 |
| 每个 coldkey 的仓位上限 | 256 | 256 |

2026-12-26 单独复查两项做多开关（主网区块 9,805,343，测试网区块 8,743,695），读数与上表一致。两项开关分别控制[抵押借款和杠杆做多](lending.md#做多)。

## 子网参数

以下是新子网的默认值。多数参数的改动间隔是 2 个 tempo（改 `tempo` 本身固定间隔 360 块，自动锁开关没有间隔限制），结算前最后 10 块不能改。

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
| `bonds_moving_avg` | 900,000 | bonds 平滑 |
| `transfers_enabled` | 开 | alpha 转让 |
| `recycle_or_burn` | burn | 退回奖励怎么处理 |
| `owner_cut_auto_lock_enabled` | 关 | 子网主分成自动锁定 |
| `owner_immune_neuron_limit` | 1 | 至多 10 |
| `collateral_lock_share` / `drain_ratio` | 0 / 1 | 见 [注册押金](collateral.md) |
| `gamma_enabled` | 关 | 见 [Gamma](gamma.md) |
| `min_difficulty`、`adjustment_alpha` | | 工作量证明难度相关 |

拆分向量另用 `btcli subnets emission` 修改，见 [子网内部拆分](emission-split.md)。

### 只有根权限可改

`kappa`、`max_weights_limit`、`weights_rate_limit`（100 块）、`max_validators`（64）、`adjustment_interval`、`subnet_emission_enabled`。`max_weights_limit` 目前没有对应的设置调用。

## 来源

- 链上：公开 RPC 直接读取存储
- 官方：[Hyperparameters](https://www.bittensor.com/docs/hyperparameters)，[`sudo/mainnet.toml`](https://github.com/RaoFoundation/subtensor/blob/v602/sudo/mainnet.toml)
