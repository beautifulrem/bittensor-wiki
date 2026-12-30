<script setup>
import CaseSwitch from "../.vitepress/theme/CaseSwitch.vue"
import Facts from "../.vitepress/theme/Facts.vue"
</script>

# 2026-09 升级后钱包停摆

> **证据**：社群日报、GitHub issue #3159、链上读数  
> **相关**：[治理与升级](../mechanisms/governance.md)

2026 年 9 月 14 日约 14:35 至 16:27 UTC，Finney 主网升级至运行时 456 与 457 时，构建过程漏启 `metadata-hash` 编译特性，启用元数据摘要校验的 Talisman、Taostats、Crucible、Nova、tao.app、TAO.com 及 taoswap 等钱包与交易前端，在约 112 分钟内无法提交交易。

<Facts :of='[["开始", "约 14:35", "09-14，UTC"], ["恢复", "约 112 分钟后", "运行时 458"], ["点名受影响", "7 个", "钱包和兑换平台"], ["资产损失", "没有", "链照常出块"]]' />

受影响客户端在兑换、解质押与转账时统一返回节点入池校验错误：

```text
1011: Unknown Transaction Validity: UnknownTransaction::CannotLookup
```

同日约 16:27 UTC 上线的运行时 458 补入元数据摘要后恢复正常；运行时 456、457、458 均未建立对应的 GitHub Release 条目，故障期间链本身保持正常出块且无链上资产损失。

## 经过

<CaseSwitch id="wallet-outage" />

| 时间（UTC） | 区块与版本 | 事件 |
|---|---|---|
| 09-14 14:35 前后 | 区块 9,066,680（v456）、9,066,681（v457） | 连续两次运行时升级后，开启元数据哈希校验的硬件钱包与前端平台交易全部被节点拒绝 |
| 09-14 15:27 | 链下提交 | 社区研究者提交 [Issue #3159](https://github.com/RaoFoundation/subtensor/issues/3159)，附链上 WASM 构件离线复现证据 |
| 09-14 16:27 前后 | 运行时 458（PR #3160） | 重新编译补入元数据哈希的运行时上链生效，钱包与平台恢复正常提交 |

## 技术根因：RFC-0046 签名扩展与编译特性漏参

Polkadot RFC-0046 引入了 `CheckMetadataHash` 签名扩展（位于 Subtensor `TxExtension` 元组末尾），供 Ledger 等小内存硬件钱包校验元数据摘要，免于在不解析完整运行时元数据时“盲签”。每笔链上交易在扩展字节中携带 1 字节模式位：

| 扩展模式位 | 发送客户端 | 运行时验签行为 |
|---|---|---|
| `mode = 0`（关闭校验） | 命令行 `btcli` 与部分传统脚本默认发送 | `CheckMetadataHash::implicit` 直接返回 `Ok(None)`，交易正常入池 |
| `mode = 1`（开启校验） | Ledger 硬件钱包及 Talisman、Taostats、Nova 等客户端 | 从编译期环境变量读取 32 字节元数据默克尔摘要 `Some(metadata_hash)` 拼入签名载荷核验 |

Subtensor 的 `runtime/build.rs` 通过条件编译控制摘要注入：只有显式启用 Cargo 特性 `metadata-hash`（调用 `.enable_metadata_hash("TAO", 9)`）时，构建器才会在编译期计算并注入 `RUNTIME_METADATA_HASH`。区块 9,066,680（v456）与 9,066,681（v457）写入链上的两份 WASM 在打包构建时遗漏了 `metadata-hash` 特性，导致内部 `option_env!("RUNTIME_METADATA_HASH")` 求值为 `None`。任何携带 `mode = 1` 的合法签名交易在入池验签阶段读取到空值，立即触发 `TransactionValidityError::Unknown(UnknownTransaction::CannotLookup)`（RPC 错误码 `1011`）被全网节点拒收。维护者随后合入版本升级 PR `#3160`（`release 458`）并在发布构建时重新编入元数据哈希，部署运行时 458 后消除了故障（Issue `#3159` 确认在运行时 458 修复）。

## 影响

约 112 分钟内，使用硬件钱包或主流网页端界面的持有人，均无法执行买卖、质押与撤出（仅不开启 `mode = 1` 的本地命令行工具仍可发交易）。若期间遇上兑换池剧烈波动或借贷补款需求，普通用户将因前端全面报错而无法及时调仓。

## 教训

- Substrate 链上运行时升级单块全网生效，外部硬件钱包与网页客户端没有灰度缓冲窗口，仅靠内部测试网出块正常不足以覆盖生态签名兼容性。
- 子网重大变更与大额资金调仓宜避开主网运行时升级窗口，操作前可核对链上 `System.LastRuntimeUpgrade` 与 [GitHub Releases](https://github.com/RaoFoundation/subtensor/releases)。
- 核心发布流水线须在构建阶段强制断言 `CheckMetadataHash`（`mode = 1`）签名交易验签通过，第三方客户端开发者也应在测试网升级阶段提前跑完回归测试。
- 运维与持仓人员宜在本地保留配置妥当的官方 `btcli` 命令行环境，以便在第三方网页前端或硬件钱包扩展报错时应急发送交易。

## 来源

- [Bittensor Daily，2026-09-15](http://1t1b.ai/2026-09-15)
- [subtensor issue #3159](https://github.com/RaoFoundation/subtensor/issues/3159)
