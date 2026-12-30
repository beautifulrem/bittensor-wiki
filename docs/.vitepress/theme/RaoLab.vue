<script setup lang="ts">
import { computed, ref } from "vue";
import WalkLab from "./WalkLab.vue";

const FULL = 10; // 十亿个 EVM 最小单位凑成 1 rao，这里以亿计
const ways = ["单笔转出", "拆为两笔"];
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
    return amount ? { at: tray * FULL + amount / 2, h: 1, text: `${amount} 亿${amount < 2 ? "" : "，未满 1 rao"}` } : { at, h: 0.06, text: "空" };
  }),
);
</script>

<template>
  <WalkLab
    v-model="total"
    title="EVM 18 位精度转回 9 位 rao 的尾数舍弃"
    alt="两格容器各需十小格装满，每小格代表 1 亿个 EVM 最小单位。凑满十小格标蓝并记入 1 rao，不满十小格的斜纹尾数在换算时舍掉。"
    :to="2 * FULL"
    :step="1"
    name="转账总额（亿个 EVM 最小单位）"
    :text="`${total} 亿个最小单位，入账 ${rao} rao，舍弃 ${lost} 亿`"
    :bars="bars"
    :tags="tags"
    :ticks="[[0, '0'], [10, '10 亿'], [20, '20 亿']]"
    :tall="1.7"
    style="--tall: 185px; --tall-phone: 170px"
  >
    <template #result>
      {{ total }} 亿个最小单位，入账 <b>{{ rao }} rao</b>
      <small>{{
        !lost ? "正好凑成整 rao，没有舍掉的尾数。" : way === ways[0] ? `零头 ${lost} 亿个最小单位不满 1 rao，换算时直接舍掉。` : `拆成两笔后每笔各有 ${lost / 2} 亿尾数，都不满 1 rao，一共舍掉 ${lost} 亿。`
      }}</small>
    </template>
    <template #controls>
      <div class="choices" role="group" aria-label="转账拆分方式">
        <button v-for="one in ways" :key="one" type="button" :aria-pressed="way === one" @click="way = one">{{ one }}</button>
      </div>
    </template>
    每小格为 1 亿个 EVM 最小单位，满 10 小格为 1 rao；每笔转账单独向下取整。
  </WalkLab>
</template>
