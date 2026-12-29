<script setup lang="ts">
import { computed, ref } from "vue";
import Blocks from "./Blocks.vue";
import { useSpring } from "./motion";
import type { Handle, Mark, Solid } from "./solids";

const SOLD = 495; // 开仓时卖出 5,000 枚得到的 TAO
const COUNT = 5000;
const INTEREST = (500 * 0.18 * 7) / 365;
const [LEAST, MOST] = [300, 700];
const cases = [
  { name: "跌价后", cost: 395.58 },
  { name: "涨价后", cost: 644.41 },
];
const cost = ref(cases[0].cost); // 买回要花的 TAO
const net = computed(() => SOLD - cost.value - INTEREST);

const LONG = 7.6;
const X = (tao: number) => (tao / MOST - 0.5) * LONG;
const HIGH = 1.25;
const DEEP = 1.4;
const [BACK, FRONT] = [-0.9, 0.9];
const drawn = useSpring(() => [cost.value], 800);
const solids = computed((): Solid[] => {
  const row = (key: string, z: number, from: number, to: number, look: Partial<Solid> = {}): Solid => ({
    key, x: X((from + to) / 2), z, w: Math.max(0.01, X(to) - X(from) - 0.03), d: DEEP, h: to - from > 1 ? HIGH : 0, ...look,
  });
  const [spent] = drawn.value;
  return [
    row("sold", BACK, 0, SOLD, { tone: 0.5 }),
    row("cost", FRONT, 0, Math.min(SOLD, spent)),
    row("won", FRONT, spent, SOLD, { blue: 1 }),
    row("lost", FRONT, SOLD, spent, { tone: 1 }),
  ];
});
const lit = ref<string>();
const marks = computed((): Mark[] => {
  const [spent] = drawn.value;
  const front = FRONT + DEEP / 2;
  return [
    { key: "sold", at: [X(SOLD / 2), HIGH, BACK], text: `卖出得 ${SOLD}`, side: "on" },
    { key: "cost", at: [X(Math.min(SOLD, spent) / 2), HIGH / 2, front], text: `买回花 ${cost.value}`, side: "on", pale: true },
    {
      key: "net",
      at: [X((SOLD + spent) / 2), 0, front],
      text: `${net.value < 0 ? "亏" : "赚"} ${Math.abs(net.value).toFixed(2)}`,
      side: "bottom",
      blue: net.value >= 0,
    },
  ];
});
const handles = computed((): Handle[] => [
  {
    key: "cost",
    at: [X(drawn.value[0]), HIGH, FRONT + DEEP / 2],
    along: [LONG / MOST, 0, 0],
    value: cost.value,
    min: LEAST,
    max: MOST,
    step: 1,
    name: "买回 5,000 枚要花的 TAO",
    text: `${cost.value} TAO`,
  },
]);
</script>

<template>
  <figure class="lab" style="--tall: 310px; --tall-phone: 175px">
    <strong>做空 5,000 枚，七天后买回来，是赚是亏？</strong>
    <p class="result">
      买回花 {{ cost }} TAO，<template v-if="net >= 0">赚 <b>{{ net.toFixed(2) }}</b></template><template v-else>亏 <b>{{ (-net).toFixed(2) }}</b></template>
      <small>
        {{ SOLD }} − {{ cost }} − 利息 {{ INTEREST.toFixed(2) }} = {{ net < 0 ? "−" : "" }}{{ Math.abs(net).toFixed(2) }}。每枚平均卖
        {{ (SOLD / COUNT).toFixed(4) }}，买回 {{ (cost / COUNT).toFixed(4) }}。
      </small>
    </p>
    <Blocks
      v-model:lit="lit"
      :solids="solids"
      :marks="marks"
      :handles="handles"
      :stage="[LONG, HIGH, 3.2]"
      :yaw="-0.24"
      :pitch="0.5"
      :pad="[18, 10, 34]"
      alt="后排灰条是卖出 5,000 枚得到的 495 TAO，前排黑条是买回同样数量花掉的 TAO。黑条没到头，余下的蓝色是赚的。黑条超出，斜线是亏的。"
      @drag="(_, value) => (cost = value)"
    />
    <label class="dial">
      <span>买回要花</span>
      <input :value="cost" v-fill type="range" :min="LEAST" :max="MOST" :aria-valuetext="`${cost} TAO`" @input="cost = +($event.target as HTMLInputElement).value" />
      <output>{{ cost }} TAO</output>
    </label>
    <div class="choices">
      <button v-for="item in cases" :key="item.name" type="button" :aria-pressed="cost === item.cost" @click="cost = item.cost">
        {{ item.name }} {{ item.cost }}
      </button>
    </div>
    <figcaption>卖出所得、计息本金和两个按钮的数字取自上面的旧例。利息按 18% 计七天，窄到画不出，已从赚亏里扣掉。</figcaption>
  </figure>
</template>
