# 术语表

> **状态**：参考<br>
> **核对**：v603，2026-12-29<br>
> **相关**：[写作规范](style-guide.md)、[参数速查](../mechanisms/parameters.md)

本 wiki 对同一概念只采用一个规范中文名。第二列给出源码与官方文档对应的英文写法，中西文写法一致时留空；正文首次出现表内术语时会自动生成释义卡片链接。

同一个数字 `UID 7` 在子网 1 和子网 2 代表两个完全独立的席位。核对链上身份时必须把 `netuid` 和 `UID` 绑在一起看。

| 用词 | 英文 | 意思 |
|---|---|---|
| 子网 | subnet | 一个独立的激励市场，有自己的任务和代币 |
| netuid | | 子网编号，0 是根网 |
| 根网 | root network | netuid 0，以 TAO 计价的质押，没有矿工 |
| alpha | | 各子网代币的统称 |
| 兑换池 | pool / AMM | 每个子网的 TAO/alpha 池 |
| 发放、排放 | emission | 新铸代币的分配 |
| 份额 | share | 某子网占全网新 TAO 的比例 |
| 拆分向量 | emission weights | 子网内部各方所占比例 |
| 权重 | weights | 验证者给矿工的打分 |
| 共识权重 | consensus | [Yuma](../mechanisms/yuma.md) 中一列评分的削平上限，不能直接当作矿工的分成 |
| 验证者信任度 | validator trust | 一行权重削平后剩余的总和 |
| bonds | | 用来算分红的评分记录。[第 2 版](../mechanisms/yuma-2.md)先计入质押，[第 3 版](../mechanisms/yuma-3.md)在分红时计入 |
| 指数移动平均 | EMA | 每轮只用新值替换旧值的一部分，更早的输入影响逐轮减小 |
| 动态更新率 | Liquid Alpha | [按评分关系调节记录更新速度](../mechanisms/liquid-alpha.md)，与子网代币 alpha 同名 |
| incentive | | 矿工所得比例 |
| dividends | | 验证者所得比例 |
| 抽成 | take | 验证者从质押者分红中扣的比例 |
| 许可 | validator permit | 能否提交有效权重 |
| tempo | | 结算周期，默认 360 块 |
| epoch | | 一次结算 |
| UID | | 子网内的席位编号 |
| 免疫期 | immunity period | 新 UID 或新子网不被淘汰的时间 |
| 注册费 | burn / registration cost | 换 UID 的费用，不退 |
| 注册押金 | collateral | 注册费中可赚回的锁定部分 |
| 锁定金 | lock cost | 开子网的费用，进入池子，不退 |
| coldkey / hotkey | | 管资金的钥匙；管日常操作的钥匙 |
| childkey | | 借用父 hotkey 质押权重的 hotkey |
| 代理 | proxy | 受限的代签授权 |
| 信念值 | conviction | 锁仓随时间积累的分数 |
| 信用流量 | credited flow | [按 43 天半衰期折算成熟度的净资金流入](../mechanisms/credited-flow.md) |
| 限价单 | limit order | [设成交价边界、跨区块分批撮合的兑换指令](../mechanisms/mev-and-orders.md) |
| 时间锁加密 | timelock encryption | [绑定 Drand 轮次、到期自动解密的权重或赛题承诺](../mechanisms/commit-reveal.md) |
| 篮子 | basket | 根网验证者持有的多种 alpha |
| β | beta token | 篮子的份额 |
| Gamma | | 以美元计价的服务积分 |
| 协议买入 | chain buy | 协议用多出的 TAO 买 alpha，也叫链上买入 |
| 池税 | pool liquidity tax | 按比例销毁池中两边储备 |
| 慢线、快线 | slow / fast EMA | 两条平滑价格 |
| 价格门槛 | emission gate / bar | 压低尾部子网份额的函数 |
| burned / recycled | | 前者仍计入发行量，后者从发行量扣除 |
| 质押权重 | stake weight | alpha 加根网 TAO × 0.18 |
| rao | | 10⁻⁹ TAO |
| sudo | | 最高管理权限 |
| 安全模式 | safe mode | [紧急封锁普通交易、仅放行白名单调用的链上保护态](../mechanisms/governance.md) |
| PoA / NPoS | Proof of Authority / Nominated Proof of Stake | 授权节点出块；提名权益证明 |
| 预编译 | precompile | EVM 中调用链功能的固定地址合约 |
| 镜像账户 | H160 mirror | [EVM 20 字节地址经哈希映射出的 Substrate 账户](../mechanisms/evm.md) |
| 机密虚拟机 | CVM / TEE | 基于 Intel TDX 或 AMD SEV-SNP 配合 GPU 远程证明的硬件加密隔离环境 |
| 流水线并行 | pipeline parallelism | 将大模型按层切给不同节点接力计算并传递压缩激活值的训练方式 |

## 易混的旧词

| 旧词 | 现行状态与替代写法 |
|---|---|
| Opentensor Foundation（OTF） | 核心代码仓库与近期官方公告改署 Rao Foundation |
| sub-subnet | 现统一称为子网内的[多机制](../mechanisms/multi-mechanism.md)（mechanism） |
| Senate、Triumvirate | 链上提案与投票模块已在 `v3.2.10-334` 删除，见 [参议院与早期链上治理](../history/senate.md)；后者偶被借指多签签署人 |
| TaoFlow | 2025-11 至 2026-06 按净质押流分配排放的旧机制，现已被带成熟度折扣的平滑价格门槛取代 |
| GraVal | [SN64 Chutes](../subnets/chutes.md) 早期的显存矩阵工作量核验库，2026-10 起停用并改为强制 TEE 远程证明（`sek8s`） |
| axon、dendrite、synapse | Python SDK `v11` 已移除内置通信层；链上仅保留 `serve_axon` 端点登记接口 |
| delegate / nominate | 在 dTAO 兑换池模式下统一表述为“质押到验证者”（或父子席位间的 `childkey` 借权重） |
