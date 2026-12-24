# 2024-07 PyPI 恶意包盗币

> **证据**：基金会公告、第三方代码分析、媒体报道  
> **相关**：[钱包、代理与后量子](../mechanisms/wallets.md)、[ORO 失窃](2026-07-oro-theft.md)

攻击者拿到 PyPI 上传凭证，在官方发布前抢先上传了带窃取代码的 `bittensor` 6.12.2。用户只要用它做过一次需要 coldkey 的操作，解密后的私钥就会发到攻击者的服务器。最大的一批发生在 2024 年 7 月 2 日，约 32,000 TAO。按一起民事诉讼起诉状的指控（尚无判决），盗窃分三波：05-30 约 1,031、06-01 约 28,368、07-02 约 32,395 TAO，合计约 61,800 TAO、约 3,030 万美元。[^court]

## 经过

| 时间（UTC） | 事件 |
|---|---|
| 05-22 19:14 | 恶意 6.12.2 上架 |
| 05-29 18:47 | 官方发布 7.0.0，公告给出的下载暴露窗口到此为止 |
| 05-30、06-01 | 前两波盗取（起诉状） |
| 07-02 19:06 | 开始转走资金 |
| 07-02 19:25 前后 | 基金会发现转账量异常 |
| 07-02 19:41 | 出块节点放到防火墙后面，链进入安全模式，只出块不处理交易 |
| 07-03 | 基金会从 PyPI 移除 6.12.2 |
| 07-12 | 恢复正常 |

## 影响

- TAO 当天最多跌约 15%。
- 全网十天不能转账、质押、注册，没装过恶意包的人也一样。
- 没有公开的追回记录。Manifold 称停掉 wTAO 桥拦下了约 1 万 TAO 的转出。

损失金额来自媒体，基金会公告没有给出总数。

## 为什么能成功

恶意包只改了 `wallet.py` 一个文件里的几个函数。包名、版本号都正常，版本号与仓库里即将发布的版本一致，用户没有理由怀疑。植入约一周后就开始盗取，最大的一批在 07-02，距植入 41 天，所以“装完没事”不能说明安全。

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

[^court]: 法院文件：[JustM2J 诉 Brewer 等案 2025-11 裁定](https://www.govinfo.gov/content/pkg/USCOURTS-caed-2_25-cv-00380/pdf/USCOURTS-caed-2_25-cv-00380-3.pdf)，其中复述起诉状的金额与日期。
