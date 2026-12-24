# 2026-09 升级后钱包停摆

> **证据**：单一社群日报  
> **相关**：[治理与升级](../mechanisms/governance.md)

2026 年 9 月 15 日的一次运行时更新让多数钱包和兑换平台数小时内无法发交易。受影响的包括 Talisman、Taostats、Crucible、Nova、tao.app、TAO.com 和 taoswap，用户在兑换、撤出、转账时看到：

```text
1011: Unknown Transaction Validity: UnknownTransaction::CannotLookup
```

同日发布的版本是 v459。链本身照常出块，资产没有损失。

## 原因

日报没有给出根因。从报错看，是链在校验交易时认不出发送方地址，常见于交易格式或签名扩展变化后，客户端仍按旧格式编码。这一句是推断。

## 影响

几小时内无法买卖和撤出。价格如果在这段时间剧烈波动，持有人没有办法操作。

## 教训

- 运行时升级立刻对所有人生效，第三方钱包没有选择何时跟进的机会。测试网通过不代表第三方客户端通过。
- 子网上线、活动、大额调仓避开升级当天。发布前看一眼 [GitHub Releases](https://github.com/RaoFoundation/subtensor/releases)。
- 应用开发者应当动态读取链上 metadata 来编码交易，不要把格式写死，并订阅测试网升级提前跑回归。
- 备用方案：保留一份能用的官方 `btcli`，第三方钱包出问题时还能操作。

## 来源

- [Bittensor Daily，2026-09-15](http://1t1b.ai/2026-09-15)
