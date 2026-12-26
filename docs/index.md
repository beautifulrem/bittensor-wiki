---
layout: home
title: 读懂 Bittensor
---

<script setup lang="ts">
import WikiHome from "./.vitepress/theme/WikiHome.vue"
import { sections } from "./.vitepress/sections"
</script>

<WikiHome />

## 全部目录 {#全部页面}

<nav class="wiki-directory" aria-label="全部目录">
  <section v-for="group in sections" :key="group.text">
    <h3>{{ group.text }}</h3>
    <div>
      <a v-for="page in group.items" :key="page.link" :href="page.link">{{ page.text }}</a>
    </div>
  </section>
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

每页开头有一个状态框，写明规则是否还在用、对照哪个版本核对过。正文里的数字尽量带出处；没有出处或只有单一来源的，会标成“三方”“推断”或“未核实”。2026 年 7 月中旬到 12 月，链平均每周发布两到三个版本，动用资金前请用页面里给出的命令重新读一遍链上数值。
