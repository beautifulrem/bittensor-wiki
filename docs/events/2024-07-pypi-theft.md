# 2024-07 PyPI 恶意包盗币

> **证据**：基金会公告、第三方代码分析、媒体报道  
> **相关**：[钱包、代理与后量子](../mechanisms/wallets.md)、[ORO 失窃](2026-07-oro-theft.md)

攻击者拿到 PyPI 上传凭证，在官方发布前抢先上传了带窃取代码的 `bittensor` 6.12.2。用户只要用它做过一次需要 coldkey 的操作，解密后的私钥就会发到攻击者的服务器。2024 年 7 月 2 日，攻击者一次性转走约 32,000 TAO，当时约合 800 万美元。

## 经过

| 时间（UTC） | 事件 |
|---|---|
| 05-22 19:14 | 恶意 6.12.2 上架 |
| 05-29 18:47 | 下架 |
| 07-02 19:06 | 开始转走资金 |
| 07-02 19:25 前后 | 基金会发现转账量异常 |
| 07-02 19:41 | 出块节点放到防火墙后面，链进入安全模式，只出块不处理交易 |
| 07-12 | 恢复正常 |

## 影响

- TAO 当天最多跌约 15%。
- 全网十天不能转账、质押、注册，没装过恶意包的人也一样。
- 被盗资金没有追回。

损失金额来自媒体，基金会公告没有给出总数。

## 为什么能成功

恶意包只改了 `wallet.py` 一个文件里的几个函数。包名、版本号都正常，版本号与仓库里即将发布的版本一致，用户没有理由怀疑。从植入到动手隔了五周，攻击者等到攒够钥匙才一起清空，所以“装完没事”不能说明安全。

## 争议

链能在 35 分钟内停下，减少了损失，也让人看到全部出块节点掌握在一家手里。支持者称其为应急能力，批评者称其为中心化的证据。两种说法描述的是同一个事实。

## 教训

- **用户**：coldkey 不要放在装着大量依赖的机器上。用硬件签名或代理。
- **开发者**：上传凭证用短期令牌或可信发布，不用长期 API key。现在的官方包附带来源证明（PEP 740），可以核对。
- **运维**：锁定精确版本和哈希，新版本放几天再升。
- **所有人**：钥匙可能泄露后很久才被用。怀疑泄露时立刻搬走资产，不要等到出现异常交易。

## 来源

- 官方：[7 月 3 日公告](https://blog.bittensor.com/bittnesor-community-update-july-3-2024-45661b1d542d)、[7 月 4 日公告](https://blog.bittensor.com/bittensor-community-update-july-4-2024-cd0f51ceee58)
- 三方：[Manifold 时间线](https://www.manifold.inc/releases/bittensor-pypi-hack)、[代码分析](https://0xda.de/blog/2024/07/bittensor-security-incident-an-independent-analysis)、[The Block](https://www.theblock.co/post/303547/bittensor-exploit)、[CoinDesk](https://www.coindesk.com/tech/2024/07/03/bittensors-tao-slides-15-after-8m-wallet-drain-attack)
