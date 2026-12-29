---
layout: home
title: 交互试算
description: 八个可以改数的计算器：兑换池、退出、减半、份额、Yuma、质押过半、委托和经营。
---

<script setup lang="ts">
import LabBench from "./.vitepress/theme/LabBench.vue"
</script>

<LabBench>
<template #heading>

# 交互试算

</template>
<template #pool>

按两次“成交，再来一笔”，比较第二笔 40 TAO 少换多少 alpha。算法见 [一次兑换的两种算法](mechanisms/alpha-pool.md#一次兑换的两种算法)。

</template>
<template #exit>

拖动池里的 TAO，找到刚好换回 1 TAO 的深度。推导见 [退出至少需要多深的池子](start/one-tao.md#退出至少需要多深的池子)。

</template>
<template #issuance>

改成“回收（旧规则）”，再加大每天移除，看减半推迟多久。见 [发行与减半](mechanisms/issuance.md)。

</template>
<template #allocation>

把丙的未成熟比例拖到 0%，看份额变成几倍。对照 [只改丙的资金年龄](mechanisms/subnet-share.md#只改丙的资金年龄)。

</template>
<template #yuma>

把丙的质押改成 49%、50%、51%，看 A 的高票何时算数。见 [数字例子](mechanisms/yuma.md#数字例子)。

</template>
<template #compare>

把丙的质押从 49.9% 移到 50.1%，比较两版的分红各多出多少。算法见 [质押移到一半](mechanisms/yuma-3.md#质押移到一半丙这一轮得多少)。

</template>
<template #childkey>

拖动老陈借出的权重，看两人能不能同时过 1,000 的门槛。规则见 [父子委托](start/roles.md#父子委托childkey怎样借权重怎样分账)。

</template>
<template #business>

把客户付款从 0 往上拖，看第 60 名和第 80 名各要付到多少才够开支。算法见 [最低订单额](analysis/new-subnet-economics.md#反推两边都能维持运营的最低订单额)。

</template>
</LabBench>
