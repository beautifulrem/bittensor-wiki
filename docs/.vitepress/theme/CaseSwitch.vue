<script setup lang="ts">
import { computed, ref } from "vue";
import Blocks from "./Blocks.vue";
import { comparisons } from "./comparisons";
import { useSpring } from "./motion";
import { useNarrow } from "./narrow";
import type { Handle, Mark, Solid } from "./solids";

// 一排柱子，按钮切换情形，柱子从旧高度走到新高度。要数个数的地方画成一格一格的积木。
const { id } = defineProps<{ id: string }>();
const { ask, bars, cases, caption, dial } = comparisons[id];
const value = ref(dial?.start ?? 0);
const all = computed(() => (typeof cases === "function" ? cases(value.value) : cases));
const picked = ref(all.value.length - 1);
const now = computed(() => all.value[picked.value]);
const words = computed(() => now.value.result.split("*"));
const drawn = useSpring(() => now.value.bars.map(({ height, count = [0, 0] }) => [height, ...count]).flat(), dial ? 800 : 380);
const lit = ref<string>();

const narrow = useNarrow();
const TALL = dial ? 1.8 : 2.4;
const cells = bars.map((_, i) => Math.max(...all.value.map((one) => one.bars[i].count?.[0] ?? 0)));
const field = cells.some(Boolean);
const DEEP = field ? 3.4 : 1.6;
const pitch = computed(() => (narrow.value ? 5.4 : 8.4) / bars.length);
const X = (i: number) => (i - (bars.length - 1) / 2) * pitch.value;
const thick = computed(() => Math.min(1.7, pitch.value - 0.16));
const part = (n: number) => Math.min(1, Math.max(0, n));
const tall = (i: number) => part(drawn.value[i * 3]) * TALL;
// 从左后角一格一格数过来，先是立起来的，再是平的
function grid(i: number): Solid[] {
  const [open, raised] = drawn.value.slice(i * 3 + 1);
  const wide = pitch.value - 0.16;
  const across = Math.round(Math.sqrt((cells[i] * wide) / DEEP));
  const [w, d] = [wide / across, (DEEP - 0.1) / Math.ceil(cells[i] / across)];
  return Array.from({ length: cells[i] }, (_, n) => ({
    key: `cell${i}-${n}`,
    x: X(i) - wide / 2 + ((n % across) + 0.5) * w,
    z: 0.05 - DEEP / 2 + (Math.floor(n / across) + 0.5) * d,
    w: w * 0.84,
    d: d * 0.84,
    h: 0.07 * part(open - n) + 0.45 * part(raised - n),
    y: 0.08,
    tone: raised > n ? 0 : 0.5,
  }));
}
const solids = computed((): Solid[] =>
  now.value.bars.flatMap(({ look, text }, i) => [
    { key: "base" + i, x: X(i), z: 0, w: pitch.value - 0.06, d: DEEP, h: 0.08, tone: 0.5 },
    ...(cells[i]
      ? grid(i)
      : [
          {
            key: "bar" + i,
            x: X(i),
            z: 0,
            w: thick.value,
            d: DEEP * 0.78,
            h: text ? tall(i) : 0,
            y: 0.08,
            tone: look === "lost" ? 1 : look === "same" ? 0.5 : 0,
            blue: Number(look === "result"),
          },
        ]),
  ]),
);
const marks = computed((): Mark[] =>
  bars.flatMap(([name, note], i): Mark[] => {
    const { text, look } = now.value.bars[i];
    const label: Mark = { key: "name" + i, at: [X(i), 0, DEEP / 2 + 0.05], text: name, note, side: "bottom" };
    const at: Mark["at"] = cells[i] ? [X(i), 0.5, -DEEP / 2] : [X(i), 0.08 + tall(i), -DEEP * 0.39];
    return text ? [label, { key: "value" + i, at, text, blue: look === "result" }] : [label];
  }),
);
const handles = computed((): Handle[] => {
  if (!dial) return [];
  const { bar, max, min, step, name, unit } = dial;
  const at: Handle["at"] = [X(bar), 0.08 + tall(bar), DEEP * 0.39];
  return [{ key: "own", at, along: [0, TALL / max, 0], value: value.value, min, max, step, name, text: value.value + unit }];
});
</script>

<template>
  <figure class="lab cases" :class="{ field }">
    <strong>{{ ask }}</strong>
    <p class="result" :aria-live="dial ? undefined : 'polite'">
      <template v-for="(word, i) in words" :key="i"><b v-if="i % 2">{{ word }}</b><template v-else>{{ word }}</template></template>
      <small>{{ now.note }}</small>
    </p>
    <Blocks
      v-model:lit="lit"
      :solids="solids"
      :marks="marks"
      :handles="handles"
      :stage="[pitch * bars.length, TALL, DEEP]"
      :yaw="-0.22"
      :pitch="field ? 0.5 : 0.32"
      :pad="[14, 34, 52]"
      :alt="`${ask}${now.name}：${bars.map(([name, note = ''], i) => `${name}${note} ${now.bars[i].text}`).join('，')}。`"
      @drag="(_, next) => (value = next)"
    />
    <label v-if="dial" class="dial">
      <span>{{ dial.name }}</span>
      <input v-model.number="value" v-fill type="range" :min="dial.min" :max="dial.max" :step="dial.step" :aria-valuetext="value + dial.unit" />
      <output>{{ value }}{{ dial.unit }}</output>
    </label>
    <div class="choices" role="group" :aria-label="ask">
      <button v-for="({ name }, i) in all" :key="name" type="button" :aria-pressed="picked === i" @click="picked = i">{{ name }}</button>
    </div>
    <figcaption v-if="caption">{{ caption }}</figcaption>
  </figure>
</template>

<style scoped>
figure.cases {
  --tall: 330px;
  --tall-phone: 270px;
}
figure.field {
  --tall: 370px;
  --tall-phone: 280px;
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
