# 治理与升级

> **状态**：现行  
> **核对**：v602 官方发布流程文档；管理密钥情况截至 2026-12-23  
> **相关**：[谁控制这条链](../analysis/decentralisation.md)、[sudo 密钥移交](../events/2026-12-sudo-handover.md)、[运行时版本表](../history/runtime-releases.md)

链上没有投票。运行时代码和关键参数由一把管理密钥（sudo）决定，能改余额、参数、出块名单和全部逻辑。早期的 Senate 和 Triumvirate 投票模块已从代码中移除，介绍它们的文章都过时了。

## 谁能改什么

| 事项 | 决定者 |
|---|---|
| 运行时代码 | 部署多签（CI 密钥加管理密钥，2-of-2） |
| 全网参数：名额、免疫期、门槛名次、根权重、池税 | 管理密钥直接调用 |
| 子网参数 | 子网主；一部分只有管理密钥能改 |
| 出块节点名单 | 管理密钥 |
| 关闭某个子网的 TAO 发放 | 管理密钥 |
| 子网评分规则 | 子网主和验证者的链下代码 |

## 一次升级怎么走

1. 代码合入 `main`，CI 用 srtool 构建一次运行时，产物可复现。
2. 自动部署到开发网。
3. 一次人工批准后部署到测试网。
4. 再一次人工批准后，CI 在主网提交升级提案。
5. 签名人在 GitHub 之外批准，运行时立刻生效。

同一份 wasm 走完全程。任何人都可以在本地用 srtool 重建并核对哈希。升级没有回滚，出问题只能再发一个更高的版本。

发布流程里有两个检查只提示、不阻止：重要测试是否通过，独立重建的哈希是否一致。官方文档明确写了它们不阻塞发布。

从合并到主网生效可以很快。2026 年 12 月 9 日到 22 日的两周里打了 11 个版本标签。升级前没有固定的公示期。

<figure class="diagram objects sequence">
  <strong>同一份运行时代码如何上线</strong>
  <div>
    <span><i data-art="files" aria-hidden="true"></i><b>构建</b>生成 wasm</span>
    <span><i data-art="server" aria-hidden="true"></i><b>开发网</b>自动部署</span>
    <span><i data-art="check" aria-hidden="true"></i><b>测试网</b>人工批准</span>
    <span><i data-art="layers" aria-hidden="true"></i><b>主网</b>提案获批生效</span>
  </div>
  <figcaption>发布页可能比主网升级更晚出现。记录生效时间要看链上升级事件。</figcaption>
</figure>

## 管理密钥

长期以来 sudo 是一个 2-of-3 多签。2026 年 12 月 21 日 21:02 UTC（区块 9,773,541）移交给一个新的 2-of-3 多签。三位签名人的公钥写在仓库里（[PR #3537](https://github.com/RaoFoundation/subtensor/pull/3537)），背后是哪些人没有公开。经过见 [事件页](../events/2026-12-sudo-handover.md)。

官方发布流程文档写的三人组 2-of-3 批准，在结构上与链上现状一致。

## 参数改动的公开程度

代码改动有 GitHub PR 和发布页。直接用管理密钥改参数则常常没有事先说明：

- 2026-10-13，子网免疫期由 120 天改为 60 天；
- 2026-11-23，名额改为 160、门槛名次改为 48，团队在社群争议后表示正在把 sudo 调用改到 GitHub 上进行。[^github]

v496 开始把主网根参数写进仓库的 [`sudo/mainnet.toml`](https://github.com/RaoFoundation/subtensor/blob/v602/sudo/mainnet.toml)，改动可以在 PR 里看到。

## 安全披露

漏洞通过 GitHub 安全公告披露。2026 年公开了十份，最严重的一份见 [EVM 委托调用漏洞](../events/2026-08-evm-delegatecall.md)。2026-06-17 的 [v419 发布说明](https://github.com/RaoFoundation/subtensor/releases/tag/v3.4.5-419)称修复了近期安全审计发现的代理权限、hotkey 更换和质押问题。说明没有列出审计方。截至 2026-12-26，未查到能确认外部机构审计过核心协议的公开报告。

## 怎么跟踪

- [GitHub Releases](https://github.com/RaoFoundation/subtensor/releases)：正式发布通常在主网执行之后才出现。
- [发布页](https://www.bittensor.com/releases)：较大版本的说明。
- `sudo/mainnet.toml` 的提交记录：根参数。
- 链上 `System.LastRuntimeUpgrade` 和 `Sudo` 事件：最终依据。

## 来源

- 官方：[Release process](https://www.bittensor.com/docs/internals/release-process)，[V496 发布页](https://www.bittensor.com/releases/v496-upgrade)

[^github]: 三方，单一来源：[Bittensor Daily 2026-11-25](http://1t1b.ai/2026-11-25)，社群消息整理。
