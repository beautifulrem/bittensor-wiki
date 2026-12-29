<script setup>
import CaseSwitch from "../.vitepress/theme/CaseSwitch.vue"
import Facts from "../.vitepress/theme/Facts.vue"
</script>

# 2026-09 升级后钱包停摆

> **证据**：社群日报、GitHub issue #3159、链上读数  
> **相关**：[治理与升级](../mechanisms/governance.md)

2026 年 9 月 14 日约 14:35 至 16:27 UTC，运行时 456、457 让多数钱包和兑换平台无法发交易。受影响的包括 Talisman、Taostats、Crucible、Nova、tao.app、TAO.com 和 taoswap。

<Facts :of='[["开始", "约 14:35", "09-14，UTC"], ["恢复", "约 112 分钟后", "运行时 458"], ["点名受影响", "7 个", "钱包和兑换平台"], ["资产损失", "没有", "链照常出块"]]' />

用户在兑换、撤出、转账时看到：

```text
1011: Unknown Transaction Validity: UnknownTransaction::CannotLookup
```

458 修复了问题。这几个版本没有 GitHub 发布条目。链本身照常出块，资产没有损失。

## 经过

<CaseSwitch id="wallet-outage" />

| 时间（UTC） | 事件 |
|---|---|
| 09-14 14:35 前后 | 运行时 456、457 让多数钱包和兑换平台发不出交易 |
| 09-14 16:27 前后 | 458 修复，钱包恢复 |

## 原因

根因在链端。运行时 456、457 构建时没有写入 metadata hash，`CheckMetadataHash` 返回 `CannotLookup`，带这项校验的签名全部被拒。[issue #3159](https://github.com/RaoFoundation/subtensor/issues/3159) 记录了对两个版本 wasm 的离线验证，维护者回复在 458 修复。

## 影响

约两小时内无法买卖和撤出。价格如果在这段时间剧烈波动，持有人没有办法操作。

## 教训

- 运行时升级立刻对所有人生效，第三方钱包没有选择何时跟进的机会。测试网通过不代表第三方客户端通过。
- 子网上线、活动、大额调仓避开升级当天。发布前看一眼 [GitHub Releases](https://github.com/RaoFoundation/subtensor/releases)。
- 发布方应当在部署前验证带 metadata hash 校验的签名能通过；应用开发者订阅测试网升级提前跑回归。
- 备用方案：保留一份能用的官方 `btcli`，第三方钱包出问题时还能操作。

## 来源

- [Bittensor Daily，2026-09-15](http://1t1b.ai/2026-09-15)
- [subtensor issue #3159](https://github.com/RaoFoundation/subtensor/issues/3159)
