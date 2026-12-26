# 钱包、代理与后量子

> **状态**：现行  
> **核对**：v602 与官方文档，2026-12-24  
> **相关**：[PyPI 盗币](../events/2024-07-pypi-theft.md)、[ORO 失窃](../events/2026-07-oro-theft.md)、[EVM](evm.md)

一个 Bittensor 钱包是一对密钥。**coldkey** 管资金和所有权，磁盘上加密保存。**hotkey** 管注册后的日常签名，磁盘上是**明文**，私钥和助记词都能被同机程序读到。

| | coldkey | hotkey |
|---|---|---|
| 能做 | 转账、质押、注册、子网所有权 | 提交权重、发布端点、花 Gamma |
| 磁盘保存 | 口令加密 | 明文 |
| 放哪里 | 硬件、离线机、多签 | 挖矿或验证的服务器 |
| 泄露后果 | 全部资产 | 乱交权重、毁掉 UID 的信誉、花掉 Gamma；不能转走 TAO |

链上转账用户无法撤销。管理密钥有改余额的权限。

## 密钥类型

默认 Sr25519，可选 Ed25519、ML-DSA-65、Falcon-512、Falcon-1024。每种都可以是固定密钥，或每次交易后换一把的轮换密钥（`--type hashed`）。轮换账户需要先登记，链永久扣留 0.2 TAO，不退还。地址都以 5 开头。

备份时要把算法和账户类型连同助记词一起记下，缺一项就恢复不出同一个地址。

## 代理

代理让另一把密钥代签指定类型的交易，真正的 coldkey 可以一直离线。

| 类型 | 权限 |
|---|---|
| Any | 全部，等于 coldkey 本身，不要用 |
| NonTransfer | 不能转账、换 coldkey、开借贷仓位、做篮子调仓、花 Gamma、调用 EVM 与合约、众筹、多签包装等；仍能质押和撤出、销毁 alpha、付注册费（含开子网锁定金）、锁仓，资金可能受损；能管理部分代理类型 |
| Staking | 质押、撤出、移动、领取 |
| Owner | 子网主的管理操作 |
| Validate / Weights | 运行验证者；只提交权重 |
| Registration、ChildKeys、RootClaim、Lock | 各管一类 |
| BasketTrading、Lending | 篮子调仓；做空和做多 |
| Transfer / SmallTransfer | 只能转账；后者每笔低于 0.5 TAO |

每个账户最多 20 个代理。押金是 0.06 TAO 基数加每个代理 0.033 TAO（首个共 0.093），撤销时退回。

可以给代理加公告延迟：交易先公布哈希，过了延迟才能执行，期间本人可以否决。`btcli proxy protect` 把这一套自动配好，默认延迟 36 小时，资金存进没有私钥的纯代理账户。

<figure class="diagram objects sequence">
  <strong>带公告延迟的代理操作</strong>
  <div>
    <span><i data-art="key" aria-hidden="true"></i><b>代理公告</b>登记操作摘要</span>
    <span><i data-art="clock" aria-hidden="true"></i><b>等待期</b>本人可否决</span>
    <span><i data-art="check" aria-hidden="true"></i><b>等待期结束</b>未否决才可执行</span>
  </div>
  <figcaption>延迟给账户主人留下核对和否决的时间。直接换 coldkey 的规则不同。</figcaption>
</figure>

2026 年 6 月披露的一个漏洞说明了过滤规则怎么写更安全：受限代理本来不能换 coldkey，新增的“公告换 coldkey”调用却忘了加进禁止名单。现在所有代理类型都用允许名单。[^m759]

## 换钥匙

| 操作 | 费用 | 限制 |
|---|---|---|
| 换 hotkey，全部子网 | 0.1 TAO | |
| 换 hotkey，单个子网 | 0.001 TAO | 每子网每 7,200 块一次 |
| 换 coldkey | 0.1 TAO | v500 起立即生效，没有等待期 |

换 coldkey 会搬走余额、质押、锁、注册、子网所有权和 Gamma，不搬代理授权。只有持有注册或子网的人才需要它，普通持币人直接转走更简单。旧资料里的“五天公告期”已停用。

## 钓鱼和投毒

- **地址投毒**：攻击者生成首尾字符与常用地址相同的地址，打来一笔小额，等人从历史记录里复制。付款应从地址簿选，首次大额先试一笔小的。
- **私信客服**：要助记词、十六进制种子或让人改 RPC 的都是骗局。
- **伪造会议更新**：ORO 团队成员就是在一次假 Teams 会议里运行了“更新”脚本。
- **供应链**：2024 年 7 月，PyPI 上的 `bittensor` 6.12.2 被植入窃取代码。无人值守的机器要锁定精确版本。

## 后量子

2026 年 12 月 17 日起，出块节点用 ML-DSA-44 签名。用户钱包没有强制迁移，也没有截止日期。

链上还准备了一个紧急开关：一旦量子攻击成为现实，管理权限可以冻结传统密钥的资金操作，持有人再用助记词生成零知识证明，原地换成新密钥，地址不变。开关目前关着。官方说大多数人现在什么都不用做，保存好助记词即可；浏览器插件导出的 JSON 不含助记词，不够用。

硬件钱包和浏览器插件暂时不能为迁移后的账户签名。

## 建议的分层

1. 资金放硬件钱包或多签，助记词离线抄两份，分开存放。
2. 从它授权一个带延迟的 NonTransfer 代理，放在日常电脑上。它不能直接转账，但能销毁、花费和锁住资金，看到陌生公告要在延迟内否决。
3. 再由这个代理给具体用途发窄权限代理，例如 Staking 或 Owner。
4. 服务器上只放 hotkey。用允许名单控制能装的依赖。
5. 子网主把所有权放进 2-of-3 多签，用 Owner 代理改参数。

## 来源

- 官方：[Wallets](https://www.bittensor.com/docs/concepts/wallets)，[Proxies](https://www.bittensor.com/docs/guides/proxies)，[Protected accounts](https://www.bittensor.com/docs/guides/protected-accounts)，[Post-quantum security](https://www.bittensor.com/docs/guides/post-quantum)，[V500 发布页](https://www.bittensor.com/releases/v500-upgrade)

[^m759]: 官方：[GHSA-m759-m8mv-q3m5](https://github.com/RaoFoundation/subtensor/security/advisories/GHSA-m759-m8mv-q3m5)。
