<script setup lang="ts">
import SupportLab from "../.vitepress/theme/SupportLab.vue"
</script>

# Yuma 1 与早期共识

> **状态**：已失效（早期论文与 2023 年 3 月代码，v602 无 Yuma 1 开关）<br>
> **核对**：早期论文、2023 年 3 月的两次代码记录、开发者回顾，2026-12-26<br>
> **相关**：[Yuma 总览](../mechanisms/yuma.md)、[Yuma 2](../mechanisms/yuma-2.md)、[根网投票时代](root-voting.md)

“Yuma 1”是社区对 Bittensor 在 `Yuma 2` 历史债券定型前若干早期共识设计的回顾性统称，并非单一运行时版本：在 2020 年初版白皮书中，矿工奖励同时取决于质押加权得分与“给出正分的验证者质押占比（支持度）”；2023 年 3 月 Finney 主网上线前夕，源码又由三次迭代削平切换为按半数质押加权中位数截断。主网现行 `v602` / `v603` 代码中不存在名为 Yuma 1 的开关。

## “第一代”的证据边界

Learn Bittensor 的 [版本回顾](https://github.com/latent-to/developer-docs/blob/56d2daafe097d9e266fab9a3b2ee53fa2b0e5027/docs/learn/yc3-blog.md#L25-L54) 明确称第一代为 Yuma Consensus V1。该文记录，早期验证奖励取决于质押与共识权重，小验证者容易受取整影响；先发现好矿工的人，也很难靠早期判断持续多拿回报。回顾没有给出 V1 唯一的公式、运行时编号或启停区块。

本页按证据分三层梳理：先用早期论文复原“广泛支持”算式，再核对 2023 年 3 月 Finney 上线前夕的两次削平代码，最后对照明确标为 `YUMA1` 的模拟器分红逻辑。三份材料解决的问题不同，不能拼成一套曾经同时在主网执行的算法。

## 早期论文的非零支持度模型

在《Incentivizing Intelligence》第 4 页，作者用非零评分建立信任关系。把评分者的质押份额记作 `S`，给矿工的分数记作 `W`，每行分数合计为 1。只看矿工 X 这一列，分四步计算：[^paper]

```text
排名分   R_X = Σ_i (S_i × W_iX)
支持度   T_X = Σ_{i: W_iX > 0} S_i
共识系数 C_X = 1 / (1 + exp(−ρ × (T_X − κ)))
矿工奖励 I_X = (R_X × C_X) ÷ Σ_m (R_m × C_m)
```

排名分 `R` 反映质押加权得分；支持度 `T` 把所有给 X 打正分的验证者质押份额相加，同一验证者投 `0.01` 和投 `1` 在这一步贡献相同；共识系数 `C` 用 S 形曲线把支持度映射到 `0` 至 `1` 之间；原论文先算 `I = R × C`，本节算例再按历史代码除以全体矿工得分之和，换算成总和 100% 的份额。

### 同等加权分下的支持度分化

设甲占 60% 质押，给 X 三分之一、Z 三分之二；乙占 40%，给 Y、Z 各一半。X 与 Y 都得到 0.2 分，支持度却分别是 0.6 和 0.4。

<SupportLab />

取门槛 0.5、斜率参数 10，代入历史代码中的函数形式 `C = 1 / (1 + exp(−10 × (T − 0.5)))`（两项参数均为本例设定）：[^sigmoid]

| 矿工 | R 的计算 | T | C | R × C | 占矿工奖励 |
|---|---|---:|---:|---:|---:|
| X | 0.6 × 1/3 | 0.6 | 0.7311 | 0.1462 | 18.37% |
| Y | 0.4 × 1/2 | 0.4 | 0.2689 | 0.0538 | 6.76% |
| Z | 0.6 × 2/3 + 0.4 × 1/2 | 1 | 0.9933 | 0.5960 | 74.87% |

X 和 Y 同分，X 得到的奖励约为 Y 的 2.72 倍。门槛以下的 Y 仍有奖励，因为这条曲线是连续的。原论文图 4 讨论更极端的情况，两组验证者只向各自组内投票：这时每组矿工的支持度上限，就是本组的质押占比。

非零判据也留下了微票抬升支持度的空间：若甲从投给 Z 的权重中分出极小正值转投 Y，Y 的排名分几乎不变，按论文的非零定义支持度却从 0.4 跃升至 1，后续版本因此加上了最低票额限制，并改用加权中位数截断。

### 0.001 极小正分对支持度的放大效应

将上述微票定为 `0.001`（甲给 X 的分数不变，给 Y 从 `0` 调为 `0.001`，给 Z 相应减去 `0.001`），沿用论文公式对 Y 列重算：

| 读数 | 原来 | 调整后 |
|---|---:|---:|
| 排名分 R | 0.2 | 0.2 + 0.6 × 0.001 = 0.2006 |
| 支持度 T | 0.4 | 0.4 + 0.6 = 1 |
| 共识系数 C | 0.2689 | 0.9933 |
| 归一化之前的 R × C | 0.0538 | 0.1993 |

排名分仅微增 0.3%，`R × C` 乘积却放大至约 3.70 倍，根源在于同一笔微票在 `R` 中仅贡献 `0.0006`，在 `T` 中却并入了甲的全部 60% 质押（换算最终预算占比时还须将 Z 更新后的乘积一并代入分母）。为堵住这一漏洞，2023 年 3 月 2 日的代码增加了 `0.1 ÷ (席位数 + 1)` 的正分下限：例如在 5 个席位的网络中，计入支持度的最低分数约为 `0.1 ÷ 6 ≈ 0.0167`，`0.001` 的微票虽仍参与排名分累加，但不再为支持度贡献那 `0.6` 质押。[^early]

## 2023 年 3 月的两种实现

下列两次提交均发生在 Nakamoto 向 Finney 主网（2023-03-20 上线）迁移前夕。

### 3 月 2 日代码里的迭代削平

在提交 `79cc5e859` 中，正分还要达到 `0.1 / (席位数 + 1)` 才计入支持度。算排名分之前，代码还能先把异常高分往下拉，最多执行三次削平。每次都用刚改完的分数重新计算上限。[^early]

借用 [总览的三位验证者](../mechanisms/yuma.md#三验证者单轮截断算例)，设全网正质押都归这三名活跃且有许可的验证者，占比为 0.5、0.3、0.2，给 A 的分数为 0.2、0.2、0.9。只看这一列，先不算支持度。

```text
各席对排名分的贡献 = S × W                → 0.10、0.06、0.18
本轮上限 = Σ(S × W × W) / Σ(S × W)      → 0.194 / 0.34 ≈ 0.5706
削平一次后的分数 = min(原分数, 本轮上限)  → 0.2、0.2、0.5706
```

给分越高，在计算上限时自己的发言权也越大。第三席只有两成质押，却占了本列排名分的 0.18/0.34，超过一半。再迭代削平一次时，该席高分的影响才会减小。《Stake-Based Consensus for Utility Scoring》第 1.4 节和图 6（Iterative weight correction）也研究了这样的重复削平。论文网址虽带 `consensus_v2`，不能据此判断今天某个子网跑哪条代码路径。[^iteration]

把丙的当前票记作 `x`。另外两席都投 0.2，合计占 80%，所以每次重算只需代入 `(0.032 + 0.2 × x²) ÷ (0.16 + 0.2 × x)`。假设当时参数允许削平三次，按实数连续算，表中只对展示值舍入。

| 已削平次数 | 丙当前的票 | 此时 A 的排名分 | 重算出的上限 | 本步动作 |
|---:|---:|---:|---:|---|
| 0 | 0.9000 | 0.3400 | 0.5706 | 第一次削平 |
| 1 | 0.5706 | 0.2741 | 0.3543 | 第二次削平 |
| 2 | 0.3543 | 0.2309 | 0.2474 | 第三次削平 |
| 3 | 0.2474 | 0.2095 | 0.2112 | 只记录上限 |

最后一次循环仍然求上限，但 `i < weight_cuts` 已不成立。用 0.2112 替代丙最后的票，会平白多削一次。这个差别还会传到下一步的排名分。[^early]

### 3 月 10 日代码里的加权中位数

提交 `77d15478b` 改为按质押权重取单次中位数截断：沿用同一组质押与评分，仅有 20% 质押给出 0.9，累计质押达到半数的最高分为 0.2，第三席的高分单步截断至 0.2；矿工奖励同步改为将截断后的加权和直接归一化。[^median]

两份历史代码都已有 bonds 与指数移动平均（EMA）。因此“第二代引入 EMA”只适合概括某些模型的差异，不能当作首次部署 EMA 的日期。3 月 2 日与 3 月 10 日均为代码仓库提交日。

<figure class="illustration">
  <strong>半数质押中位数对少数合谋的截断</strong>
  <span class="plate"><img src="/images/papers/subtensor-consensus-median.webp" alt="Subtensor 早期共识文档中的三联曲线：左起依次展示少数派故意压低诚实多数派权重、按累计质押占比读取 κ 多数派支持上限 w，以及少数派合谋自投高分在 κ 分界处被截断至共识上限。" width="1646" height="512" loading="lazy" decoding="async" /></span>
  <figcaption>将目标矿工收到的评分按高低排序并累加验证者质押占比后，少数合谋席位报出的自评高分在 <code>κ</code> 半数门槛处被直接削平（来源：Opentensor Foundation，<a href="https://github.com/RaoFoundation/subtensor"><code>RaoFoundation/subtensor</code></a> 共识规范文档，<a href="https://www.apache.org/licenses/LICENSE-2.0">Apache-2.0 许可</a>，原图补白底转换 WebP）。</figcaption>
</figure>

### 三种 trust 指标的度量口径对照

沿用[总览评分表](../mechanisms/yuma.md#三验证者单轮截断算例)重放 3 月 10 日的稀疏实现（设共识门槛为一半，忽略定点截断）：甲、乙、丙均为活跃且有许可的验证者，质押占比依次为 50%、30%、20%，给 A 的票依次为 0.2、0.2、0.9，余量全投 B，两名矿工与三席验证者分占五个独立席位。[^march]

| 度量指标 | 计算口径 | A 或丙的结果 | B 或甲的结果 |
|---|---|---:|---:|
| 论文支持度（非零打分质押和） | 按列累加给正分的验证者质押 | A 为 100% | B 为 100% |
| 3 月 10 日矿工 trust（削平留存比） | 同列削平后加权和除以削平前 | A 为 0.20 ÷ 0.34 ≈ 58.82% | B 为 0.66 ÷ 0.66 = 100% |
| 同提交 validator trust（行留存比） | 按行累加削平后剩余票面权重 | 丙为 0.2 + 0.1 = 30% | 甲为 0.2 + 0.8 = 100% |

论文模型里两列的共识系数相同，归一后 A 得 34%。在这份代码里，A 这一列削掉的加权分是 `0.2 × (0.9 − 0.2) = 0.14`，分母也从 1 缩到 0.86，A 只得 `0.20 ÷ 0.86 ≈ 23.26%`。再乘一次 58.82% 会重复扣分。

### 从这一轮算到旧版的总发放

接着只走 3 月 10 日的代码。旧 bonds 为空，A 列新支持为 `[0.10, 0.06, 0.04]`，B 列为 `[0.40, 0.24, 0.02]`。各列先除以列和，再乘 0.1 混入空历史，按列归一后 0.1 抵消。丙从 A 分到 `1/5 × 10/43`，从 B 分到 `1/33 × 33/43`，合计 `3/43` 的验证者分红。

旧代码把每个 UID 的矿工份额与验证者分红相加，再对全体归一。假设有 86 份预算，两张表各自和为 1，总和为 2。先按实数分，矿工 A、B 得 10、33 份，验证者甲、乙、丙得 25、15、3 份。若两张表全零，代码才依次尝试活跃质押、全体质押。[^march]

两张归一化表等权合并后，旧版算例里矿工与验证者各分走总预算的一半。换到 v602，即便五个席位的相对得分完全相同，也须另行读取 [本轮各槽位预算](../mechanisms/emission-split.md)，仅凭归一化分数无法推出两组各占 43 份。

## 明确叫 YUMA1 的分红模拟

第三方 `yuma-simulation` 把 `YUMA1` 交给 `YumaRust`，把 `YUMA2` 交给 `Yuma`。在这个固定版本中关闭动态系数时，前者给当轮新记录的系数为 1。可以用它隔离出“只看当轮”的效果。[^sim]

假设只有一名矿工，两席验证者都给满分。上一轮两席各有一半记录，这一轮质押变成 75% 和 25%。

| 计算 | 甲 | 乙 |
|---|---:|---:|
| 当轮记录按质押分配 | 75% | 25% |
| 模拟器的 YUMA1，全部采用新记录 | 75% | 25% |
| 改用 10% 新记录，保留 90% 旧记录 | 52.5% | 47.5% |

若甲刚发现好矿工，下一轮所有人都跟上，只看当轮的办法很快就分不出谁先发现。保存历史能保住一部分先前判断，也会让跟不上变化的人继续靠旧记录分红。[经典 Yuma 2](../mechanisms/yuma-2.md) 引入指数移动平均，正是为了折中这两端。

这组数有一个容易误判的巧合。[Yuma 3 的同分算例](../mechanisms/yuma-3.md#同一笔质押移动) 也给甲 75%。模拟器在这个设定下直接丢掉旧记录，第 3 版则保留了两席相同的历史评分，最后乘上各自的新质押。仅凭一轮 75% 的付款结果无法判断算法。核对历史材料，还需要能对应同一时期的代码、参数与生效区块。[^review]

[^march]: 源码：[2023-03-10 的预排名、削平和两种 trust](https://github.com/RaoFoundation/subtensor/blob/77d15478bb6582e989b2915c0f57e4d3cf9f1ea8/pallets/subtensor/src/epoch.rs#L348-L392)、[旧列清理、分红与合并发放](https://github.com/RaoFoundation/subtensor/blob/77d15478bb6582e989b2915c0f57e4d3cf9f1ea8/pallets/subtensor/src/epoch.rs#L398-L453)。这里按提交重演，未据此判定当时主网的版本名。

[^review]: 官方：[Yuma 三代回顾](https://guides.learnbittensor.org/learn/yc3-blog#the-limitations-of-earlier-versions)只概述早期局限。另见[白皮书的非零连接定义](https://opentensor.ai/whitepaper)。历史版本与部署映射仍列在[未核实清单](../reference/unverified.md)。

[^paper]: 原始论文：[Incentivizing Intelligence: The Bittensor Approach，第 4 页公式 1–3 和图 4](https://www.bittensor.com/pdfs/academia/NeurIPS_DAO_Workshop_2022_3_3.pdf#page=4)。配图和数字为本页另设的例子。
[^sigmoid]: 源码：[2023-03-02 的 sigmoid_safe](https://github.com/RaoFoundation/subtensor/blob/79cc5e859601ea8e22035e12f6f9ec7df0dfbe76/pallets/subtensor/src/math.rs#L77-L86)。
[^early]: 源码：[旧版逐轮削平、支持度、奖励与 EMA](https://github.com/RaoFoundation/subtensor/blob/79cc5e859601ea8e22035e12f6f9ec7df0dfbe76/pallets/subtensor/src/epoch.rs#L386-L476)、[支持度阈值](https://github.com/RaoFoundation/subtensor/blob/79cc5e859601ea8e22035e12f6f9ec7df0dfbe76/pallets/subtensor/src/math.rs#L507-L519)。
[^iteration]: 原始论文：[Stake-Based Consensus for Utility Scoring](https://www.bittensor.com/content/consensus_v2)，第 1.4 节与图 6。
[^median]: 源码：[2023-03-10 的稀疏中位数结算](https://github.com/RaoFoundation/subtensor/blob/77d15478bb6582e989b2915c0f57e4d3cf9f1ea8/pallets/subtensor/src/epoch.rs#L367-L391)、[当时已有的 EMA 分红](https://github.com/RaoFoundation/subtensor/blob/77d15478bb6582e989b2915c0f57e4d3cf9f1ea8/pallets/subtensor/src/epoch.rs#L410-L429)、[v0.0.1 的稀疏实现](https://github.com/RaoFoundation/subtensor/blob/v0.0.1/pallets/subtensor/src/epoch.rs#L414-L476)。
[^sim]: 三方，单一实现：[版本与函数对应](https://github.com/bittensor-church/yuma-simulation/blob/2b976fd5c850ccb4488fb20b3fa6937e80ac9145/src/yuma_simulation/_internal/simulation_utils.py#L289-L355)、[YumaRust 的系数和分红](https://github.com/bittensor-church/yuma-simulation/blob/2b976fd5c850ccb4488fb20b3fa6937e80ac9145/src/yuma_simulation/_internal/yumas.py#L200-L234)。该实现另有权重归一化和浮点近似，不能视为历史主网复刻。
