# Lium 的算力出租与巡检

> **状态**：现行（SN51，原名 Celium / Datura）  
> **核对**：公开源码与实时接口读于 2026-12-29，链上激励分布对账区块 9,786,638 与 9,820,880  
> **相关**：[头部子网一览](overview.md)、[Gamma 服务积分](../mechanisms/gamma.md)、[补贴与真实需求](../analysis/subsidy-vs-demand.md)

SN51 Lium 是全网排放份额排名第一的 GPU 算力出租子网（2026 年 12 月下旬份额约 15.36% 至 15.62%）。2026 年 12 月 29 日公开接口列出 229 家机主挂牌的 3,383 至 3,407 张显卡，实时出租率约 68%，项目方自报近 30 天账单总额（GMV）为 3,445,328 美元。算力节点的真伪巡检与计分仅由团队运营的单一主验证者执行，其公钥直接硬编码在算力端容器镜像中。[^stats]

## 协调端与算力端双层架构

机主接入分为两层：无显卡的轻量协调进程（Provider），以及挂载物理 NVIDIA 显卡的算力主机（Executor）。协调进程持有子网 `hotkey` 与后台门户通信；机主也可直接用邮箱或 Google 账号登录 `provider.lium.io`，托管接入官方集中式协调服务器（Central Provider Server），无需自建链上钱包或暴露 `Axons` 端点。验证者计分时优先从后台接口 `ValidatorPortalAPI.get_opted_in_miners` 拉取机器连接信息，仅在链上付费注册了 UID 而未在后台登记机器的席位拿不到分数，因此链上 63 个有激励的外部席位中有 32 个未发布活跃 `Axons`。[^arch]

算力主机的准入与补贴资格在源码 `const.py` 中设有分层硬门槛：[^hw]

| 检查项目 | 挂牌与闲置补贴要求 | 防伪与旗舰卡附加条款 |
|---|---|---|
| 支持显卡 | 约 91 种 NVIDIA 型号可挂牌出租，其中 13 种基准型号享闲置补贴（单机卡数须匹配定价档位且 `≤ 14` 张） | 转接在 PCIe 底板上、无卡间 NVLink 的 H100 SXM 模组一律降级按 `H100 PCIe` 挂牌与计补 |
| 旗舰八卡机 | 8× H200、B200 或 B300 申领闲置补贴须额外满足三项之一 | 支持 GPU 切分、开启 `ncu` 性能计数器，或提供经远程证明的 Intel TDX 机密虚拟机 |
| 容器与文件系统 | Ubuntu 22.04+、内核 `≥ 6.5`、驱动 `≥ 580.65.06`，必须安装 `sysbox-runc`（但不得设为 Docker 默认运行时） | Docker 存储驱动须为建立在 `XFS + pquota + ftype=1` 上的 `overlay2`，支持容器内限制显卡功耗 |
| 内存、磁盘与端口 | 基础内存 `≥ 8 GB`（领闲置补贴须 `≥ 0.5 ×` 总显存），总磁盘 `≥ 1.5 ×` 总显存（Docker 分区至少 100–140 GiB 可用） | 公网下行 `≥ 50 Mbps`，开放 `8080`、SSH `2200` 及至少 3 个可用租用映射端口（最多 200 个） |

## 每 15 分钟的二值巡检与容器内测速

SN51 链上虽有十余个持有 `ValidatorPermit` 的席位，外部验证者却无法直接抽检矿工机器（算力端镜像仅接受团队主验证者 `UID 3` 的硬编码公钥）；其余验证者只能运行仅需 1 核 CPU、256 MB 内存的轻量跟随程序 `sn51-auditor`，从 `lium.io` 接口拉取主验证者的核验结果镜像写链。[^auditor]

主验证者每 75 个区块（约 15 分钟，超时上限 900 秒）通过 SSH 登入每台 Executor，投递采集脚本并按序执行约 35 道全或无（`0` 或 `1`）策略门控：全部通过记 `1.0` 分，任一环节失败即整轮记 `0` 分，并向后台写入 `miner_incentive_log.py` 中明文定义的错误代码与修复提示。硬件算力验证结合公开的 Hashcat 挑战负载与三个闭源动态链接库（`libverifyx.so`、`libinspector.so`、`libdmcompverify.so`，随仓分发二进制但未公开源码，负责矩阵乘法校验 `DMCompVerify` 及 CPU/内存交叉核对）。

为防止宿主机网速达标而 Docker 网桥或 NAT 限速拖慢租户体验，验证者实施双层带宽抽检：宿主机侧每次巡检并发探测外部映射端口并验证下行 `≥ 50 Mbps`；容器侧每隔 6 小时在空闲节点上用 `sysbox-runc` 启动一个一次性 `alpine:3.19` 容器，限时 30 秒分别从 PyPI 与 Hugging Face 拉取最多 16 MiB 固定文件实测容器内真实下载速率。[^verify]

节点软件通过配套的 `daturaai/lium-watchtower` 容器自动热更：每 5 分钟轮询 `lium.io/api/watchtower/digest`，核验主验证者私钥对新镜像 `sha256` 摘要的签名后自动拉取切换。新摘要发布后留有 16 个巡检周期（约 4 小时）宽限期：超时未更的空闲节点直接下架停发奖励；正在履约出租的节点不中断租户容器，但必须在退租前完成更新。[^watchtower]

<figure class="illustration">
  <strong>协调端、算力端与主验证者巡检拓扑</strong>
  <span class="plate"><img src="/images/lium-patrol-topology.webp" alt="左侧机主经 Provider 协调端或托管门户接入挂载 NVIDIA 显卡、sysbox-runc 与 XFS 配额的 Executor 算力主机；中间团队单一主验证者（UID 3 硬编码公钥）每 15 分钟 SSH 巡检 35 道二值门控并每 6 小时启动一次性容器实测下行带宽；右侧其余许可席位运行 sn51-auditor 拉取结果镜像写链。" width="1536" height="864" loading="lazy" decoding="async" /></span>
  <figcaption>硬件真伪探测与容器内带宽抽检统一由硬编码公钥的主验证者 <code>UID 3</code> 执行，其余验证者通过 <code>sn51-auditor</code> 同步核验结果上链。</figcaption>
</figure>

## 租金分账、Gamma 直充与违约扣款

租户实例按秒计费，无最低消费与暂停态（删除即停计，使用默认快速镜像免收启动耗时费），余额每 5 分钟扣减一次。平台支持银行卡、稳定币、TAO、SN51 alpha 及链上 [Gamma 服务积分](../mechanisms/gamma.md)五种充值渠道。执行 `btcli gamma spend --netuid 51` 向 Lium 登记的服务热钥付款后，约 10 个终局块内按 `1 Gamma = 1 美元` 自动入账，支持纯命令行签名换取临时 API 密钥供智能体自主租卡。其他子网在拆分向量中划给 SN51 的跨网 Gamma，默认落在来源网子网主名下，且初始日限额为 `0`；在来源子网主调高限额并实际调用 `spend_gamma` 消费前，这笔额度不会变成 Lium 的已确认营收。[^billing]

机主同时获取两笔独立结算的收入：[^payout]

1. 租户实付租金的 **95%** 归机主（平台抽成 5%，配置项 `rental_fees_rate = 0.95`），每日 17:00 UTC 结算两天前（`T-2`）的已确认账单，默认通过 `stake_transfer` 以 SN51 alpha 质押发往机主 `coldkey`；若选择以太坊 USDT 出金（最低 5 美元），另扣 5% 兑换费。
2. 链上子网排放（闲置补贴加已租加成）按每个 tempo（约 72 分钟，评分后延迟约 24 小时）直接累加到机主 `hotkey` 的质押余额中（须在后台绑定 Discord 账号激活）。

标记为 **Secure** 档的稳定节点适用双向掉线赔付规则：租期内非计划掉线中断租约（未提前 24 小时登记维护窗口），或退租后无法清理残留容器时，租户获退最多 24 小时租金，**机主则被倒扣该租约 24 小时的租金**（例如 8× H100 按每卡每小时 2 美元计，掉线一次罚扣 384 美元），由后续全部租金分账持续抵扣直至结清；网络或电力不稳定的机器只能挂入 **Spot** 抢占档，免受掉线罚款，但单价更低。[^payout]

## 矿工排放的三池切分与销毁位

验证者每轮从 `lium.io/api/v1/shared-config` 读取 `total_burn_emission`（2026-12-29 实时值为 `0.9375`）切分子网矿工预算：[^emission]

| 排放子池 | 占矿工预算比例 | 分配对象与计分规则 |
|---|---:|---|
| 已租加成池（Rented） | 6.25% | 当前处于出租状态的合规节点，按平台设定的显卡型号权重与卡数分配 |
| 闲置补贴池（Unrented） | 0 至 93.75% | 未出租、未跑私有任务、挂牌价不超平台软上限（`1.5×`）且通过全部 35 项巡检的基准型号节点，按型号固定参考费率计分（与机主自定报价无关） |
| 剩余销毁池（Burn） | 93.75% 减闲置池实发 | 闲置池未领完的预算全部打入团队控制的专用销毁席位 `UID 47` |

由于租金分账走链外统计加 `stake_transfer` 通道，而大比例未用完的闲置补贴上限集中打往销毁席位 `UID 47`，直接查看链上 `Incentive` 时，单一席位会占去全网七至八成以上的矿工权重（如区块 9,786,638 最大单 UID 占 83.1%），不可将该链上激励分布误读为某家外部矿场垄断了算力租金。

## 在线规模与核查命令

2026 年 12 月 29 日 12:34 UTC，公开统计接口返回的主力卡型挂牌与已租数量如下（账单总额与利用率为项目方后台统计自报，未经独立财务审计）：[^stats]

| 显卡型号 | 在线挂牌（张） | 实时已租（张） | 实时最低单价（美元/卡/时） |
|---|---:|---:|---:|
| RTX 5090 | 1,017 | 690 | 0.38 |
| B300 SXM6 AC | 416 | 392 | 7.20 |
| RTX PRO 6000 Blackwell Server | 217 | 182 | 1.48 |
| RTX 4090 | 212 | 128 | 0.25 |
| H200 | 169 | 161 | 3.70 |
| H100 80GB HBM3 | 92 | 44 | 1.69 |
| L40S / B200 / B300 SXM6 PC | 91 / 63 / 58 | 91 / 63 / 58 | 全部满租 |

本地复查实时平台配置、在线卡数及链上 Gamma 累计消费记录：

```bash
curl -s https://lium.io/api/v1/shared-config | jq '{rental_fees_rate, total_burn_emission, soft_limit_price_rate}'
curl -s https://lium.io/api/public/v1/stats | jq '{gpus_listed, gpus_rented, gmv_usd}'
btcli query gamma-spent --netuid 51 --json
```

## 来源

- 官方：[Lium 文档站](https://docs.lium.io/)、[公开统计页](https://lium.io/stats)、[`Datura-ai/lium-io` 仓库](https://github.com/Datura-ai/lium-io)、[`Datura-ai/sn51-auditor` 仓库](https://github.com/Datura-ai/sn51-auditor)
- 三方：[SN51 源码与链上审计笔记（2026-12-29）](https://github.com/mikyoch/bittensor-subnet-analyses/blob/main/subnets/SN51_LIUM_ANALYSIS.md)

[^stats]: 官方实时接口：[`lium.io/api/public/v1/stats`](https://lium.io/api/public/v1/stats) 与 [`lium.io/stats`](https://lium.io/stats)（2026-12-29 12:29–12:34 UTC 抓取：在线 3,383–3,407 张 GPU、实时已租 2,318–2,324 张、近 30 天自报 `gmv_usd = 3,445,328`、服务 `1,559,847` GPU 小时、启动租约 `80,612` 笔）。
[^arch]: 官方与三方：[Provider Architecture](https://docs.lium.io/providers/architecture)（2026-12-26）；[SN51 链上 `Axons` 与 `ValidatorPortalAPI` 对账](https://github.com/mikyoch/bittensor-subnet-analyses/blob/main/subnets/SN51_LIUM_ANALYSIS.md)。
[^hw]: 官方与源码：[Idle Pay 资格与硬件要求](https://docs.lium.io/providers/rewards/idle-pay)（2026-12-25）、[`Datura-ai/lium-io` README](https://github.com/Datura-ai/lium-io)（`sysbox-runc`、`XFS + pquota`、PCIe H100 SXM 降级与 8× 旗舰卡附加条件）。
[^auditor]: 源码：[`Datura-ai/sn51-auditor`](https://github.com/Datura-ai/sn51-auditor) 与 [`neurons/validators/README.md`](https://github.com/Datura-ai/lium-io/blob/main/neurons/validators/README.md)。
[^verify]: 源码：[`neurons/validators/README.md`](https://github.com/Datura-ai/lium-io/blob/main/neurons/validators/README.md)（75 块周期、约 35 项二值门控、3 个 `.so` 动态库与每 6 小时 `alpine:3.19` 容器内 16 MiB 测速）。
[^watchtower]: 源码：[`EXECUTOR_UPDATE.md`](https://github.com/Datura-ai/lium-io/blob/main/neurons/executor/EXECUTOR_UPDATE.md)（每 5 分钟轮询验证者签名摘要及 16 周期宽限规则）。
[^billing]: 官方：[Pod Billing](https://docs.lium.io/pod-users/billing)（2026-12-29）、[Gamma Payments](https://docs.lium.io/developers/gamma-payments)（2026-12-11）。
[^payout]: 官方与实时配置：[Rental Fees](https://docs.lium.io/providers/rewards/rental-fees)（2026-12-28，Secure 档 24 小时违约罚金）、[Payouts](https://docs.lium.io/providers/rewards/payouts)（`T-2` 结算与 USDT 5% 兑换费）、[`lium.io/api/v1/shared-config`](https://lium.io/api/v1/shared-config)（`rental_fees_rate: 0.95`）。
[^emission]: 官方与实时配置：[Idle Pay 三池比例](https://docs.lium.io/providers/rewards/idle-pay)（2026-12-25）、[`lium.io/api/v1/shared-config`](https://lium.io/api/v1/shared-config)（2026-12-29 `total_burn_emission: 0.9375`）及销毁席位 `UID 47` 链上记录。
