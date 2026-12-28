---
layout: home
title: 交互试算
---

<script setup lang="ts">
import LabBench from "./.vitepress/theme/LabBench.vue"
</script>

<LabBench>
<template #heading>

# 交互试算

</template>
<template #pool>

等权池的储备是 100 TAO 和 1,000 alpha。先猜连着两笔 40 TAO 各能换到多少 alpha，再按两次“成交，再来一笔”。算法见 [一次兑换的两种算法](mechanisms/alpha-pool.md#一次兑换的两种算法)。

</template>
<template #exit>

持有 10.45 枚 alpha，退出能否收回 1 TAO？[先预测，再把池子缩小](start/one-tao.md#先预测再把池子缩小)，然后 [反推临界储备](start/one-tao.md#退出至少需要多深的池子)。

</template>
<template #issuance>

同一个子网，为什么矿工新币减半，协议买入却增加？输入取自 [两道减半线](mechanisms/issuance.md#两道减半线恰好接近时)，用 [三代配池规则](mechanisms/alpha-pool.md#三个历史口径) 和 [区块对账](reference/block-audit.md) 核算。

</template>
<template #allocation>

丙的未成熟比例从 50% 降到 0%，折扣后的价格翻倍，预算也恰好翻倍吗？先看 [三张报价](mechanisms/subnet-share.md#从三张报价算到-05-tao)，再核对 [只改资金年龄的结果](mechanisms/subnet-share.md#只改丙的资金年龄)。

</template>
<template #yuma>

同一张票，A 为什么从 34% 变成 23.26%？输入是 [三位验证者的票](mechanisms/yuma.md#数字例子)，对照 [早期论文与历史代码](history/yuma-1.md#同一张表里三个-trust-各量什么)。

</template>
<template #compare>

丙的质押升到一半，为什么只分到 16.13% 或 39.76%？逐格的算法在 [第 2 版](mechanisms/yuma-2.md#质押移到一半丙这一轮得多少) 和 [第 3 版](mechanisms/yuma-3.md#质押移到一半丙这一轮得多少)。

</template>
<template #childkey>

老陈有 1,600 枚，小周有 300 枚，门槛是 1,000。有没有一个委托比例，能让两个人都够到门槛？规则见 [父子委托](start/roles.md#父子委托childkey怎样借权重怎样分账)。

</template>
<template #business>

补贴合计超过成本，为什么还要接订单？假设见 [经营试算](analysis/new-subnet-economics.md#到第-48-名值多少)，再 [分别求团队和矿工的门槛](analysis/new-subnet-economics.md#反推两边都能维持运营的最低订单额)。

</template>
</LabBench>
