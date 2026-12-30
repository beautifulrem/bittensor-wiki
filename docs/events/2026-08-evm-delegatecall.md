<script setup lang="ts">
import Facts from "../.vitepress/theme/Facts.vue";
import Sequence from "../.vitepress/theme/Sequence.vue";
</script>

# 2026-08 EVM 委托调用漏洞

> **证据**：官方安全公告 GHSA-388j-gccq-8879，定级为严重  
> **相关**：[EVM](../mechanisms/evm.md)、[治理与升级](../mechanisms/governance.md)

2026 年 8 月 29 日运行时 452 上线前，Subtensor 负责质押、转账与代理授权的 12 个有状态 EVM 预编译合约未拦截 `DELEGATECALL` 与 `CALLCODE` 跨帧调用；其中 `DELEGATECALL` 保留外层发起者身份，EVM 账户一旦与恶意合约交互，就会被冒用名义划转资产或挂载控制代理。

<Facts :of='[["等级", "严重", "2026 年仅此一份"], ["修复", "08-29", "运行时 452"], ["公开", "48 天后", "10-16"], ["实际损失", "没有报告", "旧的恶意代理仍有效"]]' />

<Sequence>

| 日期 | 事件 |
|---|---|
| 2026-08-29 | 修复随运行时 452 上线（PR #3130） |
| 2026-10-16 | 公开安全公告 |

</Sequence>

公告没有报告实际被利用的案例。受影响的是 EVM 账户（经 `blake2_256("evm:" ++ 地址)` 映射的 Substrate 镜像账户）以及持有余额或质押的智能合约。直接用原生 SS58 私钥签名的钱包不受影响，但曾把 EVM 镜像账户设为代理的账户除外；运行时 452 之前被恶意合约写入的代理关系不会因升级自动失效，用户仍须自查清理。

## 触发路径、受影响预编译与修复细节

普通 `CALL` 进入预编译时，`context.caller` 是发起调用的中间合约自身，只能动用该合约名下的资产；而 `DELEGATECALL` 保留外层调用帧的 `context.caller`（`CALLCODE` 虽以中间合约为 `caller`，同样在本地上下文执行预编译），有状态预编译未校验 `code_address == context.address`，直接把外层用户的镜像账户当作已签名的 `Signed` Origin 分发底层交易。

这留出了两条隐蔽攻击路径：一是普通外部账户（EOA）向陌生合约发送任意常规交易（哪怕转账金额为 `0`、未做任何代币授权）；二是持有原生余额或质押的合约触发回调钩子（如 ERC-721 / ERC-1155 / ERC-777 接收回调或退款逻辑），向攻击者合约转发约 6,000 gas 以上的执行预算（`transfer` / `send` 的 2,300 gas 不足以完成调用，且因未重入原业务合约，常规重入锁无法拦截）。恶意合约随即 `delegatecall` 进预编译，即可转走自由 TAO、移动或解除质押，甚至调用 `0x80b` 代理预编译为自己挂载持久化控制代理。

公告列出 `v452` 之前受影响的全部 12 个有状态签名预编译地址：`0x06`（`Dispatch`）、`0x800`（`BalanceTransfer`）、`0x801`（`Staking` V1）、`0x803`（`Subnet`）、`0x804`（`Neuron`）、`0x805`（`Staking` V2）、`0x808`（`Alpha`）、`0x809`（`Crowdloan`）、`0x80a`（`Leasing`）、`0x80b`（`Proxy`）、`0x80d`（`VotingPower`）与 `0x80e`（`Balance`）（`0x814` `Gamma` 在更晚的 `v498` 上线时已纳入同一保护）。PR `#3130` 在 `Precompiles::execute` 中先确认目标属于已注册预编译地址（避免误拦普通代理合约自身的 `DELEGATECALL`），随后拦截所有未列入 `accepts_foreign_frame` 白名单且 `code_address != context.address` 的调用，仅放行无状态密码学预编译与纯只读查询预编译。

<figure class="illustration">
  <strong>普通 CALL 与跨帧 DELEGATECALL 的预编译身份差异</strong>
  <span class="plate"><img src="/images/evm-delegatecall-frames.webp" alt="三行对照：第一行正常 CALL 由中间合约调用预编译，context.caller 为中间合约地址，只能操作合约自身镜像资产；第二行 v452 修复前恶意合约通过 DELEGATECALL 保留外层用户 context.caller，冒用用户镜像划转 TAO、移动质押或写入持久化 Proxy；第三行运行时 v452（PR #3130）在 Precompiles::execute 核验 code_address 与 accepts_foreign_frame 白名单，有状态预编译当场拒绝跨帧调用并回滚。" width="1536" height="864" loading="lazy" decoding="async" /></span>
  <figcaption><code>DELEGATECALL</code> 保留上一层调用帧的发起人地址；<code>v452</code> 在预编译入口拦截 <code>code_address != context.address</code> 的有状态调用，阻断跨帧身份冒用。</figcaption>
</figure>

## 同期的其他公告

2026 年 `RaoFoundation/subtensor` 共公开十份安全公告：

| 披露日期 | 公告编号 | 等级 | 漏洞摘要与修复版本 |
|---|---|---|---|
| 06-17 | `GHSA-m759-m8mv-q3m5` | 高 | 代理黑名单仅拦旧 `swap_coldkey`，漏掉两步式 `announce_coldkey_swap`（v419 修复） |
| 06-17 | `GHSA-qh57-vpv2-3fvp` | 高 | `NonFungible` 代理黑名单仅拦废弃 `swap_hotkey`，漏掉生效的 `swap_hotkey_v2`（v419 修复） |
| 06-17 | `GHSA-xm63-2wwx-pm6w` | 中 | `Owner` 代理排除列表漏掉同义别名调用 `sudo_set_subnet_owner_hotkey`（v419 修复） |
| 06-17 | `GHSA-h98r-p37h-h4mv` | 中 | 免手续费权重交易未在入池阶段校验单神经元限频 `WeightsSetRateLimit`，可用来塞满区块（v419 修复） |
| 06-17 | `GHSA-6c95-q3r3-rgwq` 等 4 份 | 低 ×4 | 换热钥漏检 `RootClaimed`（`6c95`）、全网换热钥绕过单网冷却期（`vpjj`）、根网自动领奖索引只增不减（`rhmm`）、换热钥漏迁 `ChildkeyTake`（`wc2g`）（均在 v419 修复） |
| 10-16 | `GHSA-388j-gccq-8879` | 严重 | 本页所述的有状态预编译接受 `DELEGATECALL` / `CALLCODE`（v452 修复） |
| 11-20 | `GHSA-hrpf-79hq-r2qq` | 中 | 非 Sudo 账户提交 `Operational` 失败调用（含单签多签包装），可拿 `10¹⁰` 顶格入池优先级抢跑排序（v492 / PR #3341 修复） |

6 月的两份高危与一份中危公告源于同一种反模式：权限过滤器采用黑名单（`deny` / `except`），新增换钥入口或保留同义调用别名时漏更黑名单。

## 教训

- 权限过滤器应采用显式白名单（allowlist）机制；基于黑名单（denylist）的排除规则在新增调用入口或保留别名接口时极易漏更。
- 具备资产或状态写权限的预编译合约须校验当前调用帧（拒绝非预期的 `DELEGATECALL` / `CALLCODE`），代理合约开发同样须隔离上下文权限。
- 修复上线至发布安全公告相隔 48 天：静默窗口虽为节点升级留出了缓冲时间，但官方在此期间未通报历史暴露范围，曾交互过陌生合约的用户无法及时自查残余代理授权；因此见到发版日志中含糊的“安全加固”字样时，应即刻升级并复核账户权限。
- 日常交互的 EVM 热账户仅保留当次操作所需余额，避免使用主仓位账户直接调用未经审计的外部合约。

## 来源

- [GHSA-388j-gccq-8879](https://github.com/RaoFoundation/subtensor/security/advisories/GHSA-388j-gccq-8879)
- [全部公告](https://github.com/RaoFoundation/subtensor/security/advisories)
