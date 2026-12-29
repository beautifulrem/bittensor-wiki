<script setup lang="ts">
import { computed, ref } from "vue";
import Blocks from "./Blocks.vue";
import Dial from "./Dial.vue";
import { useSpring } from "./motion";
import { useNarrow } from "./narrow";
import type { Handle, Mark, Solid } from "./solids";

const LINE = 10_500_000;
const FIRST = 7_103_971;
// 读到的块末 TotalIssuance，三块之外按每块的预算往前往后推
const known: Record<number, number> = { 7103974: 10_499_999.689133872, 7103975: 10_500_000.687756743, 7103976: 10_500_001.18631101 };
const blocks = Array.from({ length: 10 }, (_, i) => {
  const id = FIRST + i;
  const near = Math.min(7103976, Math.max(7103974, id));
  return { id, budget: id < 7103976 ? 1 : 0.5, after: known[near] + (id - near) * (id < 7103976 ? 1 : 0.5) };
});
const at = ref(5);
const now = computed(() => blocks[at.value]);
const comma = (n: number, digits = 0) => n.toLocaleString("en-US", { minimumFractionDigits: digits, maximumFractionDigits: digits });
const told = computed(() => {
  const { id, budget } = now.value;
  const day = `按此速率折算日预算约 ${comma(budget * 7200)} TAO。`;
  if (id === 7103975) return `块初读数 ${comma(known[7103974], 3)}，距门槛尚差 0.311 TAO，本块按旧档计发后越线。${day}`;
  if (id === 7103976) return `块初读数 ${comma(known[7103975], 3)}，已跨过 1,050 万枚门槛，切入减半档位。${day}`;
  return day;
});

const narrow = useNarrow();
const UNIT = 0.3; // 1 TAO 的高度
const Y = (n: number) => (n - LINE + 5.2) * UNIT; // 从 1,050 万以下 5.2 TAO 处画起
const step = computed(() => (narrow.value ? 0.62 : 0.9)); // 一块占多宽
const X = (i: number) => (i - (blocks.length - 1) / 2) * step.value;
const half = computed(() => X(blocks.length - 1) + step.value / 2 + 0.2);
const drawn = useSpring(() => [at.value, ...blocks.map((_, i) => Number(i <= at.value))], 500);
const solids = computed((): Solid[] => [
  ...blocks.flatMap(({ after, budget }, i): Solid[] => {
    const shown = Math.max(0, drawn.value[i + 1]);
    const slab = { x: X(i), z: 0, w: step.value - 0.06, d: 1.5 };
    const base = Y(after - budget);
    return [
      { ...slab, key: "base" + i, h: Math.max(0.06, base * shown), tone: 0.5 },
      { ...slab, key: "new" + i, y: base * shown + 0.03, h: (budget * UNIT - 0.03) * shown, blue: 1 },
    ];
  }),
  { key: "line", x: 0, z: 0.81, w: half.value * 2, d: 0.08, y: Y(LINE) - 0.04, h: 0.08, loose: true },
  ...[-half.value, half.value].map((x) => ({ key: "post" + x, x, z: 0.81, w: 0.1, d: 0.1, h: Y(LINE) + 0.04, loose: true })),
]);
const marks = computed((): Mark[] => [
  // 头两根还在横杆下面，字写在右边的空地上，才不压住横杆
  {
    key: "new",
    at: at.value < 2 ? [X(at.value) + step.value / 2, Y(now.value.after - now.value.budget / 2), 0] : [X(at.value), Y(now.value.after), -0.75],
    text: `铸造 ${now.value.budget}`,
    side: at.value < 2 ? "right" : "top",
    blue: true,
  },
  { key: "line", at: [-half.value + 0.1, Y(LINE), 0.81], text: "1,050 万" },
  ...blocks
    .map(({ id }, i): Mark => ({ key: String(id), at: [X(i), 0, 0.8], text: `…${id % 1000}`, side: "bottom" }))
    .filter((_, i) => i !== at.value && (!narrow.value || (i % 3 === 2 && Math.abs(i - at.value) > 1))),
]);
const handles = computed((): Handle[] => [
  {
    key: "block",
    at: [X(drawn.value[0]), 0, 1.15],
    along: [step.value, 0, 0],
    value: at.value,
    min: 0,
    max: blocks.length - 1,
    step: 1,
    name: "选择观测区块",
    text: `区块 ${comma(now.value.id)}，单块铸造 ${now.value.budget} TAO`,
  },
]);
</script>

<template>
  <figure class="lab" style="--tall: 310px; --tall-phone: 235px">
    <strong>累计发行跨过 1,050 万枚门槛时的单块减半触发点</strong>
    <p class="result">
      区块 {{ comma(now.id) }}，单块铸造 <b>{{ now.budget }} TAO</b>
      <small>{{ told }}</small>
    </p>
    <Blocks
      :solids="solids"
      :marks="marks"
      :handles="handles"
      :stage="[half * 2 + 0.1, Y(blocks.at(-1)!.after), 1.7]"
      :yaw="-0.12"
      :pitch="0.36"
      :pad="[8, 26, 32]"
      alt="十根柱体对应连续十个区块的块末发行计数，顶部蓝段为当块新铸 TAO；跨过 1,050 万枚横杆后，单块铸造额减半。"
      @drag="(_, value) => (at = value)"
    />
    <Dial v-model="at" name="观测区块" :max="blocks.length - 1" :text="comma(now.id)" :spoken="handles[0].text" />
    <figcaption>
      柱高对应块末累计发行计数（自 1,050 万枚下方 5.2 TAO 起绘，横杆标示 1,050 万枚门槛）；区块 7,103,974 至 7,103,976 为链上归档实测值，其余相邻区块按单块名义产量外推（实际净增另受同期回收操作影响）。
    </figcaption>
  </figure>
</template>
