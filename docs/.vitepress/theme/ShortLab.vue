<script setup lang="ts">
import { computed, ref } from "vue";
import Blocks from "./Blocks.vue";
import Dial from "./Dial.vue";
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
    { key: "sold", at: [X(SOLD / 2), HIGH, BACK], text: `卖出所得 ${SOLD}`, side: "on" },
    { key: "cost", at: [X(spent / 2), HIGH / 2, front], text: `平仓成本 ${cost.value}`, side: "on", pale: true },
    {
      key: "net",
      at: [X((SOLD + spent) / 2), 0, front],
      text: `${net.value < 0 ? "净亏" : "净赚"} ${Math.abs(net.value).toFixed(2)}`,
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
    name: "买回 5,000 枚所需的 TAO 成本",
    text: `${cost.value} TAO`,
  },
]);
</script>

<template>
  <figure class="lab" style="--tall: 310px; --tall-phone: 175px">
    <strong>借入 5,000 枚 alpha 卖空七天后的买回成本与净损益</strong>
    <p class="result">
      平仓买回耗资 {{ cost }} TAO，<template v-if="net >= 0">净盈利 <b>{{ net.toFixed(2) }} TAO</b></template><template v-else>净亏损 <b>{{ (-net).toFixed(2) }} TAO</b></template>
      <small>
        {{ SOLD }} − {{ cost }} − 利息 {{ INTEREST.toFixed(2) }} = {{ net < 0 ? "−" : "" }}{{ Math.abs(net).toFixed(2) }}；开仓卖出均价
        {{ (SOLD / COUNT).toFixed(4) }}，平仓买回均价 {{ (cost / COUNT).toFixed(4) }}。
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
      alt="后排灰条为开仓卖出 5,000 枚所得的 495 TAO，前排黑条为平仓买回同量代币花费的 TAO。蓝色差额为净盈利，斜纹超出部分为净亏损。"
      @drag="(_, value) => (cost = value)"
    />
    <Dial v-model="cost" name="平仓买回成本" :min="LEAST" :max="MOST" :text="`${cost} TAO`" />
    <div class="choices">
      <button v-for="item in cases" :key="item.name" type="button" :aria-pressed="cost === item.cost" @click="cost = item.cost">
        {{ item.name }} {{ item.cost }}
      </button>
    </div>
    <figcaption>卖出所得、计息本金及两档预设值取自《做空与借贷》算例；七天 18% 年化利息因占比极窄未单独绘出，已直接计入净损益。</figcaption>
  </figure>
</template>
