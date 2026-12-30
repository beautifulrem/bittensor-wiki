# 刷排放的手法史

> **状态**：分析，含作者判断<br>
> **核对**：2026-12-29<br>
> **相关**：[链下任务验证的边界与成本](verification.md)、[排放规则变迁](../history/emission-rules.md)、[UID 注册与淘汰](../mechanisms/uid-registration.md)

链上与链下激励公式将排放绑定到具体代理指标后，套利者便会围绕公式漏洞构造低成本刷分策略；主网自根网投票至 dTAO 成熟度门槛的历次规则升级，大多针对既有套利路径做定向封堵。

## 子网间 TAO 份额博弈

| 手法 | 依赖的规则 | 后续对策 |
|---|---|---|
| 大验证者把根网票投给自己参与验证的子网[^dtao] | 根网质押加权投票 | 2025-02 [dTAO 上线](../events/2025-02-dtao-launch.md)，改按市场池价分配 |
| 按矿工持币量发奖，人为锁仓拉高池价 | 池价决定排放份额 | 链级无硬禁令；[SN28](../events/2025-02-sn28-meme.md) 靠高根网权重压低份额并促使团队接手转型 |
| 早期拉高池价后长期靠平滑均线惯性拿份额 | 指数移动平均慢线 | 2025-11 切入 [TaoFlow](../history/taoflow.md) 净质押流计分 |
| 用矿工排放或团队国库循环买入刷净流入 | 净质押流决定份额 | 2026-06 弃用 TaoFlow，回归价格与流量混合及后续慢线门槛 |
| 把矿工激励导向子网主席位销毁以减少抛压 | 流量与价格指标 | 2026-06 引入[烧毁惩罚](../history/burn-penalty.md)，2026-12 `v505` 取消 |
| 把激励发给团队控制的普通外部 UID，绕开烧毁统计 | 按子网主归属识别烧毁 | 2026-12 `v505` 取消烧毁惩罚并开放显式销毁槽位（规避动机随之消失） |
| 新建子网突击大额买入，赶在门槛生效前套取排放 | 三次方价格门槛 | 2026-12 引入[信用流量与资金成熟度折扣](../mechanisms/credited-flow.md)（未成熟余额约 13.9 天半衰期） |

## 子网内 alpha 评分博弈

子网内部的评分博弈集中在席位拆分、回环伪造、提交抄袭、种子过拟合、旧权重沿用与裁判接口攻击六类手法（其中 SN105、SN107、SN55 与 SN61 的具体数字各见于 1t1b 日报或 SubnetRadar 单一社群汇总源，未做独立取证）：[^community]

### 单一主体批量占席位

只要奖励按在线席位均摊或按小房间分组排名，控制多套冷热钱包就能稀释他人份额。据社群统计，SN105 Beam 在 2026 年 12 月曾出现同一控制方用 11 个钱包占据 73 个 UID（占全网 256 席位的 `28.5%`）操纵房间排名；SN107 Minos 也曾一次性封禁来自两个 IP 地址的 150 个矿工注册。[^community]

### 伪造回环自测

验证者若只靠矿工节点自报或端到端回环测速，矿工就能在同一机房内自发自收。SN105 在 2026 年 10 月排查异常高速传输记录时，发现部分节点将文件传给自己以绕过真实上行带宽校验。[^community]

### 抄袭与微调抢跑

公开权重或开源代码仓库的竞赛里，后发矿工常直接复制榜首提交，或仅叠加极小随机噪声、换用同构化学表示重复提交。各训练与科研子网在 2026 年 12 月密集升级了针对性拦截：

- [SN3 Teutonic Run 6](../subnets/teutonic.md) 采用贪心顺序残差合并，按 `Split A` 排序后逐份在独立留出集 `Split B` 上检验残差损失下降（`max(0, μ − 2 × SE)`）；后排提交若只是前排模型的克隆或加噪副本，残差增益为零，直接得 `0` 分。
- [SN120 Affine 同步轮次](../subnets/affine.md) 每轮同测 2,000 道配对题，仅单轮第一名按超线性指数 `max(0, δ − 2.0 × SE)^1.5` 计分，拆成多个 hotkey 提交同一策略无法摊高总回报。
- SN68 NOVA 在提交阶段强制使用 Drand 时间锁加密防止截标前偷看；截标后用 RDKit 计算分子 `InChIKey` 剔除换名同构体，限制与该靶点历史提交的最高相似度不超过 `0.5`，且整批指纹香农熵低于 `0.25` 或含任一违规分子即整单归零。[^nova]

### 针对公开种子的过拟合

若评测输入或随机种子可事先预测，矿工就能专门针对当轮样本硬编码调参。SN55 NIOME 在 2026 年 11 月的社群复盘中指出，部分头部提交仅在当轮抽中的特定随机种子上表现突出，换用新种子后成绩骤降。[^community]

### 验证者沿用旧权重

独立跑评测的机器或 API 开销一旦高过验证者单轮分红抽成，就会有验证者直接复制他人权重或反复提交过期的历史评分缓存。链上多行权重完全一致只能提示“需要核查评测批次”，不能单凭链上向量断定作弊或故障，排查步骤见 [SN100 验证者停摆抽查](../events/2026-10-sn100-validator.md)。

### 诱导或冒充裁判

在带有罚没机制或开放矿工查询端口的子网里，攻击者会直接针对裁判接口下手。[2026-10 SN7 押金误扣事件](../events/2026-10-sn7-collateral.md)中，验证者跨链核验逻辑存在缺陷且未按真实手续费封顶，导致诚实矿工押金遭错误罚没；SN61 也有矿工反映外部人员冒充验证者请求其未鉴权接口，套取结果后抢先提交并获取名次与得分。[^community]

## 常见防御手段与局限

| 对策 | 有效范围 | 固有局限 |
|---|---|---|
| 先提交哈希承诺、截标后再揭示（或时间锁加密） | 拦截截标前直接抄袭 | 普通哈希承诺必须混入提交者 `hotkey`，否则其他席位可直接复制同一哈希值 |
| 截标后用区块哈希或 Drand 随机源派生题单 | 抑制背题与种子过拟合 | 依赖公开可验证随机源，且验证端每次都得现算基准分 |
| 按边际残差或结构指纹去重计奖 | 抑制单一主体多席位提交同质成果 | 必须明确定义等价距离（如 `InChIKey` 或独立留出集残差） |
| 要求领先卫冕者固定幅度并通过置信检验 | 过滤微调噪声与运气波动 | 门槛设太高会压制渐进式真实改进 |
| 提高注册销毁费或引入冻结押金 | 抬高批量占席位的资金成本 | 同时把资金有限的诚实个体矿工挡在门外 |
| 按钱包冷钥、GitHub 账号或 IP 封禁 | 拦截最粗糙的脚本多开 | 更换代理 IP 与新钱包即可绕过 |
| 由项目方维护闭源私有测试集 | 防止训练集污染 | 出题方本身成为无法由外部审计的单点信任 |

## 多批次方差与置信门槛

SN56 Gradients 在 2026 年 12 月初公布过一次夺冠门槛复核。团队用多组不同随机种子反复重跑在位擂主（Boss）的同一份代码，测算其自身方差并与历次换擂主的领先幅度对比，最终决定保留微调赛 `1%` 的领先门槛（配合 99% 置信度的逐样本配对 Bootstrap 检验），同时调高第二、三名的奖励分账比例：`1%` 门槛守住换擂主的信噪比，次席分账则让接近擂主分数的有效改进也能分到激励。[^grad]

设甲、乙两份新提交分别与旧擂主做三批配对测试，正数代表新提交优于旧擂主：

| 提交 | 第一批 | 第二批 | 第三批 | 简单平均 |
|---|---:|---:|---:|---:|
| 甲 | +3.6% | −0.4% | −0.2% | +1.0% |
| 乙 | +1.0% | +1.0% | +1.0% | +1.0% |

<figure class="diagram">
  <strong>均值同为 +1.0% 时的单批波动与胜率对比</strong>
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
  <figcaption>灰色基线代表在位擂主成绩，基线以上为正向提升，基线以下为性能回退。</figcaption>
</figure>

只看简单均值，甲和乙同为 `+1.0%`；拆开批次看，甲有两批退步、全靠第一批拉高，乙则三批稳定胜出。同一份代码重跑一轮的随机波动就接近 `1%`，单次高均值不足以证明模型真有提升。该对比仅演示批次方差，SN56 实盘晋级还结合 7 局 5 胜场次判定。

### 基础设施报错率对有效计分分母的影响

SN15 ORO 自 2026 年 10 月 22 日起将单题评分改为二值通过或失败。按项目主站规则，环境或裁判引起的普通基础设施错误，在该次运行中先记零分；只有这类错误占当轮总题数的比例**超过 30%**，才把整次运行算作基础设施故障作废重排（验证者宿主机崩溃另有独立重试通道）。[^oro]

以一轮 10 道题为例（不含宿主机级重试）：若矿工答对 7 题、另 3 题遇普通基础设施报错，报错率恰好 `30%` 未超线，当次有效得分记 `7/10`；若答对 6 题、另 4 题遇同类报错，报错率达 `40%` 超线，整次运行不计入有效均分。无论把后一种情况硬记为 60 分，还是剔除报错题改按 `6/6` 记满分，都会扭曲最终榜单。

## 作者的判断

- 只要多占一个 UID 能多领一份激励，单纯放宽席位上限只会放大多号套利空间。评分函数必须先界定什么样的提交算独立增量贡献。
- 赛后临时抹除争议时段直接损害矿工收益预期。SN105 事后直接剔除争议两天的计分数据，未恢复受波及矿工的原有名次，在社区引发强烈反弹；异常回滚与重赛条款应在开赛前写进代码和规则文件。
- `v602` 的[子网 TAO 份额](../mechanisms/subnet-share.md)只衡量兑换池慢线价格与成熟资金规模，链级公式不检测子网内部是交付真实服务还是空转刷分，核验须逐网审查评测代码与外部付费流水。

[^dtao]: 官方：[dTAO 白皮书](https://www.bittensor.com/dtao-whitepaper)（将验证者自投关联子网列为根网投票时代的核心利益冲突）。
[^community]: 三方社群汇总（单一来源，未独立取证原始日志）：[1t1b 社群日报归档（2026-10 至 2026-12）](http://1t1b.ai/) 与 [SubnetRadar 子网动态（SN55、SN61、SN105、SN107）](https://subnetradar.com/subnets)。
[^nova]: 源码：[`metanova-labs/nova` `MINER.md`](https://github.com/metanova-labs/nova/blob/main/docs/MINER.md)、[`VALIDATOR.md`](https://github.com/metanova-labs/nova/blob/main/docs/VALIDATOR.md) 与 [`config/config.yaml`](https://github.com/metanova-labs/nova/blob/main/config/config.yaml)。
[^grad]: 源码：[`gradients-ai/G.O.D` `docs/incoming_changes.yaml` 门槛复核条目 `threshold-recalibration`](https://github.com/gradients-ai/G.O.D/blob/2c997d58329a532864ecc0030df4ac70d6a38468/docs/incoming_changes.yaml#L23-L52)（标注 2026-12-04 实施、12-07 公告）。
[^oro]: 项目方：[ORO 计分文档第 2 节](https://oroagents.com/docs/miners/scoring)、[2026-10-22 规则变更日志](https://docs.oroagents.com/docs/resources/changelog)（2026-12-26 查阅）。
