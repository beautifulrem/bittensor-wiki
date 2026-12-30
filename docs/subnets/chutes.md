# Chutes 的机密容器推理

> **状态**：现行（SN64，早期由 Rayon Labs 构建，网站运营主体为 Chutes Global Corp）  
> **核对**：客户端与机密集群源码读于 2026-12-28，控制面按归档前最后公开提交 `3b5609f4`（2026-09-03）核对  
> **相关**：[头部子网一览](overview.md)、[链下任务验证的边界与成本](../analysis/verification.md)、[其他已退役的规则](../history/retired.md)

SN64 Chutes 是全网排放份额排名第二的无服务器模型推理子网（2026 年 12 月下旬份额约 7.85% 至 7.90%），矿工激励在头部算力子网中最分散（区块 9,786,638 上 15 个外部钱包获正权重，头名仅占 18.8%）。2026 年 10 月至 11 月间，网络淘汰了早期的 `GraVal` 显存算力证明，强制全部节点运行在 Intel TDX 配合 NVIDIA 硬件证明的机密容器内；承载路由网关与验证计分的 `chutes-api` 仓库自 2026 年 9 月 3 日停更并设为公开只读归档，后续现网改动未再开源。[^repo]

## 容器定义与推理路由

开发者通过 `chutes` Python SDK 将推理引擎（如 vLLM、SGLang、图像或音视频模型）打包为容器化应用（称为 `Chute`，内部暴露的函数端点称为 `@chute.cord`），在 `node_selector` 中声明显卡张数、单卡最低显存或指定卡型（如 `h200`、`b300`、`pro_6000`）以及并发上限与闲置缩容阈值。矿工侧由一台无显卡的控制节点（运行 k3s、数据库与调度器 `gepetto`）管理多台 GPU 工作机：`gepetto` 每 15 秒轮询平台任务列表，按单位算力成本性价比争抢实例启动名额（实例数触及目标上限加 1 时平台返回 `HTTP 423 Locked`）。[^miner]

面向调用方的 `https://llm.chutes.ai/v1` 兼容 OpenAI 接口，支持在 `model` 字段传入逗号分隔的多模型列表，并附加实时路由后缀（按网关统计的首字延迟 TTFT 与每秒吐字率 TPS 调度）：[^routing]

| 路由写法 | 调度策略 | 适用场景 |
|---|---|---|
| `modelA,modelB`（无后缀） | 按声明顺序优先发往有并发余量的模型，满载或报错时顺延容灾 | 主备模型故障回退 |
| `modelA,modelB:latency` | 实时优先路由至平均首字延迟（TTFT）最低的模型池 | 交互式对话与低延迟智能体 |
| `modelA,modelB:throughput` | 实时优先路由至平均生成吞吐（TPS）最高的模型池 | 离线长文本批处理与合成数据生成 |

## 从 GraVal 显存证明到全网强制机密虚拟机

SN64 先后采用过两代硬件核验方案。早期运行的 **GraVal** 显卡工作量证明（`chutesai/graval`）要求可用显存达到标称总显存的 95%，以设备硬件信息做种子执行矩阵乘法，并作为容器内中间件解密验证者探测流量，配合 `watchtower.py` 抽检容器环境心跳。

2026 年底现行方案已切换为全网强制的 **TEE 机密虚拟机准入**（`chutesai/sek8s`）。`chutes-miner` 移除了 `graval-bootstrap`，拒绝任何未带 `chutes/tee=true` 标签的机器入网：矿工须部署裸金属或带独享公网 IP 与 `1∶1` 端口映射的服务器（RunPod、Vast.ai 等共享容器租卡平台不支持底层虚拟化透传与固定端口，无法接入），系统内存须满足每 1 GB 显存配至少 1 GB 内存（如 8× H200 共 1,120 GB 显存须配 `≥ 1,120 GB` 系统内存），通过开源的 `sek8s` 部署 Intel TDX 机密虚拟机并在 `NodePort 30443` 暴露证明端口。实例激活前，验证者下发随机 `nonce`，核验芯片厂签名的 Intel TDX Quote 与 NVIDIA Hopper/Blackwell SPDM 硬件证明匹配预期度量值后，才释放密钥解锁加密磁盘。[^tee]

独立密码学研究者（`zoan.space`）从上游 `tianocore/edk2` 复现编译，逐比特对上了现网飞地固件度量值 `MRTD = 261CE538…` 与显卡绑定关系，证实底层确为真实 TDX 加 Hopper/Blackwell 硬件；同时也指出了三处信任边界：`RTMR1/RTMR3` 仅锚定平台单一的 RSA-4096 根密钥，而校验业务容器镜像的 Cosign/Helm 公钥在启动时动态拉取、位于 `RTMR3` 度量链之外；网页端未部署端到端加密，两个官方客户端加密包装库（`chutes-e2ee-transport`、`e2ee-proxy`），在源码中实际执行的远程证明校验次数均为 `0`。[^zoan]

<figure class="illustration">
  <strong>中心化推理网关与机密容器信任边界</strong>
  <span class="plate"><img src="/images/chutes-tee-architecture.webp" alt="外部调用先经非 TEE 路由网关 llm.chutes.ai（全局无盐 MD5 前缀缓存路由并默认剥离普通请求 logprobs），再由矿工 k3s 与 gepetto 控制节点调度至 sek8s 机密工作节点；工作节点内运行 Intel TDX 机密虚拟机与 NVIDIA SPDM 硬件证明，业务容器镜像公钥则位于 RTMR3 硬件度量链之外。" width="1536" height="864" loading="lazy" decoding="async" /></span>
  <figcaption>工作节点底层启用 Intel TDX 与 NVIDIA 硬件证明隔离物理机主，但普通请求仍在非机密网关终结并默认剥离 <code>logprobs</code>（可选客户端加密包装库未执行远程证明校验）。</figcaption>
</figure>

## 实例存活计分、`cllmv` 校验与 `logprobs` 剥离

按归档前最后公开的控制面源码 `chutes-api@3b5609f4` 核对，矿工链上权重每整点汇总一次，统计过去 **24 小时滑动窗口**内的实例存活积分，不按实际处理的推理请求数或输出 token 数计件（部分早期资料仍误写为 7 天窗口）：[^scoring]

```text
矿工单轮得分 = Σ(实例存活秒数 × effective_compute_multiplier)
基础算力乘数 = gpu_count × (官方设定单卡时薪 / 4.5)
```

基础乘数再依次乘以公有扩缩容紧迫系数 `chute.boost`（约 `1.0–2.66`）、私有实例系数 `1.3`、后台人工调节系数 `manual_boost`（上限 `20`）、首单悬赏 `bounty_boost`（`1.1–1.5`）与机密计算系数 `2.25`，最后按矿工实际显卡型号重算写链。在这套按在线实例容量计酬的公式下，**零调用的冷门实例与满载实例每秒得分相同**（第三方抽样 461 个公开实例显示，92.8% 无外部调用，前两个热门模型占去 75.6% 调用量）；推理超时或报错仅通过可用性熔断间接影响得分：单次报错禁用 90 秒，1 小时内累计禁用满 5 次直接删除实例（全网待删实例超 50 个时触发级联保护暂停删除）；激活后存活不足 1 小时便因非白名单原因被删的公有实例，整段记 `0` 分。[^scoring]

在输出质量验证上，官方文档与最后公开源码有两处不一致：

- **`cllmv` 校验失败不阻断 TEE 响应**：官方安全架构文档称，SGLang 内集成的 `cllmv` 会为输出 token 生成校验码（抽样率 5%，绑定模型名与精确仓库修订哈希）。但 `chutes-api/api/chute/util.py` 显示其底层调用闭源动态库 `chutes-aegis.so`，且第 1041 与 1050 行写明**仅在 `not chute.tee` 时校验失败才抛出 `InvalidCLLMV` 拦截响应**；在现网 100% 均为 `tee=True` 的实例上，校验失败仅打印一行后台警告日志，未通过校验的输出仍照常流式返回给调用方。
- **网关默认剥离普通请求的 `logprobs`**：在 `api/invocation/router.py` 第 963–970 行，无内部高级权限的普通请求（模型名含 `"affine"` 的评测请求除外）进入中心化非 TEE 网关时，请求体中的 **`logprobs`、`top_logprobs` 与 `cache_salt` 会被静默移除**（源码注释为防止显存暴涨与前缀缓存膨胀），外部调用方与下游聚合平台均无法借 `logprobs` 抽检模型是否遭量化降级；同时网关采用全局无盐 MD5 前缀路由，实测跨账户 KV-cache 命中率达 97.8% 至 99.5%（后发请求可命中他人刚预热的前缀缓存，触发缓存折扣计费与时延侧信道）。[^zoan]

## 商业计费、仓库归档与状态页记录

商业侧分两条计费线：公有模型无最低月费，按每百万输入、缓存命中输入与输出 token 计费（`GET https://llm.chutes.ai/v1/models` 同时返回美元与 TAO 实时单价），支持法币刷卡、TAO 充值并通过 OpenRouter 分发流量；私有独占容器（Private Chutes）按所选 TEE 显卡小时单价折算到秒计费，另在启动时一次性加收 **3 倍小时单价**的部署费。[^pricing]

外部核查面临两项信息断层：核心控制面与验证计分仓库 `chutesai/chutes-api` 自 2026 年 9 月 3 日提交 `3b5609f4` 后停更，随后在 GitHub 设为只读归档；现网闭源运行的计分与网关代码，此后是否改过 `cllmv` 或存活计分逻辑，外部无法复核。第三方独立监控页 `status.paxhistoria.co` 记录，Chutes 在 2026 年 5 月 29 日 01:00 至 5 月 30 日 23:57 UTC 曾中断服务近 47 小时（SubnetRadar 也记录了 5 月与 7 月各有 1 至 3 天故障），而官方状态页 `status.chutes.ai` 的 2026 年 4 月至 12 月历史归档全部显示 `No incidents reported`。[^status]

```bash
# 查询当前在线公有模型列表、TEE 标记与美元/TAO 单价
curl -s https://llm.chutes.ai/v1/models | jq '.data[0] | {id, pricing}'
# 查询各模型实时首字延迟（TTFT）与吞吐（TPS）统计
curl -s https://api.chutes.ai/invocations/stats/llm | jq '.[0:3]'
```

## 来源

- 官方：[Chutes 文档站](https://chutes.ai/docs/miner-resources/overview)、[路由说明](https://chutes.ai/agents/routing)、[定价页](https://chutes.ai/pricing?tab=plans)、[`rayonlabs/chutes-miner`](https://github.com/rayonlabs/chutes-miner)、[`chutesai/sek8s`](https://github.com/chutesai/sek8s)
- 源码（已归档）：[`chutesai/chutes-api`（最后提交 `3b5609f4`，2026-09-03）](https://github.com/chutesai/chutes-api)
- 三方：[zoan.space 远程证明与飞地固件复现审计（2026-11-29 / 12-19）](https://zoan.space/llm-verification/chutes.html)、[Grey Area Labs：Chutes AI（2026-12-10）](https://greyarealabs.co/2026/12/10/chutes-ai)、[SN64 源码审计笔记（2026-12-29）](https://github.com/mikyoch/bittensor-subnet-analyses/blob/main/subnets/SN64_CHUTES_ANALYSIS.md)

[^repo]: 源码与链上：[`chutesai/chutes-api` 提交历史](https://github.com/chutesai/chutes-api/commits)（最后提交 2026-09-03，仓库已设为只读归档）；区块 9,786,638 激励分布见 [头部子网一览](overview.md)。
[^miner]: 源码：[`rayonlabs/chutes`](https://github.com/rayonlabs/chutes) 与 [`rayonlabs/chutes-miner`](https://github.com/rayonlabs/chutes-miner)（`gepetto` 调度器与 k3s 控制面架构）。
[^routing]: 官方：[Chutes Multi-Model Routing](https://chutes.ai/agents/routing) 与 [`chutes-agent-toolkit` API 参考](https://github.com/chutesai/chutes-agent-toolkit/blob/main/docs/api-reference.md)。
[^tee]: 官方与源码：[`chutes-miner` README](https://github.com/rayonlabs/chutes-miner)（2026-12-28，声明全网 TEE-exclusive 并停用 GraVal）、[Miner Overview](https://chutes.ai/docs/miner-resources/overview)（`1 GB RAM / 1 GB VRAM` 与独立公网 IP 要求）。
[^zoan]: 三方密码学与源码核验：[zoan.space: Chutes Confidential Compute Verification](https://zoan.space/llm-verification/chutes.html)（复现 `MRTD = 261CE538…`、核查 `RTMR3` 边界、客户端 E2EE 零验签及 `util.py` / `router.py` 行为）。
[^scoring]: 源码与三方：[`chutes-api` `metasync/constants.py` 与 `api/constants.py`](https://github.com/chutesai/chutes-api)（24 小时 `INSTANCES_QUERY`、乘数公式与 1 小时 5 次禁用删实例规则）；[SN64 公开实例调用分布统计](https://github.com/mikyoch/bittensor-subnet-analyses/blob/main/subnets/SN64_CHUTES_ANALYSIS.md)。
[^pricing]: 官方：[Chutes Pricing](https://chutes.ai/pricing?tab=plans)（公有按 token 计费与私有容器 3 倍时薪一次性部署费）。
[^status]: 三方监控与官方状态页对照：[Pax Historia 故障记录 #907672（2026-05-29 至 05-30）](https://status.paxhistoria.co/incident/907672) 对照 [`status.chutes.ai/incidents`](https://status.chutes.ai/incidents)（2026-12-29 抓取）。
