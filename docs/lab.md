---
layout: home
title: 交互试算
description: 涵盖兑换池滑点、退出回本线、减半周期、子网份额、Yuma 截断与质押过半、父子委托、经营收支、抢跑与做空利息的十组链上参数试算器。
---

<script setup lang="ts">
import LabBench from "./.vitepress/theme/LabBench.vue"
</script>

<LabBench>
<template #heading>

# 交互试算

</template>
<template #pool>

连点两次“执行兑换”，第二笔 40 TAO 换出的 alpha 就会因池内储备变化而减少。推导见 [一次兑换的两种算法](mechanisms/alpha-pool.md#一次兑换的两种算法)。

</template>
<template #exit>

拖动池内 TAO 储备，能找到卖出 10.45 枚 alpha 刚好换回 1 TAO 本金的池深。算式见 [退出至少需要多深的池子](start/one-tao.md#退出至少需要多深的池子)。

</template>
<template #issuance>

切到“回收（旧规则）”并拉高每日移除量，减半日期会随发行计数回退而推迟。详见 [发行与减半](mechanisms/issuance.md)。

</template>
<template #allocation>

把丙的未成熟比例从 50% 拉回 0%，有效价格不再打折，分到的 TAO 份额随之回升。对照 [资金成熟度对份额的影响](mechanisms/subnet-share.md#只改丙的资金年龄)。

</template>
<template #yuma>

把验证者丙的质押依次放到 49%、50% 和 51%，矿工 A 的 0.9 分会在跨过半数线时从截断变为全额保留。算例见 [三验证者单轮截断算例](mechanisms/yuma.md#数字例子)。

</template>
<template #compare>

质押从 49.9% 跨到 50.1% 的第一轮，Yuma 3 分红跳升幅度远大于 Yuma 2。原因见 [质押移到一半](mechanisms/yuma-3.md#质押移到一半丙这一轮得多少)。

</template>
<template #childkey>

父热钥甲借出 700 权重后，子热钥乙刚好跨过 1,000 权重门槛拿到分红，甲自己则退到门槛以下。规则见 [父子委托](start/roles.md#父子委托childkey怎样借权重怎样分账)。

</template>
<template #business>

在默认成本下，把客户月付款拉到 7.8 万美元附近，第 80 名子网的团队和矿工才同时不亏钱。测算见 [最低订单额](analysis/new-subnet-economics.md#反推两边都能维持运营的最低订单额)。

</template>
<template #sandwich>

攻击者抢先买得越多，受害者那 100 TAO 换到的 alpha 越少。手算过程见 [三明治攻击](mechanisms/mev-and-orders.md#三明治攻击手算例)。

</template>
<template #short>

开仓卖得 495 TAO 后，还要扣掉七天借贷利息 1.72 TAO，买回成本低于 493.28 TAO 才算赚钱。利息算法见 [七天利息算例](mechanisms/lending.md#七天利息为什么差-004-tao)。

</template>
</LabBench>
