<script setup lang="ts">
import { computed, onUnmounted, ref } from "vue";
import Blocks from "./Blocks.vue";
import { useSpring } from "./motion";
import type { Handle, Mark, Solid } from "./solids";

const modes = [
  { name: "CALL", says: "合约", told: "预编译看到的调用者是合约，只能动合约自己的钱。" },
  { name: "DELEGATECALL", says: "用户", told: "调用者的名字原样带过去。预编译以为是用户本人下令，钱就被转走。" },
  { name: "452 之后", says: "用户", told: "能代发签名交易的预编译拒绝这类调用，请求停在门外。" },
];
const at = ref(1);
const mode = computed(() => modes[at.value]);
const fixed = computed(() => at.value === 2);
const END = 100;
const way = ref(END); // 这次调用走到哪里：0 在用户，50 在合约，100 在预编译
const stop = computed(() => (fixed.value ? 82 : END));
const here = computed(() => Math.min(way.value, stop.value));
const arrived = computed(() => here.value > 95);
const stolen = computed(() => at.value === 1 && arrived.value);
const caller = computed(() => (here.value < 50 ? "用户" : mode.value.says));
const result = computed(() => {
  if (here.value < 45) return ["用户调用了一份陌生合约", ""];
  if (fixed.value) return ["预编译", "拒绝执行"];
  if (!arrived.value) return ["合约接着调用预编译，带的名字是", caller.value];
  return stolen.value ? ["预编译转走了", "用户的钱"] : ["预编译只能动", "合约的钱"];
});

let timer: ReturnType<typeof setTimeout> | undefined;
function send(i = at.value) {
  at.value = i;
  way.value = 0;
  clearTimeout(timer);
  timer = setTimeout(() => (way.value = END), 420);
}
onUnmounted(() => clearTimeout(timer));
function drag(_: string, value: number) {
  clearTimeout(timer);
  way.value = value;
}

const [USER, CONTRACT, PRECOMPILE] = [-3.2, 0, 3.2];
const road = (n: number) => USER + ((PRECOMPILE - USER) * n) / 100;
const moved = useSpring(() => [here.value, Number(stolen.value), Number(fixed.value), Number(at.value === 0 && arrived.value)], 200);
// 每人两摞钱，每摞三块
const pile = Array.from({ length: 6 }, (_, i) => ({ x: (i % 2) * 0.9 - 0.45, y: Math.floor(i / 2) * 0.46 }));
const solids = computed((): Solid[] => {
  const [step, theft, wall, own] = moved.value;
  const coin = { w: 0.84, d: 1, h: 0.42 };
  return [
    ...[USER, CONTRACT, PRECOMPILE].map((x, i) => ({ key: "base" + i, x, z: 0.95, w: 2.3, d: 1.5, h: 0.5, tone: i === 2 ? 0 : 0.5 })),
    { key: "road", x: 0, z: 0.95, w: PRECOMPILE - USER, d: 0.3, h: 0.3, tone: 0.5 },
    ...pile.map(({ x, y }, i): Solid => {
      const late = Math.min(1, Math.max(0, theft * 1.6 - i * 0.12)); // 从顶上一块接一块搬走
      return { ...coin, key: "u" + i, x: USER + x + (CONTRACT - USER) * late, y: y + 1.38 * late + Math.sin(late * Math.PI) * 0.6, z: -1.1, blue: 1 };
    }),
    ...pile.map(({ x, y }, i): Solid => ({ ...coin, key: "c" + i, x: CONTRACT + x, y, z: -1.1, tone: 0.5 * (1 - own) })),
    { key: "call", x: road(step), z: 0.95, w: 0.8, d: 0.8, y: 0.52, h: 0.8, tone: caller.value === "用户" ? 0 : 0.5 },
    { key: "door", x: road(90), z: 0.95, w: 0.16, d: 1.7, h: 1.9 * Math.max(0, wall) },
  ];
});
const marks = computed((): Mark[] => [
  { key: "user", at: [USER, 0, 1.75], text: "用户", side: "bottom" },
  { key: "contract", at: [CONTRACT, 0, 1.75], text: "陌生合约", side: "bottom" },
  { key: "precompile", at: [PRECOMPILE, 0, 1.75], text: "预编译", note: "能转账、质押", side: "bottom" },
  { key: "name", at: [road(moved.value[0]), 1.4, 0.95], text: `调用者：${caller.value}` },
  { key: "money", at: [USER + (CONTRACT - USER) * moved.value[1], 1.4 * (1 + moved.value[1]), -1.1], text: "用户的钱", blue: true },
]);
const handles = computed((): Handle[] => [
  {
    key: "call",
    at: [road(moved.value[0]), 0.9, 1.4],
    along: [(PRECOMPILE - USER) / 100, 0, 0],
    value: here.value,
    min: 0,
    max: stop.value,
    step: 1,
    name: "拖动这次调用",
    text: `${result.value.join("")}，调用者写着${caller.value}`,
  },
]);
</script>

<template>
  <figure class="lab caller">
    <strong>用户只调用了合约，钱怎么会被转走？</strong>
    <p class="result">
      {{ result[0] }}<b>{{ result[1] }}</b>
      <small>{{ here < 45 ? "这时调用者确实是用户本人。" : mode.told }}</small>
    </p>
    <Blocks
      :solids="solids"
      :marks="marks"
      :handles="handles"
      :stage="[8.8, 2.3, 3.7]"
      :yaw="-0.24"
      :pitch="0.46"
      :pad="[8, 26, 46]"
      alt="用户、陌生合约和预编译依次排开。一块积木代表这次调用，从用户走到预编译。后排两堆积木是用户和合约的钱。"
      @drag="drag"
    />
    <div class="choices" role="group" aria-label="合约用哪种方式调用预编译">
      <button v-for="({ name }, i) in modes" :key="name" type="button" :aria-pressed="at === i" @click="send(i)">{{ name }}</button>
      <button type="button" class="go" @click="send()">重放这次调用</button>
    </div>
    <figcaption>蓝色是用户的钱，灰色是合约的钱，数量为示意。公告没有报告实际被利用的案例。</figcaption>
  </figure>
</template>

<style scoped>
.caller {
  --tall: 340px;
  --tall-phone: 200px;
}
</style>
