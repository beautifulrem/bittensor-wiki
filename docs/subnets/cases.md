# 个案笔记

> **状态**：快照<br>
> **核对**：各子网官网、公开接口、源码仓库与主网数据，2026-12-29<br>
> **相关**：[头部子网一览](overview.md)、[链下任务验证的边界与成本](../analysis/verification.md)、[按角色汇总的教训](../lessons/index.md)

本页选取 14 个代表性主网子网，对照公开源码、实时接口与链上激励读数，记录各类任务在提交载荷、链下核验机制与工程运维上的实际边界。例如同属大模型训练赛道，[SN3 Templar](templar.md) 聚合矿工本地训练的稀疏参数差值，[SN9 IOTA](iota.md) 按层切分流水线互传压缩激活值，而 [SN120 Affine](affine.md) 9B 赛季仅接收合成训练语料并由验证端重训候选模型。

## 四种大模型训练分工

对比训练类子网时，需区分矿工提交的计算载荷以及下一轮全局权重的晋级与合并规则。

| 子网与方案 | 矿工提交载荷 | 权重合并与晋级规则 |
|---|---|---|
| [Templar 的 72B 训练](templar.md) | 完整模型副本在本地训练前后的二值化稀疏差值（压约 146.3 倍） | 通过留出集抽检的更新取平均后写入全局动量 |
| [Teutonic 的两种比赛](teutonic.md) | 早期交完整模型；12-20 至 12-26 交 LoRA；12-27 Run 6 起交 `TEU2` 稀疏增量或 LoRA | Run 6 按 Split A 定步长，在独立 Split B 上顺序检定 `μ − 2 × SE > 0` 后逐份累加 |
| [Affine 的训练与复评](affine.md) | 9B 赛季与第 8 期均交训练题、推理轨迹和奖励数据 | 12-28 同步轮次每轮至多收 7 份重训 LoRA，同测 2,000 题，仅第一名过 `2 × SE` 门槛才换主 |
| [IOTA 的流水线预训练](iota.md) | 按编排器切分的流水线阶段计算并互传压缩激活值，合轮时分片归约权重 | 同层矿工按重叠分片执行 Butterfly All-Reduce（实验网试行 Streaming DiLoCo） |

链上许可数、实际评测进程数和场外矿池设备数是三项独立指标。主网区块 9,805,628 时，SN3 与 SN120 的 `SubnetEpochConsensus` 均设为 [Null](../mechanisms/null.md)，各自的 `ValidatorPermit` 向量里只有 1 个许可为真；SN9 虽启用 Yuma 共识且有 10 个验证者写权，但验证者全部直接拉取中心化编排器算好的同一组分数上链，参与训练的 700 余台设备作为矿池节点登记收款冷钱包，并不持有链上 UID。Macrocosmos 于 2026 年 12 月 16 日发布的 30B Nemotron 3 Nano 预训练实验，则完全跑在芬兰 Verda 云商的两个抢占式 GPU 集群上，未接入子网矿工。[^train-split]

## SN51 Lium 的收益预期与中心化巡检

[SN51 Lium](lium.md) 经营按秒计费的 GPU 容器出租，排放份额居全网第一。官网为机主提供按卡型测算的收益计算器，正式接入前即可对比参考时薪与闲置补贴上限；验证端每 15 分钟通过 SSH 执行约 35 道二值门控（含 Hashcat 负载、闭源 `DMCompVerify` 矩阵核验以及每 6 小时一次的 `sysbox-runc` 容器内真实 NAT 下载测速），任何一项未过都在 `miner_incentive_log.py` 中给出明确原因码；节点端的 `watchtower` 每 5 分钟轮询验证者私钥签名的镜像摘要自动滚动升级。2026 年 12 月 24 日读取时挂牌 3,231 张 GPU（77% 已出租）；12 月 29 日实时接口显示在线 3,383 至 3,407 张 GPU，实时出租率 `68.0%–68.7%`，项目方自报近 30 天开票总额（GMV）344.5 万美元。[^lium]

这套体验建立在单一主验证者之上。矿工节点镜像在编译期硬编码了团队验证者公钥，外部持有许可的节点只能运行轻量审计器复写官方分数。链上其他子网拨给 SN51 的 Gamma 额度默认停在对方子网主押金账户且默认日限额为 `0`，未实际执行 `gamma spend` 前不会流入 Lium，因此链上划拨额与平台自报收入口径无法直接互证，详见 [补贴与真实需求](../analysis/subsidy-vs-demand.md)。[^lium]

## SN64 Chutes 的机密迁移与归档断层

[SN64 Chutes](chutes.md) 提供兼容 OpenAI 接口的无服务器模型推理，公开各模型按百万 token 计价表并提供首字延迟（`:latency`）与吞吐（`:throughput`）实时路由，矿工奖励在排放前五名中最分散。2026 年 10 月至 11 月，网络废除早期的 `GraVal` 显存证明，强制所有新增节点部署在开启 Intel TDX 与 NVIDIA GPU SPDM 远程证明的裸金属机密虚拟机（`sek8s`）内。[^chutes]

官方文档长期将“代码开源”列为信任基础，但承载平台控制面、网关路由与验证者计分逻辑的 `chutes-api` 仓库在 2026 年 9 月 3 日提交 `3b5609f` 后即归档停更，未见公开后继仓库。最后公开的源码显示：矿工权重只按过去 24 小时 `实例存活秒数 × 硬件乘数` 汇总，零调用实例与满载实例每秒同酬；中心化网关默认剥离普通请求的 `logprobs` 字段，外部调用方无法自行抽检量化降级；所谓 `cllmv` 逐 token 校验在 `tee=True` 实例上失败后仅写日志警告而照常返回流式输出。此外，第三方监控站记录 Chutes 在 2026 年 5 月 29 日至 30 日曾中断服务近 47 小时（7 月亦有故障记录），而官方状态页 `status.chutes.ai` 在 2026 年 4 月至 12 月的所有月份均显示 `No incidents reported`。[^chutes]

## SN4 Targon 的收入看板与仓库工程缺口

[SN4 Targon](targon.md) 主打基于专用 TargonOS（Intel TDX / AMD SEV-SNP 配合 NVIDIA 机密计算）的整机 8 卡机密虚拟机。2026 年 10 月上线的公开看板在 12 月 24 日显示近 30 天收入 88 万美元、累计 16,522 名用户（未披露付款方身份，未经外部审计）；另有链上可核验的回购接口记录累计投入 `8,141.56 TAO`（折合约 201.9 万美元）回购销毁 SN4 alpha。各硬件池的目标卡数、目标单价和上限均通过公开 tRPC 接口披露，未被申领的排放预算打入指定销毁席位。[^targon]

核对 `manifold-inc/targon` 源码可见三处明显落差：其一，名为“矿工拍卖”，代码中矿工并不提交报价（`MinerBid` 无报价字段），单卡时薪上限在 `N* = (target_price × target_cards) / max_price` 处即开始稀释，早于官方文档声称的 `target_cards`；区块 `9,828,582` 时全网仅 3 个矿工 UID 拿到激励，头名 UID 156 独占 `67.42%`。其二，仓库无 `.github/workflows` 自动化测试与 CI。其三，`docs/validator/validator.md` 明文提醒 Docker Compose 默认将 MongoDB `27017` 端口暴露在所有网卡接口上、仅靠口令保护，却未在编排文件中改为绑定本地回环地址。[^targon]

## SN120 Affine 的退步披露与状态页滞后

[Affine-I-9B 技术报告](https://affine.io/paper.html)在展示数学与推理涨分的同时，也如实列出了落后于参照模型 Qwen3.5-9B 的评测项，例如 IFEval 宽松判定得分 `87.8` 对 `94.3`（两侧均取两套采样参数中的较高值）。[^affine]

该网的文档与状态接口曾多次不同步。2026 年 12 月中旬暂停训练提交当天，状态页显示停止，项目指南仍写着开放；12 月 22 日至 27 日第 8 期短暂试行 8 进程连续训练，随后在 12 月 28 日 06:43 UTC 合并代码改走同步轮次（每轮至多 7 份提交、同测 2,000 题、仅单轮第一名按 `max(0, δ − 2.0 × SE)^1.5` 计分）。然而截至 12 月 28 日核对时，线上指南 `affine.io/llms.txt` 已更新为同步轮次，状态接口 `epoch-status.json` 却仍标着旧的 `continuous` 模式和 `v10` 计分号，详见 [Affine 的训练与复评](affine.md#12-月下旬的连续训练)。[^affine]

## SN8 Vanta 的逐笔奖金账本与收支倒挂

SN8 Vanta（原 Taoshi PTN）运营自营交易挑战赛：零售交易员或链上矿工支付 `$33` 至 `$1,099` 不等的报名费（模拟资金 `$5,000` 至 `$100,000`），在不触碰 3%–5% 日内亏损与 5% 总回撤红线的前提下达成 10% 盈利目标（外汇链上赛道为 8%）即可晋级分润。截至 2026 年 12 月 29 日，官方透明接口与第三方核验平台 Payout Junction 均测得付费考核历史通过率为 `15.9%`（官方已完成付费单 `419` 过 / `2,218` 败，账户中位存活仅 `3.6` 天）。[^vanta]

公开账本 `verify.json` 逐笔列出每笔发放记录及对应的 Base 链 USDC 交易哈希（734 笔中有 558 笔附 BaseScan 哈希、36 笔附 Taostats 链接、136 笔为银行卡电汇）：2026 年 2 月 25 日至 12 月 29 日，挑战资格净销售额为 `90.4` 万美元（`$903,903`，共 3,301 单），累计向 232 名交易员发放奖金 `164.9` 万美元（`$1,648,840`）。支出超出报名费净收入约 `74.5` 万美元，差额全部由子网排放填补：验证者源码 `debt_based_scoring.py` 维护一本按周结算的“债务账本（Debt Ledger）”，每 5 分钟按各过关交易员尚未结清的美元欠款占比分配链上权重；当周排放折算美元超出应付总额时，多余权重打入销毁席位。仓库最新提交的 GitHub Actions CI 处于失败状态。[^vanta]

<figure class="diagram">
  <strong>SN8 Vanta 的收款与奖金 · 万美元</strong>
  <div class="bars">
    <div style="--end: 54.82"><span>挑战资格净销售</span><i class="said" style="--size: 54.82"></i><b>90.4</b></div>
    <div style="--end: 100"><span>付给交易员奖金</span><i class="paid" style="--size: 100"></i><b>164.9</b></div>
  </div>
  <figcaption>据团队透明接口与逐笔奖金账本（2026-02-25 至 2026-12-29），奖金支出比报名费净销售额多出约 74.5 万美元。</figcaption>
</figure>

## SN56 Gradients 的机器可读规则预告

SN56 Gradients 每周举办“挑战擂主（Beat the Boss）”代码锦标赛：矿工不拼自有算力，而是提交锁定 commit SHA 的开源训练或压缩 Docker 仓库并销毁报名费（2026 年 12 月 21 日起语言微调赛减半至 `0.3 TAO`、模型压缩赛减半至 `0.25 TAO`，图像赛暂停），由验证者在断网隔离的 H100 容器中统一运行并在隐藏测试集上做 99% 置信度的逐样本配对 Bootstrap 统计检验，胜出者代码开源发布。12 月 25 日起，矿工排放改为固定切分：微调赛道 `37.5%`、压缩赛道 `32.5%`、其余 `30%` 直接销毁。[^gradients]

其核心仓库 `gradients-ai/G.O.D` 维护了一份经 CI 脚本强制校验的 `docs/incoming_changes.yaml`，结构化记录每项待生效规则的实验依据、影响范围、生效周一日期与矿工应对操作，规则文档中的每条阈值也直接链向执行源码。与扎实的竞赛治理形成反差的是其商业侧可用性：2026 年 12 月团队将商业站 `gradients.io` 与子网竞赛站 `sn56.io` 拆分后，`gradients.io` 首页推广的付费接口返回 `HTTP 503`，文档站 `docs.gradients.io` 持续无法连接。[^gradients]

## SN68 NOVA 的区块哈希出题与一票否决

SN68 NOVA 每 361 个区块连续运行一轮双轨药物研发竞赛，同时评估小分子虚拟筛选与从头设计纳米抗体（VHH 序列占权重 `0.4`）。每轮的目标蛋白、反靶点蛋白、允许使用的组合化学反应库以及纳米抗体 CDR3 环长度，全部由该轮起始区块哈希确定性派生，无需人工出题且任何人可链上复现。矿工使用 Drand 时间锁加密提交候选载荷，截标后全体在线验证者各自用 Boltz-2 与修改版 BoltzGen 跑分，再通过分数共享接口取全网验证者均值定胜负，防止深度学习推理的非确定性噪声左右名次；验证者设权时将 `73.7%` 的权重固定打给 `UID 0` 销毁。[^nova]

为遏制微改母核刷分，NOVA 采取整单“一票否决”校验：单次提交批次中只要有 1 个分子或序列违规，整份提交全部记零。除常规成药理化性质过滤外，验证端用 RDKit 计算 `InChIKey` 拦截换名同构分子，核对同一靶点跨轮次历史记录（与历史提交的最高相似度不得超过 `0.5`），并要求整批分子的化学指纹香农熵不低于 `0.25`。[^nova]

## SN53 engy 与 SN75 Hippius 的验证边界

同样跻身排放前十五名，SN53 engy 与 SN75 Hippius 展示了链上 Yuma 共识在实际业务运行中的两种验证边界。

SN53 engy 运营兼容 OpenAI 与 Anthropic 接口的大模型推理网关。尽管架构路线图规划了基于 `TOPLOC` 激活指纹的无信任推理证明，官方仓库的 `docs/SN53_ONE_PAGER.md` 明文披露：现网生产环境**未校验任何逐响应推理证明**，`TOPLOC` 裁决流水线已端到端移除，不抽检请求也不设作弊门控，仅依赖机器准入审核（CPU-TEE 或团队 SSH 验机）与网关日志结算；社区运行的轻量验证者纯靠 CPU 每 120 块拉取官方主验证者的 `sr25519` 签名结果原样写链。[^engy-hippius]

SN75 Hippius 则自带一条独立的 Substrate L1 区块链，对外提供 Reed-Solomon 纠删码（10 数据片 + 20 校验片）S3 兼容存储。存储挑战（Warden）与五层权重折算（70% 带宽 / 30% 存储对数混合、违规扣分及同控家族衰减）全部在 Hippius L1 上完成，再桥接回 Bittensor 写权。链上核验显示，SN75 上提交权重的 4 个验证者写入字节级完全一致的向量，且绝大部分权重指向单一汇总席位 `UID 238`，Bittensor 主网侧的验证者共识在此仅充当跨链拨款通道。[^engy-hippius]

## SN15 ORO 的事故复盘与需求落差

SN15 ORO 举办智能体代码竞赛。2026 年 7 月发生 [子网主钱包失窃](../events/2026-07-oro-theft.md) 后八天，团队公开了完整事后报告，详细披露了未给软件临时热钱包配置 5 天延迟签名扩展的失误。日常工程上，该网配有状态页、`security.txt` 和漏洞披露政策，矿工可在本地完整复现评测环境，文档也明确提示本地得分不能预测隐藏集排名。[^oro]

工程规范并未自动转化为分散激励或外部付费客户：区块 9,786,638 时该网 `99.3%` 的外部矿工激励集中在同一个 coldkey 名下，公开渠道未见已付款客户。2026 年 12 月 22 日，团队称已向一家未具名客户交付试点并等待回款，同时宣布暂停矿工竞赛（单一来源）。[^oro]

## SN1 Apex 的单仓库竞赛 {#sn1-apex一个仓库装下一场竞赛}

SN1 Apex 将每场算法竞赛的规则、评测器与参考基线收进单一轻量仓库，矿工本地运行的评测程序与裁判完全一致。2026 年 12 月 1 日启动的维基文本无损压缩赛规定，解压输出只要错一个字节即整单记零分。[^apex]

在区块 9,786,638，SN1 的全网 TAO 份额仅约 `0.23%`（约 `8.4 TAO/天`），且矿工激励中约 `54.8%` 指向子网主名下截留销毁，详见 [分母说明](overview.md#三种分母)。据社群成员统计，该场压缩赛开赛前四天，提交矿工的注册与算力支出整体高于所得排放（单一来源）。[^apex]

## SN3 Teutonic 的同号换手与六轮重置

2026 年 4 月原 Templar 团队退出后，新团队接手 `netuid 3` 改名 [Teutonic](teutonic.md)，先办整模对决，12 月 20 日切入 35B LoRA 批次合并。第 58 轮与第 59 轮中途更换了贡献度算法，[第 60 轮](teutonic.md#从第-60-轮追到链上)公开记录中的 18 项滚动权重与区块 `9,786,876` 的链上写入值逐项吻合。[^teutonic]

两天后的 12 月 26 日，团队将该套批次合并列为 `RETIRED protocols`，在 26 小时内连续经历 `Run 1` 至 `Run 5` 发散归档并多次退回初始检查点 `epoch_0000`，至 12 月 27 日 19:42 UTC 启动 `Run 6` 双留出集同步顺序残差协议。到了 12 月 28 日区块 `9,820,880`，SN3 头名外部钱包的矿工激励占比已从五天前的 `27.4%` 升至 `62.0%`。同一个 `netuid` 在八个月内更换了运营团队、底座模型与至少四套计分规则。[^teutonic]

## SN62 Ridges 的静默停摆

SN62 Ridges 曾是提交最活跃的智能体代码竞赛之一，主仓库累计 4,496 次提交、31 个发布版本。2026 年 11 月 19 日团队宣布推出付费服务 Ridgeline，但主仓库在 11 月 26 日之后再无推送；12 月核对时官网返回 `HTTP 503`、接口不通，链上矿工激励 `100%` 指向子网主名下 UID 执行回收，公开渠道未见停运公告。[^pivots]

## SN44、SN114、SN117 与 SN12 的转向或离场

2026 年下半年多个中头部子网直接更换业务或退出。SN44 从体育视频分析转向智能体；SN114（bitts.io）的仓库 README 在 12 月下旬仍描述已结束的上下文压缩赛，而链上拆分向量里的矿工份额在两天内从 `33%` 改到 `52%` 再改到 `71.5%`；SN117 从无损压缩改做视频；12 月 24 日，SN12 Horde 子网主卖出约 `73.4` 万美元 alpha 后离场（单一来源：Maestro）。链上注册表不检验业务连续性，只要平滑价格尚未跌破淘汰线，已停运或变更业务的子网仍保留原有编号与历史市值曲线。[^pivots]

[^train-split]: 论文：[Templar Covenant-72B（arXiv:2603.08763）](https://arxiv.org/abs/2603.08763)、[IOTA（arXiv:2507.17766）](https://arxiv.org/abs/2507.17766)。官方：[Macrocosmos Verda 30B 预训练实验（2026-12-16）](https://www.macrocosmos.ai/blog/pretraining-nemotron-3-on-disaggregated-verda-compute)。链上：主网区块 9,805,628 的 `SubnetEpochConsensus` 与 `ValidatorPermit`。
[^lium]: 官方与实时接口：[Lium 公开统计 `api/public/v1/stats`](https://lium.io/api/public/v1/stats)（2026-12-24 及 2026-12-29 抓取）、[共享配置 `api/v1/shared-config`](https://lium.io/api/v1/shared-config)、[Gamma 支付文档](https://docs.lium.io/developers/gamma-payments)。源码：[`Datura-ai/lium-io` 验证说明](https://github.com/Datura-ai/lium-io/blob/main/neurons/validators/README.md)、[`EXECUTOR_UPDATE.md`](https://github.com/Datura-ai/lium-io/blob/main/neurons/executor/EXECUTOR_UPDATE.md)。
[^chutes]: 源码：[`chutesai/chutes-api` 归档提交 `3b5609f`（2026-09-03）](https://github.com/chutesai/chutes-api/commits)、[`chutes-miner` TEE 强制说明](https://github.com/rayonlabs/chutes-miner)。官方：[Chutes 状态页历史归档](https://status.chutes.ai/incidents/2026-04/2026-06)。三方：[zoan.space Chutes TEE 与 `cllmv` 审计（2026-11-29）](https://zoan.space/llm-verification/chutes.html)、[Pax Historia 故障记录 #907672（2026-05-29）](https://status.paxhistoria.co/incident/907672)、[SubnetRadar SN64](https://subnetradar.com/subnet/64)。
[^targon]: 官方接口：[Targon 收入页](https://stats.targon.com/revenue)（2026-12-24 核对）、[回购接口 `api/buybacks`](https://stats.targon.com/api/buybacks)、[实时拍卖状态 `chain.getAuctionState`](https://stats.targon.com/api/trpc/chain.getAuctionState)（区块 9,828,582，2026-12-29）。源码：[`manifold-inc/targon` 验证者指南端口提示](https://github.com/manifold-inc/targon/blob/main/docs/validator/validator.md)、[`docs/miner/miner.md`](https://github.com/manifold-inc/targon/blob/main/docs/miner/miner.md)。三方：[Skin in the Subnet *The Auction With No Bids*](https://skininthesubnet.substack.com/p/the-auction-with-no-bids)。
[^affine]: 官方：[Affine-I-9B 技术报告](https://affine.io/paper.html)、[Affine 同步轮次指南 `llms.txt`](https://affine.io/llms.txt)、[状态接口 `epoch-status.json`](https://affine.io/api/epoch-status.json)（2026-12-28 核对）。
[^vanta]: 官方实时账本：[Vanta 透明接口 `api/transparency`](https://www.vantatrading.io/api/transparency)（截至 2026-12-29 06:00 UTC）、[逐笔奖金账本 `verify.json`](https://www.vantatrading.io/verify.json)。源码：[`taoshidev/vanta-network` `debt_based_scoring.py`](https://github.com/taoshidev/vanta-network/blob/main/vali_objects/scoring/debt_based_scoring.py)。三方：[Payout Junction Vanta 统计（2026-12-27）](https://payoutjunction.com/firms/vanta-trading)。
[^gradients]: 源码：[`gradients-ai/G.O.D` 矿工规则](https://github.com/gradients-ai/G.O.D/blob/main/docs/miner.md)、[`docs/incoming_changes.yaml`](https://github.com/gradients-ai/G.O.D/blob/main/docs/incoming_changes.yaml)。官方与三方可用性实测：[`sn56.io`](https://www.sn56.io/)、[`metagraphed` 接口探测记录（2026-12-21）](https://github.com/JSONbored/metagraphed/blob/main/registry/adapters/latest/gradients.json)（2026-12-29 复测 `docs.gradients.io` 仍不可达）。
[^nova]: 源码：[`metanova-labs/nova` `VALIDATOR.md`](https://github.com/metanova-labs/nova/blob/main/docs/VALIDATOR.md)、[`MINER.md`](https://github.com/metanova-labs/nova/blob/main/docs/MINER.md)、[`config/config.yaml`](https://github.com/metanova-labs/nova/blob/main/config/config.yaml)。官方：[Metanova Labs NOVA](https://www.metanova-labs.ai/nova)。
[^engy-hippius]: 源码与官方：[`hanlinai/engy` `SN53_ONE_PAGER.md`](https://github.com/hanlinai/engy/blob/main/docs/SN53_ONE_PAGER.md)、[`VALIDATOR.md`](https://github.com/hanlinai/engy/blob/main/docs/VALIDATOR.md)、[Hippius 架构文档](https://docs.hippius.com/pallets/bittensor)。三方链上核验：[`SN75_HIPPIUS_ANALYSIS.md`](https://github.com/mikyoch/bittensor-subnet-analyses/blob/main/subnets/SN75_HIPPIUS_ANALYSIS.md)。
[^oro]: 官方与事件：[2026-07 ORO 子网主钱包失窃](../events/2026-07-oro-theft.md)；链上：主网区块 9,786,638 SN15 `Incentive`；社群暂停公告见 [1t1b 日报（2026-12-22，单一来源）](http://1t1b.ai/2026-12-22/)。
[^apex]: 链上：主网区块 9,786,638 SN1 `SubnetTaoInEmission`、`SubnetExcessTao` 与 `Incentive`；开赛前四天损益为社群单一来源统计（2026-12-05）。
[^teutonic]: 官方与链上：[`teutonic.ai` 状态与协议归档](https://teutonic.ai/)、主网区块 9,786,876 与 9,820,880 SN3 激励读数，详见 [Teutonic 的两种训练比赛](teutonic.md)。
[^pivots]: 链上与三方：区块 9,786,638 SN62、SN44、SN114 `Incentive` 与 `SubnetEmissionWeights`；[`ridges.ai` 仓库提交记录](https://github.com/ridgesai/ridges)；SN12 Horde 离场统计引自 [1t1b / Maestro（2026-12-24，单一来源）](http://1t1b.ai/2026-12-25/)。
