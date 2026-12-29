<script setup lang="ts">
import { computed, ref } from "vue";
import WalkLab from "./WalkLab.vue";

const FULL = 10; // 十亿个 EVM 最小单位凑成 1 rao，这里以亿计
const ways = ["一笔转", "拆成两笔"];
const way = ref(ways[0]);
const total = ref(12);
// 两格各装 1 rao。一笔转时先装满左格，拆开时两笔各装一格。
const filled = computed(() =>
  way.value === ways[0] ? [Math.min(FULL, total.value), Math.max(0, total.value - FULL)] : [total.value / 2, total.value / 2],
);
const rao = computed(() => filled.value.filter((n) => n === FULL).length);
const lost = computed(() => total.value - rao.value * FULL);

const bars = computed(() =>
  filled.value.flatMap((amount, tray) => [
    { from: tray * FULL + 0.1, to: (tray + 1) * FULL - 0.1, h: 0.06, tone: 0.5 },
    ...Array.from({ length: FULL }, (_, i) => {
      const from = tray * FULL + i;
      const part = Math.min(1, Math.max(0, amount - i));
      return { from, to: from + (part || 1), y: 0.06, h: part ? 0.94 : 0, tone: 1, blue: amount === FULL };
    }),
  ]),
);
const tags = computed(() =>
  filled.value.map((amount, tray) => {
    const at = (tray + 0.5) * FULL;
    if (amount === FULL) return { at, h: 1, text: "1 rao", blue: true };
    return amount ? { at: tray * FULL + amount / 2, h: 1, text: `${amount} 亿${amount < 2 ? "" : "，凑不满"}` } : { at, h: 0.06, text: "空" };
  }),
);
</script>

<template>
  <WalkLab
    v-model="total"
    title="EVM 侧转这么多，原生侧记几个 rao？"
    alt="两个格子，各要十块积木才装满，每块是一亿个 EVM 最小单位。装满的一格是蓝色，记 1 rao。装不满的是斜线，换算时丢掉。"
    :to="2 * FULL"
    :step="1"
    name="总共转多少亿个 EVM 最小单位"
    :text="`${total} 亿个最小单位，记 ${rao} rao，丢掉 ${lost} 亿`"
    :bars="bars"
    :tags="tags"
    :ticks="[[0, '0'], [10, '10 亿'], [20, '20 亿']]"
    :tall="1.7"
    style="--tall: 185px; --tall-phone: 170px"
  >
    <template #result>
      {{ total }} 亿个最小单位，记 <b>{{ rao }} rao</b>
      <small>{{
        !lost ? "没有余数。" : way === ways[0] ? `${lost} 亿凑不满 1 rao，丢掉以后换不回来。` : `两笔各 ${lost / 2} 亿，都凑不满 1 rao，全部丢掉。`
      }}</small>
    </template>
    <template #controls>
      <div class="choices" role="group" aria-label="怎么转">
        <button v-for="one in ways" :key="one" type="button" :aria-pressed="way === one" @click="way = one">{{ one }}</button>
      </div>
    </template>
    一块积木是 1 亿个最小单位，十块凑成 1 rao。每一笔单独换算。
  </WalkLab>
</template>
