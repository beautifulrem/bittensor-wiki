<script setup lang="ts">
import RootVoteLab from "../.vitepress/theme/RootVoteLab.vue";
</script>

# 根网投票时代

> **状态**：已失效（2023-10-02 至 2025-02-13）<br>
> **核对**：v1.2.5、v2.0.0 及归档区块，2026-12-26<br>
> **相关**：[排放规则变迁](emission-rules.md)、[参议院与早期链上治理](senate.md)、[根网与篮子](../mechanisms/root.md)、[SN28 事件](../events/2025-02-sn28-meme.md)

dTAO 之前没有子网代币。2023 年 10 月 2 日至 2025 年 2 月 13 日期间，根网（`netuid 0`）至多容纳 64 位注册验证者，按质押加权与支持度门槛（`κ = 0.5`）投票决定至多 64 个子网的 TAO 份额；质押者把 TAO 质押到验证者名下，直接按 TAO 领分红。

## 根网上线前的单网平分与人工定额

2021 年 1 月 Kusanagi 与同年 11 月重启的 Nakamoto 都只有一张全网评分图，全体矿工围绕同一类文本表征任务竞争，每块新发的 TAO 在矿工与验证者之间对半分，没有子网主分成。

2023 年 3 月 20 日迁移到 Finney 主网后，底层存储已经带有 `netuid` 编号（例如区块 100,000 时 `NetworksAdded` 只有 `netuid 3`，区块 625,765 时有 `1`、`3`、`11`，区块 1,000,000 时加入 `21`），但当时不允许外部用户自助注册子网。各网络每块拿多少 `EmissionValues` 由基金会直接设定：例如 [2023 年 6 月降发期间](../events/2023-06-miner-collusion.md)，区块 625,765 把 0.1 TAO 拆成 1 号网 `71,555,555 rao`、3 号网 `28,444,445 rao`、11 号网 `0`；到区块 764,194 恢复 1 TAO 时，又把整块额度全部拨给 1 号网。

每增加一种任务都要人工改一次拨款比例，任务种类受限，单个网络出评测漏洞还会牵连全网停发。2023 年 10 月开放自助建网时，协议引入 `netuid 0` 根网，用链上大验证者投票替代人工定额。

## 投票机制与建网锁定金规则

根网验证者提交一组子网权重，链按质押加权取共识得出子网份额；矿工、验证者、子网主按固定 `41% / 41% / 18%` 比例直接分配 TAO，排放最低的子网在免疫期满后会被新注册子网替换。

2023 年 10 月开放时名额 12 个，10 月 10 日前提到 32。首笔注册锁定 1,000 TAO，之后每注册一次翻倍、再随时间回落；10 月 10 日前最低价设为 100 TAO。[^oct]

### 64 个席位和 12 个席位

v1.2.5 的根网和参议院（Senate）分别维护名单。根网设有 64 个 UID，满员后申请者要**超过**已有成员中的最低质押才能替换。参议院的成员上限为 12，负责对三人执政团（Triumvirate）提交的链上议案表决，详见 [参议院与早期链上治理](senate.md)。根网 64 席管子网间排放分配，参议院 12 席管链级提案表决，把根网验证者统称为参议员会混淆两套权限。[^seats]

### 相同加权分下的支持度分化

以 v1.2.5 的 `root_epoch` 为例。根网默认每 `100` 块结算一次（`Tempo[0] = 100`）。链先把每位根网验证者的总质押归一化为 `S_i`，再把各席给各子网的打分行归一化为 `W_ij`，按 64 位小数定点数（`I64F64`）分三步汇总：[^votes]

```text
加权分   R_j = Σ_i (S_i × W_ij)
支持度   T_j = Σ_{i: W_ij > 0} S_i
共识系数 C_j = 1 / (1 + exp(−ρ × (T_j − κ)))
子网份额 E_j = (R_j × C_j) ÷ Σ_m (R_m × C_m)
```

| 符号 | 含义与来源 | 主网切走前读数（区块 4,920,350） | 计算作用 |
|---|---|---|---|
| `S_i` | 第 `i` 位根网验证者名下全网总质押占比 | `SubnetworkN[0] = 64` 席，总和归一为 `1` | 决定该验证者的票面分量 |
| `W_ij` | 验证者 `i` 给子网 `j` 的归一化权重 | 行和为 `1`，非负 | 表达该验证者希望拨给各子网的比例 |
| `T_j` | 给子网 `j` 投出**严格正票**（`W_ij > 0`）的验证者质押之和 | 范围 `[0, 1]` | 衡量支持面是否跨过半数门槛 |
| `κ` | `Kappa[0]`，支持度折半中点 | `32,767 / 65,535 ≈ 0.50` | `T_j = κ` 时共识系数恰好为 `0.5` |
| `ρ` | `Rho[0]`，S 形曲线陡峭度 | `10` | 放大门槛两侧的共识系数差距 |

设验证者甲与验证者乙分别占全网根网质押的 60% 与 40%：验证者甲按 `5∶1` 投票给子网甲、乙，验证者乙全票投给子网乙。仅考察这两个子网并代入主网当时的 `κ = 0.5`、`ρ = 10`：

| 子网 | 加权分 R | 支持度 T | 共识系数 C | R × C | TAO 份额 |
|---|---:|---:|---:|---:|---:|
| 甲 | `0.6 × 5/6 = 0.5` | `0.6` | `1 / (1 + e⁻¹) ≈ 0.7311` | `0.3655` | 约 `42.4%` |
| 乙 | `0.6 × 1/6 + 0.4 = 0.5` | `1.0` | `1 / (1 + e⁻⁵) ≈ 0.9933` | `0.4967` | 约 `57.6%` |

<figure class="diagram">
  <strong>原始分同为 0.50 时因支持度不同拉开的份额差距</strong>
  <b>加权分 R</b>
  <div class="slabs">
    <span class="said" style="flex-grow: 50" data-k="1"><i>甲<b>0.50</b></i></span>
    <span class="said" style="flex-grow: 50" data-k="2"><i>乙<b>0.50</b></i></span>
  </div>
  <b>乘共识系数再归一化</b>
  <div class="slabs">
    <span class="rest" style="flex-grow: 42.4" data-k="1"><i>甲<b>约 42.4%</b></i></span>
    <span class="paid" style="flex-grow: 57.6" data-k="2"><i>乙<b>约 57.6%</b></i></span>
  </div>
  <figcaption>给子网甲投正票的质押占 60%，给子网乙投正票的质押达 100%；乙的共识系数大幅高于甲，归一化后反超甲。</figcaption>
</figure>

子网乙同时拿到了甲、乙两席验证者的正票，这套支持度算法沿用了 [早期论文的支持度公式](yuma-1.md#早期论文的非零支持度模型)；现行子网内部的 Yuma 共识已改为按半数质押中位数截断高分，不能拿现行公式重算当年的根网投票。

<details>
<summary>算例：60% 与 40% 质押各自独投一网时的 S 形共识放大（80.3% 对 19.7%）</summary>

沿用 `60%` 与 `40%` 两席根网验证者及 `κ = 0.5`、`ρ = 10` 参数：若验证者甲全票投给子网甲、验证者乙全票投给子网乙，两网最终 TAO 份额由票面 `60% ∶ 40%` 分化至约 `80.3%` 对 `19.7%`。其中甲的加权分 `R_甲 = 0.6`、支持度 `T_甲 = 0.6`，共识系数 `C_甲 = 1 / (1 + e⁻¹) ≈ 0.7311`，折算权重 `0.6 × 0.7311 ≈ 0.4386`；乙的加权分 `R_乙 = 0.4`、支持度 `T_乙 = 0.4`（低于半数门槛 `0.5`），共识系数降至 `C_乙 = 1 / (1 + e¹) ≈ 0.2689`，折算权重仅 `0.4 × 0.2689 ≈ 0.1076`；归一化后甲占 `0.4386 ÷ (0.4386 + 0.1076) ≈ 80.30%`，乙占 `19.70%`。未跨过 `50%` 质押门槛的子网会被 S 形共识系数大幅压缩。

</details>

### 0.001 微票对支持度与折算权重的放大效应

`root_epoch` 统计支持度 `T_j` 时仅检查 `W_ij > 0`，不区分该笔正票的权重大小。沿用验证者甲（质押 `60%`）与验证者乙（质押 `40%`），设验证者乙全票投给新建子网丙，对比验证者甲给丙 `0%` 与仅拨出 `0.1%`（`0.001`）微票两种情形：

<RootVoteLab />

| 验证者甲给丙的票 | 加权分 `R_丙` | 支持度 `T_丙` | 共识系数 `C_丙` | 折算权重 `R × C` |
|---|---:|---:|---:|---:|
| `0`（不投票） | `0.4000` | `0.40` | `1 / (1 + e¹) ≈ 0.2689` | `0.1076` |
| `0.1%`（`0.001`） | `0.4006` | `1.00` | `1 / (1 + e⁻⁵) ≈ 0.9933` | `0.3979`（**3.7 倍**） |

新建子网只需争取一位头部验证者挂入极小正票，即可将该验证者的整份质押并入自身支持度。同期子网内部运行的 Yuma 共识采用逐列加权中位数截断（见 [Yuma 2](../mechanisms/yuma-2.md)），不会因 `0.001` 的微票抬高整列截断上限。

## 64 个子网规模下的三项结构性矛盾

到 dTAO 升级前夕（区块 4,920,350），链上非根子网已满 64 个，根网投票在评测能力、利益冲突与持币人选择权三处均遇到瓶颈。[^dtao-wp]

第一是跨行业评测超出单一团队的能力上限。64 个子网横跨语言模型预训练、蛋白质结构预测和算力出租，没有任何一家根网验证者能在链下独立运行 64 套真实基准测试，多数投票长期停留在人工印象分或固定比例。

第二是角色重叠。排名前列的根网大验证者往往同时经营子网，或直接参与特定子网的孵化与节点运维；投票分配没有回避规则，外部子网主不得不把大量精力花在游说前十名大验证者上。

第三是质押者无法对单个子网单独表态。普通持币人把 TAO 质押到某位根网验证者名下，只能整包接受该验证者投出的子网权重组合；就算看空某个高排放子网，只要大验证者不改票，市场资金也没有撤出该子网拨款的通道。

## 源码写法与主网升级块的差异

2025 年 2 月 13 日，主网在区块 `4,920,350 → 4,920,351` 从运行时 `219` 升到 `233`（对应 `v2.0.0`），切换到 dTAO。

`v2.0.0` 标签的迁移函数 `migrate_rao` 写着把旧单块排放额 `EmissionValues(netuid)` 除以 `10⁹`，写入各子网的初始慢线 `SubnetMovingPrice`（后续版本才将这几行注释掉）。单看这段代码，会以为旧根网投票的高低差距直接带进了 dTAO 的起点。读取 Finney 主网归档节点，实际切换过程完全不同：

| 主网区块 | 运行时 | 64 个非根子网的链上实际状态 |
|---:|---:|---|
| `4,920,350` | `219` | 升级前夕旧 `EmissionValues` 已提前清零，根网 `SubnetworkN[0] = 64` |
| `4,920,351` | `233` | `migrate_rao` 读到零值，64 个子网以 `SubnetMovingPrice = 0` 进入首轮结算，当块 `SubnetTaoInEmission` 全部为 `0`；兑换池统一按 `1 TAO ∶ 1 alpha` 初始化，当块根网自动卖出 `0.41 alpha` 后，64 个池一致变为 `709,219,098 rao` 与 `1,410,001,512 alpha-rao`，块末慢线一致更新为 `bits = 6,481`（约 `0.00000151`） |
| `4,920,352` | `233` | 64 个子网慢线完全相等，严格平分 1 TAO，每网 `SubnetTaoInEmission` 均为 `15,625,000 rao`（`0.015625 TAO`） |
| `4,921,000` | `233` | 经过 649 块自由买卖，各池慢线明显分化（如 SN4 升至 `0.001214`，SN7 仅 `0.000016`） |

切换时 64 个老子网从同一零慢线起步，此后各网份额随兑换池买卖拉开。[^handoff]

dTAO 上线后，根网质押按 `TaoWeight = 0.18` 折算进各子网的验证者质押权重，影响的是子网内部谁有话语权和分红，不再决定子网之间的 TAO 份额，见 [SN28 的两种权重](../events/2025-02-sn28-meme.md#跨子网份额与子网内权重的双层结构)。旧文献中提到“根网验证者决定子网排放”，须先核对所指时期早于还是晚于 2025 年 2 月 13 日。

<figure class="illustration">
  <strong>不同 TaoWeight 折算系数下根网质押所获子网 alpha 占比衰减</strong>
  <span class="plate"><img src="/images/papers/dtao-root-alpha-share.webp" alt="纵轴为根网持有的子网 alpha 累计占比（0% 至 50%），横轴为 dTAO 上线后第 1 至第 4 年，五条曲线依次对比 tao weight 取 0.01、0.05、0.1、0.2 与 0.3 时的根网份额自然稀释轨迹，主网选定的 0.18 落在紫色 0.2 曲线略下方。" width="1440" height="976" loading="lazy" decoding="async" /></span>
  <figcaption>白皮书按不同 <code>tao weight</code> 模拟根网质押随子网新铸 alpha 扩容的自然稀释速度；主网自升级首块起固定取 <code>0.18</code>，使根网话语权在无需人工调参的条件下随时间平滑移交本地 alpha 质押（来源：Rao Foundation，<a href="https://bittensor.com/dtao-whitepaper">Dynamic TAO 白皮书</a> 图 3，收录于 <a href="https://github.com/RaoFoundation/subtensor"><code>RaoFoundation/subtensor</code></a>，<a href="https://www.apache.org/licenses/LICENSE-2.0">Apache-2.0 许可</a>，原图转换 WebP）。</figcaption>
</figure>

原来的 `set_root_weights` 在 v2.0.0（2025-02-13）改名为 `set_tao_weights` 并改成空操作，v3.2.7（2025-09-10）删除。2026-08-27 到 09-17 有过一个同名的 `set_root_weights`，管的是篮子配置，与投票无关。

[^oct]: 链上：归档节点的 `SubnetLimit`、`NetworkLastLockCost`、`NetworkMinLockCost`，区块 1,405,000 至 1,460,000。
[^seats]: 源码：[v1.2.5 根网初值](https://github.com/RaoFoundation/subtensor/blob/v1.2.5/pallets/subtensor/src/migrations/migrate_create_root_network.rs#L60-L74)、[`do_root_register`](https://github.com/RaoFoundation/subtensor/blob/v1.2.5/pallets/subtensor/src/coinbase/root.rs#L525-L568)、[参议院上限](https://github.com/RaoFoundation/subtensor/blob/v1.2.5/runtime/src/lib.rs#L512-L515)、[成员配置](https://github.com/RaoFoundation/subtensor/blob/v1.2.5/runtime/src/lib.rs#L633-L645)。
[^votes]: 源码：[v1.2.5 `root_epoch` 的加权与正票统计](https://github.com/RaoFoundation/subtensor/blob/v1.2.5/pallets/subtensor/src/coinbase/root.rs#L370-L420)、[共识系数及归一化](https://github.com/RaoFoundation/subtensor/blob/v1.2.5/pallets/subtensor/src/coinbase/root.rs#L423-L464)。链上：主网区块 4,920,350 读取 `Kappa[0] = 32,767`、`Rho[0] = 10`、`SubnetworkN[0] = 64`。
[^dtao-wp]: 官方：[Dynamic TAO 说明](https://docs.learnbittensor.org/dynamic-tao) 对根网大验证者跨子网评估负担与利益绑定的讨论；三方：[Own Your Mind 评述](https://ownyourmind.ai/projects/bittensor) 指出头部钱包集中度（前 1% 钱包控制约九成质押）。
[^handoff]: 源码：[v2.0.0 `migrate_rao`](https://github.com/RaoFoundation/subtensor/blob/v2.0.0/pallets/subtensor/src/migrations/migrate_rao.rs#L63-L106)、[v602 已注释该写入](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/migrations/migrate_rao.rs#L88-L93)、[`run_coinbase` 分配](https://github.com/RaoFoundation/subtensor/blob/v2.0.0/pallets/subtensor/src/coinbase/run_coinbase.rs#L40-L73)、[更新慢线](https://github.com/RaoFoundation/subtensor/blob/v2.0.0/pallets/subtensor/src/coinbase/run_coinbase.rs#L201-L205)、[`set_tao_weights` 直接返回成功](https://github.com/RaoFoundation/subtensor/blob/v2.0.0/pallets/subtensor/src/macros/dispatches.rs#L418-L430)。链上：主网归档区块 `4,920,350`、`4,920,351`、`4,920,352` 与 `4,921,000` 读取 `SubnetMovingPrice`、`SubnetTAO`、`SubnetAlphaIn`、`SubnetTaoInEmission` 及 `TaoWeight`。
