# 链下任务验证的边界与成本

> **状态**：分析，含作者判断<br>
> **核对**：2026-12-29<br>
> **相关**：[Yuma 共识](../mechanisms/yuma.md)、[刷排放的手法史](gaming.md)、[个案笔记](../subnets/cases.md)

Bittensor 子网的奖励结算与任务核验分处链上与链下两层：单个席位分到的代币数额可由归档区块状态与权重矩阵逐笔复算，而矿工在评测时刻是否真实交付算力、推理或带宽，则依赖子网链下验证程序的采样与存证机制。

[Yuma 共识](../mechanisms/yuma.md)综合多名验证者的评分行，[Null 共识](../mechanisms/null.md)只读取子网主单一行有效权重。无论采用哪套链上结算，链本身都只校验矩阵运算和签名，不会替验证者重跑大模型，也不会重测机房带宽。

## 六类任务的可复算性分级

| 类型 | 例子 | 外部独立复核边界 |
|---|---|---|
| 确定性重算 | 无损压缩、数学证明、固定种子程序 | 能，输出逐字节一致 |
| 统计重算 | 留出集损失、配对准确率检验 | 能，在给定置信区间内复现 |
| 依赖特定硬件 | GPU 型号核验、Intel TDX / NVIDIA SPDM 远程证明 | 部分，依赖芯片厂根证书与度量链 |
| 延迟揭晓 | 金融交易盈亏、事件预测 | 事后可对照公开行情核验 |
| 主观评价 | 开放式文本偏好、视觉审美 | 不能逐题定真伪，只能看裁判间一致性 |
| 瞬时服务质量 | 容器 NAT 带宽、首字延迟、在线率 | 仅测量当刻有效，事后无法重测同一时刻 |

六类分级按证据留存性质划分，不代表实现难度高低。无损压缩虽能逐字节比对还原结果，若赛后不公开原始评测语料，外部观察者仍无法独立重跑当轮排名。

### 锚题否决与置信下界扣减

Affine 的复现指南记录过一次项目方自查。剔除专门检测能力退步的锚题后，第 219 轮共有 2,000 道计分题，题目顺序和权重全部吻合；锚题虽不计入准确率增益和 `z` 值，却具有否决晋级的效力。当时的公开重放脚本漏掉了锚题否决步骤，仅凭同一批计分题单仍不足以复现最终晋级结果。[^affine]

[Teutonic 第 58 轮](../subnets/teutonic.md#第-58-轮和第-59-轮的分界)采用的置信下界公式同样依赖逐样本明细。设剔除某份更新后，三条留出样本上的损失分别上升 `0.01`、`0.02`、`0.03`：

| 复核环节 | 算例 | 能确认的事 |
|---|---|---|
| 均值差 | 平均上升 `0.02` | 该份更新在这三条样本上降低了损失 |
| 抽样波动 | 样本标准差 `0.01`，标准误约 `0.00577` | 三条记录之间的离散程度 |
| 置信扣减 | `max(0, 0.02 − 2 × 0.01 / √3) ≈ 0.00845` | 按第 58 轮公式得出的中间贡献分 |

<figure class="diagram">
  <strong>均值改善 0.02 扣除两倍标准误后的置信下界得分</strong>
  <div class="slabs">
    <span class="paid" style="flex-grow: 0.845"><i><span>留下 0.00845</span></i></span>
    <span class="cut" style="flex-grow: 1.155"><i><span>扣掉两倍标准误</span></i></span>
    <span></span>
  </div>
  <div class="axis"><span style="--at: 0">0</span><span style="--at: 33.33">样本 0.01</span><span style="--at: 66.67">均值 0.02</span><span style="--at: 100">样本 0.03</span></div>
  <figcaption>从样本均值中扣减两倍标准误后保留正残差，第 58 轮与 Run 6 共用同一置信下界公式。</figcaption>
</figure>

仅凭三条损失差，外部复算到此即耗尽输入：继续向上游追查原始损失，须取得同一底座检查点、矿工提交的增量文件、留出集文本和推理精度参数；向下游核对链上发放，则须结合跨轮半衰期衰减公式与区块写入值。该网在 12 月 20 日至 26 日的第 58 至 60 轮旧协议已于 12 月 26 日退役，但 12 月 27 日启动的 `Run 6` 又在独立留出集 `Split B` 上重新启用了同样的 `max(0, μ − 2 × SE)` 残差检定。

### 单题得分到链上权重的三层折算

旧版官方子网模板要求矿工返回输入数值的两倍，适合拆解“单题对错”“验证者本地移动平均”与“链上待交权重”三层转换。该模板仓库已于 2026 年 7 月归档，这里只重放固定提交里的计分步骤。[^template]

设某验证者本地记录甲、乙、丙上轮得分为 `[0.8, 0.6, 0.4]`，本地指数移动平均更新率取 `0.2`。本轮仅抽中甲和乙，输入题目为 `7`，甲答 `14`、乙答 `13`（忽略其余 UID）：

| 阶段 | 甲 | 乙 | 丙 |
|---|---:|---:|---:|
| 当轮判定 | 答对 | 答错 | 未抽中 |
| 放回全长零数组 | 1 | 0 | 0 |
| 旧分乘 0.8 + 本轮分乘 0.2 | 0.84 | 0.48 | 0.32 |
| 按三席总和 1.64 归一化 | 21/41 | 12/41 | 8/41 |

丙并未答错，本地分数却从 `0.4` 跌到 `0.32`。原因在于该模板先初始化一行全零向量，填入被抽中矿工的当轮得分后，对**整行所有席位**统一做移动平均更新；假如当轮一个矿工都没抽中，输入为空，函数提前返回，三个席位的旧分反而维持原值。“其他席位被抽中答题”与“整轮轮空”对未抽中的丙产生了不同结果。

若改用“仅更新当轮被抽中席位”的记账函数，丙将保留 `0.4`，甲归一化后的相对权重则变为 `0.84 ÷ 1.72 ≈ 48.84%`，低于前一种写法的 `51.22%`。甲提交的答案未变，仅更换抽样回填函数便会改变该席位在链上权重向量中的份额。

要完整复核这一步，验证者至少得公开当轮题目、抽样名单、矿工原始响应、上一轮本地状态及更新率；往后还要经过[提交前 `u16` 量化](../start/roles.md#链下分数到-u16-整数权重的量化)、时间锁揭示以及[链上异常票过滤](../mechanisms/yuma.md#权重矩阵的五道前置过滤)。此处的 `0.2` 为验证者链下自选的移动平均系数，与链上 Yuma 共识更新 bonds 的学习率相互独立。

## 代表性子网的实际验证拓扑

2026 年 12 月末头部与代表性子网的链下核验做法差异明显：

- [SN51 Lium](../subnets/lium.md) 仅由团队运营 1 名主验证者，每 15 分钟 SSH 巡检在线显卡；矿工端镜像硬编码了该主验证者公钥，外部机器无法自行抽检矿工。其余约 11 个持有许可的席位运行轻量审计器 `sn51-auditor`，直接从 `lium.io` 接口拉取官方已验证结果写链。链上多行一致权重并不代表多次独立探测。[^lium]
- SN53 engy 在官方仓库 `docs/SN53_ONE_PAGER.md` 中写明，现网生产环境未启用任何逐响应推理证明（`TOPLOC` 流水线已移除），仅靠机器准入审核与网关日志结算；社区轻量验证者无需 GPU，只校验主验证者的 `sr25519` 签名并原样转发权重，详见 [四名验证者的算例](decentralisation.md#上游评测复用与质押权重集中)。[^engy]
- [SN64 Chutes](../subnets/chutes.md) 自 2026 年 10 月起强制校验 Intel TDX 与 NVIDIA GPU 远程证明（`sek8s`），但承载计分与网关路由的 `chutes-api` 仓库自 2026 年 9 月 3 日停更并设为只读归档；最后公开版本按 24 小时实例存活时长计分，网关主动剥离普通调用的 `logprobs`，且 `cllmv` 逐 token 校验在 `tee=True` 实例上失败后仅记日志警告。[^chutes]
- [SN3 Teutonic](../subnets/teutonic.md) 与 [SN120 Affine](../subnets/affine.md) 在链上均启用 `Null` 共识，全网仅子网主 1 个席位持有验证许可。外部研究者可凭公开状态文件，逐项复算 [Teutonic 第 60 轮滚动权重](../subnets/teutonic.md#从第-60-轮追到链上)与 [Affine 换题复评结果](../subnets/affine.md#第-191-轮与第-282-轮)，但若要从头重跑 LoRA 训练或 `Split B` 留出集损失，仍须取得完整提交载荷与同等 H100/B200 算力。
- SN68 NOVA 的每轮蛋白靶点与反应库由起始区块哈希确定性派生，矿工用 Drand 时间锁加密提交后，多名在线验证者各自在 GPU 上运行 Boltz-2 与 BoltzGen，再通过分数共享接口取全网均值定胜负，属于少数由多台验证者真正重复运行推理模型的子网。[^nova]
- SN15 ORO 由多名验证者各自运行评测，取有效运行的平均通过率（2026 年 10 月 22 日起按单题通过或失败计分），重算整轮结果需取得当轮隐藏题单与有效运行清单；SN1 Apex 则将任务和评测器打包进同一公开仓库，无损压缩还原结果可在任意本地机器逐字节核验，见 [SN1 单仓库竞赛](../subnets/cases.md#sn1-apex-的单仓库竞赛)。[^oro]

## 可审计评测机制的六项特征

1. 评测输入在截标后才揭晓，由公开随机源（如收盘区块哈希或 Drand 轮次）确定性派生。
2. 评测程序开源、锁定版本与依赖哈希，支持断网离线复现。
3. 每轮归档完整输入、矿工原始输出与中间得分，保留期足以供外部抽检。
4. 资源上限采用确定性计量（字节数、指令数、固定 token 窗口），不直接拿墙钟耗时定胜负。
5. 出错时分清责任在矿工、网络还是裁判，分别约定重试或剔除规则。
6. 发奖规则预先写明平局破平、同构去重和事故回滚办法。

## 三条验证降本路线与信任取舍

一旦全量评测开销接近甚至超过矿工自身的执行成本，由多名验证者各自全量重跑在经济上便难以持续。主网子网目前主要采取三条降本路线：

| 降本路线 | 主网代表子网 | 削减的验证开销 | 转移后的信任与风险边界 |
|---|---|---|---|
| 高频抽查配重罚 | SN51 Lium（15 分钟硬件端口巡检、6 小时容器 NAT 测速，违约掉线罚 24 小时租金） | 全天候连续监测开销 | 瞬时抽查仍可能漏过间歇性降级，且依赖中心化巡检入口 |
| 只验启动证明或主节点签名 | SN64 Chutes、SN4 Targon（核验 TDX/SEV-SNP 与 GPU 远程证明）；SN53 engy（轻量节点验主节点签名） | 验证者逐次重跑大模型推理的 GPU 成本 | 信任锚点转移到镜像签名根密钥或单一主网关 |
| 单方评测配公开重算记录 | SN3 Teutonic、SN120 Affine（启用 `Null` 共识，公开留出集得分、标准误与权重明细） | 多验证者重复重训与评测的冗余算力 | 子网主握有单点停机与改规权限 |

三条路线各有明显取舍，还没有哪一种在主网上证明通用。

<figure class="illustration">
  <strong>三类链下任务核验路线与信任锚点</strong>
  <span class="plate"><img src="/images/verification-spectrum.webp" alt="三列并排对比高频探针抽查路线（如 SN51 Lium 的 15 分钟 SSH 巡检配违约重罚）、硬件 TEE 远程证明路线（如 SN64 Chutes 与 SN4 Targon 的 TDX/SEV-SNP 加 GPU 芯片签章）及单席评测配公开记录路线（如 SN3 Teutonic 与 SN120 Affine 的 Null 共识加公开留出集得分明细），三者底部统一汇入仅校验签名与矩阵运算的 Subtensor 链上结算层。" width="1536" height="864" loading="lazy" decoding="async" /></span>
  <figcaption>三类降本路线分别把信任锚点放在中心化探针入口、硬件芯片厂与镜像根密钥，或单席子网主公开的留出集评测账本上；链上运行时本身不重跑链下负载。</figcaption>
</figure>

## 作者的判断

评估一个子网的评测可信度时，名义注册的验证者数量，远不如“外部第三方能否无特权离线复算上轮得分”可靠。若数十名 Yuma 验证者仅转发单一闭源控制面的签名得分，实际信任锚点仍集中在项目方网关；反过来，即便子网采用单席决选的 `Null` 共识，只要项目方按轮完整归档输入种子、矿工提交哈希与逐样本损失明细，外部研究者仍可独立验出异常改分或跳步。

[^affine]: 项目方：[Affine 第 219 轮与第 221 轮题单](https://github.com/AffineFoundation/affine/blob/969a9a67f586fd3437e19736ce964d91961e3d16/v2/REPLICATE.md#L373-L379)、[重放工具的限制](https://github.com/AffineFoundation/affine/blob/969a9a67f586fd3437e19736ce964d91961e3d16/v2/REPLICATE.md#L411-L417)。
[^template]: 官方历史示例：[归档声明](https://github.com/opentensor/bittensor-subnet-template/blob/539b77c30d60dea236ab1c48a3bde7f495caf516/README.md#L1-L6)、[抽样与回填](https://github.com/opentensor/bittensor-subnet-template/blob/539b77c30d60dea236ab1c48a3bde7f495caf516/template/validator/forward.py#L38-L62)、[判题](https://github.com/opentensor/bittensor-subnet-template/blob/539b77c30d60dea236ab1c48a3bde7f495caf516/template/validator/reward.py#L24-L55)、[更新整行](https://github.com/opentensor/bittensor-subnet-template/blob/539b77c30d60dea236ab1c48a3bde7f495caf516/template/base/validator.py#L319-L364)、[归一化与后续处理](https://github.com/opentensor/bittensor-subnet-template/blob/539b77c30d60dea236ab1c48a3bde7f495caf516/template/base/validator.py#L234-L280)。新旧接口差异见[官方迁移指南](https://www.bittensor.com/docs/migration)。
[^lium]: 项目方：[Lium 验证说明](https://docs.lium.io/validators)、[社区审计器 `sn51-auditor` 数据源](https://github.com/Datura-ai/sn51-auditor/blob/8747140bece10a6a79f871d0c81909cb06bc0bae/README.md#L1-L4)。
[^engy]: 源码：[`hanlinai/engy` `SN53_ONE_PAGER.md`](https://github.com/hanlinai/engy/blob/main/docs/SN53_ONE_PAGER.md)、[`README.md` 核对步骤](https://github.com/hanlinai/engy/blob/ba18a8aa3b4f0eaa3d0dc374f5f12b4f4a1833ef/README.md#L115-L126)。
[^chutes]: 源码与三方审计：[`chutesai/chutes-api` 归档提交 `3b5609f`（2026-09-03）](https://github.com/chutesai/chutes-api/commits)、[`chutes-api/api/chute/util.py`](https://github.com/chutesai/chutes-api/blob/main/api/chute/util.py)、[zoan.space Chutes 验证审计（2026-11-29）](https://zoan.space/llm-verification/chutes.html)。
[^nova]: 源码：[`metanova-labs/nova` `VALIDATOR.md`](https://github.com/metanova-labs/nova/blob/main/docs/VALIDATOR.md)。
[^oro]: 项目方：[ORO 练习环境](https://docs.oroagents.com/docs/miners/quick-start)、[2026-10-22 规则更新](https://docs.oroagents.com/docs/resources/changelog)、[有效运行汇总](https://oroagents.com/docs/miners/scoring)。
