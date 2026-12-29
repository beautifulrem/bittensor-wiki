<script setup lang="ts">
import { computed, ref } from "vue";
import Blocks from "./Blocks.vue";
import { allocate } from "./economy";
import { useSpring } from "./motion";
import type { Handle, Mark, Solid } from "./solids";

const names = ["甲", "乙", "丙"];
const price = ref(4); // 丙的慢线价格，单位 0.01 TAO
const immature = ref(50);
const freezeBar = ref(false);
const flowGate = ref(false);
const rows = computed(() =>
  allocate(price.value / 100, immature.value / 100, { freezeBar: freezeBar.value, flowGate: flowGate.value }),
);
const third = computed(() => rows.value[2]);
// 丙被折扣掉的价格，和黑柱用同一把尺子
const total = computed(() => rows.value.reduce((sum, row) => sum + row.price, 0));
const cut = computed(() => (price.value * immature.value) / 1e4 / total.value);
const show = (n: number, digits = 2) => (100 * n).toFixed(digits) + "%";
const kept = computed(() => rows.value.map((row) => row.share * row.passed * row.flowMult));

function reset() {
  price.value = 4;
  immature.value = 50;
  freezeBar.value = false;
  flowGate.value = false;
}
function drag(key: string, value: number) {
  if (key === "price") price.value = value;
  else immature.value = value;
}

const TALL = 4.4; // 占比 100% 的高度
const WIDE = 0.94;
const X = (i: number) => (i - 1) * 2.15 + 0.4; // 左边留给门槛的字
const EDGE = [X(-0.53), X(2.53)]; // 栏杆两端
const BACK = -0.68;
const asked = useSpring(() => [...rows.value.map((row) => row.share), cut.value, third.value.bar], 800);
const paid = useSpring(() => rows.value.map((row) => row.finalShare), 380);
const solids = computed((): Solid[] => {
  const [, , c, lost, bar] = asked.value;
  const rod = { z: BACK, d: 0.16 };
  return [
    ...names.flatMap((name, i) => [
      { key: name + "价", x: X(i) - 0.5, z: 0, w: WIDE, d: 1.1, h: asked.value[i] * TALL },
      { key: name + "得", x: X(i) + 0.5, z: 0.1, w: WIDE, d: 1.3, h: paid.value[i] * TALL, blue: 1 },
    ]),
    { key: "丙折", x: X(2) - 0.5, z: 0, w: WIDE, d: 1.1, y: c * TALL + 0.05, h: lost * TALL - 0.05, tone: 1 },
    // 价格门槛是一道栏杆，立在柱子背后，高过门槛的柱子把它挡住
    { ...rod, key: "bar", x: X(1), w: EDGE[1] - EDGE[0], y: bar * TALL, h: 0.1 },
    ...EDGE.map((x) => ({ ...rod, key: "leg" + x, x, w: 0.16, h: bar * TALL })),
  ];
});

const lit = ref<string>();
// 指着哪个子网的柱子就说哪个，平时说丙
const told = computed(() => {
  const at = names.indexOf(lit.value?.[0] ?? "");
  const i = at < 0 ? 2 : at;
  return { ...rows.value[i], name: names[i], all: kept.value.reduce((a, b) => a + b, 0) };
});
const marks = computed((): Mark[] => [
  ...rows.value.map(({ share, finalShare }, i): Mark => ({
    key: names[i],
    at: [X(i), 0, 0.75],
    text: `${names[i]} ${show(share, 1)}`,
    note: `分到 ${show(finalShare, 1)}`,
    side: "bottom",
  })),
  { key: "bar", at: [EDGE[0], asked.value[4] * TALL, BACK], text: "门槛", note: show(third.value.bar, 1), side: "left" },
]);
const handles = computed((): Handle[] => {
  const [, , c, lost] = asked.value;
  const x = X(2) - 0.5;
  const slope = (0.12 / total.value ** 2 / 100) * TALL; // 有效价格每加 0.01，柱子升多少
  return [
    {
      key: "price",
      at: [x - WIDE / 2, (c + lost) * TALL, 0.55], // 两个把手一左一右，斜线再薄也不叠
      along: [0, slope, 0],
      value: price.value,
      min: 1,
      max: 8,
      step: 0.1,
      name: "拖动丙的慢线价格",
      text: `${(price.value / 100).toFixed(3)} TAO`,
    },
    {
      key: "immature",
      at: [x + WIDE / 2, Math.max(0.2, c * TALL), 0.55],
      along: [0, (-slope * price.value) / 100, 0],
      value: immature.value,
      min: 0,
      max: 100,
      step: 1,
      name: "拖动丙的未成熟比例",
      text: `${immature.value}%`,
    },
  ];
});
</script>

<template>
  <figure class="lab allocation">
    <strong>三个子网分 0.5 TAO，丙能拿多少？</strong>
    <p class="result">
      丙的价格占 {{ show(third.share) }}，分到 <b>{{ show(third.finalShare) }}</b>
      <small v-if="told.share">
        {{ told.name }}的占比是门槛的 {{ (told.share / told.bar).toFixed(2) }} 倍，通过 {{ show(told.passed) }}，本块得
        {{ told.tao.toFixed(5) }} TAO。
      </small>
      <small v-else>丙的资金全部未成熟，有效价格是 0，这一块分不到 TAO。</small>
    </p>
    <Blocks
      v-model:lit="lit"
      :solids="solids"
      :marks="marks"
      :handles="handles"
      :stage="[7.4, 3.35, 1.5]"
      :yaw="-0.26"
      :pitch="0.36"
      :pad="[14, 6, 46]"
      alt="三个子网各有两根柱子。黑柱是折扣后的价格占比，蓝柱是最终份额，横杆是价格门槛。"
      @drag="drag"
    />
    <label class="dial">
      <span>丙的慢线价格</span>
      <input v-model.number="price" v-fill type="range" min="1" max="8" step="0.1" :aria-valuetext="handles[0].text" />
      <output>{{ (price / 100).toFixed(3) }} TAO</output>
    </label>
    <label class="dial">
      <span>丙的未成熟比例</span>
      <input v-model.number="immature" v-fill type="range" min="0" max="100" :aria-valuetext="handles[1].text" />
      <output>{{ immature }}%</output>
    </label>
    <div class="choices">
      <button type="button" :aria-pressed="freezeBar" @click="freezeBar = !freezeBar">门槛先不刷新</button>
      <button type="button" class="back" @click="reset">恢复原例</button>
    </div>
    <details>
      <summary>算式，和未启用的资金流门槛</summary>
      <p>
        {{ told.name }}：{{ show(told.share) }} × 通过 {{ show(told.passed) }}<template v-if="flowGate"> × {{ show(told.flowMult) }}</template>
        ÷ 三家合计 {{ show(told.all) }} = {{ show(told.finalShare) }}
      </p>
      <label><input v-model="flowGate" type="checkbox" /> 加上主网未启用的资金流门槛：甲、乙、丙排第 3、2、1 名，中点 2，温度 1</label>
    </details>
    <figcaption>
      黑柱是价格占比，蓝柱是分到的份额，斜线是未成熟的折扣。甲、乙的价格固定为 0.08、0.04。门槛取第 2
      名，主网取第 48 名。忽略定点舍入。
    </figcaption>
  </figure>
</template>

<style scoped>
figure.lab.allocation {
  --tall: 380px;
  --tall-phone: 210px;
}
.lab .choices .back {
  flex: none;
  margin: 0 -10px 0 auto;
  padding-inline: 10px;
  border: 0;
  text-decoration: underline;
  text-underline-offset: 3px;
}
@media (max-width: 720px) {
  .result b {
    display: block;
  }
}
</style>
