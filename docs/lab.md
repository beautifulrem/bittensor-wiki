---
layout: home
title: 交互试算
---

<script setup lang="ts">
import YumaComparison from "./.vitepress/theme/YumaComparison.vue"
</script>

# 交互试算

<YumaComparison />

## 自己算一算

| 练习 | 从哪里取输入 | 在哪里核算 |
|---|---|---|
| 同一张票，A 为什么从 34% 变成 23.26% | [三位验证者的票](mechanisms/yuma.md#数字例子) | [早期论文与历史代码](history/yuma-1.md#同一张表里三个-trust-各量什么) |
| 丙的质押升到一半，为什么只分到 16.13% 或 39.76% | [带入历史试算](mechanisms/yuma.md#试算一轮) | [第 2 版逐列算](mechanisms/yuma-2.md#质押移到一半丙这一轮得多少) · [第 3 版逐格算](mechanisms/yuma-3.md#质押移到一半丙这一轮得多少) |
| 同一个子网，为什么矿工新币减半，协议买入却增加 | [两道减半线](mechanisms/issuance.md#两道减半线恰好接近时) | [三代配池规则](mechanisms/alpha-pool.md#三个历史口径) · [区块对账](reference/block-audit.md) |
| 持有 10.45 枚 alpha，退出能否收回 1 TAO | [换一个池深](start/one-tao.md#先预测再把池子缩小) | [反推临界储备](start/one-tao.md#退出至少需要多深的池子) |
| 补贴合计超过成本，为什么还要接订单 | [经营试算](analysis/new-subnet-economics.md#到第-48-名值多少) | [分别求团队和矿工的门槛](analysis/new-subnet-economics.md#反推两边都能维持运营的最低订单额) |

这些题使用各页标明的假设。查真实子网前，先[固定区块和版本](mechanisms/parameters.md#读到不同的数先对齐哪一块)。
