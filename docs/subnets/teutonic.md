# Teutonic 的两类训练赛制

> **状态**：2026 年 6 至 8 月为整模对决；12 月 20 至 26 日早期批次合并协议已退役，12 月 27 日起运行 Run 6 同步顺序残差协议  
> **核对**：模型卡、仓库代码、公开轮次及主网区块 9,786,876（12-26）与 9,820,880（12-28）  
> **相关**：[Templar](templar.md)、[Affine](affine.md)、[Null 共识](../mechanisms/null.md)

SN3 Teutonic 是在原 [Templar](templar.md) 团队离场后接管 `netuid 3` 的大模型训练子网（2026 年 12 月下旬排放份额约 2.9%，采用 `Null` 共识）。该网先后运行过两类训练赛制：2026 年 6 月至 8 月的 `Teutonic-I` 采用完整模型挑战对决，每次仅晋级单一新擂主；12 月启动 350 亿参数循环架构协作训练，允许同轮多份低秩增量一并合入主模型，并在一周内从批次留一法迭代为双留出集顺序残差协议。

## 整模对决

Teutonic-I 项目报告称，6 月 2 日至 8 月 10 日完成 2,163 场对决，换了 203 次擂主，占约 9.39%。项目使用“10B”这个名称，模型卡和权重元数据记录的是 8,602,037,248 个参数。[^model]

### 自助抽样置信下界与换主门槛

矿工自行选择数据和训练办法，提交架构相同的模型检查点，也就是一套可以继续训练的完整参数。评测端给擂主和挑战者相同的序列，每条 2,048 个 token，逐条比较预测下一个 token 的交叉熵损失。[^duel]

1. 每条算 `擂主损失 − 挑战者损失`。正数表示挑战者在这条上更好。
2. 从这些差值中有放回地抽取同样多项，算一个均值，重复 10,000 次（即自助抽样 Bootstrap，用于衡量平均优势对样本抽样的波动敏感度）。
3. 取这些均值的 0.1% 分位数作为置信下界。按报告的默认规则，下界要**严格大于** 0.0015 才能换主。

| 对决情形 | 平均优势 | 下界 | 结果 |
|---|---:|---:|---|
| 每条都领先 0.002 | 0.002 | 0.002 | 换主 |
| 少数题领先很多，其余差异很小 | 0.003 | 0.001 | 保留擂主 |
| 恰好卡线 | 0.004 | 0.0015 | 保留擂主 |

旧技术报告图 2 另记载，换主下界曾于 7 月 21 日从 `0.0025` 下调至 `0.0015`（该日期仅见于旧报告检索缓存，原站页面已失效）。[^archive]

### 五任擂主滑动奖励窗口与外部基准对照

当时的奖励窗口覆盖现任和前四任擂主，只计仍在册的获胜者。若五席都符合条件，每席占 20%。失去擂主位置以后，仍可能领取一段时间的奖励。[^reward]

项目另列出 11 项基准的等权平均，Teutonic-I 为 62.28%，Covenant-72B 为 57.55%。单看 HellaSwag，Teutonic-I 为 79.42%，Covenant-72B 为 80.61%。这些是项目方汇总的测试结果，各模型的评测条件未必相同；链下擂主更替判定不使用该综合榜单。[^eval]

## 35B 协作训练

12 月的项目称为 Mechanism 1，训练一个约 350 亿参数、部分中间层循环复用的模型（底座 `teutonic-looped-qwen-35b`，共 `35,015,229,440` 参数；参考矿工需配备 8 张 80 GB 以上显存显卡）。指南里的链上承诺参数是 `mecid=0, channel=1`，项目的通道名称与链上机制编号须分开核对。该训练项目在 12 月 20 日至 26 日运行早期批次合并协议（已于 12 月 26 日归入 `RETIRED protocols`），12 月 27 日起切换至 `Run 6` 顺序残差协议。[^guide]

在 12 月 20 至 26 日的早期协议中，矿工拿到共同基础模型后在本地训练并上传改动：二维参数用 LoRA（两个低秩小矩阵的乘积）表示，一维参数和循环层参数另交增量。例如一个 `4,096 × 4,096` 的改动含 16,777,216 个位置，用秩 16 的两块矩阵只需 `4,096 × 16 + 16 × 4,096 = 131,072` 个数（128 倍是单个矩阵的元素数之比，整份文件还含其他层增量）。

### 单份初筛与留一法边际增益

初筛时，若有 N 份合格文件，每次只给基础模型加上一份改动的 `1/N`，在同一批序列上测平均损失；损失未下降者不进入组合。入选后区分两个量：**合并系数**决定这份更新按多大比例写入模型，**边际增益**则在保持其余系数不变时，测量从合并模型中拿掉这份更新会让损失回升多少。[^solo]

### 第 58 轮和第 59 轮的分界

项目于 12 月 23 日切换了计分路径。分别取第 58、59 轮中 `normalized_weight` 最高的一份提交对照（未假定两轮出自同一席位；两轮各有 256 个评测单元、1,048,576 个 token，评测序列不同，不可直接横向比较两列损失的绝对值）：[^epochs]

| 项目 | 第 58 轮 | 第 59 轮 |
|---|---:|---:|
| 文件数 → 单测通过 → 合并 | 18 → 15 → 11 | 11 → 11 → 11 |
| 全部组合的损失 | 2.328750 | 2.089966 |
| 拿掉这份更新后的损失 | 2.333205 | 2.094183 |
| 两者之差 | 0.004456 | 0.004217 |
| 配对差值的标准误 | 0.000145 | 0.000410 |
| 写入模型的系数 | 0.066667 | 0.075189 |
| 单轮奖励权重 | 0.083317 | 0.084334 |

<figure class="diagram">
  <strong>第 58 轮与第 59 轮的提交筛选与合并份数</strong>
  <b>第 58 轮，收到 18 份</b>
  <div class="slabs">
    <span class="paid" style="flex-grow: 11; --n: 11"><i v-for="n in 11"></i>合并 11</span>
    <span class="said" style="flex-grow: 4; --n: 4"><i v-for="n in 4"></i>未合并 4</span>
    <span class="cut" style="flex-grow: 3; --n: 3"><i v-for="n in 3"></i>未过 3</span>
  </div>
  <b>第 59 轮，收到 11 份</b>
  <div class="slabs">
    <span class="paid" style="flex-grow: 11; --n: 11"><i v-for="n in 11"></i>合并 11</span>
    <span style="flex-grow: 7"></span>
  </div>
  <figcaption>每格代表一份提交文件：第 58 轮中 11 份合并、4 份单测达标但未入组合、3 份单测淘汰；第 59 轮 11 份全部合入模型。</figcaption>
</figure>

**第 58 轮**采用等权固定系数：15 份通过单测，留一比较时其余各乘 `1/15`，计分先扣减两倍标准误（负值记零）；代入文件未舍入原值得 `(0.00445578 − 2 × 0.00014496) / 0.05 ≈ 0.083317`。[^old]

**第 59 轮**改为在限时预算内搜索非负合并系数，以最小化组合损失（当轮执行 74 次评测，状态记为 `converged=false`），计分直接以正边际增益除以 `0.05`，得 `0.00421672 / 0.05 ≈ 0.084334`；输出文件虽保留置信下界字段，但若按该字段折算会得出 `0.067952`，与实发记录不符。[^new]

这一轮 11 份更新的边际增益合计约 0.014529，整个组合相对原模型改善约 0.027667。每次拿掉一份的对照模型都不同，各份贡献不能简单相加来还原总改善。

### 独立新样本复测门控

第 59 轮又换一批样本复测，原模型损失 2.189526，候选组合 2.165300，获准写入。若新样本上打平、变差或出现非有限值，保留原模型。公开实现分别记录矿工得分与是否合并，仅凭单轮跳过合并无法反推各席位的单轮得分。[^gate]

## 从第 60 轮追到链上

单轮先把正增益除以尺度，合计达到 1 就按比例归一化，小于 1 则保留原值并另记余量。第 59 轮单轮权重之和约 0.290573。实际提交前还要跨 10 轮平均，缺席记零，再把正的平均值归一化。[^rolling]

| 项目文件 | 覆盖轮次 | 滚动表条数 | 项目记录的提交情况 |
|---|---|---:|---|
| [第 59 轮](https://pub-fbd87559ca60418a9c49e9fc1c66d7fc.r2.dev/published/epoch_0059/weights.json) | 50 至 59 | 18 | 未提交 |
| [第 60 轮](https://pub-fbd87559ca60418a9c49e9fc1c66d7fc.r2.dev/published/epoch_0060/weights.json) | 51 至 60 | 18 | 第 9,786,876 块提交 |

2026-12-23 17:29:24 UTC，第 9,786,876 块可查到 SN3 的 `WeightsSet`。在前后两块比较，SN3 最大的 `LastUpdate` 从 9,786,180 变为 9,786,876。取当块更新的那一行，每项按 UID 对齐项目第 60 轮的 `rolling_weights.normalized_weights`。[^chain]

例如最大的一项为 `0.2418926663 × 65,535 ≈ 15,852.44`，四舍五入得 15,852，链上也是 15,852。**18 项逐项相符，链上整数合计 65,535**。链上权重写入后还须经[子网矿工预算拆分](../mechanisms/emission-split.md)与 [Null 结算](../mechanisms/null.md)折算，因此单轮奖励权重 `0.084334` 并不等于分走全子网总排放的 `8.43%`。

## 12 月下旬的多次重置与 Run 6 顺序残差协议

12 月 26 日 17:23 UTC，团队将上述早期批次协议标为退役，先尝试切换到异步流式合并；在随后的 26 小时内，`Run 1` 至 `Run 5` 连续五次归档重来、多次退回初始检查点 `epoch_0000`（其中 `Run 3` 在进度 `head 118–128` 处出现数值发散，促使团队收紧参数范数上限）。[^run6]

12 月 27 日 19:42 UTC 启动的 **`Run 6`** 重新回到 **150 块（约 30 分钟）一轮**的同步节奏，并对提交通道与计分公式做了三处重构：[^run6]

提交通道改为私密上传配合频道动态销毁：同时接受任意 `TEU2` 稀疏/稠密参数增量或 LoRA `.safetensors`（单份上限 4,800 MiB），矿工用 Ed25519 签名向 R2 对象存储私密上传，并在链上 `channel=1` 提交付费频道承诺（动态销毁价范围 `0.01–1.0 TAO`，区块 9,818,102 起步价为 `0.08 TAO`），防止截标前公开扒取他人增量。

合并与计分改走双留出集贪心顺序残差检验。每轮按收盘区块哈希确定性切出两组互不重叠的 `64 × 2,048` token 样本 **Split A** 与 **Split B**；验证端先在 Split A 上单测筛选、排序并一维搜索最优步长 `alpha*`，再按顺序逐份在独立的 **Split B** 上检验残差损失下降，严格按置信下界记分：

```text
单份得分 credit = max(0, μ − 2 × SE)
```

只有 `credit > 0` 的更新才叠加进主权重；原样克隆或加微小噪声的副本在前序同源更新合并后，在独立 **Split B** 上的残差增益被大幅压缩，未跨过 `2 × SE` 置信下界的提交一律记 `0` 分并丢弃。链上权重最后按各席位历史 `credit` 的 **900 块（约 3 小时）半衰期**指数衰减累加后写回。

<figure class="illustration">
  <strong>SN3 Teutonic 整模挑战与双留出集顺序残差两代赛制</strong>
  <span class="plate"><img src="/images/teutonic-dual-regimes.webp" alt="上排为第一阶段 Teutonic-I 整模对决：矿工提交完整检查点，同测 2,048-token 序列损失差，经 10,000 次自助抽样取 0.1% 置信下界严格大于 0.0015 换主，并由 5 任擂主滑动窗口分奖；下排为第二阶段 35B 循环架构 Run 6 顺序残差协议：矿工私密上传增量并提交付费频道承诺，按收盘块哈希切分 Split A 单测搜索步长，再在独立 Split B 按序检验残差置信下界 credit = max(0, μ − 2×SE) 合并写链。" width="1536" height="864" loading="lazy" decoding="async" /></span>
  <figcaption>早期整模赛制每次只晋级单一新擂主；<code>Run 6</code> 协作赛制则通过独立留出集 <code>Split B</code> 上的顺序残差置信下界，在同一同步轮次内筛除同源克隆并合并多份有效低秩增量。</figcaption>
</figure>

截至 12 月 28 日 09:21 UTC，`Run 6` 已连续发布 17 轮（`0` 至 `16`），累计收到 71 份提交、合入来自 17 个 UID 的 46 份更新，每轮换题条件下的留出集损失从起点的 `13.568` 降至 `3.586`。同日区块 9,820,880 链上快照显示，SN3 获非零激励的 18 个外部席位归属 12 个钱包，其中头名外部钱包占比已从 12 月 23 日的 27.4% 升至 **62.0%**。（注：12 月 26 日社交媒体热传的循环语言模型互动帖，测的是团队另一项 `404M` 小模型实验，原帖并未提及 Bittensor 或 SN3 35B 主赛。）[^run6]

## 来源

整模对决统计与 35B 评测记录由项目方提供。本文核对算术和权重写入，未重训模型或独立复跑评测。

[^model]: 项目方：[对决统计](https://huggingface.co/dendriteholdings/Teutonic-I/blob/e283467bb19cc3bcab6c5c9cedc1b0a61a0f50c5/README.md#L13-L21)、[参数数目](https://huggingface.co/dendriteholdings/Teutonic-I/blob/e283467bb19cc3bcab6c5c9cedc1b0a61a0f50c5/README.md#L21-L37)、[模型元数据](https://huggingface.co/api/models/dendriteholdings/Teutonic-I)。
[^duel]: 项目方：[Teutonic-I 模型卡，训练方法](https://huggingface.co/dendriteholdings/Teutonic-I/blob/e283467bb19cc3bcab6c5c9cedc1b0a61a0f50c5/README.md#L41-L55)、[模型卡的配对重抽样规则](https://huggingface.co/dendriteholdings/Teutonic-I/blob/e283467bb19cc3bcab6c5c9cedc1b0a61a0f50c5/README.md#L45-L53)。
[^archive]: 项目方：《Teutonic-I 10B》技术报告图 2 的检索缓存，单一来源。可直接核对的[项目博客](https://blog.teutonic.ai/)与模型卡列出默认门槛。
[^reward]: 项目方：[五席窗口演示](https://blog.teutonic.ai/#rewards-title)。
[^eval]: 项目方：[基准明细](https://huggingface.co/dendriteholdings/Teutonic-I/blob/e283467bb19cc3bcab6c5c9cedc1b0a61a0f50c5/README.md#L57-L91)、[项目博客](https://blog.teutonic.ai/)。
[^guide]: 项目方：[12 月 24 日版提交物与窗口](https://github.com/unarbos/teutonic/blob/9d27efdef09f06e95484d52bbec7d642436ef8dd/docs/llms.txt#L9-L56)、[默认设置](https://github.com/unarbos/teutonic/blob/9d27efdef09f06e95484d52bbec7d642436ef8dd/src/teutonic_m1/config.py#L78-L94)。
[^solo]: 源码：[单项测试](https://github.com/unarbos/teutonic/blob/9d27efdef09f06e95484d52bbec7d642436ef8dd/src/teutonic_m1/cli.py#L1370-L1413)、[固定系数和置信下界](https://github.com/unarbos/teutonic/blob/9d27efdef09f06e95484d52bbec7d642436ef8dd/docs/llms.txt#L305-L361)。
[^epochs]: 项目方：[第 58 轮](https://pub-fbd87559ca60418a9c49e9fc1c66d7fc.r2.dev/published/epoch_0058/eval_results.json)、[第 59 轮](https://pub-fbd87559ca60418a9c49e9fc1c66d7fc.r2.dev/published/epoch_0059/eval_results.json)。源码：[12 月 23 日切换提交](https://github.com/unarbos/teutonic/commit/a4410d23fbf26f438fe3a2f56560f59e072919d9)、[实际调用](https://github.com/unarbos/teutonic/blob/9d27efdef09f06e95484d52bbec7d642436ef8dd/src/teutonic_m1/cli.py#L3056-L3072)。
[^old]: 项目方：[固定系数和置信下界](https://github.com/unarbos/teutonic/blob/9d27efdef09f06e95484d52bbec7d642436ef8dd/docs/llms.txt#L305-L361)，该说明与第 58 轮相符。
[^new]: 源码：[非负系数搜索](https://github.com/unarbos/teutonic/blob/9d27efdef09f06e95484d52bbec7d642436ef8dd/src/teutonic_m1/protocol/direct_optimal_merge.py#L250-L274)、[时间预算](https://github.com/unarbos/teutonic/blob/9d27efdef09f06e95484d52bbec7d642436ef8dd/src/teutonic_m1/protocol/direct_optimal_merge.py#L408-L436)、[保留其余系数](https://github.com/unarbos/teutonic/blob/9d27efdef09f06e95484d52bbec7d642436ef8dd/src/teutonic_m1/protocol/direct_optimal_merge.py#L680-L706)、[边际增益与得分](https://github.com/unarbos/teutonic/blob/9d27efdef09f06e95484d52bbec7d642436ef8dd/src/teutonic_m1/protocol/direct_optimal_merge.py#L502-L530)。项目方：[第 59 轮的搜索状态](https://pub-fbd87559ca60418a9c49e9fc1c66d7fc.r2.dev/published/epoch_0059/eval_results.json)。
[^gate]: 源码：[新样本](https://github.com/unarbos/teutonic/blob/9d27efdef09f06e95484d52bbec7d642436ef8dd/src/teutonic_m1/cli.py#L3190-L3200)、[严格下降判断](https://github.com/unarbos/teutonic/blob/9d27efdef09f06e95484d52bbec7d642436ef8dd/src/teutonic_m1/cli.py#L188-L207)、[记录得分与跳过合并](https://github.com/unarbos/teutonic/blob/9d27efdef09f06e95484d52bbec7d642436ef8dd/src/teutonic_m1/cli.py#L3341-L3368)。项目方：[第 59 轮复测](https://pub-fbd87559ca60418a9c49e9fc1c66d7fc.r2.dev/published/epoch_0059/eval_results.json)。
[^rolling]: 源码：[滚动计算](https://github.com/unarbos/teutonic/blob/9d27efdef09f06e95484d52bbec7d642436ef8dd/src/teutonic_m1/protocol/loo_lcb.py#L156-L207)、[提交分支](https://github.com/unarbos/teutonic/blob/9d27efdef09f06e95484d52bbec7d642436ef8dd/src/teutonic_m1/cli.py#L3543-L3601)。
[^chain]: 链上：主网区块 9,786,875 和 9,786,876 的 `System.Events`、`SubtensorModule.LastUpdate[3]` 和 `SubtensorModule.Weights[3, 204]`，2026-12-26 复查。
[^run6]: 项目方与链上：[`unarbos/teutonic` 2026-12-27 至 12-28 指南 `docs/llms.txt` 与 `Run 6` 公开评测结果](https://github.com/unarbos/teutonic)（`RETIRED protocols` 标注、Split A/B `max(0, μ − 2 × SE)` 顺序残差规则、900 块半衰期及第 0–16 轮记录）；主网区块 `9,818,102` 频道销毁报价与区块 `9,820,880` 激励集中度读数。
