# Affine 的训练与复评

> **状态**：2026 年 9 月为模型对决，10 至 12 月为 9B 数据赛季，12 月下旬第 8 期由连续训练切至同步轮次  
> **核对**：技术报告、四轮评测记录及 2026-12-28 仓库代码与公开状态  
> **相关**：[Templar](templar.md)、[Teutonic](teutonic.md)、[多机制](../mechanisms/multi-mechanism.md)、[链下任务验证的边界与成本](../analysis/verification.md)

SN120 Affine 是围绕代码与数学推理展开的大模型后训练与评测子网（2026 年 12 月下旬排放份额约 4.8%，采用 `Null` 共识）。链上将总发放的 80% 直接销毁，余下矿工预算按 **9∶1** 拆给两条独立机制：机制 1（90%）奖励模型或训练数据改进，机制 0（10%）奖励评测题目生成。

训练赛道的提交物与晋级判据在 2026 年 9 月至 12 月间历经四次改版，为抑制针对单一题集的过拟合，评审流程在初评之外引入了独立题集复测与标准误 `z` 检验（例如第 282 轮初评领先 2.19 个百分点的候选即在换题复评中被剔除）：

| 规则阶段 | 矿工提交物 | 验证端评测流程 |
|---|---|---|
| 2026-09 | 完整模型 | 与擂主做同一批编程任务 |
| 最迟 10-31，后来的 9B 赛季 | 训练题、回答、奖励和训练设置 | 从同一起点训练候选，另抽数学题初评与换题复评 |
| 12-22 至 12-27（第 8 期前段） | 数据批次，另附对应的 LoRA 和训练记录 | 8 个工作进程连续训练，按历史预期增益平方分权重 |
| 12-28 起（第 8 期同步轮次） | 同上（底座 Qwen4-35B-A3B） | 每轮取至多 7 份重训 LoRA，同测 2,000 道配对题，仅单轮头名计分换主 |

## 9 月的模型对决

9 月 3 日的公告公布了私下提交完整模型的评测流程；按 9 月 9 日规则，每个 hotkey 的单次评测配额在入队时即行扣减。由于仅公开夺冠擂主模型而不公开落败提交，外部研究者事后只能查验擂主更替记录，无法完整重放落败候选的评测过程。[^duel]

### 单步编程轨迹的最低双指标计分

教师模型先针对同一步生成三条参考轨迹，再测量拼入矿工模型推理文本后，教师模型对三条参考动作的每字节对数概率变化量 `a₁、a₂、a₃`，取分布区分度 `R` 与似然区间余量 `G` 二者中的较小值作为该步得分。[^formula]

| 项目 | 计算 | 度量含义 |
|---|---|---|
| R | `0.03 × ln[平均(exp(aᵢ / 0.03))] − 平均(aᵢ)` | 候选推理对三条参考动作概率的区分度 |
| G | `w − abs(m − μ)` | 候选推理似然 `m` 距教师自身推理置信区间边界的余量 |

若三个变化量相同，R 为 0。若分别是 0、0、`0.03 × ln(4)`，指数项平均为 `(1 + 1 + 4) / 3 = 2`，R 约 0.00693。设区间半宽 w 为 0.01，m 偏离中心 μ 的距离为 0.006，则 G 为 0.004，最后只得 0.004。动作无法解析时另记 −0.1。

双方在同一批 1,300 步上对决，挑战者的平均分差须严格高于 `max(2 × 标准误, 0.002)`（例如标准误为 0.0015 时，领先 0.003 恰好卡线仍不换主），且推理文本长度中位数不低于 80 个字符、动作检查通过率不低于 30%；自 9 月 14 日起单次夺冠最多计奖 72 小时，超时后即使模型仍在位也会停付。[^payout]

## 9B 赛季改交数据

10 月 31 日的仓库规则将矿工提交物改为训练题目、候选回答与奖励配置，统一由验证端在自有 GPU 上从小米 `MiMo-V2.6-Distill-Qwen-9B` 起点重训候选模型。矿工可自由选用外部模型合成训练语料，评测仅比较同一底座经该批语料微调后在未见新题上的准确率增益。[^batch]

### 训练和出题

按技术报告的 12 月 9 日配置，一份文件可安排至多五个训练阶段，连续更新同一份 LoRA。可以用正确答案做监督微调，也可以比较同题多条回答的相对奖励，即 GRPO。

例如同题两条回答经过长度调整后得 1 和 0。减去组内平均 0.5，得到 +0.5 和 −0.5。若两条都得 1，减完都是 0，这组对比没有提供相对偏好。这个训练奖励决定模型怎么改，不能代替后面的评测。[^methods]

从 10,000 道活跃题中抽 2,000 道，较常抽到能区分能力的题。主模型每题答两次，新候选答一次。假设主模型一对一错，候选答对，这道题的配对差值是 `1 − (1 + 0) / 2 = 0.5`。

### 逆概率加权增益与标准误 z 检验

抽到每道题的概率不同。报告用入样概率的倒数作权重，避免高频题占太大比重；取两道异向题目演示加权标准误的计算：

| 题目 | 入样概率 | 权重 w | 配对差值 d |
|---|---:|---:|---:|
| 甲 | 0.25 | 4 | +0.5 |
| 乙 | 0.50 | 2 | −0.5 |

```text
加权平均增益 δ = Σ(w × d) / Σw
标准误 SE = √[n / (n − 1) × Σ(w² × (d − δ)²)] / Σw
z = δ / SE
```

n 是配对题数。两题算出加权平均增益 `(4 × 0.5 − 2 × 0.5) / 6 ≈ 0.1667`，但由于样本仅两题且一正一负，标准误高达约 0.4444，z 值仅 0.375，不足以通过显著性门槛。[^methods]

### 第 191 轮与第 282 轮

第 191 轮与第 282 轮共用同一套两阶段晋级阈值：初评要求 `z > 1.5` 并在达标候选中选出增益最高者列为暂胜候选，下一轮抽换新题复评（期间擂主基准本身也可能已更新），复评须同时满足正增益、`z > 0.5` 及锚题无退步三项校验。[^rules]

| 初评 → 复评 | 初评增益 / 标准误 | 复评增益 / 标准误 | 项目记录 |
|---|---:|---:|---|
| [191](https://affine.io/public/rounds/r000191/round.json) → [192](https://affine.io/public/rounds/r000192/round.json) | 1.964475 / 0.941060 ≈ 2.088 | 0.436268 / 0.770143 ≈ 0.566 | 确认、合并、记付 |
| [282](https://affine.io/public/rounds/r000282/round.json) → [283](https://affine.io/public/rounds/r000283/round.json) | 2.190659 / 1.032656 ≈ 2.121 | 0.259898 / 0.847260 ≈ 0.307 | 未通过，未记付 |

<figure class="diagram">
  <strong>第 191 轮与第 282 轮暂胜候选在换题复评中的 z 值对比</strong>
  <div class="bars">
    <div style="--end: 94.41"><span>第 191 轮</span><i class="paid" style="--size: 94.41"></i><b>0.566</b></div>
    <div style="--end: 51.13"><span>第 282 轮</span><i class="said" style="--size: 51.13"></i><b>0.307</b></div>
    <u style="--at: 83.33"></u>
  </div>
  <figcaption>虚线是复评门槛 0.5。第 282 轮的更新仍多答对了一些题，但复评优势不足半个标准误。表中增益和标准误都以百分点计，二者相除得到 z。</figcaption>
</figure>

第 191 轮的[训练文件](https://affine.io/public/rounds/r000191/batch.json)有 34 道题，每题两条回答，训练设置为四步。项目记录的训练时间约 1,012 秒。复算时在该轮 `entries` 找 `status=winner`，再到**下一轮**的 `confirmation` 核对 `pending_round_id`。第 191 轮文件自己的确认栏处理的是第 190 轮。

团队统计的 56 次进入复评的暂胜中仅有 19 次最终通过；赛季中途规则亦多次调整（11 月 24 日起支付与确认挂钩，28 日起改为确认后再合并，12 月 5 至 8 日的第 263 至 281 轮曾临时试行跨轮累计证据），故不能将第 191、282 轮的晋级门槛直接套用于整个赛季。[^rules]

## 发布模型与网络成绩

技术报告中，六项数学测试的平均分从起点 48.1% 升到第 281 轮的 80.2%。对照模型与网络检查点采用的重复惩罚设置不同。发布的 Affine-I-9B 从第 289 轮模型出发，团队另做了五轮包含指令、数学和代码的离线训练。发布版的全部提升无法只归给矿工提交的数据。[^model]

## 12 月下旬从连续训练切到同步轮次 {#12-月下旬的连续训练}

12 月 22 日 19:52:24 UTC（最低提交块 9,780,391）开放的第 8 期将底座换为 `Qwen4-35B-A3B`，矿工提交数据批次时还须附交按该批次训练的 LoRA 与训练记录，验证端仍从批次重新训练。第 8 期在一周内经历了从“连续训练”到“同步轮次”的机制切换。[^intake]

### 12 月 22 至 27 日的连续训练过渡方案

前六天由 8 个工作进程并行领任务，每份比较 50 至 1,000 对回答，第一个严格胜过当前主模型 `H` 的候选即接替为 `H′`。例如甲乙同从 `H` 出发，甲先过线换主为 `H′`；乙随后在 100 题中较 `H` 独对 12 题、独错 8 题，增益 `(12 − 8) / 100 = 4%` 仍记入历史成绩，但因未挑战过 `H′` 而不能换主。[^jobs]

连续训练阶段按历史记录估计各 hotkey 的预期增益，取前十名扣除分界值后按**得分平方**分配权重（例如两名合格矿工估计增益为 2% 与 1%、分界值为 0 时，权重比为 `2² ∶ 1² = 4 ∶ 1` 即 80% 与 20%）；其他矿工连续完成 64 个有效计分批次后，旧记录自动过期。期间评分文件版本从 `v4`、`bayesian-spread-v7` 一路在 12 月 27 日两次调整至 `v10`。[^rank] [^version]

### 12 月 28 日切换的同步轮次规则

2026 年 12 月 28 日 06:43 UTC，仓库合并同步轮次代码，官方指南 `affine.io/llms.txt` 同步改写为 **`Synchronous rounds`**（底座仍为 `Qwen4-35B-A3B`，第 8 期收件保持开放）：[^sync]

每轮首先执行同题配对盲测：从等待队列取出至多 **7 份提交**（`N = 7`），验证端按各批次分别重训一份 LoRA，与当前主模型（king）在**同一批 `M = 2,000` 道配对题**（相同提示词与随机种子）上并行评测。随后仅对配对准确率增益 `δ` 最高的单轮头名（平局按更早提交、更小 `hotkey` 破平）按超线性公式计分：

```text
单轮头名得分 credit = max(0, δ − 2.0 × SE)^1.5
```

`credit > 0` 时该候选升任新主模型并记分，否则原主模型留任且本轮无席位得分；`1.5` 次方的超线性指数使拆成多个 `hotkey` 重复提交近似策略的期望总收益低于集中交出单份更强改进。链上权重最后按各 `hotkey` 历史 `credit` 的 **6 小时半衰期**（`2^(−age_hours / 6)`，超过 30 小时忽略）衰减求和并归一化；全网无有效正分时权重打向 `UID 0` 销毁（首个产生正分的同步轮次跑完前暂沿用切换前的旧权重）。

**状态页与指南不同步的现象仍在延续**：12 月 28 日核对时，已完成同步轮次数为 `0`，指南 `llms.txt` 已切换为同步轮次规范，但公开状态接口 [`epoch-status.json`](https://affine.io/public/epoch-status.json) 仍滞后显示旧的 `continuous` 模式与 `v10` 标签。[^sync]

## 来源

模型表现、批次数据与是否记付来自项目方。本文复算分差和比值，未重训模型。记付指项目记录的结果，实际到账另受[子网分配](../mechanisms/emission-split.md)和链上结算影响。

[^duel]: 项目方：[9 月 3 日说明](https://affine.io/release-2026-09-03.md)、[9 月 9 日评测资格与公开范围](https://github.com/AffineFoundation/affine/blob/1a5b328486e018806d3e93ef7838de99efbbd4f2/affine/website/llms.txt#L126-L134)、[GPU 分工](https://github.com/AffineFoundation/affine/blob/1a5b328486e018806d3e93ef7838de99efbbd4f2/affine/website/llms.txt#L210-L216)。
[^formula]: 源码及规则：[9 月的评分定义](https://github.com/AffineFoundation/affine/blob/1a5b328486e018806d3e93ef7838de99efbbd4f2/affine/affine/score.py#L29-L45)、[当时的判分公式](https://github.com/AffineFoundation/affine/blob/1a5b328486e018806d3e93ef7838de99efbbd4f2/affine/website/llms.txt#L223-L245)。
[^payout]: 项目方：[9 月 9 日奖励窗口](https://github.com/AffineFoundation/affine/blob/1a5b328486e018806d3e93ef7838de99efbbd4f2/affine/website/llms.txt#L126-L131)、[9 月下旬规则沿革](https://github.com/AffineFoundation/affine/blob/834414acab1de86f5a5db336e11e965030f65aca/affine/website/llms.txt#L158-L170)、[按夺冠时间支付](https://github.com/AffineFoundation/affine/blob/834414acab1de86f5a5db336e11e965030f65aca/affine/affine/payout.py#L1-L20)。
[^batch]: 项目方：[10 月 31 日仓库说明](https://github.com/AffineFoundation/affine/blob/1d57000b9342f7d63874c018cbac49fbfcc322cb/README.md#L1-L13)、[Affine-I-9B 技术报告，训练分工](https://affine.io/paper.html#training)。
[^methods]: 技术报告：[12 月 9 日配置与公式](https://affine.io/paper.html#methods)。
[^rules]: 技术报告：[两次初评与复评](https://affine.io/paper.html#selection)、[逐阶段的规则表](https://affine.io/paper.html#tab:timeline)。
[^model]: 项目方：[第 281 轮六项均分](https://affine.io/paper.html#tab:bench)、[第 289 轮之后的训练](https://affine.io/paper.html#abstract)、[离线训练说明](https://affine.io/paper.html#final-pass)、[发布模型卡](https://huggingface.co/affine-sn120/Affine-I-9B/blob/0936636dd1b478cb2e2fd3782b942d7a957be07d/README.md)。
[^intake]: 项目方：[第 8 期和底座](https://github.com/AffineFoundation/affine/blob/a942f3468142d6967a46ed3525e829b8e6f9ce02/website/llms.txt#L1-L39)、[附交文件用途](https://github.com/AffineFoundation/affine/blob/a942f3468142d6967a46ed3525e829b8e6f9ce02/website/llms.txt#L74-L91)。链上：主网区块 9,780,391 的时间戳。
[^jobs]: 项目方：[并行训练与换主](https://github.com/AffineFoundation/affine/blob/a942f3468142d6967a46ed3525e829b8e6f9ce02/website/llms.txt#L93-L107)。
[^rank]: 项目方：[估计、排名和过期](https://github.com/AffineFoundation/affine/blob/a942f3468142d6967a46ed3525e829b8e6f9ce02/website/llms.txt#L109-L141)。源码：[权重计算](https://github.com/AffineFoundation/affine/blob/a942f3468142d6967a46ed3525e829b8e6f9ce02/v2/sn120_v2/continuous_scoring.py#L104-L121)。
[^version]: 项目方：[12 月 25 日说明](https://github.com/AffineFoundation/affine/blob/a942f3468142d6967a46ed3525e829b8e6f9ce02/website/llms.txt#L109-L118)。源码：[同一提交的版本常量](https://github.com/AffineFoundation/affine/blob/a942f3468142d6967a46ed3525e829b8e6f9ce02/v2/sn120_v2/continuous_scoring.py#L1-L5)。
[^sync]: 项目方与源码：[`AffineFoundation/affine` 2026-12-28 06:43 UTC 同步轮次合并代码与 `affine.io/llms.txt`](https://affine.io/llms.txt) 对照 [`affine.io/public/epoch-status.json`](https://affine.io/public/epoch-status.json)（2026-12-28 核对）。链上双机制比例见 [头部子网一览](overview.md)。
