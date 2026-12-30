# 参议院与早期链上治理

> **状态**：已失效（2023-03 至 2025-11-04，随 `v3.2.10-334` 移除）<br>
> **核对**：`v124`、`v1.2.5`、`v3.2.9-326` 与 `v3.2.10-334` 源码，2026-12-29<br>
> **相关**：[治理与升级](../mechanisms/governance.md)、[根网投票时代](root-voting.md)、[其他已退役的规则](retired.md)

2023 年春至 2025 年 11 月，Finney 主网曾内置双院链上治理模块，由**三人执政团**（Triumvirate）提案、**参议院**（Senate）表决。提案权完全归基金会指定的 3 个账户，至多 12 名头部质押验证者只对已提交的议案投赞成或反对票。由于主网升级和紧急参数修改长期直接走 `sudo` 多签通道，这套模块在后期长期处于闲置状态，于 2025 年 11 月 4 日随 `v3.2.10-334` 移除。[^remove]

| 组件或参数 | 移除前配置（`v3.2.9-326`） | 权限与规则 |
|---|---|---|
| `Triumvirate`（Pallet Index 8） | 定制 `pallet_subtensor_collective` | 存放待决提案与参议员选票，最多同时开放 10 份提案 |
| `TriumvirateMembers`（Pallet Index 9） | `CouncilMaxMembers = 3` | 仅这 3 个账户可发起提案；成员任免仅限 `Root` |
| `SenateMembers`（Pallet Index 10） | `SenateMaxMembers = 12` | 根网质押排名前列的验证者 `hotkey`，拥有表决权 |
| 通过门槛（`EnsureMajoritySenate`） | 严格超过当前席位数的 `1/2` | 12 席满员时需至少 `7` 票赞成，与各参议员质押差距无关 |
| 默认动议窗口（`CouncilMotionDuration`） | 常量 `12 小时`（提案可另传时长） | 达标或到期后通过 `Triumvirate::close` 同块关闭并执行 |

## 两院分工与提案垄断

在移除前的最后一版源码 `v3.2.9-326` 中，这套机制由 `runtime/src/lib.rs` 里的三个模块拼装而成。`TriumvirateMembers` 登记代表基金会的 3 个账户，增删改均绑定 `EnsureRoot`，不随外部质押变动。`CanProposeToTriumvirate` 过滤器只放行这 3 个账户调用 `Triumvirate::propose`；参议员及普通持币人无法在链上自行发起议案。[^pallets]

早期版本（`v123` 至 `v127`）曾短暂保留过独立的 `Senate` 集体模块，在 `v133` 清理后，提案和计票统一收归 `Triumvirate` 实例存储，`SenateMembers` 仅负责维护拥有投票资格的 12 个 `hotkey` 名单。`ProxyType` 枚举在同期也设有 `Triumvirate`、`Senate` 和 `Governance` 三种专用代理权限。

<figure class="illustration">
  <strong>早期双院表决与 sudo 直通通道</strong>
  <span class="plate"><img src="/images/senate-bicameral.webp" alt="上路为 2023 年 3 月至 2025 年 11 月内置的双院治理模块（基金会指定 3 账户的三人执政团垄断提案，根网前 12 席高质押验证者组成的参议院冷钥代签一席一票、满 7 票通过）；下路为基金会 sudo 管理多签以 Root 权限单块直接改写 Subtensor 主网运行时与超参数的通道，双院模块在长期闲置后于 2025 年 11 月随 v3.2.10-334 移除。" width="1536" height="864" loading="lazy" decoding="async" /></span>
  <figcaption>提案发起权限定于 <code>Triumvirate</code> 三个指定账户，且链级升级与高频调参长期直接走 <code>sudo</code> 多签通道，双院模块在闲置后随 <code>v3.2.10-334</code> 移除。</figcaption>
</figure>

## 12 个参议院席位的准入与轮换

Finney 上线初期（`v123`），参议院容量为 10 席，要求验证者占全网总质押超过 `2%`。2023 年 7 月 17 日主网区块 `720,438` 升级至 `v124` 后，席位上限扩至 **12 席**，质押门槛从 `2%` 下调到 `1%`（旧文档站 `docs.bittensor.com/senate` 长期未更新，仍残留“12 席 + 2% 总质押”的过时描述）。[^v124]

2023 年 10 月引入根网（`netuid 0`）后，参议院准入直接绑定根网注册流程。验证者调用 `root_register` 进入根网（默认成为 `18%` 抽成的验证者）或触发 `do_adjust_senate` 时，链执行 `join_senate_if_eligible(hotkey)`：[^join]

1. 检查该 `hotkey` 已注册在根网（`NetUid::ROOT`）。
2. 若当前 `SenateMembers` 不足 12 席，直接调用 `add_member` 补入空位。
3. 若 12 席已满，读取各现任参议员在根网的质押量（`get_stake_for_hotkey_on_subnet(a, NetUid::ROOT)`）并找出最低者 `last`。只要申请者的根网质押**严格大于** `last`，链先调用 `Triumvirate::remove_votes(last)` 清掉被顶替者尚未结案的选票，再通过 `swap_member(last, hotkey)` 完成换席并发出 `SenateAdjusted` 事件。

参议院的 12 席与根网的 64 席因此是包含关系：参议员必定是根网验证者，但排在第 13 至 64 名的根网验证者只有子网排放投票权（2025 年 2 月前），没有参议院议案表决权。

## 冷钱包代签投票与一席一票门槛

为了防止服务器上的 `hotkey` 泄露后被直接拿来投治理票，源码把 `CanVoteToTriumvirate::can_vote` 硬编码为 `false`，封死了直接调用 `pallet_collective::vote` 的入口。参议员表决必须走 `SubtensorModule::vote`（内部执行 `do_vote_root`）：由参议员的 **`coldkey`** 签名交易，链核验 `coldkey_owns_hotkey` 且该 `hotkey` 在 `SenateMembers` 名单内，再把赞成或反对票记在 `hotkey` 名下。同一动议的首次投票免收交易手续费（`Pays::No`）。[^vote]

计票不按质押量加权，而在 12 席内部实行**一席一票**。通过条件 `EnsureProportionMoreThan<..., 1, 2>` 取当前 `SenateMembers::members().len()` 作分母：满员 12 席时，赞成票必须达到 **7 票**（`> 6`）才能执行议案；即便排名前三的参议员合计掌握全网过半质押，只要拿不到另外 4 席赞成，议案也无法走参议院通道过关。

## 长期闲置与模块移除

参议院模块上线期间，`pallet-sudo` 仍原样保留。只要 `sudo` 密钥仍在基金会控制的多签手中，运行时升级和全局参数修改就不必走完两院流程（即 Triumvirate 提案、参议院凑满 7 票并调用 `close` 执行），管理多签可以直接以 `Root` 权限单块生效。

2025 年 2 月 13 日 dTAO（`v2.0.0`）上线后，子网间 TAO 排放权从根网验证者转向兑换池价格；链级升级与频繁的参数调整（如 2025 至 2026 年密集的运行时热修），则全部通过 `sudo` 与部署多签直接执行，`Triumvirate` 提案队列长期闲置。

2025 年 10 月 16 日，仓库合并 [PR #2126](https://github.com/RaoFoundation/subtensor/pull/2126)（*Remove governance deadcode*），改动 39 个文件，删去了整个 `pallets/collective/` 目录及 `Triumvirate`、`TriumvirateMembers`、`SenateMembers` 三个运行时模块。提交说明直接将该模块定性为“已失效的旧治理系统死代码（dead code from legacy and non-working governance system）”。该改动随 `v3.2.10-334`（与 [TaoFlow](taoflow.md) 同版）于 **2025 年 11 月 4 日**上线发布。[^remove] 现行双层多签权限结构见 [治理与升级](../mechanisms/governance.md)。

## 来源

- 源码：[`v3.2.9-326 runtime/src/lib.rs`](https://github.com/RaoFoundation/subtensor/blob/v3.2.9-326/runtime/src/lib.rs)、[`v3.2.9-326 root.rs`](https://github.com/RaoFoundation/subtensor/blob/v3.2.9-326/pallets/subtensor/src/coinbase/root.rs)
- 源码：[PR #2126](https://github.com/RaoFoundation/subtensor/pull/2126)、[`v3.2.10-334` 发布页](https://github.com/RaoFoundation/subtensor/releases/tag/v3.2.10-334)

[^remove]: 源码：[PR #2126（2025-10-16 合入）](https://github.com/RaoFoundation/subtensor/pull/2126)、[`v3.2.10-334`（2025-11-04 发布）](https://github.com/RaoFoundation/subtensor/releases/tag/v3.2.10-334)；Python SDK 残留接口清理记录见 [bittensor issue #3282](https://github.com/RaoFoundation/bittensor/issues/3282)。三方：[Own Your Mind 治理核查](https://ownyourmind.ai/projects/bittensor)。
[^pallets]: 源码：[`v3.2.9-326` 模块挂载与 `CouncilMaxMembers = 3`、`SenateMaxMembers = 12`](https://github.com/RaoFoundation/subtensor/blob/v3.2.9-326/runtime/src/lib.rs#L492-L633)、[Pallet Index 8/9/10](https://github.com/RaoFoundation/subtensor/blob/v3.2.9-326/runtime/src/lib.rs#L1638-L1640)。
[^v124]: 三方：[subtensor.com 版本索引（`v124`，区块 `720,438`，2023-07-17）](https://subtensor.com/reference/versions) 记录参议院席位由 10 扩至 12、准入门槛由 2% 降至 1%。
[^join]: 源码：[`v3.2.9-326` `join_senate_if_eligible` 与顶替清票逻辑](https://github.com/RaoFoundation/subtensor/blob/v3.2.9-326/pallets/subtensor/src/coinbase/root.rs#L124-L215)。
[^vote]: 源码：[`v3.2.9-326` `CanVoteToTriumvirate` 禁用直投与 `EnsureMajoritySenate` 过半门槛](https://github.com/RaoFoundation/subtensor/blob/v3.2.9-326/runtime/src/lib.rs#L510-L565)、[`do_vote_root` 冷钱包验权](https://github.com/RaoFoundation/subtensor/blob/v3.2.9-326/pallets/subtensor/src/coinbase/root.rs#L290-L353)。
