<script setup lang="ts">
import { computed, ref } from "vue";
import Blocks from "./Blocks.vue";
import { comparisons } from "./comparisons";
import { useSpring } from "./motion";
import { useNarrow } from "./narrow";
import type { Mark, Solid } from "./solids";

// 一排柱子，按钮切换情形，柱子从旧高度走到新高度。
const { id } = defineProps<{ id: string }>();
const { ask, bars, cases, caption, start = cases.length - 1 } = comparisons[id];
const picked = ref(start);
const now = computed(() => cases[picked.value]);
const words = computed(() => now.value.result.split("*"));
const drawn = useSpring(() => now.value.bars.map((bar) => bar.height), 380);
const lit = ref<string>();

const narrow = useNarrow();
const TALL = 2.4;
const pitch = computed(() => (narrow.value ? 5.4 : 8.4) / bars.length);
const X = (i: number) => (i - (bars.length - 1) / 2) * pitch.value;
const thick = computed(() => Math.min(1.7, pitch.value - 0.16));
const solids = computed((): Solid[] =>
  now.value.bars.flatMap(({ look, text }, i) => [
    { key: "base" + i, x: X(i), z: 0, w: pitch.value - 0.06, d: 1.6, h: 0.08, tone: 0.5 },
    {
      key: "bar" + i,
      x: X(i),
      z: 0,
      w: thick.value,
      d: 1.25,
      h: text ? Math.max(0, drawn.value[i]) * TALL : 0,
      y: 0.08,
      tone: look === "lost" ? 1 : look === "same" ? 0.5 : 0,
      blue: Number(look === "result"),
    },
  ]),
);
const marks = computed((): Mark[] =>
  bars.flatMap(([name, note], i): Mark[] => {
    const { text, look } = now.value.bars[i];
    return [
      { key: "name" + i, at: [X(i), 0, 0.85], text: name, note, side: "bottom" },
      { key: "value" + i, at: [X(i), 0.08 + Math.max(0, drawn.value[i]) * TALL, 0], text, blue: look === "result" },
    ];
  }),
);
</script>

<template>
  <figure class="lab cases">
    <strong>{{ ask }}</strong>
    <p class="result" aria-live="polite">
      <template v-for="(word, i) in words" :key="i"><b v-if="i % 2">{{ word }}</b><template v-else>{{ word }}</template></template>
      <small>{{ now.note }}</small>
    </p>
    <Blocks
      v-model:lit="lit"
      :solids="solids"
      :marks="marks"
      :stage="[pitch * bars.length, TALL, 1.6]"
      :yaw="-0.22"
      :pitch="0.32"
      :pad="[14, 34, 52]"
      :alt="`${ask}${now.name}：${bars.map(([name, note = ''], i) => `${name}${note} ${now.bars[i].text}`).join('，')}。`"
    />
    <div class="choices" role="group" :aria-label="ask">
      <button v-for="({ name }, i) in cases" :key="name" type="button" :aria-pressed="picked === i" @click="picked = i">{{ name }}</button>
    </div>
    <figcaption v-if="caption">{{ caption }}</figcaption>
  </figure>
</template>

<style scoped>
figure.cases {
  --tall: 330px;
  --tall-phone: 270px;
}
@media (max-width: 720px) {
  /* 按两行结果加两行说明留高度，切换时按钮不动 */
  .VPDoc .vp-doc .cases .result {
    min-height: calc(2.7em + 54px);
  }
  .cases :deep(.mark) {
    max-width: 5em;
    font-size: 13px;
  }
}
</style>
