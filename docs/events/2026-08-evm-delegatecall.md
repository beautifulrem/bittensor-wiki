# 2026-08 EVM 委托调用漏洞

> **证据**：官方安全公告 GHSA-388j-gccq-8879，定级为严重  
> **相关**：[EVM](../mechanisms/evm.md)、[治理与升级](../mechanisms/governance.md)

负责质押、转账、代理等操作的预编译合约接受 `DELEGATECALL` 和 `CALLCODE`。这两种调用保留原调用者身份，恶意合约因此能以用户名义执行链上操作。用户只要从 EVM 账户调用过这种合约，资产就可能被转走。

| 日期 | 事件 |
|---|---|
| 2026-08-29 | 修复随运行时 452 上线（PR #3130） |
| 2026-10-16 | 公开安全公告 |

公告没有报告实际被利用的案例。受影响的是 EVM 账户和持有余额或质押的合约。用 ss58 钱包直接操作的人不受直接影响，但把 EVM 派生账户设成代理的除外；452 之前被恶意添加的代理关系至今有效，应当自查。

## 原理

普通 `CALL` 里，预编译看到的调用者是合约本身，只能动合约的钱。`DELEGATECALL` 里，调用者仍是当前这一层的上级调用者，预编译误以为对方亲自下令。修复方式是让能代发签名交易的预编译拒绝这两类调用，只读和以太坊标准预编译照旧。

## 同期的其他公告

2026 年共公开十份。

| 日期 | 等级 | 内容 |
|---|---|---|
| 06-17 | 高 | 受限代理可公告换 coldkey，进而接管整个账户 |
| 06-17 | 高 | NonFungible 代理的禁止名单漏掉新的换 hotkey 调用 |
| 06-17 | 中 | 提交权重类交易免费，可被用来塞满区块 |
| 06-17 | 中 | Owner 代理的限制可用同义调用绕过 |
| 06-17 | 低 ×4 | 记账和冷却时间的小缺陷 |
| 10-16 | 严重 | 本页所述 |
| 11-20 | 中 | 特定类别交易无论谁签名都排在最前 |

其中两份是同一种错误：新增了调用，忘了更新禁止名单。另一份是例外清单漏掉了一个同义调用。

<figure class="diagram">
  <strong>2026 年公开的十份安全公告</strong>
  <div class="slabs">
    <span class="said" style="flex-grow: 1; --n: 1"><i v-for="n in 1"></i>严重</span>
    <span class="mid" style="flex-grow: 2; --n: 2"><i v-for="n in 2"></i>高</span>
    <span class="rest" style="flex-grow: 3; --n: 3"><i v-for="n in 3"></i>中</span>
    <span class="empty" style="flex-grow: 4; --n: 4"><i v-for="n in 4"></i>低</span>
  </div>
  <figcaption>一格一份公告，按本页的等级统计，严重 1 份，高 2 份，中 3 份，低 4 份。无法据此推算实际受损人数。</figcaption>
</figure>

## 教训

- 权限控制用允许名单。禁止名单在每次加功能时都要记得更新，迟早会漏。
- 有权限的预编译要检查调用类型，合约开发者写代理合约时也一样。
- 从修复到公开隔了 48 天。节点和用户有时间升级，但期间没有人被告知曾经暴露。看到发布说明里含糊的“加固”字样，应当尽快升级，不要等公告。
- EVM 账户只放要用的钱，不与陌生合约交互。

## 来源

- [GHSA-388j-gccq-8879](https://github.com/RaoFoundation/subtensor/security/advisories/GHSA-388j-gccq-8879)
- [全部公告](https://github.com/RaoFoundation/subtensor/security/advisories)
