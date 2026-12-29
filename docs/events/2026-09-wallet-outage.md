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

| 时间（UTC） | 区块与版本 | 事件 |
|---|---|---|
| 09-14 14:35 前后 | 区块 9,066,680（v456）、9,066,681（v457） | 连续两次运行时升级后，开启元数据哈希校验的硬件钱包与前端平台交易全部被节点拒绝 |
| 09-14 15:27 | — | 社区研究者提交 [Issue #3159](https://github.com/RaoFoundation/subtensor/issues/3159)，附链上 WASM 构件离线复现证据 |
| 09-14 16:27 前后 | 运行时 458（PR #3160） | 重新编译补入元数据哈希的运行时上链生效，钱包与平台恢复正常提交 |

## 技术根因：RFC-0046 签名扩展与编译特性漏参

Polkadot RFC-0046 引入了 `CheckMetadataHash` 签名扩展（位于 Subtensor `TxExtension` 元组末尾），用来解决 Ledger 等小内存硬件钱包无法解析完整运行时元数据而不得不“盲签”的问题。每笔链上交易在扩展字节中携带 1 字节模式位：

- **`mode = 0`（关闭校验）**：命令行 `btcli` 与部分传统脚本默认发送 `mode = 0`，运行时 `CheckMetadataHash::implicit` 直接返回 `Ok(None)`，交易不受影响；
- **`mode = 1`（开启校验）**：Ledger 硬件钱包以及默认适配最新签名规范的 Talisman、Taostats、Nova 等客户端发送 `mode = 1`，要求运行时从编译期环境变量中取出 32 字节的元数据默克尔摘要 `Some(metadata_hash)` 拼入签名载荷核验。

Subtensor 的 `runtime/build.rs` 通过条件编译控制摘要注入：只有显式启用 Cargo 特性 `metadata-hash`（调用 `.enable_metadata_hash("TAO", 9)`）时，构建器才会在编译期计算并注入 `RUNTIME_METADATA_HASH`。区块 9,066,680（v456）与 9,066,681（v457）写入链上的两份 WASM 在打包构建时遗漏了 `metadata-hash` 特性，导致内部 `option_env!("RUNTIME_METADATA_HASH")` 求值为 `None`。任何携带 `mode = 1` 的合法签名交易在入池验签阶段读取到空值，立即触发 `TransactionValidityError::Unknown(UnknownTransaction::CannotLookup)`（RPC 错误码 `1011`）被全网节点拒收。维护者随后合入版本升级 PR `#3160`（`release 458`）并在发布构建时重新编入元数据哈希，部署运行时 458 后消除了故障（Issue `#3159` 确认在运行时 458 修复）。

## 影响

约 112 分钟内，依赖硬件钱包与主流网页端界面的持有人无法执行买卖、质押与撤出（仅不开启 `mode = 1` 的本地命令行工具仍可发交易）。若期间遇上兑换池剧烈波动或借贷补款需求，普通用户将因前端全面报错而无法及时调仓。

## 教训

- 运行时升级立刻对所有人生效，第三方钱包没有选择何时跟进的机会。测试网通过不代表第三方客户端通过。
- 子网上线、活动、大额调仓避开升级当天。发布前看一眼 [GitHub Releases](https://github.com/RaoFoundation/subtensor/releases)。
- 发布方应当在部署前验证带 metadata hash 校验的签名能通过；应用开发者订阅测试网升级提前跑回归。
- 备用方案：保留一份能用的官方 `btcli`，第三方钱包出问题时还能操作。

## 来源

- [Bittensor Daily，2026-09-15](http://1t1b.ai/2026-09-15)
- [subtensor issue #3159](https://github.com/RaoFoundation/subtensor/issues/3159)
