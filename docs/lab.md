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

连续点击两次“执行兑换”，可对比第二笔 40 TAO 因储备偏移少换出的 alpha 数量；公式推导见 [一次兑换的两种算法](mechanisms/alpha-pool.md#一次兑换的两种算法)。

</template>
<template #exit>

调节池内 TAO 储备可定位恰好换回 1 TAO 本金的临界池深；推导过程见 [退出回本所需临界池深](start/one-tao.md#退出至少需要多深的池子)。

</template>
<template #issuance>

切换为“回收（旧规则）”并调高每日移除量，可观察减半触发日期的后移幅度；机制说明见 [发行与减半](mechanisms/issuance.md)。

</template>
<template #allocation>

将子网丙的未成熟资金比例降至 0%，可核验有效价格恢复后的份额增幅；算例对照 [资金成熟度对份额的影响](mechanisms/subnet-share.md#只改丙的资金年龄)。

</template>
<template #yuma>

将验证者丙的质押占比依次设为 49%、50% 与 51%，可对比矿工 A 的 0.9 高分跨过半数中位数线前后的计入值；算例见 [三验证者单轮截断算例](mechanisms/yuma.md#数字例子)。

</template>
<template #compare>

将验证者丙的质押占比从 49.9% 调至 50.1%，可对比 Yuma 2 与 Yuma 3 首轮分红的阶跃差幅；公式对比见 [质押移到一半](mechanisms/yuma-3.md#质押移到一半丙这一轮得多少)。

</template>
<template #childkey>

调节父节点甲借出的投票权重，可核查甲、乙双方与 1,000 权重准入门槛的相对位置及分红抽成；规则见 [父子委托](start/roles.md#父子委托childkey怎样借权重怎样分账)。

</template>
<template #business>

上调外部客户月付款额，可测算第 60 名与第 80 名子网覆盖矿工及团队月度开支所需的订单规模；模型见 [最低订单额](analysis/new-subnet-economics.md#反推两边都能维持运营的最低订单额)。

</template>
<template #sandwich>

对比攻击者抢先投入 200 TAO 与 0 TAO 两种情形，可量化同区块三明治夹击对受害者质押所得 alpha 的滑点损耗比例；推导见 [三明治攻击](mechanisms/mev-and-orders.md#三明治攻击手算例)。

</template>
<template #short>

调节买回 5,000 枚 alpha 所需的 TAO 成本，可定位扣除七天借贷利息后的盈亏平衡点；利息核算方法见 [七天借贷利息算例](mechanisms/lending.md#七天利息为什么差-004-tao)。

</template>
</LabBench>
