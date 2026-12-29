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
    <strong>单子网机制数量与每套机制 UID 席位上限的折算</strong>
    <p class="result">
      {{ tower.n }} 条机制，最多 <b>{{ tower.seats }} 个 UID</b>
      <small>评分表有 {{ tower.n }} 张，每张最多 {{ tower.seats }} 列，{{ tower.n }}&nbsp;×&nbsp;{{ tower.seats }}&nbsp;=&nbsp;256。</small>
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
      alt="四组等面积柱体。机制数从 1 条增至 8 条时，层数从 1 层变为 8 层，单层宽度从 256 个 UID 缩减至 32 个。"
      @drag="(_, value) => (at = value)"
      @pick="pick"
    />
    <figcaption>单层对应一条机制的权重矩阵，层宽对应单机制 UID 上限；蓝色段标出各层共享的 UID 0 至 15（该容量折算约束仅针对 Yuma 子网，不适用于 Null 共识）。</figcaption>
  </figure>
</template>
