# 刷排放的手法史

> **类型**：分析  
> **数据截至**：2026-12-24  
> **相关**：[验证为什么难](verification.md)、[排放规则变迁](../history/emission-rules.md)、[UID 注册与淘汰](../mechanisms/uid-registration.md)

规则按某个指标发钱，参与者就会优化那个指标。这里按出现顺序列出已经公开的手法、当时的规则和后来的对策。

## 子网之间：抢 TAO

| 手法 | 依赖的规则 | 对策 |
|---|---|---|
| 大验证者投票给自己参与验证的子网[^dtao] | 根网投票 | dTAO |
| 按持币给矿工发奖，拉高代币价格 | 价格决定份额 | 无直接禁止；SN28 靠根权重压下去 |
| 早期拉高价格后吃平滑惯性 | 平滑价格 | TaoFlow |
| 用矿工奖励或国库回购做流量 | 净流入决定份额 | 弃用 TaoFlow |
| 把矿工奖励导向自己并销毁，减少卖压 | 流量和价格 | 烧毁惩罚，半年后取消 |
| 付给团队控制的普通 UID，避开烧毁统计 | 烧毁惩罚 | 无 |
| 开新子网突击买入，赶在门槛前换排放 | 价格门槛 | 资金成熟度折扣 |

## 子网内部：抢 alpha

SN105、SN107、SN55、SN61 的事例各只见于一家社群汇总站（1t1b 或 SubnetRadar），未独立核实。

**一人多号**。SN105 Beam 在 2026 年 12 月有人用 11 个钱包拿下 73 个 UID，占席位 28.5%，操纵按房间计算的排名。SN107 Minos 封禁了来自两个 IP 地址的 150 个矿工注册。

**骗过测量**。SN105 在 10 月发现传输完成得快得不正常，原因是自己传给自己，绕过了上传校验。

**抄答案**。矿工复制排名第一的提交，或在对手公开成果后微调再交。

**过拟合**。SN55 NIOME 11 月的社群分析指出，头部提交只在当轮抽到的随机种子上高分。

**沿用旧权重**。多名验证者可能拿同一份旧评测提交。向量一致只能提示需要复核批次，见 [SN100 的链上抽查](../events/2026-10-sn100-validator.md)。

**操纵裁判**。伪造事件让裁判误判，见 [SN7 事件](../events/2026-10-sn7-collateral.md)。SN61 据报道有人冒充验证者查询矿工接口（一名矿工称自己的名次和分数因此被拿走）。

## 哪些对策有效

| 对策 | 有效范围 | 弱点 |
|---|---|---|
| 先承诺哈希后公开 | 抢先抄袭 | 哈希里要混入 hotkey，否则哈希本身可被抄 |
| 题目在提交后才生成 | 过拟合、背答案 | 要有公开可验证的随机源 |
| 按成果去重计奖 | 一人多号 | 要能识别只改了一点的副本 |
| 超过旧纪录一定幅度才算赢 | 微调抄袭 | 幅度过大会压制真实进步 |
| 提高注册费或押金 | 低成本占席位 | 也挡住诚实的小矿工 |
| 按地址或 IP 封禁 | 粗糙的多号 | 换地址即可 |
| 私有测试集 | 过拟合 | 出题人变成单点信任 |

## 把真进步和偶然波动分开

SN56 Gradients 在 2026 年 12 月公布了一次门槛复核。团队用不同随机种子重跑在位冠军的代码，再比较历次换冠军的成绩差距。项目保留了文本、图像比赛的 1% 门槛，同时提高第二、三名的奖励。前者影响谁能取代冠军，后者影响接近冠军的成果能否获得回报。[^grad]

假设两份提交都与旧冠军做三批配对测试，正数表示新提交更好。

| 提交 | 第一批 | 第二批 | 第三批 | 简单平均 |
|---|---:|---:|---:|---:|
| 甲 | +3.6% | −0.4% | −0.2% | +1.0% |
| 乙 | +1.0% | +1.0% | +1.0% | +1.0% |

<figure class="diagram">
  <strong>平均都好 1%，哪一份连赢三次？</strong>
  <div class="columns" style="--unit: 44px; position: relative; z-index: 1">
    <span data-k="a"><b>+3.6%</b><i class="said" style="--n: 3.6"></i></span>
    <span></span>
    <span></span>
    <span data-k="b"><b>+1%</b><i class="paid" style="--n: 1"></i></span>
    <span data-k="b"><b>+1%</b><i class="paid" style="--n: 1"></i></span>
    <span data-k="b"><b>+1%</b><i class="paid" style="--n: 1"></i></span>
    <u style="inset: auto 0 43px; border: 0; border-top: 2px dashed; box-shadow: none"></u>
    <small style="position: absolute; left: 33%; bottom: 48px; color: inherit; font-weight: 600; translate: -50%">平均 +1%</small>
  </div>
  <div class="slabs" style="--tall: 34px; margin-top: 0; z-index: 1">
    <span class="rest" data-k="a"><i>甲对旧冠军</i></span>
    <span class="rest" data-k="b"><i>乙对旧冠军</i></span>
  </div>
  <div class="columns" style="--unit: 44px; align-items: start; margin-top: 0">
    <span data-k="a"><small>第一批</small></span>
    <span data-k="a"><i class="said" style="--n: 0.4"></i><b style="margin: 0; translate: 0">−0.4%</b><small>第二批</small></span>
    <span data-k="a"><i class="said" style="--n: 0.2"></i><b style="margin: 0; translate: 0">−0.2%</b><small>第三批</small></span>
    <span data-k="b"><small>第一批</small></span>
    <span data-k="b"><small>第二批</small></span>
    <span data-k="b"><small>第三批</small></span>
  </div>
  <figcaption>灰台是旧冠军的成绩，立在台上是赢，挂在台下是输。</figcaption>
</figure>

只报均值，两份提交并列。按批次看，甲有两次退步，乙三次都改善。若同一程序重复运行时也经常波动 1%，仅凭这个均值无法说明新程序稳定领先。表中数据用来演示波动，项目实际判定还看任务胜场。

### 评测故障怎样改变分母

SN15 ORO 在 10 月 22 日把单题改为通过或失败。按项目主站的规则，环境或裁判引起的普通基础设施错误在该次运行中先记零，比例**超过 30%** 才把整次运行按基础设施失败处理。验证者机器的环境故障有单独重试规则。[^oro]

以一次 10 题为例，排除单独重试的情形。答对 7 题、另 3 题发生普通基础设施错误，比例恰好 30%，这次得 7/10。答对 6 题、另 4 题发生同类错误，比例为 40%，这次不能作为有效运行计入平均。给它记 60 分，或删去出错题后按满分计，都会改变总结果。

## 作者的判断

- 若多注册一个 UID 就多得一份奖励，单纯扩大席位也可能扩大重复领取的空间。评测应先说明哪些成果算独立贡献。
- 事后撤销成绩容易引发争议。SN105 选择把有争议的两天排除在计分外，没有恢复受影响者的排名，矿工并不满意。处理办法应当在规则里提前写好。
- v602 的[子网 TAO 份额](../mechanisms/subnet-share.md)受市场信号影响。是否完成了客户的工作仍需子网评测，不能从发放排名判断。

[^dtao]: 官方：[dTAO 白皮书](https://www.bittensor.com/dtao-whitepaper)，把它列为旧机制可被操纵的方式。
[^grad]: 项目方：[Gradients 门槛复核](https://github.com/gradients-ai/G.O.D/blob/2c997d58329a532864ecc0030df4ac70d6a38468/docs/incoming_changes.yaml#L23-L52)，规则记录标注 12 月 4 日实施、12 月 7 日公告。未独立重跑实验。
[^oro]: 项目方：[ORO 计分第 2 节](https://oroagents.com/docs/miners/scoring)、[2026 年 10 月 22 日规则变更](https://docs.oroagents.com/docs/resources/changelog)，2026-12-26 查阅。
