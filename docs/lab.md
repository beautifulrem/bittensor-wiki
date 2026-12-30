---
layout: home
title: 交互试算
description: 十组链上参数试算器：涵盖兑换池滑点、解质押回本池深、减半时间表、子网份额与 Yuma 截断，以及质押过半首轮分红、子热钥借权重、子网月度收支、三明治抢跑与做空利息。
---

<script setup lang="ts">
import LabBench from "./.vitepress/theme/LabBench.vue"
</script>

<LabBench>
<template #heading>

# 交互试算

</template>
<template #pool>

首笔兑换会改变池内两侧储备，紧接其后的同额 40 TAO 买单换出的 alpha 随之递减。推导见 [一次兑换的两种算法](mechanisms/alpha-pool.md#一次兑换的两种算法)。

</template>
<template #exit>

边际现价同为 0.1 TAO 时，池深越浅卖出滑点越大；10.45 枚 alpha 恰好换回 1 TAO 本金对应唯一临界池深。算式见 [回本所需的临界池深推导](start/one-tao.md#回本所需的临界池深推导)。

</template>
<template #issuance>

现行销毁只减少流通量而不扣减总发行计数；旧版回收同时扣减两项计数，每日移除量越高，下次减半推迟越久。详见 [发行与减半](mechanisms/issuance.md)。

</template>
<template #allocation>

未成熟资金占比会按折扣系数压低有效价格；丙的资金完全成熟后不再打折，分到的 TAO 份额随之回升。对照 [资金成熟度对份额的影响](mechanisms/subnet-share.md#资金成熟度对份额的影响)。

</template>
<template #yuma>

验证者丙的质押占比从 49% 升至 50% 与 51% 时，矿工 A 的 0.9 分跨过半数质押线，由截断转为全额保留。算例见 [三验证者单轮截断算例](mechanisms/yuma.md#三验证者单轮截断算例)。

</template>
<template #compare>

质押从 49.9% 跨到 50.1% 的第一轮，Yuma 3 按平滑评分计分红，跳升幅度远大于按列归一的 Yuma 2。推导见 [丙质押升至 50% 当轮的分红核算](mechanisms/yuma-3.md#丙质押升至-50-当轮的分红核算)。

</template>
<template #childkey>

父热钥甲借出 700 权重后，子热钥乙跨过 1,000 权重门槛取得分红资格，甲自身保留权重则退至门槛以下。规则见 [childkey 权重借用与分账](start/roles.md#childkey-权重借用与分账)。

</template>
<template #business>

按默认硬成本与二八分成，第 80 名子网每月约需 7.84 万美元外部客户订单，团队与矿工两侧才同时达到收支平衡。测算见 [最低月订单额推导](analysis/new-subnet-economics.md#反推双方维持运营的最低月订单额)。

</template>
<template #sandwich>

攻击者前置买单推高池内边际价格后，紧随其后的 100 TAO 买单换出的 alpha 减少，差价在攻击者反向平仓时被抽走。算式见 [三明治攻击算例](mechanisms/mev-and-orders.md#三明治攻击算例)。

</template>
<template #short>

开仓卖得 495 TAO 后须另扣七天借贷利息 1.72 TAO，平仓买回支出低于 493.28 TAO 才有净盈利。计息规则见 [七天利息的新旧本金口径差异](mechanisms/lending.md#七天利息的新旧本金口径差异)。

</template>
</LabBench>
