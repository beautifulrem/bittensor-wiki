---
layout: home
title: 读懂 Bittensor
---

<script setup lang="ts">
import { computed, ref } from "vue"
import WikiHome from "./.vitepress/theme/WikiHome.vue"
import { sections } from "./.vitepress/sections"

const filter = ref("")
const directory = computed(() => {
  const term = filter.value.trim().toLowerCase()
  return sections.map(({ text, items }) => ({
    text,
    items: items.filter(page => (text + " " + page.text).toLowerCase().includes(term))
  })).filter(group => group.items.length)
})
</script>

<WikiHome />

## 按学习目标选路线

每条路线最后都有一个可以独立回答的问题。初读时先跟着案例算，再回到机制页查依据。

<div class="routes">
<details name="paths" open><summary>零基础</summary>

[概览](start/overview.md) → [角色](start/roles.md) → [一枚 TAO](start/one-tao.md) → [一个 tempo](start/one-tempo.md)

谁在链下测量服务质量，链上怎样分两本账结算奖励？

</details>

<details name="paths"><summary>完整经济系统</summary>

[发行与减半](mechanisms/issuance.md) → [子网份额](mechanisms/subnet-share.md) → [兑换池](mechanisms/alpha-pool.md) → [内部拆分](mechanisms/emission-split.md) → [份额池与退出](mechanisms/staking.md)

为什么账面市值很高或 alpha 数量变多，实际能换回的 TAO 却可能变少？

</details>

<details name="paths"><summary>矿工</summary>

[角色排障](start/roles.md#矿工) → [注册与淘汰](mechanisms/uid-registration.md) → [两场比赛](start/one-tempo.md#矿工甲的两份成绩单) → [押金](mechanisms/collateral.md) → [补贴与需求](analysis/subsidy-vs-demand.md)

评分表里的奖励扣掉押金和滑点后，够不够覆盖当期硬件电费？

</details>

<details name="paths"><summary>验证者</summary>

[评测难点](analysis/verification.md) → [Yuma 试算](mechanisms/yuma.md#试算一轮) → [Yuma 2](mechanisms/yuma-2.md) / [Yuma 3](mechanisms/yuma-3.md) → [提交揭示](mechanisms/commit-reveal.md)

为什么按时测了也可能没计入这一轮，质押迁移后两版分红为何分叉？

</details>

<details name="paths"><summary>子网创建者</summary>

[生命周期](mechanisms/subnet-lifecycle.md) → [信用流量](mechanisms/credited-flow.md) → [预算拆分](mechanisms/emission-split.md) → [经营收支试算](analysis/new-subnet-economics.md) → [护城河](analysis/moat-and-exit.md)

冷启动前几周无排放、跌破第 48 名或减半时，需要准备多少运营资金与外部订单？

</details>

<details name="paths"><summary>协议源码研究</summary>

[证据等级](reference/sources.md) → [参数速查](mechanisms/parameters.md) → [区块对账](reference/block-audit.md) → [文档与源码差异](reference/docs-vs-code.md)

哪些数只是代码默认值，怎样用归档区块独立复算主网实发金额？

</details>

<details name="paths"><summary>历史与事件研究</summary>

[排放沿革](history/emission-rules.md) → [根网投票](history/root-voting.md) / [TaoFlow](history/taoflow.md) → [事件总表](events/index.md) → [版本表](history/runtime-releases.md)

代码标签日、运行时升级块与开关生效块为什么必须分开核查？

</details>


</div>

## 先算一遍，再查答案

| 练习 | 从哪里取输入 | 在哪里核算 |
|---|---|---|
| 同一张票，A 为什么从 34% 变成 23.26% | [三位验证者的票](mechanisms/yuma.md#数字例子) | [早期论文与历史代码](history/yuma-1.md#同一张表里三个-trust-各量什么) |
| 丙的质押升到一半，为什么只分到 16.13% 或 39.76% | [带入历史试算](mechanisms/yuma.md#试算一轮) | [第 2 版逐列算](mechanisms/yuma-2.md#质押移到一半丙这一轮得多少) · [第 3 版逐格算](mechanisms/yuma-3.md#质押移到一半丙这一轮得多少) |
| 同一个子网，为什么矿工新币减半，协议买入却增加 | [两道减半线](mechanisms/issuance.md#两道减半线恰好接近时) | [三代配池规则](mechanisms/alpha-pool.md#三个历史口径) · [区块对账](reference/block-audit.md) |
| 持有 10.45 枚 alpha，退出能否收回 1 TAO | [换一个池深](start/one-tao.md#先预测再把池子缩小) | [反推临界储备](start/one-tao.md#退出至少需要多深的池子) |
| 补贴合计超过成本，为什么还要接订单 | [经营试算](analysis/new-subnet-economics.md#到第-48-名值多少) | [分别求团队和矿工的门槛](analysis/new-subnet-economics.md#反推两边都能维持运营的最低订单额) |

这些题使用各页标明的假设。查真实子网前，先[固定区块和版本](mechanisms/parameters.md#读到不同的数先对齐哪一块)。

## 全部目录 {#全部页面}

<div class="directory-search">
  <input v-model="filter" type="search" aria-label="筛选目录" placeholder="按章节或标题筛选" />
  <span role="status">{{ directory.reduce((n, group) => n + group.items.length, 0) }} 篇</span>
</div>
<nav class="wiki-directory" aria-label="全部目录">
  <section v-for="group in directory" :key="group.text">
    <h3>{{ group.text }} <small>{{ group.items.length }}</small></h3>
    <div>
      <a v-for="page in group.items" :key="page.link" :href="page.link">{{ page.text }}</a>
    </div>
  </section>
  <p v-if="!directory.length">没有匹配的标题，请换个关键词或使用顶部的全文搜索。</p>
</nav>

## 按目的找页面

| 想做的事 | 从这里开始 |
|---|---|
| 弄懂 Bittensor 是什么 | [概览](start/overview.md)、[一个 tempo 里发生了什么](start/one-tempo.md) |
| 理解评分和分红 | [Yuma 1](history/yuma-1.md)、[Yuma 2](mechanisms/yuma-2.md)、[Yuma 3](mechanisms/yuma-3.md)、[试算一轮](mechanisms/yuma.md#试算一轮) |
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

每页开头有一个状态框，写明规则是否还在用、对照哪个版本核对过。全站按用途分成四类文档，阅读时各取所需：

| 文档类型 | 所在栏目 | 适合怎么用 |
|---|---|---|
| 循序教程 | 入门（`start/`） | 跟着同一个虚构 GPU 子网与小林的 1 TAO，拿纸笔或交互框从头算完一轮 |
| 机制与沿革解释 | 机制（`mechanisms/`）、沿革（`history/`） | 查每代规则为什么诞生、公式怎么推导、源码与单元测试锁死了哪些边界 |
| 分析与实证案例 | 分析（`analysis/`）、子网（`subnets/`）、事件（`events/`）、教训（`lessons/`） | 把规则放回真实主网数据、历史事故与商业成本账本里检验局限 |
| 核查与参考资料 | 参数速查、参考（`reference/`） | 查标准术语、跑公开节点复算脚本、对照官方文档与部署源码的不一致处 |

正文里的数字尽量带出处；没有出处或只有单一来源的，会标成“三方”“推断”或“未核实”。2026 年 7 月中旬到 12 月，链平均每周发布两到三个版本，动用资金前请用页面里给出的命令重新读一遍链上数值。
