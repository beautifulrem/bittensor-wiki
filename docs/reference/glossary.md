# 术语表

> **核对**：v602，2026-12-24  
> **相关**：[写作规范](style-guide.md)

本 wiki 每个概念只用一个中文名。英文是代码和官方文档里的写法。

<figure class="diagram tracks">
  <strong>相同编号，所在范围不同</strong>
  <div><i data-art="chip" aria-hidden="true"></i><b>子网甲</b><span>netuid 1</span><span>UID 7</span></div>
  <div><i data-art="server" aria-hidden="true"></i><b>子网乙</b><span>netuid 2</span><span>UID 7</span></div>
  <figcaption>编号示例。netuid 标识子网，UID 只在各自的子网内标识席位。</figcaption>
</figure>

| 用词 | 英文 | 意思 |
|---|---|---|
| 子网 | subnet | 一个独立的激励市场，有自己的任务和代币 |
| netuid | netuid | 子网编号，0 是根网 |
| 根网 | root network | netuid 0，以 TAO 计价的质押，没有矿工 |
| alpha | alpha | 各子网代币的统称 |
| 兑换池 | pool / AMM | 每个子网的 TAO/alpha 池 |
| 发放、排放 | emission | 新铸代币的分配 |
| 份额 | share | 某子网占全网新 TAO 的比例 |
| 拆分向量 | emission weights | 子网内部各方所占比例 |
| 权重 | weights | 验证者给矿工的打分 |
| 共识权重 | consensus | [Yuma](../mechanisms/yuma.md) 中一列评分的削平上限，不能直接当作矿工的分成 |
| 验证者信任度 | validator trust | 一行权重削平后剩余的总和 |
| bonds | bonds | 用来算分红的评分记录。[第 2 版](../mechanisms/yuma-2.md)先计入质押，[第 3 版](../mechanisms/yuma-3.md)在分红时计入 |
| 指数移动平均 | EMA | 每轮只用新值替换旧值的一部分，更早的输入影响逐轮减小 |
| 动态更新率 | Liquid Alpha | [按评分关系调节记录更新速度](../mechanisms/liquid-alpha.md)，与子网代币 alpha 同名 |
| incentive | incentive | 矿工所得比例 |
| dividends | dividends | 验证者所得比例 |
| 抽成 | take | 验证者从质押者分红中扣的比例 |
| 许可 | validator permit | 能否提交有效权重 |
| tempo | tempo | 结算周期，默认 360 块 |
| epoch | epoch | 一次结算 |
| UID | UID | 子网内的席位编号 |
| 免疫期 | immunity period | 新 UID 或新子网不被淘汰的时间 |
| 注册费 | burn / registration cost | 换 UID 的费用，不退 |
| 注册押金 | collateral | 注册费中可赚回的锁定部分 |
| 锁定金 | lock cost | 开子网的费用，进入池子，不退 |
| coldkey / hotkey | coldkey / hotkey | 管资金的钥匙；管日常操作的钥匙 |
| childkey | childkey | 借用父 hotkey 质押权重的 hotkey |
| 代理 | proxy | 受限的代签授权 |
| 信念值 | conviction | 锁仓随时间积累的分数 |
| 篮子 | basket | 根网验证者持有的多种 alpha |
| β | beta token | 篮子的份额 |
| Gamma | gamma | 以美元计价的服务积分 |
| 链上买入 | chain buy | 协议用多出的 TAO 买 alpha |
| 池税 | pool liquidity tax | 按比例销毁池中两边储备 |
| 慢线、快线 | slow / fast EMA | 两条平滑价格 |
| 价格门槛 | emission gate / bar | 压低尾部子网份额的函数 |
| burned / recycled | burned / recycled | 前者仍计入发行量，后者从发行量扣除 |
| 质押权重 | stake weight | alpha 加根网 TAO × 0.18 |
| rao | rao | 10⁻⁹ TAO |
| sudo | sudo | 最高管理权限 |
| PoA / NPoS | | 授权节点出块；提名权益证明 |
| 预编译 | precompile | EVM 中调用链功能的固定地址合约 |

## 易混的旧词

| 旧词 | 现在 |
|---|---|
| Opentensor Foundation（OTF） | 仓库和文档现在用 Rao Foundation |
| sub-subnet | 机制（mechanism） |
| Senate、Triumvirate | 投票模块已删除；后者仍用来指签名人 |
| axon、dendrite、synapse | SDK v11 已移除。链上仍可发布端点（`serve_axon`） |
| delegate / nominate | 质押到验证者 |
