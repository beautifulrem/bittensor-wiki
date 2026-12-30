<script setup lang="ts">
import UpgradeLab from "../.vitepress/theme/UpgradeLab.vue"
</script>

# 治理与升级

> **状态**：现行  
> **核对**：v602 官方发布流程与主网升级事件，2026-12-26
> **相关**：[链级权限与质押集中度](../analysis/decentralisation.md)、[sudo 密钥移交](../events/2026-12-sudo-handover.md)、[运行时版本表](../history/runtime-releases.md)

subtensor 的链级参数调整与常规运行时升级不设持币者链上公投：最高管理账户（`sudo`）掌握余额改写、全网超参数与授权出块名单权限，2026 年 12 月移交后由一组抗量子 2-of-3 多签控制；常规运行时升级须由外层 2-of-2 部署多签共同签署（由持续集成密钥 CI 与 `sudo` 多签组成）。早期内置的 [Senate 与 Triumvirate 双院投票模块](../history/senate.md) 已于 2025 年 11 月从运行时源码中移除。

## 权限划分

| 事项 | 决定者 |
|---|---|
| 运行时代码 | 部署多签（CI 密钥加管理密钥，2-of-2） |
| 全网参数：名额、免疫期、门槛名次、根权重、池税 | 管理密钥直接调用 |
| 子网参数 | 子网主；一部分只有管理密钥能改 |
| 出块节点名单与安全模式 | 管理密钥 |
| 关闭某个子网的 TAO 发放 | 管理密钥 |
| 子网评分规则 | 子网主和验证者的链下代码 |

`AdminUtils` 中的同一项子网参数往往区分两种权限入口：子网主调用（`ensure_subnet_owner`）须遵守调参冷却期 `OwnerHyperparamRateLimit`（主网默认约两轮 tempo），且在轮次末尾的 `AdminFreezeWindow`（10 个区块）冻结窗内禁止写入；管理密钥以根权限调用（`ensure_root`）则不受这两项速率与窗口约束。

### 部署与管理的两层多签

常规运行时部署多签由持续集成系统（CI）占第一席、链级管理账户 `Sudo.Key` 占第二席，要两席同时签署才能提交升级；而在 2026 年 12 月移交后的嵌套结构中，`Sudo.Key` 自身又需三把成员密钥中的至少两把共同批准。[^release]

| 已获签署方 | 是否满足管理多签阈值 | 是否满足部署多签阈值 |
|---|---|---|
| 只有 CI | 否 | 否 |
| 两名管理签名人 | 能 | 否，缺 CI |
| CI 和一名管理签名人 | 否 | 否，缺管理方授权 |
| CI 和两名管理签名人 | 能 | 满足签名门槛，待内层调用执行成功 |

GitHub 工作流环境中的人工审批仅控制发布流水线是否继续推进，不计入上述两层链上多签。部署多签挂接的受限代理也只获准发起运行时代码升级调用，无法借该代理直接修改子网名额等业务参数，但内层 `Sudo.Key` 本身仍保有完整根权限。[^proxy]

<figure class="illustration">
  <strong>两层多签与运行时升级流水线</strong>
  <span class="plate"><img src="/images/governance-multisig.webp" alt="上路为内层 2-of-3 抗量子多签控制的 Sudo.Key 直接管理全网超参数、出块白名单与安全模式；下路为 GitHub CI 经 srtool 编译 WASM、自动部署开发网与测试网人工审批后，会同 Sudo.Key 组成外层 2-of-2 部署多签向主网写入运行时代码。" width="1536" height="864" loading="lazy" decoding="async" /></span>
  <figcaption>全网参数与安全开关由内层 2-of-3 管理多签直接调用；常规运行时代码升级则须经开发网、测试网推进后由 CI 密钥与 <code>Sudo.Key</code> 共同完成外层 2-of-2 签署。</figcaption>
</figure>

## 运行时升级流程

1. 代码合入 `main`，CI 用 srtool 构建一次运行时，产物可复现。
2. 自动部署到开发网。
3. 一次人工批准后部署到测试网。
4. 再一次人工批准后，CI 在主网提交升级提案。
5. 管理签名人在 GitHub 之外批准。链上执行写入代码后，再检查后续区块采用的运行时版本。

同一份可复现构建的 wasm 产物从开发网一直用到主网（体积受单块写入上限约束，例如 `v603` 专门合入 PR #3574 裁剪运行时体积），外部节点均可在本地用 `srtool` 重建并比对哈希。常规升级要求 `spec_version` 严格递增且无自动回滚机制，即便回退旧逻辑也须递交更高版本号的修复包；按官方文档说明，流水线对“重要测试通过”与“独立重建哈希一致”两项只作告警，不硬性阻断发布。[^version]

代码合并至主网激活的周期无固定公示等待期，例如 2026 年 12 月 9 日至 22 日的两周内仓库共打出 11 个版本标签。

### 运行时切换的三项核对信号

以 `v602` 为例，发布流水线先固定 GitHub 标签再发起主网多签提案，因此仅凭仓库打标不能推定主网已切换；核查链上区块时，除确认外层多签交易成功外，还须核对 `Sudo.Sudid` 的内层执行结果与下一区块的 `LastRuntimeUpgrade`：[^events]

| 主网区块 | 链上记录 | 可确认状态 |
|---|---|---|
| 9,781,144，交易索引 25 | 两条 `MultisigExecuted`，`Sudo.Sudid` 内层结果为 Ok，`System.CodeUpdated` | 多签执行，内层调用成功并写入代码 |
| 同一块 | `System.LastRuntimeUpgrade` 仍为 601 | 用这个字段查切换块本身会读到旧版本 |
| 9,781,145 | `System.LastRuntimeUpgrade` 为 602 | 下一块已记录新的运行时版本 |

<UpgradeLab />

发布程序还会核对终局区块的实际代码与该标签的构建产物。同一天里，“代码已写入”和“新版本已执行”可以对应两个相邻的块。

## 管理密钥

长期以来 `sudo` 是一个 2-of-3 多签。2026 年 12 月 21 日 21:02 UTC（区块 9,773,541）移交给一组新的抗量子 2-of-3 多签：三位签署人的公钥写入官方仓库（[PR #3537](https://github.com/RaoFoundation/subtensor/pull/3537)），签署人真实身份未对外公开，详见 [2026-12 sudo 密钥移交](../events/2026-12-sudo-handover.md)。

官方发布流程文档所载的 2-of-3 多签批准结构与链上现状一致。

## 参数改动的公开程度

代码改动有 GitHub PR 和发布页。直接用管理密钥改参数则常常没有事先说明：

- 2026-10-13，子网免疫期由 120 天改为 60 天；
- 2026-11-23，名额改为 160、门槛名次改为 48，团队在社群争议后表示正把 sudo 参数修改迁往 GitHub 配置流程。[^github]

v496 开始把主网根参数写进仓库的 [`sudo/mainnet.toml`](https://github.com/RaoFoundation/subtensor/blob/v602/sudo/mainnet.toml)，改动可以在 PR 里看到。

以一项支持通过配置文件提议的参数为例：若文件基线为 128、新提交改为 160 且链上仍为 128，工具即生成变更提案（链上已为 160 时自动跳过）；反之若文件前后均为 128 而链上实为 160，工具仅报告差异而不会自动将链上值改回 128，且主网工作流本身不代签也不广播交易。[^params]

### 组合参数的整组校验

`v602` 主网治理配置共记录 51 项参数：46 项可独立生成单参数提案，4 项归属篮子粉尘清理（`basket_claim_dust`）组合调用，另 1 项仅作只读报告。`basket_claim_dust` 将单行上限、行比例、切片阈值与放弃上限打包在同一笔链上调用内，修改其中任一字段均会将同组其余三项一并覆写。[^group]

假设提交要把 `row_bps` 从 10 调到 12，文件里的 `slice_rao` 保持 100,000，其余两项与链上一致。取链上 `row_bps = 12` 与 `slice_rao = 120,000` 三组实态作对照：

| 链上行比例 | 链上切片阈值 | 解释 |
|---:|---:|---|
| 10 | 100,000 | 整组旧值一致，可生成包含四个参数的提案 |
| 12 | 100,000 | 整组已达到目标，无须再写 |
| 10 | 120,000 | 未修改的同组参数已发生变化，工具拒绝把它顺带改回 100,000 |

核查治理变更时除比对参数写入值外，还须留意存储清理副作用：修改排放门槛会同步清空已缓存的[价格门槛](subnet-share.md#价格门槛的-360-块缓存周期)，更换汇率预言机则会清空已缓存的 [TAO 美元均价](gamma.md#两道价格限制)，仅比对静态配置文件会遗漏待下一周期重算的缓存状态。

`nomination_minimum_factor` 虽有配置读数，提案生成工具则会跳过它。按子网编号设置的参数也不属于这张全网表；文件中没有变化，不能推出所有子网的参数都没变。

[^group]: 官方：[v602 变更工具的整组校验、范围和副作用](https://github.com/RaoFoundation/subtensor/blob/v602/sudo/README.md#L23-L41)、[主网配置中的四个字段](https://github.com/RaoFoundation/subtensor/blob/v602/sudo/mainnet.toml#L249-L258)。

## 安全模式与紧急开关

运行时集成了 `pallet-safe-mode` 与 `pallet-tx-pause` 两道紧急限制机制。安全模式由根权限触发或延长（存储项 `SafeMode.EnteredUntil` 记录到期区块，主网常态为 `None`），激活期间链暂停普通用户的转账、质押、MEV Shield 密文提交及非必要调用，仅放行时间戳、Drand 脉冲、出块共识与治理恢复等基础白名单调用。`pallet-tx-pause` 则支持按 `(PalletName, CallName)` 精确暂停单个风险外生调用而无需冻结整条链。另有一项针对量子威胁的账户级开关 `PqKeys.EcFrozen`（常态为 `false`），开启后统一冻结传统椭圆曲线密钥签名，仅保留哈希保护账户与后量子密钥通行。

## 安全披露

漏洞通过 GitHub 安全公告披露。2026 年公开了十份（2026-06-17 八份覆盖 v419 代理与换钥修复，2026-10-16 `GHSA-388j-gccq-8879` 覆盖 [EVM 委托调用漏洞](../events/2026-08-evm-delegatecall.md)，2026-11-20 `GHSA-hrpf-79hq-r2qq` 覆盖 v492 特权失败交易优先级通道）。2026-06-17 的 [v419 发布说明](https://github.com/RaoFoundation/subtensor/releases/tag/v3.4.5-419)称修复了近期安全审计发现的代理权限、hotkey 更换和质押问题，未列出审计机构名称。截至 2026-12-26，未查到能确认外部机构全面审计过核心协议的公开报告。

## 升级与参数跟踪渠道

跟踪协议变更可交叉核对四处记录：[GitHub Releases](https://github.com/RaoFoundation/subtensor/releases)（正式标签通常在主网升级执行后发布）、官方[发布页](https://www.bittensor.com/releases)（大版本机制说明）、仓库 `sudo/mainnet.toml` 提交历史（根参数基线），以及链上 `System.LastRuntimeUpgrade`、`Sudo` 事件和 `SafeMode` 存储项。当前管理公钥、最新升级版本、安全模式与代理列表可通过 Python SDK 直接读取（历史 `Sudo` 事件需按目标区块单独查询）：

```python
import bittensor as bt

sub = bt.Subtensor(network="finney")
sudo_key = sub.substrate.query("Sudo", "Key").value
upgrade = sub.substrate.query("System", "LastRuntimeUpgrade").value
safe_until = sub.substrate.query("SafeMode", "EnteredUntil").value
proxies = sub.substrate.query("Proxy", "Proxies", [sudo_key]).value
print("Sudo.Key:", sudo_key, "LastRuntimeUpgrade:", upgrade, "SafeMode:", safe_until, "Proxies:", proxies)
```

## 来源

- 官方：[Release process](https://www.bittensor.com/docs/internals/release-process)，[V496 发布页](https://www.bittensor.com/releases/v496-upgrade)

[^github]: 三方，单一来源：[Bittensor Daily 2026-11-25](http://1t1b.ai/2026-11-25)，社群消息整理。
[^release]: 官方：[v602 审批与主网流程](https://github.com/RaoFoundation/subtensor/blob/v602/docs/internals/release-process.mdx#L105-L133)。源码：[部署多签如何组成](https://github.com/RaoFoundation/subtensor/blob/v602/.github/scripts/deploy/propose-upgrade-multisig.py#L118-L140)。
[^proxy]: 源码：[v602 部署调用](https://github.com/RaoFoundation/subtensor/blob/v602/.github/scripts/deploy/propose-upgrade-multisig.py#L162-L186)、[代理分派](https://github.com/RaoFoundation/subtensor/blob/v602/runtime/src/proxy_filters/mod.rs#L248-L254)、[允许的内层调用](https://github.com/RaoFoundation/subtensor/blob/v602/runtime/src/proxy_filters/call_groups.rs#L999-L1004)、[根权限来源](https://github.com/RaoFoundation/subtensor/blob/v602/vendor/polkadot-sdk/substrate/frame/sudo/src/lib.rs#L237-L249)。
[^version]: 源码：[v602 先固定标签](https://github.com/RaoFoundation/subtensor/blob/v602/.github/workflows/release-train.yml#L979-L1030)。官方：[版本比较](https://github.com/RaoFoundation/subtensor/blob/v602/docs/internals/release-process.mdx#L93-L103)。源码：[链上检查](https://github.com/RaoFoundation/subtensor/blob/v602/vendor/polkadot-sdk/substrate/frame/system/src/lib.rs#L737-L742)、[版本条件](https://github.com/RaoFoundation/subtensor/blob/v602/vendor/polkadot-sdk/substrate/frame/system/src/lib.rs#L2337-L2345)。
[^events]: 链上：2026-12-22，`System.Events` 和 `System.LastRuntimeUpgrade`，区块 9,781,144 至 9,781,145。源码：[v602 `Sudid`](https://github.com/RaoFoundation/subtensor/blob/v602/vendor/polkadot-sdk/substrate/frame/sudo/src/lib.rs#L242-L249)、[`CodeUpdated`](https://github.com/RaoFoundation/subtensor/blob/v602/vendor/polkadot-sdk/substrate/frame/system/src/lib.rs#L1585-L1589)、[核对产物](https://github.com/RaoFoundation/subtensor/blob/v602/.github/workflows/watch-mainnet-release.yml#L219-L227)。
[^params]: 官方：[v496 的配置说明](https://github.com/RaoFoundation/subtensor/blob/v496/sudo/README.md#L1-L11)、[v602 基线比较与批量调用](https://github.com/RaoFoundation/subtensor/blob/v602/sudo/README.md#L69-L79)。源码：[主网提案限制](https://github.com/RaoFoundation/subtensor/blob/v602/.github/workflows/sudo-params.yml#L122-L125)。
