# IOTA 的流水线预训练

> **状态**：现行（SN9，由 Macrocosmos 运营）  
> **核对**：论文 `arXiv:2507.17766`、官方技术博客（2026-12-16）、源码与矿池文档读于 2026-12-29  
> **相关**：[头部子网一览](overview.md)、[个案笔记](cases.md)、[Templar 与 Covenant-72B](templar.md)、[Teutonic 的两类训练赛制](teutonic.md)

SN9 IOTA（Incentivised Orchestrated Training Architecture）是采用**流水线并行加数据并行**路线的大模型预训练子网（2026 年 12 月下旬排放份额约 3.0%）。与要求每名矿工在本地容纳完整模型副本的 [Templar](templar.md) 和 [Teutonic](teutonic.md) 不同，IOTA 由中心化编排器把模型按层切成多个流水线阶段，单卡 16 GB 显存或苹果电脑即可承担其中一段；链上 256 个席位中仅有 3 个 UID 获得非零激励，真正参与计算的 700 余台机器作为链外矿池节点按日结算 SN9 alpha。[^arch]

## 流水线切分、激活压缩与权重合并

系统以中心化编排器（`iota.api.macrocosmos.ai`）为星型控制中枢，矿工之间经 Iroh QUIC 点对点直连，互传前向激活值与反向梯度；S3 存储桶负责首层输入、末层标签、断连回退中转与检查点归档。阶段之间采用 **SWARM 动态路由**：编排器实时将微批次优先派发给响应更快、在线更稳的下一层对等节点，单台机器掉线或延迟升高时自动改道，避免阻塞整条训练流水线。[^paper]

跨公网跑流水线并行，主要受限于层间频繁传输的激活张量，以及阶段结束时的权重同步。IOTA 在 2025 年论文与 2026 年 12 月实验报告中分别采用了两套压缩与聚合方案：

| 技术环节 | 2025-07 论文与主网早期方案（1.5B Llama） | 2026-12-16 报告方案（Nemotron 3 Nano 30B-A3B） |
|---|---|---|
| 流水线阶段数 | 切为 `head / body / tail` 3 段（单机 `≥ 16 GB` 显存可跑） | 切为 8 个流水线阶段，每阶段最多 16 个数据并行副本 |
| 层间激活压缩 | 插入 32 维残差瓶颈层 + `bf16`，相对 `fp32` 达 **128 倍压缩**（单次传输约 200 KiB） | 采用 **ResBM 8 倍压缩**（单微批次从 88 MB 压至 11 MB，传输耗时已短于单段计算耗时） |
| 跨副本权重同步 | 轮末停机进入 `MERGING_PARTITIONS`，成对冗余切片做 $\mathcal{O}(1)$ 带宽 **Butterfly All-Reduce** | 引入 **Streaming DiLoCo**，每 50 个本地步后台流式同步伪梯度分片，合并停顿压至总时长 **低于 1%** |

<figure class="illustration">
  <strong>IOTA 跨副本权重分片成对归约流程</strong>
  <span class="plate"><img src="/images/papers/iota-butterfly-allreduce.webp" alt="三名同层副本矿工 M1、M2、M3 将本地三色权重分片上传至 S3，按成对重叠组合（M1/2、M1/3、M2/3）拉取并执行分片归约合并，再经 S3 分发回各节点并抽样送交 Validation 核验一致性。" width="1800" height="1060" loading="lazy" decoding="async" /></span>
  <figcaption>同层数据并行节点将权重切成重叠分片经对象存储成对归约（Butterfly All-Reduce），在压低单机同步带宽的同时供验证端比对冗余分片一致性（来源：Felix Quinque 等，<a href="https://arxiv.org/abs/2507.17766"><code>arXiv:2507.17766</code></a> 图 6，<a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>，原图转换 WebP 并加白边）。</figcaption>
</figure>

**引用 2026 年 12 月 16 日那篇 30B 预训练报告时，须严格区分实验环境与子网主网产出**：Macrocosmos 在该报告中明确说明，这次从零预训练 NVIDIA Nemotron 3 Nano 30B-A3B（总参数 31.6B、激活参数 3.2B）的实验，全程运行在单一云商 **Verda 芬兰机房**内，动用跨两站点的抢占式（Spot）容器集群（平均 53 张异构显卡，型号从 RTX PRO 6000 到 B300），用于验证 IOTA 软件栈的跨站点容错与流式同步能力，**没有任何 Bittensor 链上矿工参与该次训练**。[^verda]

## 论文防作弊设计与现网闭源计分

`arXiv:2507.17766` 论文设计了两层去中心化防投毒机制：一是在 Butterfly All-Reduce 阶段利用未知的随机重叠分片构造全配对一致性矩阵（Agreement Matrix），使篡改权重的节点与诚实对等方出现明显偏离；二是第 6 节提出的 **CLASP**（类 Shapley 值路径损失消融评估），统计随机跨层路径的最终损失异常（z-score），借此定位乱传激活值的搭便车节点。**但论文第 1 节已明文注明 CLASP 尚未包含在上线版本中，仍处研究阶段。**[^paper]

对照公开仓库 `macrocosm-os/iota` 与链上权重记录，现网运行具有三项结构边界：[^audit]

| 运行环节 | 现网实现与链上表现 |
|---|---|
| 计分逻辑在编排器服务端闭源执行 | 公开仓库中的验证者不在本地独立核算矿工贡献，运行时从编排器 `/validator/get_validator_code` 拉取经 SHA-256 白名单校验的闭源评分包执行抽检，并直接读取 `/validator/global_miner_scores` 返回的全局分数调用 `set_weights` 上链，10 席活跃验证者提交字节级一致的权重向量 |
| 数据中心显卡强制 TEE 准入 | 主算力平台 `macrocosmos.ai/compute` 要求接入的 Hopper 与 Blackwell GPU 开启可信执行环境（TEE），源码在节点注册、拉取权重、合并分片与提交激活四类接口上均绑定硬件远程证明挑战 |
| 链上 UID 与矿池机器分开记账 | 链上满额 256 个 UID 中仅有 3 个非零激励席位（含 1 个销毁位）；实际参训的 700 余台跨国机器不占用链上 UID，统一登记 `payout_coldkey` 由矿池后台按日发放代币 |

## Train at Home 消费级矿池与八月停发迁移

2026 年 2 月 19 日向公众开放的 **Train at Home**（`trainathome.ai`，简称 TAH）将矿池进一步延伸到消费级设备：客户端目前仅支持 macOS（配备 16 GB 以上内存的 Apple Silicon 或 Intel Mac，要求直连公网、禁用 VPN 并保持接电唤醒），参与者无需支付子网注册费或质押，只需填入一个 Bittensor `coldkey` 收款地址即可承接轻量流水线分片。

TAH 每日约 00:00 UTC 以 SN9 alpha 合并结算同一 `coldkey` 下各设备的贡献，但设有四项发放条件：仅完整跑完的轮次计分；累计待发额须跨过约 `0.4 alpha` 的动态起付线（转账手续费从发放额中内扣）；按算力稳定性划分 Iron、Bronze、Silver 等席位档次；以及**全局损失（Global Loss）必须创下该训练轮次的历史新低**（若当日模型未取得净改进、Global Loss 未创新低，收益指南写明当日记录直接作废 `forfeit` 且不结转至次日）。[^tah]

这套矿池在链上大额集中领奖、再由链下后台自动打款，曾在 2026 年 8 月因密钥托管风险停摆三天。8 月 25 日团队宣布暂停 TAH 排放：内部安全审查认定，**计费后台服务器不应继续存放用于自动转出 alpha 的热钱包助记词**，而数以百计的消费级节点从未注册链上 UID，无法临时切换为链上共识直发；团队重构后台签名与托管隔离架构后，于 8 月 28 日以小额试运行恢复发放。[^halt]

## 来源

- 论文与官方博客：[IOTA: Incentivised Orchestrated Training Architecture（`arXiv:2507.17766`，2025-07-25）](https://arxiv.org/abs/2507.17766)、[Pretraining Nemotron 3 on Disaggregated Verda Compute（2026-12-16）](https://www.macrocosmos.ai/blog/pretraining-nemotron-3-on-disaggregated-verda-compute)
- 官方文档与仓库：[SN9 Mining Setup Guide](https://docs.macrocosmos.ai/subnets/subnet-9-iota/subnet-9-mining-setup-guide)、[Train at Home 收益指南](https://www.trainathome.ai/en/guide/understanding-your-earnings)、[TAH 公告页](https://www.trainathome.ai/en/news)、[`macrocosm-os/iota` 仓库](https://github.com/macrocosm-os/iota)
- 三方：[SN9 源码与链上权重审计笔记（2026-11-03）](https://github.com/mikyoch/bittensor-subnet-analyses/blob/main/subnets/SN9_IOTA_ANALYSIS.md)

[^arch]: 论文与三方链上核对：[`arXiv:2507.17766`](https://arxiv.org/html/2507.17766v1)、[SN9 链上 256 UID 激励与 700+ 矿池节点对比](https://github.com/mikyoch/bittensor-subnet-analyses/blob/main/subnets/SN9_IOTA_ANALYSIS.md)。
[^paper]: 论文：[`arXiv:2507.17766` 第 1、4、5、6 节](https://arxiv.org/html/2507.17766v1)（SWARM 动态路由、128 倍残差瓶颈激活压缩、$\mathcal{O}(1)$ Butterfly All-Reduce 及 CLASP 未上线声明）。
[^verda]: 官方技术博客：[Pretraining Nemotron 3 on Disaggregated Verda Compute（2026-12-16）](https://www.macrocosmos.ai/blog/pretraining-nemotron-3-on-disaggregated-verda-compute)（明确记录在 Verda 芬兰机房 53 张抢占式异构 GPU 上执行 8 段流水线、`8×` ResBM 压缩与 Streaming DiLoCo，无子网矿工参与）。
[^audit]: 源码与三方审计：[`macrocosm-os/iota` `weight_setting.py` 与 `validator/settings.py`](https://github.com/macrocosm-os/iota)、[Macrocosmos Compute TEE 要求](https://www.macrocosmos.ai/compute)、[SN9 审计笔记](https://github.com/mikyoch/bittensor-subnet-analyses/blob/main/subnets/SN9_IOTA_ANALYSIS.md)。
[^tah]: 官方：[Welcome to Train at Home（2026-02-19）](https://www.macrocosmos.ai/blog/welcome-to-train-at-home)、[Understanding Your Earnings](https://www.trainathome.ai/en/guide/understanding-your-earnings)（Global Loss 必须创历史新低否则 `forfeit` 条款）及 [TAH FAQs](https://docs.macrocosmos.ai/product-and-services/tah/faqs)。
[^halt]: 官方公告：[Train at Home News（2026-08-25 暂停公告与 2026-08-28 恢复公告）](https://www.trainathome.ai/en/news)。
