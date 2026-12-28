# 钱包、代理与后量子

> **状态**：现行  
> **核对**：v602，主网 9,805,628、测试网 8,743,980（2026-12-26）<br>
> **相关**：[PyPI 盗币](../events/2024-07-pypi-theft.md)、[ORO 失窃](../events/2026-07-oro-theft.md)、[EVM](evm.md)

一个 Bittensor 钱包可以有一个 coldkey 和多个 hotkey。**coldkey** 管资金和所有权，磁盘上加密保存。**hotkey** 管注册后的日常签名，磁盘上是**明文**，私钥和助记词都能被同机程序读到。

| | coldkey | hotkey |
|---|---|---|
| 能做 | 转账、质押、注册、子网所有权 | 提交权重、发布端点、花 Gamma |
| 磁盘保存 | 口令加密 | 明文 |
| 放哪里 | 硬件、离线机、多签 | 挖矿或验证的服务器 |
| 泄露后果 | 全部资产 | 乱交权重、毁掉 UID 的信誉、花掉 Gamma；不能转走 TAO |

链上转账用户无法撤销。管理密钥有改余额的权限。

## 密钥类型

默认 Sr25519，可选 Ed25519、ML-DSA-65、Falcon-512、Falcon-1024。固定密钥和轮换密钥是另一项选择。普通账户用 SS58 地址，轮换账户（`--type hashed`）还有以 `tao_` 开头的收款描述符，两者对应同一个账户。[^types]

轮换账户首次登记时要预留押金。主网和测试网取样时，`HashedAccounts.HashedAccountRegistrationDeposit` 都是 200,000,000 rao，即 0.2 TAO。若由转账方代为登记，这笔钱从转账方永久预留，另计转账金额和交易费。调低参数也不退旧押金。固定密钥的 ML-DSA 和 Falcon 账户无须这项登记。[^deposit]

备份时要把算法和账户类型连同助记词一起记下，缺一项就恢复不出同一个地址。

## 代理

代理让另一把密钥代签指定类型的交易，真正的 coldkey 可以一直离线。

| 类型 | 权限 |
|---|---|
| Any | 全部，等于 coldkey 本身，不要用 |
| NonTransfer | 不能转账、换 coldkey、开借贷仓位、做篮子调仓、花 Gamma、调用 EVM 与合约、众筹、多签包装等；仍能质押和撤出、销毁 alpha、付注册费（含开子网锁定金）、锁仓，资金可能受损；能管理部分代理类型 |
| Staking | 质押、撤出、移动、领取 |
| Owner | 子网主的管理操作 |
| Validate / Weights | 运行验证者；只提交权重 |
| Registration、ChildKeys、RootClaim、Lock | 各管一类 |
| BasketTrading、Lending | 篮子调仓；做空和做多 |
| Transfer | 转 TAO 余额、质押或 Gamma |
| SmallTransfer | 转余额时每笔严格小于 0.5 TAO，转质押时每笔严格小于 0.5 枚 alpha。两种都不含等于，不能转 Gamma。[^small] |

### 同样提到篮子，权限差在哪里

| 要办的事 | 对应权限 | v602 调用 |
|---|---|---|
| 领取分红再存回根网 | RootClaim 或 Staking | `claim_root`、`claim_root_with_hotkey` |
| 用自由 TAO 买个人份额，或将部分 β 赎回自由余额 | Staking | `stake_into_basket`、`redeem_basket` |
| 验证者调整整个篮子的持仓 | BasketTrading | `swap_basket`、`swap_basket_many` |

例如服务只代领分红，RootClaim 已覆盖两种领取。若改授 Staking，就额外允许质押、撤出和处置个人份额。两者都不包含验证者调仓。见[根网与篮子](root.md)。[^scope]

### 公告和执行

可以给代理加公告延迟：交易先公布哈希，过了延迟才能执行，期间本人可以否决。`btcli proxy protect` 把这一套自动配好，默认延迟 36 小时，资金存进没有私钥的纯代理账户。

<figure class="diagram">
  <strong>假设代理在第 500 块公告，延迟 100 块</strong>
  <b>本人</b>
  <div class="slabs">
    <span class="said" style="flex-grow: 1" data-k="1"><i>可以否决</i></span>
    <span class="said" style="flex-grow: 1" data-k="2"><i>仍可否决</i></span>
  </div>
  <b>代理</b>
  <div class="slabs">
    <span class="empty" style="flex-grow: 1" data-k="1"><i>必须等待</i></span>
    <span class="paid" style="flex-grow: 1" data-k="2"><i>可以执行</i></span>
  </div>
  <div class="axis"><span style="--at: 0">第 500 块公告</span><span style="--at: 50">第 600 块起</span></div>
  <figcaption>分界是最早可执行的时刻。右侧两种操作都可提交，谁先移除公告，另一方就不能再用这份公告。右栏没有固定时长。</figcaption>
</figure>

假设第 500 块公告，延迟 100 块，第 600 块才可以提交与公告相符的调用。到期不会自动执行。外层代理调用成功后，还要看 `ProxyExecuted.result`，它记录被代理操作本身是否成功。[^result]

有两笔押金，按 v602 常量计算如下。

| 谁预留 | 按什么计数 | 数量为 2 时 | 只剩 1 时 |
|---|---|---:|---:|
| 授权人 | 代理关系，上限 20 个 | `0.06 + 2 × 0.033 = 0.126` TAO | 0.093 TAO |
| 代理 | 名下待处理公告 | `0.036 + 2 × 0.068 = 0.172` TAO | 0.104 TAO |

两类记录清空后，对应预留额归零。交易费另算，通常由代理支付。以上两笔都和轮换账户登记的永久预留不同。[^reserve]

2026 年 6 月披露的代理权限问题促使开发者改用允许名单。新增功能是否属于某种权限，应按部署版本逐项核对。[^m759]

### 两份公告，为什么只退回 0.068 TAO

假设账户甲授权了乙和丙两名代理。乙为甲登记了两份不同的待执行公告，丙没有公告。三人此外没有其他代理记录。按上表的 v602 参数，逐步核对两边的预留余额。[^reserve]

| 操作完成后 | 甲名下代理关系 | 甲为关系预留 | 乙名下待处理公告 | 乙为公告预留 |
|---|---:|---:|---:|---:|
| 甲完成两项授权 | 2 | 0.126 | 0 | 0 |
| 乙公告第一件事 | 2 | 0.126 | 1 | 0.104 |
| 乙再公告第二件事 | 2 | 0.126 | 2 | 0.172 |
| 第一份被否决并移除 | 2 | 0.126 | 1 | 0.104 |
| 第二份到期但尚未执行 | 2 | 0.126 | 1 | 0.104 |
| 第二份匹配执行，公告移除 | 2 | 0.126 | 0 | 0 |

第一份移除时，乙只少预留 `0.172 − 0.104 = 0.068 TAO`。第二份移除才连基础预留 0.036 一起释放。甲的两项授权始终存在，否决一次操作不会取消这段代理关系。预留释放只改变原账户中可自由使用的部分，不能把两人释放的金额都算成给甲的转账。

核对最后一步需要两份证据。公告是否移除，查乙的待处理列表。操作是否实际生效，查 `ProxyExecuted` 内层结果和对应业务事件。公告先匹配移除，再分派调用，单看列表空了还不能证明操作成功。[^result]

## 换钥匙

| 操作 | 费用 | 限制 |
|---|---|---|
| 换 hotkey，全部子网 | 0.1 TAO | |
| 换 hotkey，单个子网 | 0.001 TAO | 每子网每 7,200 块一次 |
| 换 coldkey | 0.1 TAO | v500 起立即生效，没有等待期 |

v499 允许先公告再换 coldkey，v500 起新申请由原 coldkey 直接发起。旧公告仍可执行、提出异议或清除。换钥匙的公告期与上面的代理延迟分开计算。[^switch]

v602 迁移可转移的 TAO、质押、锁、子网所有权、关联 hotkey 和 Gamma 等。**代理授权及预留的代理押金留在原账户**。目标不能是 hotkey，也不能在来源有锁的子网上已有冲突的锁或锁定模式。[^assets]

## 钓鱼和投毒

- **地址投毒**：攻击者生成首尾字符与常用地址相同的地址，打来一笔小额，等人从历史记录里复制。付款应从地址簿选，首次大额先试一笔小的。
- **私信客服**：要助记词、十六进制种子或让人改 RPC 的都是骗局。
- **伪造会议更新**：ORO 团队成员就是在一次假 Teams 会议里运行了“更新”脚本。
- **供应链**：2024 年 7 月，PyPI 上的 `bittensor` 6.12.2 被植入窃取代码。无人值守的机器要锁定精确版本。

## 后量子

2026 年 12 月 17 日起，出块节点用 ML-DSA-44 签名。用户钱包没有强制迁移，也没有截止日期。

主网和测试网快照的 `PqKeys.EcFrozen` 均为关。治理密钥满足条件后，管理者可以暂时限制传统签名的资金操作。开启时，转账、撤出质押等暂停，账户仍能收款，提交权重和发布服务等操作可继续。单凭一笔交易失败不能判断开关状态。[^brake]

官方的原地迁移方案在紧急开关打开后适用。地址、余额、质押和注册保持原样，签名方式永久改变。原地迁移与上面的换 coldkey 有区别。浏览器插件导出的 JSON 不能替代恢复短语。[^migrate]

硬件钱包和浏览器插件暂时不能为迁移后的账户签名。

## 建议的分层

1. 资金放硬件钱包或多签，助记词离线抄两份，分开存放。
2. 从它授权一个带延迟的 NonTransfer 代理，放在日常电脑上。它不能直接转账，但能销毁、花费和锁住资金。发现陌生公告应尽早否决。延迟结束后，只要公告还在就能否决，但代理也可以执行。[^result]
3. 再由这个代理给具体用途发窄权限代理，例如 Staking 或 Owner。
4. 服务器上只放 hotkey。用允许名单控制能装的依赖。
5. 子网主把所有权放进 2-of-3 多签，用 Owner 代理改参数。

## 来源

- 官方：[Wallets](https://www.bittensor.com/docs/concepts/wallets)，[Proxies](https://www.bittensor.com/docs/guides/proxies)，[Protected accounts](https://www.bittensor.com/docs/guides/protected-accounts)，[Post-quantum security](https://www.bittensor.com/docs/guides/post-quantum)，[V500 发布页](https://www.bittensor.com/releases/v500-upgrade)

[^m759]: 官方：[GHSA-m759-m8mv-q3m5](https://github.com/RaoFoundation/subtensor/security/advisories/GHSA-m759-m8mv-q3m5)。
[^types]: 官方：[v602 钱包角色、类型和密钥保存](https://github.com/RaoFoundation/subtensor/blob/v602/docs/concepts/wallets.mdx#L6-L42)。
[^deposit]: 官方：[登记押金和付款方](https://github.com/RaoFoundation/subtensor/blob/v602/docs/guides/wallet-crypto-types.mdx#L151-L166)。链上：两网同页首快照。
[^small]: 源码：[v602 转账范围](https://github.com/RaoFoundation/subtensor/blob/v602/runtime/src/proxy_filters/mod.rs#L30-L34)、[两类单笔上限](https://github.com/RaoFoundation/subtensor/blob/v602/common/src/lib.rs#L57-L58)、[严格小于](https://github.com/RaoFoundation/subtensor/blob/v602/runtime/src/proxy_filters/call_groups.rs#L987-L997)。
[^scope]: 源码：[v602 权限组合](https://github.com/RaoFoundation/subtensor/blob/v602/runtime/src/proxy_filters/mod.rs#L33-L34)、[质押操作](https://github.com/RaoFoundation/subtensor/blob/v602/runtime/src/proxy_filters/call_groups.rs#L452-L472)、[领取与调仓](https://github.com/RaoFoundation/subtensor/blob/v602/runtime/src/proxy_filters/call_groups.rs#L597-L614)、[按代理类型选择](https://github.com/RaoFoundation/subtensor/blob/v602/runtime/src/proxy_filters/mod.rs#L236-L250)。
[^result]: 源码：[v602 否决公告](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/proxy/src/lib.rs#L575-L587)、[公告检查](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/proxy/src/lib.rs#L619-L644)、[内部执行结果](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/proxy/src/lib.rs#L1428-L1438)。
[^reserve]: 官方：[v602 押金与费用承担者](https://github.com/RaoFoundation/subtensor/blob/v602/docs/guides/proxies.mdx#L538-L547)。源码：[计价单位](https://github.com/RaoFoundation/subtensor/blob/v602/runtime/src/lib.rs#L302-L309)、[两组参数](https://github.com/RaoFoundation/subtensor/blob/v602/runtime/src/lib.rs#L1107-L1115)、[公告预留](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/proxy/src/lib.rs#L489-L522)、[数量变化与退回](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/proxy/src/lib.rs#L1300-L1328)。
[^switch]: 源码：[v499 公告](https://github.com/RaoFoundation/subtensor/blob/v499/pallets/subtensor/src/macros/dispatches.rs#L2447-L2467)、[v500 直接更换](https://github.com/RaoFoundation/subtensor/blob/v500/pallets/subtensor/src/macros/dispatches.rs#L936-L954)、[旧公告过渡](https://github.com/RaoFoundation/subtensor/blob/v500/pallets/subtensor/src/macros/dispatches.rs#L2455-L2494)。
[^assets]: 官方：[v602 转移范围](https://github.com/RaoFoundation/subtensor/blob/v602/docs/tx/swap-coldkey.mdx#L8-L15)、[Gamma 存款限制](https://github.com/RaoFoundation/subtensor/blob/v602/docs/guides/gamma.mdx#L340-L342)。
[^brake]: 官方：[v602 紧急开关](https://github.com/RaoFoundation/subtensor/blob/v602/docs/guides/post-quantum.mdx#L55-L74)。链上：`PqKeys.EcFrozen`。
[^migrate]: 官方：[迁移后保留的记录与设备限制](https://github.com/RaoFoundation/subtensor/blob/v602/docs/guides/post-quantum.mdx#L93-L121)。
