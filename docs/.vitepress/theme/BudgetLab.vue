<script setup lang="ts">
import { computed, ref } from "vue";
import Blocks from "./Blocks.vue";
import { useSpring } from "./motion";
import { useNarrow } from "./narrow";
import type { Handle, Mark, Solid } from "./solids";

const TAO = 180; // 0.5 TAO × 360 块
const ALPHA = 360; // 1 枚 × 360 块
const subnet = ref(2);
const miner = ref(41);
const moved = ref<"subnet" | "miner">();
const narrow = useNarrow();
const show = (n: number) => n.toFixed(1);

const LONG = 8;
const drawn = useSpring(() => [subnet.value / 100, miner.value / 100], 420);
// 两笔预算各是一条长台，分出去的那份在台上再垒一层
const rows = computed(() => [
  { key: "subnet", z: 1.25, part: drawn.value[0], value: subnet, max: 40, name: "子网分到全网 TAO 的百分之几" },
  { key: "miner", z: -1.25, part: drawn.value[1], value: miner, max: 60, name: "矿工分到 alpha 的百分之几" },
]);
const DEEP = 1.5;
const STEP = 0.62;
const solids = computed((): Solid[] =>
  rows.value.flatMap(({ key, z, part }) => [
    { key: key + "-all", x: 0, z, w: LONG, d: DEEP, h: STEP, tone: 0.5 },
    { key, x: (part - 1) * LONG * 0.5, z, w: Math.max(0.01, part * LONG), d: DEEP - 0.3, h: part && 0.95, y: STEP, blue: 1 },
  ]),
);
const marks = computed((): Mark[] => {
  const [a, b] = rows.value;
  const right = LONG / 2 - (narrow.value ? 1.25 : 1.2);
  const end = (part: number) => (part - 0.5) * LONG;
  return [
    { key: "a", at: [end(a.part) + 0.2, STEP, a.z], text: `${show((TAO * subnet.value) / 100)} TAO`, side: "right" },
    { key: "b", at: [end(b.part) + 0.2, STEP, b.z], text: `${show((ALPHA * miner.value) / 100)} 枚`, side: "right" },
    { key: "c", at: [right, STEP / 2, a.z + DEEP / 2], text: narrow.value ? "180 TAO" : "全网 180 TAO", side: "on" },
    { key: "d", at: [right, STEP / 2, b.z + DEEP / 2], text: narrow.value ? "360 枚 alpha" : "本网 360 枚 alpha", side: "on" },
  ];
});
const handles = computed((): Handle[] =>
  rows.value.map(({ key, z, part, value, max, name }) => ({
    key,
    at: [(part - 0.5) * LONG, STEP + 0.3, z + DEEP / 2 - 0.15],
    along: [LONG / 100, 0, 0],
    value: value.value,
    min: 0,
    max,
    step: 1,
    name,
    text: `${value.value}%`,
  })),
);
function set(key: string, value: number) {
  moved.value = key as "subnet" | "miner";
  (key === "subnet" ? subnet : miner).value = value;
}
</script>

<template>
  <figure class="lab" style="--tall: 350px; --tall-phone: 205px">
    <strong>2% 和 41%，分的是同一笔钱吗？</strong>
    <p class="result">
      子网分到 <b>{{ show((TAO * subnet) / 100) }} TAO</b>，矿工分到 <b>{{ show((ALPHA * miner) / 100) }} 枚 alpha</b>
      <small v-if="moved === 'subnet'">子网份额变了，矿工的 {{ show((ALPHA * miner) / 100) }} 枚没动。TAO 用来配池和买入，不发给矿工。</small>
      <small v-else-if="moved === 'miner'">矿工比例变了，子网的 {{ show((TAO * subnet) / 100) }} TAO 没动。</small>
      <small v-else>两笔预算，两种代币。拖动蓝块的边，看另一条动不动。</small>
    </p>
    <Blocks
      :solids="solids"
      :marks="marks"
      :handles="handles"
      :stage="[LONG, 1.5, 4.1]"
      :yaw="0.32"
      :pitch="0.6"
      :pad="[20, 26, 14]"
      alt="两条长台。前面一条是全网 360 块新发的 180 TAO，后面一条是这个子网铸出的 360 枚 alpha。蓝块是分给子网和矿工的那份。"
      @drag="set"
    />
    <label class="dial">
      <span>子网占全网 TAO</span>
      <input :value="subnet" v-fill type="range" min="0" max="40" @input="set('subnet', +($event.target as HTMLInputElement).value)" />
      <output>{{ subnet }}%</output>
    </label>
    <label class="dial">
      <span>矿工占本网 alpha</span>
      <input :value="miner" v-fill type="range" min="0" max="60" @input="set('miner', +($event.target as HTMLInputElement).value)" />
      <output>{{ miner }}%</output>
    </label>
    <figcaption>都按 360 块合计，每块发 0.5 TAO、铸 1 枚 alpha。两条长台各是一整笔预算，单位不同，长度不能互相比较。</figcaption>
  </figure>
</template>

<style scoped>
/* 印在灰台正面的字不描边 */
.lab :deep(.mark.on) {
  -webkit-text-stroke: 0;
}
</style>
