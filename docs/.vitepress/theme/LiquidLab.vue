<script setup lang="ts">
import { shallowRef } from "vue";
import Plot from "./Plot.vue";
import { useSpring } from "./motion";

// 上下界是原值除以 65,535，斜率是原值除以 100
const setups = [
  { name: "默认", low: 0.7, high: 0.9, k: 10 },
  { name: "SN2", low: 6554 / 65535, high: 65534 / 65535, k: 0.1 },
  { name: "SN15", low: 3277 / 65535, high: 45875 / 65535, k: 10 },
];
const at = shallowRef(setups[0]);
const drawn = useSpring(() => [at.value.low, at.value.high, at.value.k], 380);
const rate = (d: number, low: number, high: number, k: number) => 100 * (low + (high - low) / (1 + Math.exp(-k * (d - 0.5))));
const real = (d: number) => rate(d, at.value.low, at.value.high, at.value.k).toFixed(1) + "%";
const percent = (n: number) => Math.round(n * 100) + "%";
</script>

<template>
  <figure class="lab diagram">
    <strong>Liquid Alpha 共识差值 d 对债券更新率的推升曲线</strong>
    <p class="result">
      {{ at.name }}配置下，更新率区间为 <b>{{ real(0) }}</b> 至 <b>{{ real(1) }}</b>
      <small>上下界参数设为 {{ percent(at.low) }} 与 {{ percent(at.high) }}，斜率 k = {{ at.k }}。</small>
    </p>
    <Plot
      :to="1" :step="0.01" :start="0.5" :top="100"
      :solids="[
        { f: () => drawn[1] * 100, tone: 'rest' },
        { f: (d) => rate(d, drawn[0], drawn[1], drawn[2]), tone: 'paid' },
        { f: () => drawn[0] * 100, tone: 'said' },
      ]"
      :x="[[0, 'd = 0'], [0.5, '0.5'], [1, '1']]"
      :y="[[at.low * 100, percent(at.low)], [at.high * 100, percent(at.high)]]"
      :say="(d) => `d = ${d}，更新率 ${real(d)}`"
    />
    <div class="choices" role="group" aria-label="上下界和斜率">
      <button v-for="setup in setups" :key="setup.name" type="button" :aria-pressed="at === setup" @click="at = setup">{{ setup.name }}</button>
    </div>
    <figcaption>深色底层对应配置下界，浅灰顶边对应配置上界，蓝色曲线为实际生效更新率（关闭动态调速时固定为 10%）；SN2 与 SN15 参数取自主网区块 9,805,628。</figcaption>
  </figure>
</template>
