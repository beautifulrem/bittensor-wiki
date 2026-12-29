<script setup lang="ts">
import { computed, ref } from "vue";
import Blocks from "./Blocks.vue";
import type { Vector } from "./board";
import { comparisons } from "./comparisons";
import { useSpring } from "./motion";
import { useNarrow } from "./narrow";

// 一个能拖的量，加上几种情形。画什么由 comparisons.ts 决定，这里只管把手、按钮和结果。
const { id } = defineProps<{ id: string }>();
const { ask, cases = [], dial, tell, goal, draw, stage, tall, lines, pitch, caption } = comparisons[id];
const value = ref(dial.start);
const picked = ref(Math.max(0, cases.length - 1));
const told = computed(() => tell(value.value, picked.value));
const words = computed(() => told.value[0].replaceAll(" ", "\u00a0").split("*")); // 只在标点处换行
const read = computed(() => dial.read(value.value));

const narrow = useNarrow();
const now = useSpring(() => goal(value.value, picked.value), 600);
const thin = computed(() => (narrow.value ? 0.68 : 1)); // 手机上左右收窄，积木才够高
const scene = computed(() => {
  const { solids, marks, handle } = draw(now.value, value.value, picked.value, narrow.value);
  const squeeze = ([x, y, z]: Vector): Vector => [x * thin.value, y, z];
  return {
    solids: solids.map((solid) => ({ ...solid, x: solid.x * thin.value, w: solid.w * thin.value })),
    marks: marks.map((mark) => ({ ...mark, at: squeeze(mark.at) })),
    handle: { at: squeeze(handle.at), along: squeeze(handle.along) },
  };
});
const lit = ref<string>();
</script>

<template>
  <figure class="lab cases" :style="{ '--tall': tall[0] + 'px', '--tall-phone': tall[1] + 'px', '--lines': lines }">
    <strong>{{ ask }}</strong>
    <p class="result">
      <template v-for="(word, i) in words" :key="i"><b v-if="i % 2">{{ word }}</b><template v-else>{{ word }}</template></template>
      <small>{{ told[1] }}</small>
    </p>
    <Blocks
      v-model:lit="lit"
      :solids="scene.solids"
      :marks="scene.marks"
      :handles="[{ ...scene.handle, key: 'dial', value, min: dial.min, max: dial.max, step: dial.step, name: dial.name, text: read }]"
      :stage="[stage[0] * thin, stage[1], stage[2]]"
      :yaw="-0.12"
      :pitch="pitch"
      :pad="[narrow ? 8 : 14, 20, 26]"
      :alt="`${ask}${told[0].replaceAll('*', '')}。`"
      @drag="(_, next) => (value = next)"
    />
    <label class="dial">
      <span>{{ dial.name }}</span>
      <input v-model.number="value" v-fill type="range" :min="dial.min" :max="dial.max" :step="dial.step" :aria-valuetext="read" />
      <output>{{ read }}</output>
    </label>
    <div v-if="cases.length" class="choices" role="group" :aria-label="ask">
      <button v-for="(name, i) in cases" :key="name" type="button" :aria-pressed="picked === i" @click="picked = i">{{ name }}</button>
    </div>
    <figcaption v-if="caption">{{ caption }}</figcaption>
  </figure>
</template>

<style scoped>
.cases :deep(.mark) {
  max-width: none;
}
@media (max-width: 720px) {
  /* 按最长的结果加两行说明留高度，切换时按钮不动 */
  .VPDoc .vp-doc .cases .result {
    min-height: calc(var(--lines) * 1.35em + 54px);
  }
  .cases :deep(.mark) {
    font-size: 13px;
  }
}
</style>
