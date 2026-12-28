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

const TALL = 4.9; // 占比 100% 的高度
const WIDE = 0.94;
const X = (i: number) => (i - 1) * 2.15;
const EDGE = 3.3; // 栏杆两端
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
    { ...rod, key: "bar", x: 0, w: EDGE * 2, y: bar * TALL, h: 0.1 },
    ...[-EDGE, EDGE].map((x) => ({ ...rod, key: "leg" + x, x, w: 0.16, h: bar * TALL })),
  ];
});

const lit = ref<string>();
// 指着哪个子网的柱子就写哪个的算式，平时写丙
const told = computed(() => {
  const at = names.indexOf(lit.value?.[0] ?? "");
  const i = at < 0 ? 2 : at;
  const { share, passed, flowMult, finalShare } = rows.value[i];
  const sum = kept.value.reduce((a, b) => a + b, 0);
  const flow = flowGate.value ? ` × ${show(flowMult)}` : "";
  return `${names[i]}：${show(share)} × 通过 ${show(passed)}${flow} ÷ 三家合计 ${show(sum)} = ${show(finalShare)}`;
});
const marks = computed((): Mark[] => [
  ...rows.value.map(({ share, finalShare }, i): Mark => ({
    key: names[i],
    at: [X(i), 0, 0.75],
    text: `${names[i]} ${show(share, 1)}`,
    note: `分到 ${show(finalShare, 1)}`,
    side: "bottom",
  })),
  { key: "bar", at: [EDGE + 0.2, third.value.bar * TALL + 0.1, BACK], text: `门槛 ${show(third.value.bar, 1)}` },
]);
const handles = computed((): Handle[] => {
  const [, , c, lost] = asked.value;
  const x = X(2) - 0.5;
  const slope = (0.12 / total.value ** 2 / 100) * TALL; // 有效价格每加 0.01，柱子升多少
  return [
    {
      key: "price",
      at: [x - 0.25, Math.max(c + lost, c + 0.1) * TALL + 0.1, 0], // 斜线太薄时也不压住另一个把手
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
      at: [x + 0.25, Math.max(0.2, c * TALL), 0.55],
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
      丙占价 {{ show(third.share) }}，分到 <b>{{ show(third.finalShare) }}</b>
      <small v-if="third.share">
        占比是门槛的 {{ (third.share / third.bar).toFixed(2) }} 倍，通过 {{ show(third.passed) }}。本块 0.5 TAO 里拿到
        {{ third.tao.toFixed(5) }}。
      </small>
      <small v-else>资金全部未成熟，有效价格是 0，这一块分不到 TAO。</small>
    </p>
    <Blocks
      v-model:lit="lit"
      :solids="solids"
      :marks="marks"
      :handles="handles"
      :stage="[6.7, 3.8, 1.5]"
      :yaw="-0.26"
      :pitch="0.36"
      :pad="[14, 14, 46]"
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
      <button type="button" @click="reset">恢复原例</button>
    </div>
    <p class="formula">{{ told }}</p>
    <details>
      <summary>加上资金流门槛（主网未启用）</summary>
      <label><input v-model="flowGate" type="checkbox" /> 甲、乙、丙的流量排第 3、2、1 名，中点 2，温度 1</label>
    </details>
    <figcaption>
      黑柱是折扣后的价格占比，蓝柱是分到的份额，斜线是丙被折扣掉的价格。甲、乙的慢线价格固定为 0.08、0.04，资金全部成熟。门槛取第 2
      名，主网取第 48 名。不刷新时停在 2/7，相当于两次 360 块刷新之间。忽略定点舍入。
    </figcaption>
  </figure>
</template>

<style scoped>
figure.lab.allocation {
  --tall-phone: 250px;
}
</style>
