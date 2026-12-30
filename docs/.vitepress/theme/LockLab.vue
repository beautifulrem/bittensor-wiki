<script setup lang="ts">
import { computed, ref, shallowRef } from "vue";
import WalkLab from "./WalkLab.vue";

const MATURE = 311_622 / 7200; // 信念的成熟时间常数，天
const UNLOCK = 934_866 / 7200; // 衰减锁的解锁时间常数
const LAST = 260;
const kinds = [
  { name: "衰减锁", locked: (d: number) => Math.exp(-d / UNLOCK), belief: (d: number) => 1.5 * (Math.exp(-d / UNLOCK) - Math.exp(-d / MATURE)) },
  { name: "永久锁", locked: () => 1, belief: (d: number) => 1 - Math.exp(-d / MATURE) },
];
const kind = shallowRef(kinds[0]);
const day = ref(87);
const show = (share: number) => (share * 100).toFixed(2);

const STEP = 10;
const bars = computed(() =>
  [kind.value.locked, kind.value.belief].flatMap((f, row) =>
    Array.from({ length: LAST / STEP }, (_, i) => {
      const past = i * STEP <= day.value;
      return { from: i * STEP, to: (i + 1) * STEP, row, h: f((i + 0.5) * STEP), blue: past && row === 1, tone: past ? 0 : 0.5 };
    }),
  ),
);
const tags = computed(() => {
  const top = MATURE * 1.5 * Math.log(3); // 衰减锁的信念值在这一天最高
  return kind.value === kinds[0]
    ? [
        { at: 5, h: 0.98, text: "在锁本金" },
        { at: top, h: 0.7, side: "right" as const, text: `信念值第 ${Math.round(top)} 天达峰，${show(kind.value.belief(top))}`, blue: true },
      ]
    : [
        { at: 5, h: 1, text: "在锁本金" },
        { at: 200, h: 0.5, row: 1, side: "on" as const, text: "信念值", pale: day.value >= 220 },
      ];
});
</script>

<template>
  <WalkLab
    v-model="day"
    title="锁仓 100 枚的衰减锁与永久锁信念值"
    alt="前后两排柱子，每根代表十天。后排为仍在锁仓的枚数，前排为累计信念值。"
    :to="LAST"
    :step="1"
    name="锁仓天数"
    :text="`第 ${day} 天，在锁本金 ${show(kind.locked(day))} 枚，信念值 ${show(kind.belief(day))}`"
    :bars="bars"
    :tags="tags"
    :ticks="[[0, '起点'], [90, '90 天'], [180, '180 天'], [260, '260 天']]"
    :rows="2"
    :tall="3.6"
    style="--tall: 300px; --tall-phone: 240px"
  >
    <template #result>
      第 {{ day }} 天，信念值 <b>{{ show(kind.belief(day)) }}</b>
      <small>在锁本金 {{ show(kind.locked(day)) }} 枚。</small>
    </template>
    <template #controls>
      <div class="choices" role="group" aria-label="信念锁类型">
        <button v-for="one in kinds" :key="one.name" type="button" :aria-pressed="kind === one" @click="kind = one">{{ one.name }}</button>
      </div>
    </template>
    设锁给普通 hotkey、初始信念值为 0、中途不追加。每根柱子代表 10 天，灰色表示尚未走到的天数。
  </WalkLab>
</template>
