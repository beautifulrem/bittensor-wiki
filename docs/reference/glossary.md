# 术语表

> **状态**：参考<br>
> **核对**：v603，2026-12-29<br>
> **相关**：[写作规范](style-guide.md)、[参数速查](../mechanisms/parameters.md)

本 wiki 对同一概念只采用一个规范中文名。第二列给出源码与官方文档对应的英文写法，中西文写法一致时留空；正文首次出现表内术语时会自动生成释义卡片链接。

同一个数字 `UID 7` 在子网 1 和子网 2 代表两个完全独立的席位，核对链上席位身份时须同时指明 `netuid` 与 `UID`。

| 用词 | 英文 | 意思 |
|---|---|---|
| 子网 | subnet | 拥有独立评测任务、激励参数与兑换池的链上计算市场 |
| netuid | | 子网唯一数字编号，0 固定分配给根网 |
| 根网 | root network | 编号为 0 的全局质押层，仓位以 TAO 计价且不设矿工席位 |
| alpha | | 各非根子网原生代币的统称 |
| 兑换池 | pool / AMM | 每个非根子网内置的 TAO/alpha 自动做市商流动性池 |
| 发放、排放 | emission | 协议按区块新铸并向各子网池与参与者分配的代币 |
| 份额 | share | 单个子网在每块全网新增 TAO 分配中所占的比例 |
| 拆分向量 | emission weights | 决定子网内子网主、验证者、矿工及销毁或回收槽位分成比例的五元权重 |
| 权重 | weights | 验证者按周期向链上提交的矿工评分向量 |
| 共识权重 | consensus | [Yuma 共识](../mechanisms/yuma.md)按质押中位数逐列截断所使用的评分上限，不直接等于矿工最终分成 |
| 验证者信任度 | validator trust | 单名验证者的权重行经共识上限截断后保留的有效比例之和 |
| bonds | | 决定验证者分红份额的历史评分纽带；[第 2 版](../mechanisms/yuma-2.md)在写入时计入质押，[第 3 版](../mechanisms/yuma-3.md)改在结算分红时乘以当期质押 |
| 指数移动平均 | EMA | 每轮只用新值替换旧值的一部分，更早的输入影响逐轮减小 |
| 动态更新率 | Liquid Alpha | [按评分关系调节记录更新速度](../mechanisms/liquid-alpha.md)，与子网代币 alpha 同名 |
| incentive | | 子网矿工激励池中单个席位分得的比例 |
| dividends | | 子网验证者分红池中单个席位分得的比例 |
| 抽成 | take | 验证者向名下质押者派发分红前先行扣留的佣金比例 |
| 许可 | validator permit | 允许席位提交计入共识的有效权重并参与验证者分红的资格标记 |
| tempo | | 子网执行一次共识结算与代币分发的基础区块周期，默认 360 块（约 72 分钟） |
| epoch | | 每个 tempo 结束时执行的单次链上共识与奖励结算 |
| UID | | 单个子网内部从 0 递增分配的神经元席位编号 |
| 免疫期 | immunity period | 新注册 UID 或新建子网免于按末位规则被淘汰的保护区块数 |
| 注册费 | burn / registration cost | 注册子网 UID 时支付、不可退还的销毁或回收费用 |
| 注册押金 | collateral | 开启押金机制的子网在注册费中划出锁定、满足条件可赎回的部分 |
| 锁定金 | lock cost | 注册新子网时注入该网兑换池且不再退还的初始 TAO 成本 |
| coldkey / hotkey | | 托管本金与管理权限的冷密钥；用于日常设权、接单及归集质押的热密钥 |
| childkey | | 按约定分成比例借用父 hotkey 质押权重参与子网共识的子热钥 |
| 代理 | proxy | 仅允许代为发起指定类别链上调用的受限签名授权 |
| 信念值 | conviction | 质押者锁定 alpha 后按时间半衰期逐步积累的治理权重，用于判定子网易主 |
| 信用流量 | credited flow | [按 30 天成熟与 60 天衰减双时钟折算的净资金流入](../mechanisms/credited-flow.md) |
| 限价单 | limit order | [设成交价边界、跨区块分批撮合的兑换指令](../mechanisms/mev-and-orders.md) |
| 时间锁加密 | timelock encryption | [绑定 Drand 轮次、到期自动解密的权重或赛题承诺](../mechanisms/commit-reveal.md) |
| 篮子 | basket | 根网验证者集中托管各子网 alpha 分红的储备组合 |
| β | beta token | 代表根网单个验证者篮子资产持仓比例的凭证份额 |
| Gamma | | 通过销毁子网 alpha 铸造、按美元面值计价的链上服务积分 |
| 协议买入 | chain buy | 每块分配给子网的 TAO 超出配池所需时，由底层协议自动在兑换池买入 alpha 并拨入奖励池的操作 |
| 池税 | pool liquidity tax | 按固定速率双边等比销毁兑换池内 TAO 与 alpha 储备的流动性税 |
| 慢线、快线 | slow / fast EMA | 用于平滑兑换池现价波动的长周期与短周期指数移动平均价格 |
| 价格门槛 | emission gate / bar | 以指定名次（现行第 48 名）为基准、按幂函数压低尾部子网 TAO 份额的过滤函数 |
| burned / recycled | | 两种代币移除记账模式：前者保留在总发行计数内，后者直接冲减总发行计数并推迟减半 |
| 质押权重 | stake weight | 验证者在子网内的合成投票权重，等于本地 alpha 质押量加上 0.18 倍根网 TAO 质押量 |
| rao | | TAO 与 alpha 的最小链上整数记账单位，1 TAO = 10⁹ rao |
| sudo | | 可无须公投直接升级运行时、改写存储与调整超参数的链级最高权限接口 |
| 安全模式 | safe mode | [紧急封锁普通交易、仅放行白名单调用的链上保护态](../mechanisms/governance.md) |
| PoA / NPoS | Proof of Authority / Nominated Proof of Stake | 白名单授权节点轮流出块的权威证明机制；由持币人提名验证节点的权益证明机制 |
| 预编译 | precompile | 在 EVM 固定地址暴露底层 Substrate 模块功能的原生桥接接口 |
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
