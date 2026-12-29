<script setup lang="ts">
import CallerLab from "../.vitepress/theme/CallerLab.vue";
import Facts from "../.vitepress/theme/Facts.vue";
import Sequence from "../.vitepress/theme/Sequence.vue";
</script>

# 2026-08 EVM 委托调用漏洞

> **证据**：官方安全公告 GHSA-388j-gccq-8879，定级为严重  
> **相关**：[EVM](../mechanisms/evm.md)、[治理与升级](../mechanisms/governance.md)

负责质押、转账、代理等操作的预编译合约接受 `DELEGATECALL` 和 `CALLCODE`。这两种调用保留原调用者身份，恶意合约因此能以用户名义执行链上操作。用户只要从 EVM 账户调用过这种合约，资产就可能被转走。

<Facts :of='[["等级", "严重", "2026 年仅此一份"], ["修复", "08-29", "运行时 452"], ["公开", "48 天后", "10-16"], ["实际损失", "没有报告", "旧的恶意代理仍有效"]]' />

<Sequence>

| 日期 | 事件 |
|---|---|
| 2026-08-29 | 修复随运行时 452 上线（PR #3130） |
| 2026-10-16 | 公开安全公告 |

</Sequence>

公告没有报告实际被利用的案例。受影响的是 EVM 账户（经 `blake2_256("evm:" ++ 地址)` 映射的 Substrate 镜像账户）以及持有余额或质押的智能合约。直接用原生 SS58 私钥签名的钱包不受影响，但曾把 EVM 镜像账户设为代理的账户除外；运行时 452 之前被恶意合约写入的代理关系不会因升级自动失效，用户仍须自查清理。

## 触发机理、受影响预编译与修复细节

普通 `CALL` 进入预编译时，`context.caller` 是发起调用的中间合约自身，只能动用该合约名下的资产；而 `DELEGATECALL` 与 `CALLCODE` 保留了外层调用帧的 `context.caller`，未校验调用帧上下文的有状态预编译会直接把外层用户的镜像账户当作已签名的 `Signed` Origin 分发底层交易。

这带来了两条隐蔽的攻击路径：一是普通外部账户（EOA）向陌生合约发送任意一笔常规交易（哪怕转账金额为 `0`、未做任何代币授权）；二是持有原生余额或质押的合约通过回调钩子（如 ERC-721 / ERC-1155 / ERC-777 接收回调或退款逻辑）向攻击者合约转发约 6,000 gas 以上的执行预算（`transfer` / `send` 的 2,300 gas 不足以完成调用，且由于并未重入原业务合约，常规重入锁无法拦截）。恶意合约随即 `delegatecall` 进预编译，即可转走自由 TAO、移动或解除质押，甚至调用 `0x80b` 代理预编译为自己挂载持久化控制代理。

公告列出 `v452` 之前受影响的全部 12 个有状态签名预编译地址：`0x06`（`Dispatch`）、`0x800`（`BalanceTransfer`）、`0x801`（`Staking` V1）、`0x803`（`Subnet`）、`0x804`（`Neuron`）、`0x805`（`Staking` V2）、`0x808`（`Alpha`）、`0x809`（`Crowdloan`）、`0x80a`（`Leasing`）、`0x80b`（`Proxy`）、`0x80d`（`VotingPower`）与 `0x80e`（`Balance`）（`0x814` `Gamma` 在更晚的 `v498` 上线时已纳入同一保护）。PR `#3130` 在 `Precompiles::execute` 中先确认目标属于已注册预编译地址（避免误拦普通代理合约自身的 `DELEGATECALL`），随后拦截所有未列入 `accepts_foreign_frame` 白名单且 `code_address != context.address` 的调用，仅放行无状态密码学预编译与纯只读查询预编译。

<CallerLab />

## 同期的其他公告

2026 年 `RaoFoundation/subtensor` 共公开十份安全公告：

| 披露日期 | 公告编号 | 等级 | 漏洞摘要与修复版本 |
|---|---|---|---|
| 06-17 | `GHSA-m759-m8mv-q3m5` | 高 | 代理黑名单仅拦旧 `swap_coldkey`，漏掉两步式 `announce_coldkey_swap`（v419 修复） |
| 06-17 | `GHSA-qh57-vpv2-3fvp` | 高 | `NonFungible` 代理黑名单仅拦废弃 `swap_hotkey`，漏掉生效的 `swap_hotkey_v2`（v419 修复） |
| 06-17 | `GHSA-xm63-2wwx-pm6w` | 中 | `Owner` 代理排除列表漏掉同义别名调用 `sudo_set_subnet_owner_hotkey`（v419 修复） |
| 06-17 | `GHSA-h98r-p37h-h4mv` | 中 | 免手续费权重交易未在入池阶段校验单神经元限频 `WeightsSetRateLimit`，可被用于塞满区块（v419 修复） |
| 06-17 | `GHSA-6c95-q3r3-rgwq` 等 4 份 | 低 ×4 | 换热钥漏检 `RootClaimed`（`6c95`）、全网换热钥绕过单网冷却期（`vpjj`）、根网自动领奖索引只增不减（`rhmm`）、换热钥漏迁 `ChildkeyTake`（`wc2g`）（均在 v419 修复） |
| 10-16 | `GHSA-388j-gccq-8879` | 严重 | 本页所述的有状态预编译接受 `DELEGATECALL` / `CALLCODE`（v452 修复） |
| 11-20 | `GHSA-hrpf-79hq-r2qq` | 中 | 非 Sudo 账户提交 `Operational` 失败调用（含单签多签包装）可获 `10¹⁰` 顶格入池优先级用于抢跑排序（v492 / PR #3341 修复） |

6 月的两份高危与一份中危公告源于同一种反模式：权限过滤器采用黑名单（`deny` / `except`），新增换钥入口或保留同义调用别名时漏更黑名单。

## 教训

- 权限控制用允许名单。禁止名单在每次加功能时都要记得更新，迟早会漏。
- 有权限的预编译要检查调用类型，合约开发者写代理合约时也一样。
- 从修复到公开隔了 48 天。节点和用户有时间升级，但期间没有人被告知曾经暴露。看到发布说明里含糊的“加固”字样，应当尽快升级，不要等公告。
- EVM 账户只放要用的钱，不与陌生合约交互。

## 来源

- [GHSA-388j-gccq-8879](https://github.com/RaoFoundation/subtensor/security/advisories/GHSA-388j-gccq-8879)
- [全部公告](https://github.com/RaoFoundation/subtensor/security/advisories)
