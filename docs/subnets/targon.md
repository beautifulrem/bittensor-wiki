# Targon 的机密虚拟机与定价

> **状态**：现行（SN4，由 Manifold Labs 运营）  
> **核对**：公开源码与实时状态接口读于 2026-12-29（主网区块 9,828,582），收入页对照 12-24 至 12-29 记录  
> **相关**：[头部子网一览](overview.md)、[官方文档与代码不一致处](../reference/docs-vs-code.md)、[补贴与真实需求](../analysis/subsidy-vs-demand.md)

SN4 Targon 是全网排放份额排名第三的机密计算云子网（2026 年 12 月下旬份额约 6.21% 至 6.25%），向租户提供基于统一签名镜像 `TargonOS`、CPU 硬件内存加密与 NVIDIA 总线加密的机密虚拟机（TVM）。机制文档将矿工奖励分配称为“拍卖”，但现行参考验证者源码中矿工并不提交报价，而是由中心化控制面下发各硬件池的目标卡数与单卡时薪上限；2026 年 12 月 29 日区块 9,828,582 上，全网仅 3 个外部矿工 UID 领走了 99.997% 的矿工排放预算。[^auction-live]

## TargonOS 与三层机密隔离

自 2026 年 11 月起，矿工机器不再手动安装宿主机环境，统一刷入由 Manifold 签名的专用操作系统 **TargonOS**（刷机过程擦除整机磁盘）。准入机器须开启 UEFI、TPM 2.0 以及 CPU 硬件可信执行环境（Intel TDX 或 AMD EPYC Genoa/Bergamo 的 SEV-SNP）；GPU 节点要求整机 **8 卡**起配，支持 H100 SXM、H200、B200、B300 与 RTX PRO 6000 Blackwell（如 8× H200 要求至少 1.9 TiB 内存与 192 线程，8× B300 要求至少 3.9 TiB 内存），另设纯 CPU 机密池。[^targonos]

租户工作负载通过三层硬件机制与物理机主隔离（官网同时售卖的裸金属 Bare Metal 机型**不具备**机密计算保护）：[^arch]

| 隔离层级 | 硬件组件与密码学流程 |
|---|---|
| CPU 内存加密 | 租户独占完整机密虚拟机（非共享内核容器），运行于 Intel TDX Trust Domain 或 AMD SEV-SNP 内，内存由 CPU 硬件密钥加密，宿主机系统与物理机主无法读取明文 |
| CPU↔GPU 总线与显存加密 | 在 Hopper 与 Blackwell 显卡上开启 NVIDIA Confidential Computing（PPCIE），加密跨 PCIe 总线的数据流与显存 |
| 启动度量与远程证明释放密钥 | TargonOS 与虚拟机启动时测量完整启动链，生成 CPU Quote 与显卡硬件证明（配套开源库 `targon-nvidia-attest`）交由闭源控制面 `tower.targon.com` 与密钥代理服务（KBS）核验，校验匹配后才下发磁盘解密密钥 |

链上交互仅保留基础寻址与设权：矿工仅在 `7777` 端口运行一个轻量 Go 进程，向质押达标（`min_stake = 1,000`）的验证者返回名下机密节点 IP 列表；验证者自身也必须运行在 AMD SEV-SNP 承载的 `vali-cpu` 机密虚拟机内，拉取矿工硬件证明并经 `tower.targon.com` 核验。激励计算仓库 `manifold-inc/targon` 以 MIT 协议开源，但虚拟机编排层与 `tower.targon.com` 证明及调参后台均为闭源。[^arch]

<figure class="illustration">
  <strong>三层机密虚拟机与固定池计分控制面</strong>
  <span class="plate"><img src="/images/targon-tvm-layers.webp" alt="左侧为统一刷入签名 TargonOS 的 8 卡主机，自下而上叠加 CPU 硬件内存加密、NVIDIA PPCIE 总线及显存加密与启动链远程证明释放密钥三层隔离；右侧闭源控制面 tower.targon.com 向 SEV-SNP 验证者下发各硬件池 target_cards、target_price 与 max_price，按固定池预算核算权重并把余量打入销毁席位。" width="1536" height="864" loading="lazy" decoding="async" /></span>
  <figcaption>物理宿主机经三层硬件加密与远程证明隔离租户工作负载，各硬件池的目标卡数与单卡时薪上限则由控制面 <code>tower.targon.com</code> 统一下发。</figcaption>
</figure>

## 硬件池定价公式与文档偏差

尽管早期规划过矿工自主挂单的订单簿，现行 `weights.go` 的 `MinerBid` 结构中并无矿工出价字段。验证者每轮设权前从 `tower.targon.com` 拉取各硬件池的三项参数（目标卡数 `target_cards`、目标单卡时薪 `target_price` 与单卡最高时薪 `max_price`，均以美分计），按固定池预算公式计算在线达标卡数 `N` 的单卡时薪：[^formula]

```text
单池小时总预算 pool = target_price × target_cards
单卡小时报酬   perCard = min(pool / N, max_price)
单矿工预算占比 share   = (perCard × 1.2 × 矿工卡数) / (单轮矿工排放美元池 × 100)
```

式中 `1.2` 小时对应默认 360 块（72 分钟）tempo。若全部硬件池申领总额超出当轮子网矿工排放美元池，全体矿工同比例缩减；反之未申领完的剩余权重（`65,535 − sumScores`）按后台下发的 `BurnDistribution` 打入指定销毁席位（如 `UID 28, 15, 243`），因此链上销毁率反映的是“未用完的补贴预算容量”，而非机密虚拟机的空置率。

官方文档与源码在此处存在算术偏差：`docs/miner/miner.md` 写明“只要池内在线卡数低于 `target_cards`，每张卡都能拿到上限 `max_price`”；但按 `min(pool / N, max_price)` 公式求解，触顶临界卡数实为 **`N* = (target_price × target_cards) / max_price`**，远早于 `target_cards` 就会停止发放 `max_price` 并进入总预算摊薄区间。例如在目标 128 卡、目标价 `$6.50`、上限 `$9.75` 的 B300 池中，在线超过 `128 × 6.50 / 9.75 ≈ 85.3` 张卡（即第 11 台八卡机入网）后，单卡时薪就开始从 `$9.75` 向下稀释。[^formula]

### 区块 9,828,582 的实时池配置与矿工集中度

2026 年 12 月 29 日 12:31 UTC（主网区块 `9,828,582`，折算 TAO 单价 `$174.48`，单轮 72 分钟矿工排放池 `$1,159.46`），公开接口返回 7 个硬件池配置与链上激励分布。全网仅 **3 个外部矿工 UID** 获得非零权重，合计消耗 99.997% 的矿工预算（当轮几乎无剩余预算进入销毁）：[^auction-live]

| 领奖席位 | 链上权重占比 | 在线通过证明的机密硬件规模 |
|---|---:|---|
| `UID 156` | 67.42% | 17 台 × 8 卡 = 136 张 `TDX-VM-NVIDIA-B300`（池目标 128 卡，`$6.50 / $9.75`） |
| `UID 32` | 24.79% | 56 张 `H200`（目标 128 卡）+ 8 张 `B200`（目标 64 卡）+ 10 台 `SEV-VM-CPU` |
| `UID 172` | 7.79% | 24 张 `TDX-VM-NVIDIA-H100`（目标 240 卡，`$2.50 / $4.00`） |

## 收入看板、链上回购与工程现状

2026 年 10 月中旬上线的公开收入页 `stats.targon.com/revenue` 按虚拟机（VM）、固定期限企业合同（Contracts）、裸金属（BM）与沙盒（Sandboxes）四类展示近 30 天销售额：10 月上线初约 57.4 万美元，11 月约 76.0 万美元（其中约 60.5 万美元来自固定合同），12 月 24 日核对时显示近 30 天 **88 万美元、16,522 名用户**。该页面未披露客户构成（外部无法区分关联方采购与外部企业付款），也未经独立第三方财务审计。与之独立、可在链上逐笔核验的是公开回购记录接口 `stats.targon.com/api/buybacks`：截至 2026 年 12 月 29 日，累计记录 5,940 笔回购与 3 次销毁，共投入 **8,141.56 TAO**（折合约 201.9 万美元）。[^revenue]

开源工程维护上，`manifold-inc/targon` 仓库存在三处可直接核实的短板：仓库顶层无 `.github/workflows` 持续集成与自动化测试流水线；验证者部署文档 `docs/validator/validator.md` 明文提示，默认 `docker-compose` 会把 MongoDB 的 `27017` 端口暴露在所有网卡接口（`0.0.0.0`）上、仅靠口令保护，却未在编排文件中改为绑定本地回环地址；矿工文档中的主网示例 `config.json` 仍残留测试网节点地址，且旧版示例接口 `/api/v1/auctions` 已返回 `HTTP 410`。[^eng]

## 核查命令

```bash
# 读取当前区块的各硬件池目标卡数、目标时薪/上限及各矿工 UID 实时权重
curl -s 'https://stats.targon.com/api/trpc/chain.getAuctionState' | jq '.result.data'
# 读取链上可核对的累计 TAO 回购笔数与销毁汇总
curl -s 'https://stats.targon.com/api/buybacks' | jq .
```

## 来源

- 官方：[Targon 文档站](https://docs.targon.com/)、[收入与统计面板](https://stats.targon.com/revenue)、[`manifold-inc/targon` 仓库](https://github.com/manifold-inc/targon)、[`targon-nvidia-attest`](https://github.com/manifold-inc/targon-nvidia-attest)
- 三方：[Skin in the Subnet：The Auction With No Bids（2026-07-30）](https://skininthesubnet.substack.com/p/the-auction-with-no-bids)、[Own Your Mind：Targon 分析](https://ownyourmind.ai/tokenomics/targon-bittensor-confidential-compute)、[Cryptensive 评测（2026-12-22）](https://www.cryptensive.com/projects/reviews/targon)、[SN4 源码核验笔记（2026-12-29）](https://github.com/mikyoch/bittensor-subnet-analyses/blob/main/subnets/SN4_TARGON_ANALYSIS.md)

[^auction-live]: 官方实时接口：[`stats.targon.com/api/trpc/chain.getAuctionState`](https://stats.targon.com/api/trpc/chain.getAuctionState)（2026-12-29 12:31:07 UTC 抓取，对应主网区块 `9,828,582`）。
[^targonos]: 官方与源码：[Targon Miner 文档](https://docs.targon.com/providers/miner) 及 [`docs/miner/miner.md`](https://github.com/manifold-inc/targon/blob/main/docs/miner/miner.md)（2026-12-18，TargonOS 整盘刷机、TPM 2.0 与 8 卡集群配置要求）。
[^arch]: 官方：[Confidential Virtual Machines 指南](https://docs.targon.com/guides/virtual-machines)、[Validator 部署指南](https://docs.targon.com/providers/validator)（三层硬件加密、裸金属无 TEE 声明及 `tower.targon.com` 密钥代理链路）。
[^formula]: 源码与三方复算：[`manifold-inc/targon` `weights.go` 第 145–156 行](https://github.com/manifold-inc/targon) 对照 [`docs/miner/miner.md`](https://github.com/manifold-inc/targon/blob/main/docs/miner/miner.md)；[The Auction With No Bids](https://skininthesubnet.substack.com/p/the-auction-with-no-bids) 与 [IMML 复算示例](https://roykollensvendsen.github.io/imml/latest/examples/manifold-inc__targon)。
[^revenue]: 官方与三方：[`stats.targon.com/revenue`](https://stats.targon.com/revenue)、[`stats.targon.com/api/buybacks`](https://stats.targon.com/api/buybacks)（2026-12-29 抓取）；[TAO Media（2026-10-16）](https://www.tao.media/targon-opens-revenue-dashboard-as-enterprise-customers-reserve-new-gpu-capacity)、[Cryptensive（2026-12-22）](https://www.cryptensive.com/projects/reviews/targon)。
[^eng]: 源码仓库核查：[`manifold-inc/targon/actions`](https://github.com/manifold-inc/targon/actions)、[`docs/validator/validator.md`](https://github.com/manifold-inc/targon/blob/main/docs/validator/validator.md)（MongoDB `27017` 全网卡暴露提示）及 [`docs/miner/miner.md`](https://github.com/manifold-inc/targon/blob/main/docs/miner/miner.md)。
