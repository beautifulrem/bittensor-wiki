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
    <strong>差值 d 能把更新率推动多少？</strong>
    <p class="result">
      {{ at.name }}，从 <b>{{ real(0) }}</b> 到 <b>{{ real(1) }}</b>
      <small>设定的上下界是 {{ percent(at.low) }} 和 {{ percent(at.high) }}，斜率 k = {{ at.k }}。</small>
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
    <figcaption>最下一层到下界，灰色到上界，蓝色的顶边是实际更新率。SN2 和 SN15 用主网区块 9,805,628 的设定。不开动态速率时固定为 10%。</figcaption>
  </figure>
</template>
