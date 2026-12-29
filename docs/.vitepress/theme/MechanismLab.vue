<script setup lang="ts">
import { computed, ref } from "vue";
import Blocks from "./Blocks.vue";
import { useSpring } from "./motion";
import { useNarrow } from "./narrow";
import type { Handle, Mark, Solid } from "./solids";

// 正面的面积都是 256：宽是 UID 上限，一层是一条机制。
const ALL = 256;
const counts = [1, 2, 4, 8];
const LAYER = 0.32;
const GAP = 0.45;
const DEEP = 1.7;
const SAME = 16; // 点亮的那几个 UID
const narrow = useNarrow();
const wide = computed(() => (narrow.value ? 2.4 : 4)); // 256 个有多宽
const long = computed(() => (wide.value * 15) / 8 + GAP * 3);
const towers = computed(() =>
  counts.map((n, i) => {
    const before = counts.slice(0, i).reduce((sum, m) => sum + wide.value / m + GAP, 0);
    return { n, seats: ALL / n, w: wide.value / n, h: n * LAYER, left: before - long.value / 2 };
  }),
);
const at = ref(2);
const tower = computed(() => towers.value[at.value]);
const on = useSpring(() => counts.map((_, i) => Number(i === at.value)), 420);
const spot = useSpring(() => [tower.value.left + tower.value.w / 2, tower.value.h], 420);
const top = (i: number): [number, number, number] => [towers.value[i].left + towers.value[i].w / 2, towers.value[i].h, DEEP / 2];

const solids = computed((): Solid[] =>
  towers.value.flatMap(({ n, w, left }, i) =>
    Array.from({ length: n }, (_, layer): Solid[] => {
      const same = (wide.value * SAME) / ALL;
      const look = { z: 0, d: DEEP, h: LAYER - 0.045, y: layer * LAYER };
      return [
        { ...look, key: `${i}a${layer}`, x: left + same / 2, w: same, tone: 0.5 * (1 - on.value[i]), blue: on.value[i] },
        { ...look, key: `${i}b${layer}`, x: left + (same + w) / 2, w: w - same, tone: 0.5 * (1 - on.value[i]) },
      ];
    }).flat(),
  ),
);
const marks = computed(() =>
  towers.value.map(({ n, seats }, i): Mark => ({ key: "t" + n, at: [top(i)[0], 0, DEEP / 2], text: `${n} 条`, note: `${seats} 个`, side: "bottom" })),
);
const handles = computed((): Handle[] => [
  {
    key: "count",
    at: [spot.value[0], spot.value[1] + 0.05, DEEP / 2],
    along: [1, 0, 0],
    stops: towers.value.map((_, i) => top(i)),
    value: at.value,
    min: 0,
    max: 3,
    step: 1,
    name: "拖动选择机制数",
    text: `${tower.value.n} 条机制，最多 ${tower.value.seats} 个 UID`,
  },
]);
const lit = ref<string>();
const pick = (key?: string) => key && (at.value = +key[0]);
</script>

<template>
  <figure class="lab" style="--tall: 330px; --tall-phone: 250px">
    <strong>多开几条机制，还剩多少席位？</strong>
    <p class="result">
      {{ tower.n }} 条机制，最多 <b>{{ tower.seats }} 个 UID</b>
      <small>评分表有 {{ tower.n }} 张，每张最多 {{ tower.seats }} 列，<span>{{ tower.n }} × {{ tower.seats }} = 256。</span></small>
    </p>
    <Blocks
      v-model:lit="lit"
      :solids="solids"
      :marks="marks"
      :handles="handles"
      :stage="[long, 8 * LAYER, DEEP]"
      :yaw="-0.3"
      :pitch="0.4"
      :pad="[10, 22, 50]"
      alt="四座积木，正面面积相同。机制从 1 条加到 8 条，积木从 1 层变成 8 层，宽度从 256 个 UID 缩到 32 个。"
      @drag="(_, value) => (at = value)"
      @pick="pick"
    />
    <figcaption>一层是一条机制的评分表，宽度是 UID 上限。蓝色是 UID 0 到 15，每一层都是这 16 个。不适用于 Null。</figcaption>
  </figure>
</template>

<style scoped>
.result span {
  white-space: nowrap;
}
</style>
