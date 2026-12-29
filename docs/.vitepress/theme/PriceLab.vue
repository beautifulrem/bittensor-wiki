<script setup lang="ts">
import { computed, ref } from "vue";
import WalkLab from "./WalkLab.vue";

const PAID = 100;
const WAIT = 1.5; // 10,800 块以内不能再注册
const BACK = 2; // 14,400 块回到上次的价格
const LAST = 4;
const price = (day: number) => Math.max(1, 2 * PAID - (PAID / BACK) * day);
const day = ref(2);
const closed = computed(() => day.value < WAIT);

const STEP = 0.125;
const bars = computed(() =>
  Array.from({ length: LAST / STEP }, (_, i) => {
    const from = i * STEP;
    const past = from <= day.value;
    return { from, to: from + STEP, h: price(from + STEP / 2) / (2 * PAID), blue: past && from >= WAIT, tone: from < WAIT ? 1 : past ? 0 : 0.5 };
  }),
);
</script>

<template>
  <WalkLab
    v-model="day"
    title="上次有人付了 100 TAO，现在注册要付多少？"
    alt="一排柱子，每根是三小时，高低是报价。前一天半是斜线，不能注册。"
    :to="LAST"
    :step="0.1"
    name="上次注册后过了多少天"
    :text="`第 ${day} 天，报价 ${Math.round(price(day))} TAO${closed ? '，还不能注册' : ''}`"
    :bars="bars"
    :tags="[
      { at: 0.8, h: price(0.4) / 200, text: '间隔未到，不能注册' },
      { at: BACK, h: price(BACK) / 200, text: '回到 100 TAO', note: '14,400 块', blue: true },
    ]"
    :ticks="[[0, '上次注册'], [1, '1 天'], [2, '2 天'], [3, '3 天'], [4, '4 天']]"
    style="--tall: 240px; --tall-phone: 210px"
  >
    <template #result>
      第 {{ day }} 天，报价 <b>{{ Math.round(price(day)) }} TAO</b>
      <small>{{
        closed ? `还差 ${(WAIT - day).toFixed(1)} 天才能注册。` : price(day) > 1 ? "现在注册就付这个价，报价随后翻倍。" : "到了最低价，不再往下走。"
      }}</small>
    </template>
    假设这段时间无人注册，按连续值估算。
  </WalkLab>
</template>
