# 验证为什么难

> **类型**：分析，含作者判断  
> **数据截至**：2026-12-26<br>
> **相关**：[Yuma 共识](../mechanisms/yuma.md)、[刷排放的手法史](gaming.md)

一台显卡昨天有没有掉线，和它昨天分到多少奖励，需要两种不同的证据。奖励可以用链上记录复算。要核实掉线，还得找到当时的检测记录。

[Yuma](../mechanisms/yuma.md) 综合多行评分，[Null](../mechanisms/null.md) 使用当选者的有效评分行。两种规则都以评测结果为输入。链能核对计算过程，却不会重跑大模型或重做机房里的检查。

## 按能否重算分类

| 类型 | 例子 | 外人能否复核 |
|---|---|---|
| 确定性重算 | 压缩、数学证明、跑同一段程序 | 能，结果逐字节相同 |
| 统计重算 | 模型损失、保留集上的准确率 | 能，允许误差 |
| 需要特定硬件 | GPU 型号检测、机密计算证明 | 部分，依赖厂商根证书 |
| 延迟揭晓 | 交易收益、预测 | 事后能 |
| 主观评价 | 文本质量、设计 | 不能，只能看一致性 |
| 服务质量 | 带宽、在线率 | 只在测量当时有效 |

表里没有给任务排难度。例如压缩结果可以逐字节比较，但如果没有原始文件，公开评分程序也不足以重做这一次比赛。

### 题单相同，判定还可能不同

Affine 的重放指南记录了一次项目方自测。去掉单独检查退步的锚题后，第 219 轮有 2,000 道计分题，顺序和权重全部对上。锚题不进入增益和 z 值，却能否决一次晋级。该版重放工具没有执行这项否决。只拿到同一批题，不能断定谁应该获胜。[^affine]

另看 [Teutonic 第 58 轮](../subnets/teutonic.md#第-58-轮和第-59-轮的分界)用过的置信下界。假设拿掉某份更新后，三条样本上的损失分别增加 0.01、0.02、0.03。

| 复核环节 | 算例 | 能确认的事 |
|---|---|---|
| 差值 | 平均增加 0.02 | 该更新在这批样本上有帮助 |
| 波动 | 样本标准差 0.01，标准误约 0.00577 | 三条记录之间的差异 |
| 计分 | `max(0, 0.02 − 2 × 0.01 / √3) ≈ 0.00845` | 按当时公式能得到的中间分数 |

<figure class="diagram">
  <strong>平均改善 0.02，扣掉不确定性还剩多少？</strong>
  <div class="slabs">
    <span class="paid" style="flex-grow: 0.845"><i><span>留下 0.00845</span></i></span>
    <span class="cut" style="flex-grow: 1.155"><i><span>扣掉两倍标准误</span></i></span>
    <span></span>
  </div>
  <div class="axis"><span style="--at: 0">0</span><span style="--at: 33.33">样本 0.01</span><span style="--at: 66.67">均值 0.02</span><span style="--at: 100">样本 0.03</span></div>
  <figcaption>三条样本的损失差是 0.01、0.02、0.03。从均值往回扣两倍标准误，剩下的蓝块约 0.00845。这里只画第 58 轮的算法。</figcaption>
</figure>

如果只有三条损失差，复算到这里就用完了证据。要验证原始损失，须取得同一基础模型、提交文件、评测文本和运行设置。要核对发放，还要看跨轮汇总与链上提交。第 59 轮开始，项目的计分路径又变了。

### 从一道题追到一行票

旧版官方子网模板让矿工返回输入的两倍。它很适合把“答对”“本地得分”“准备提交的权重”分开。该仓库在 2026 年 7 月已标明归档，下面只重放固定提交里的计分过程。[^template]

假设某验证者记录甲、乙、丙上轮成绩为 `[0.8, 0.6, 0.4]`，本地更新率取 0.2。本次只抽到甲乙，题目是 7。甲答 14，乙答 13。暂不考虑其他 UID。

| 阶段 | 甲 | 乙 | 丙 |
|---|---:|---:|---:|
| 原始记录 | 答对 | 答错 | 未抽中 |
| 把本次成绩放回全长数组 | 1 | 0 | 0 |
| 旧分乘 0.8，加本次成绩乘 0.2 | 0.84 | 0.48 | 0.32 |
| 除以三人合计 1.64 | 21/41 | 12/41 | 8/41 |

丙没有答错，分数也降了。原因是这份实现先铺一行零，再填入抽中的成绩，最后更新整行。若这次根本没抽到人，输入为空，函数会提前返回，三人的旧分都不动。“有别人答题”和“本轮没人答题”对丙不同。

若另一套规则只更新抽中的人，丙会保留 0.4，甲的相对权重随之变成 `0.84 ÷ 1.72 ≈ 48.84%`，低于原先的 51.22%。改变抽样记账方法，即使甲的答案一字没变，也会改变他在票上的位置。

要复核到这一步，至少留存题目、抽中名单、回答、上一轮分数和更新率。之后还有[提交前量化](../start/roles.md#分数怎样变成能提交的整数)、揭示与[链上过滤](../mechanisms/yuma.md#哪些票会被排除)。这里的 0.2 是验证者自己选的本地更新率，与链上 bonds 的更新率分开。

[^template]: 官方历史示例：[归档声明](https://github.com/opentensor/bittensor-subnet-template/blob/539b77c30d60dea236ab1c48a3bde7f495caf516/README.md#L1-L6)、[抽样与回填](https://github.com/opentensor/bittensor-subnet-template/blob/539b77c30d60dea236ab1c48a3bde7f495caf516/template/validator/forward.py#L38-L62)、[判题](https://github.com/opentensor/bittensor-subnet-template/blob/539b77c30d60dea236ab1c48a3bde7f495caf516/template/validator/reward.py#L24-L55)、[更新整行](https://github.com/opentensor/bittensor-subnet-template/blob/539b77c30d60dea236ab1c48a3bde7f495caf516/template/base/validator.py#L319-L364)、[归一化与后续处理](https://github.com/opentensor/bittensor-subnet-template/blob/539b77c30d60dea236ab1c48a3bde7f495caf516/template/base/validator.py#L234-L280)。新旧接口差异见[官方迁移指南](https://www.bittensor.com/docs/migration)。

## 真有人独立验证吗

抽查 2026 年 12 月的头部子网：

- SN51 Lium 表示，团队运营一名检测者，每 15 分钟检查联网节点。社区审核程序也可提交权重，但公开代码从 Lium 接口取得最近一次检测的矿工数据。仅凭多份提交不能认定有多次独立检测。[^lium]
- SN53 engy 公布每名矿工的汇总量，轻验证者核对主验证者的签名和结果。项目把更完整的核验工具列在后续计划里。详见[四名验证者的算例](decentralisation.md#四名验证者做了几次评测)。[^engy]
- SN64 Chutes 的验证逻辑所在仓库 9 月归档，没有公开的后继版本。
- SN3 Teutonic 和 SN120 Affine 用 Null，各有一个链上验证许可。公开记录能复算[第 60 轮滚动权重](../subnets/teutonic.md#从第-60-轮追到链上)和[两次换题复评](../subnets/affine.md#第-191-轮与第-282-轮)。重做模型训练还要取到训练数据、环境和算力。
- SN15 ORO 的规则写明多个验证者各自运行，再取入选运行的平均分。2026-10-22 起任务按通过或失败计分。本地练习虽然能检查程序与评测环境是否兼容，仍要取得比赛当时的题目和有效运行清单才能重算。[^oro]
- SN1 Apex 公开任务和评测器。无损压缩可以在本地检验还原结果，再单独比较成绩与[奖励规则](../subnets/cases.md#sn1-apex一个仓库装下一场竞赛)。

上面摘录的是项目方规则和公开实现。独立运行过多少次，仍要逐场核对实际记录。

## 好的评测有什么共同点

1. 输入由提交之后才确定的公开随机数选出。
2. 评测程序公开、固定版本、能离线跑。
3. 每轮公开输入、输出和分数，保存足够久。
4. 资源限制用确定性计量（指令数、操作数），不用墙钟时间。
5. 出错时能区分是矿工的错、网络的错还是裁判的错，分别处理。
6. 发奖规则写明平局、重复提交和撤销怎么算。

## 成本

评测比干活还贵，子网就运转不下去。常见的省法有三种：抽查加重罚；让矿工提交便于核对的证明；把评测集中到一方，用公开重算来约束它。三种都有代价，没有哪种在主网被证明通用。

## 作者的判断

选子网时，“我能不能在自己的机器上把上一轮的分数重算出来”是最有区分度的一个问题。
[^affine]: 项目方：[第 219 轮与第 221 轮题单](https://github.com/AffineFoundation/affine/blob/969a9a67f586fd3437e19736ce964d91961e3d16/v2/REPLICATE.md#L373-L379)、[重放工具的限制](https://github.com/AffineFoundation/affine/blob/969a9a67f586fd3437e19736ce964d91961e3d16/v2/REPLICATE.md#L411-L417)。
[^lium]: 项目方：[Lium 检测频率](https://docs.lium.io/validators)、[社区审核的数据来源](https://github.com/Datura-ai/sn51-auditor/blob/8747140bece10a6a79f871d0c81909cb06bc0bae/README.md#L1-L4)。
[^engy]: 项目方：[现有材料和计划](https://github.com/hanlinai/engy/blob/ba18a8aa3b4f0eaa3d0dc374f5f12b4f4a1833ef/README.md#L20-L28)、[核对结果的步骤](https://github.com/hanlinai/engy/blob/ba18a8aa3b4f0eaa3d0dc374f5f12b4f4a1833ef/README.md#L115-L126)。
[^oro]: 项目方：[练习环境](https://docs.oroagents.com/docs/miners/quick-start)、[10 月 22 日更新](https://docs.oroagents.com/docs/resources/changelog)、[有效运行汇总](https://oroagents.com/docs/miners/scoring)。
