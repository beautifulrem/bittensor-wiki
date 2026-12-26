---
hide:
  - toc
---

<div class="wiki-intro" markdown="1">
<div markdown="1">

v602　/　2026.12.26
{.wiki-version}

# 读懂 Bittensor

矿工提供服务，验证者给出评分。Bittensor 在链上汇总评分，按子网规则分配奖励。

[开始阅读 →](start/overview.md) [参数速查](mechanisms/parameters.md)
{.wiki-actions}

</div>
<figure>
  <div class="wiki-flow">
    <img src="assets/network.webp" width="1983" height="793" alt="矿工在链下交付成果，验证者评测并提交权重，链上结算奖励">
  </div>
  <figcaption><span>矿工交付</span><span>验证者评分</span><span>链上分奖</span></figcaption>
</figure>
</div>

## 阅读路线

<div class="wiki-routes" markdown="1">

- [初识网络](start/roles.md) 了解矿工、验证者和子网主各自做什么。
- [理解机制](start/one-tempo.md) 跟着一个子网，走完从出块到发奖的一轮。
- [研究子网](subnets/overview.md) 对照头部子网的任务、发放份额和市值。

</div>

## 全部目录 {#全部页面}

<div class="wiki-directory" markdown="1">

**入门** [概览](start/overview.md) [角色](start/roles.md) [一个 tempo 里发生了什么](start/one-tempo.md)

**发币** [发行与减半](mechanisms/issuance.md) [alpha 与兑换池](mechanisms/alpha-pool.md) [子网份额](mechanisms/subnet-share.md) [信用流量](mechanisms/credited-flow.md) [子网内部拆分](mechanisms/emission-split.md)

**打分** [Yuma 共识](mechanisms/yuma.md) [Null 共识](mechanisms/null.md) [多机制](mechanisms/multi-mechanism.md) [提交揭示与承诺](mechanisms/commit-reveal.md)

**分代读** [Yuma 1 与早期设计](history/yuma-1.md) [Yuma 2](mechanisms/yuma-2.md) [Yuma 3](mechanisms/yuma-3.md) [Liquid Alpha](mechanisms/liquid-alpha.md) [早期手动提交揭示](history/commit-reveal-early.md)

**资金** [质押与兑换池](mechanisms/staking.md) [MEV 防护与限价单](mechanisms/mev-and-orders.md) [根网与篮子](mechanisms/root.md) [Gamma 服务积分](mechanisms/gamma.md) [做空与借贷](mechanisms/lending.md) [平仓与到期](mechanisms/lending-settlement.md)

**席位与所有权** [子网生命周期](mechanisms/subnet-lifecycle.md) [UID 注册与淘汰](mechanisms/uid-registration.md) [注册押金](mechanisms/collateral.md) [信念锁与易主](mechanisms/conviction.md)

**链** [出块与终局](mechanisms/chain-consensus.md) [治理与升级](mechanisms/governance.md) [钱包、代理与后量子](mechanisms/wallets.md) [EVM](mechanisms/evm.md) [参数速查](mechanisms/parameters.md)

**沿革** [排放规则变迁](history/emission-rules.md) [根网投票时代](history/root-voting.md) [TaoFlow](history/taoflow.md) [烧毁惩罚](history/burn-penalty.md) [其他已退役的规则](history/retired.md) [运行时版本表](history/runtime-releases.md)

**事件** [事件总表](events/index.md) [首次减半](events/2025-12-first-halving.md) [Covenant 退出](events/2026-04-covenant-exit.md) [sudo 密钥移交](events/2026-12-sudo-handover.md)

**分析** [补贴与真实需求](analysis/subsidy-vs-demand.md) [谁控制这条链](analysis/decentralisation.md) [刷排放的手法史](analysis/gaming.md) [验证为什么难](analysis/verification.md) [护城河与退出](analysis/moat-and-exit.md) [新子网的账](analysis/new-subnet-economics.md)

**子网** [头部子网一览](subnets/overview.md) [个案笔记](subnets/cases.md)

**训练案例** [Templar](subnets/templar.md) [Teutonic](subnets/teutonic.md) [Affine](subnets/affine.md)

**教训** [按角色汇总](lessons/index.md)

**参考** [术语表](reference/glossary.md) [用一个区块对账](reference/block-audit.md) [已失效的说法](reference/outdated-claims.md) [官方文档与代码不一致处](reference/docs-vs-code.md) [来源与证据等级](reference/sources.md) [未核实清单](reference/unverified.md) [写作规范](reference/style-guide.md)

</div>

## 按目的找页面

| 想做的事 | 从这里开始 |
|---|---|
| 弄懂 Bittensor 是什么 | [概览](start/overview.md)、[一个 tempo 里发生了什么](start/one-tempo.md) |
| 判断自己适合哪个角色 | [角色](start/roles.md) |
| 查一个参数现在是多少 | [参数速查](mechanisms/parameters.md) |
| 开子网或给子网做设计 | [子网生命周期](mechanisms/subnet-lifecycle.md)、[新子网的账](analysis/new-subnet-economics.md)、[给子网主的教训](lessons/index.md#子网主) |
| 质押 TAO 或 alpha | [质押与兑换池](mechanisms/staking.md)、[根网与篮子](mechanisms/root.md)、[做空与借贷](mechanisms/lending.md) |
| 查一条规则何时改、为什么改 | [排放规则变迁](history/emission-rules.md)、[运行时版本表](history/runtime-releases.md) |
| 了解出过什么事 | [事件总表](events/index.md) |
| 判断这个项目靠不靠谱 | [补贴与真实需求](analysis/subsidy-vs-demand.md)、[谁控制这条链](analysis/decentralisation.md) |

## 怎么读这些页面

> **核对**：v602 源码，主网区块 9,805,628（2026-12-26）

Bittensor 是一条每 12 秒出一个块的区块链，用新发行的代币向链下的 AI 与计算工作付费。工作在一个个**子网**里进行：子网主写规则，矿工交付成果，验证者打分，链按分数发币。截至核对时，主网有 144 个非根子网，上限 160 个，全网每天新增约 3,600 TAO。

2025 年 2 月以后，每个子网有自己的代币 alpha 和一个 TAO/alpha 兑换池，子网能分到多少 TAO 主要取决于它的 alpha 价格。之后经历了[按资金流量分配、重回价格和增加门槛等调整](history/emission-rules.md)。读旧文章前，可以先查 [已失效的说法](reference/outdated-claims.md)。

每页开头有一个状态框，写明规则是否还在用、对照哪个版本核对过。正文里的数字尽量带出处；没有出处或只有单一来源的，会标成“三方”“推断”或“未核实”。2026 年 7 月中旬到 12 月，链平均每周发布两到三个版本，动用资金前请用页面里给出的命令重新读一遍链上数值。
