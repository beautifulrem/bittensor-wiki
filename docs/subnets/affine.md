# Affine 怎样决定一次改进算不算赢

> **状态**：2026 年 9 月的模型对决、9B 赛季、12 月下旬的连续训练<br>
> **核对**：技术报告、四轮评测记录与 12 月 26 日的公开状态<br>
> **相关**：[Templar](templar.md)、[Teutonic](teutonic.md)、[验证为什么难](../analysis/verification.md)

SN120 有两份候选更新，初评分别领先 1.96 和 2.19 个百分点。换一批题复测，领先更多的那份没拿到奖励。

要读懂这次结果，得先认准赛季。矿工提交的东西变了，训练模型和淘汰候选的办法也跟着变了。

| 公开资料的时间 | 矿工交什么 | 验证端做什么 |
|---|---|---|
| 2026-09 | 完整模型 | 与擂主做同一批编程任务 |
| 最迟 10-31，后来的 9B 赛季 | 训练题、回答、奖励和训练设置 | 从同一起点训练候选，另抽数学题测试 |
| 12 月下旬的第 8 期 | 数据批次，另附对应的 LoRA 和训练记录 | 多个工作进程连续训练，判断能否替换当前主模型 |

## 9 月的模型对决

9 月 3 日的公告介绍了私下提交完整模型的流程。按 9 月 9 日的规则，每个 hotkey 的一次评测机会在排队时消耗。胜者模型公开，落败模型不公开。事后能查到谁换下了擂主，很难重做所有落败者的评测。[^duel]

### 一步编程任务的分数

教师模型给同一步生成三条参考轨迹。给定矿工模型的推理文本后，教师对三条参考动作的每字节对数概率各改变多少？把三个变化量记成 `a₁、a₂、a₃`。当时的规则把两项分数中较小的一个给这一步。[^formula]

| 项目 | 计算 | 直观解释 |
|---|---|---|
| R | `0.03 × ln[平均(exp(aᵢ / 0.03))] − 平均(aᵢ)` | 对三条参考动作的影响有没有区别 |
| G | `w − abs(m − μ)` | 候选推理的似然 m 距离教师自身推理区间的边缘还有多远 |

若三个变化量相同，R 为 0。若分别是 0、0、`0.03 × ln(4)`，指数项平均为 `(1 + 1 + 4) / 3 = 2`，R 约 0.00693。设区间半宽 w 为 0.01，m 偏离中心 μ 的距离为 0.006，则 G 为 0.004，最后只得 0.004。动作无法解析时另记 −0.1。

双方做同一批 1,300 步。平均分差要严格超过 `max(2 × 标准误, 0.002)`。若标准误为 0.0015，领先 0.003 刚好卡线，仍不换主。还要满足推理文本长度中位数至少 80 个字符、动作检查通过率至少 30%。9 月 14 日起每次夺冠最多计奖 72 小时，模型仍在位也可能停付。[^payout]

## 9B 赛季改交数据

10 月 31 日的仓库已写明，矿工交一批题目、回答和奖励。验证端在自己的 GPU 上训练。赛季起点是小米的 MiMo-V2.6-Distill-Qwen-9B。矿工可以用不同模型准备回答，比较的是用这批材料教过同一个模型后，它在新题上能多答对多少。[^batch]

### 训练和出题

按技术报告的 12 月 9 日配置，一份文件可安排至多五个训练阶段，连续更新同一份 LoRA。可以用正确答案做监督微调，也可以比较同题多条回答的相对奖励，即 GRPO。

例如同题两条回答经过长度调整后得 1 和 0。减去组内平均 0.5，得到 +0.5 和 −0.5。若两条都得 1，减完都是 0，这组对比没有提供相对偏好。这个训练奖励决定模型怎么改，不能代替后面的评测。[^methods]

从 10,000 道活跃题中抽 2,000 道，较常抽到能区分能力的题。主模型每题答两次，新候选答一次。假设主模型一对一错，候选答对，这道题的配对差值是 `1 − (1 + 0) / 2 = 0.5`。

### 领先多少才算可靠

抽到每道题的概率不同。报告用入样概率的倒数作权重，避免过度代表常被抽到的题。以下两题只为演算。

| 题目 | 入样概率 | 权重 w | 配对差值 d |
|---|---:|---:|---:|
| 甲 | 0.25 | 4 | +0.5 |
| 乙 | 0.50 | 2 | −0.5 |

```text
加权平均增益 δ = Σ(w × d) / Σw
标准误 SE = √[n / (n − 1) × Σ(w² × (d − δ)²)] / Σw
z = δ / SE
```

n 是配对题数。两题算出增益 `(4 × 0.5 − 2 × 0.5) / 6 ≈ 0.1667`，标准误约 0.4444，z 只有 0.375。增益看似很大，只有两题且结果相反，证据仍然很弱。[^methods]

### 第 191 轮与第 282 轮

这两轮采用相同的主要门槛。初评要求 `z > 1.5`，在合格者中选增益最大的暂胜者。下一轮换题复评，对手可能也已更新。复评要求 `z > 0.5`，另有正增益和旧题退步检查。[^rules]

| 初评 → 复评 | 初评增益 / 标准误 | 复评增益 / 标准误 | 项目记录 |
|---|---:|---:|---|
| [191](https://affine.io/public/rounds/r000191/round.json) → [192](https://affine.io/public/rounds/r000192/round.json) | 1.964475 / 0.941060 ≈ 2.088 | 0.436268 / 0.770143 ≈ 0.566 | 确认、合并、记付 |
| [282](https://affine.io/public/rounds/r000282/round.json) → [283](https://affine.io/public/rounds/r000283/round.json) | 2.190659 / 1.032656 ≈ 2.121 | 0.259898 / 0.847260 ≈ 0.307 | 未通过，未记付 |

<figure class="diagram">
  <strong>换题后，领先幅度相当于多少个标准误</strong>
  <div class="bars">
    <div style="--end: 94.41"><span>第 191 轮</span><i class="paid" style="--size: 94.41"></i><b>0.566</b></div>
    <div style="--end: 51.13"><span>第 282 轮</span><i class="said" style="--size: 51.13"></i><b>0.307</b></div>
    <u style="--at: 83.33"></u>
  </div>
  <figcaption>虚线是复评门槛 0.5。第 282 轮的更新仍多答对了一些题，但复评优势不足半个标准误。表中增益和标准误都以百分点计，二者相除得到 z。</figcaption>
</figure>

第 191 轮的[训练文件](https://affine.io/public/rounds/r000191/batch.json)有 34 道题，每题两条回答，训练设置为四步。项目记录的训练时间约 1,012 秒。复算时在该轮 `entries` 找 `status=winner`，再到**下一轮**的 `confirmation` 核对 `pending_round_id`。第 191 轮文件自己的确认栏处理的是第 190 轮。

团队统计 56 次有复评的暂胜，只有 19 次通过。赛季中规则变过多次。11 月 24 日起支付与确认挂钩，28 日起通常等确认后才合并。12 月 5 至 8 日的第 263 至 281 轮曾临时改成跨轮累计证据。不能把上表门槛用在整个赛季。[^rules]

## 发布模型与网络成绩

技术报告列出的六项数学测试均分从起点的 48.1% 升到第 281 轮的 80.2%。对照模型与网络检查点采用的重复惩罚设置不同。发布的 Affine-I-9B 从第 289 轮模型出发，团队另做了五轮包含指令、数学和代码的离线训练。发布版的全部提升无法只归给矿工提交的数据。[^model]

## 12 月下旬的连续训练

截至 12 月 26 日 09:23 UTC，[公开状态](https://affine.io/public/epoch-status.json)显示第 8 期已开放，最低提交块为 9,780,391（12 月 22 日 19:52:24 UTC）。这里的期数是接收批次的入口编号。项目指南列出的底座改为 Qwen4-35B-A3B。矿工还须附交按该批次训练的 LoRA 和训练记录，供后续核查。验证端仍从批次重新训练。[^intake]

### 两个候选同时训练

8 个工作进程分别领取任务，每份比较 50 至 1,000 对回答。第一个严格胜过当前主模型的候选可以接替它。假设甲乙都从模型 H 开始，甲先通过，主模型换成 H′。乙后来在 100 题中有 12 题独对、8 题独错，另 80 题与 H 同对或同错。乙的增益为 `(12 − 8) / 100 = 4%`，记入历史成绩。乙没有挑战过 H′，所以不能替换它。[^jobs]

### 奖励按历史成绩分

项目按历史记录估计每个 hotkey 的预期增益。结果少、波动大时，估计通常更靠近群体均值。取有资格的前十名，扣除分界值，给极小的得分设下限，再按得分平方分配权重。若正增益不足十名，分界值可以低于零。因此即使某次更新没有换主，仍可能取得权重。[^rank]

例如只有两名合格矿工，估计增益为 2 和 1 个百分点，分界值为零，两者都高于下限。权重比是 `2² ∶ 1² = 4 ∶ 1`，即 80% 和 20%。连续 64 个由其他矿工完成的有效计分批次会使旧记录到期。排队、失败和重试不计。验证端按小时提交权重，8 个工作进程也不能当成 8 名链上验证者。

**版本仍有一处差异。** 12 月 25 日项目指南和次日状态页都写 `bayesian-spread-v7`，同一提交内的公开评分文件仍标 `v4`。以上只复算给定估计值后的权重，无法从该文件确认线上估计器的全部细节。[^version]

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
