<script setup lang="ts">
import { computed, ref } from "vue";
import Blocks from "./Blocks.vue";
import { dragWithin, useSpring } from "./motion";
import { useNarrow } from "./narrow";
import { eras, pass, replay, type Subnet } from "./rules";
import type { Handle, Mark, Solid } from "./solids";

const names = ["甲", "乙", "丙"];
const original = (): Subnet[] => [
  { vote: 50, price: 0.08, flow: 1, burned: 0, immature: 0 },
  { vote: 25, price: 0.04, flow: 2, burned: 0.5, immature: 0 },
  { vote: 25, price: 0.04, flow: 1, burned: 0, immature: 0.5 },
];
const subnets = ref(original());
const at = ref(2);
const era = computed(() => eras[at.value]);
const history = computed(() => eras.map((era) => replay(era, subnets.value)));
const now = computed(() => history.value[at.value]);
const show = (n: number, digits = 0) => (100 * n).toFixed(digits) + "%";
const leads = (n: number, paid: number[]) => n > 0 && Math.max(...paid) - n < 1e-9; // 可能并列
const winners = computed(() => names.filter((_, i) => leads(now.value.paid[i], now.value.paid)));
const headline = computed(() => {
  const best = show(Math.max(...now.value.paid), 1);
  return ["没有子网分得到", `${winners.value[0]}领先，拿 ${best}`, `${winners.value.join("、")}并列，各拿 ${best}`, `三网一样多，各拿 ${best}`][winners.value.length];
});

const reads = {
  vote: { unit: (n: number) => `${n} 票`, min: 5, max: 70, step: 1, name: "得票" },
  price: { unit: (n: number) => `${n.toFixed(3)} TAO`, min: 0.02, max: 0.1, step: 0.002, name: "平滑价格" },
  flow: { unit: (n: number) => `净流入 ${n.toFixed(1)}`, min: 0, max: 4, step: 0.1, name: "净流入" },
};
const read = computed(() => reads[era.value.read]);
const changed = computed(() => JSON.stringify(subnets.value) !== JSON.stringify(original()));
// 和上一条规则相比，谁升得最多，谁降得最多
const shift = computed(() => {
  if (!at.value) return "两位有全部质押的验证者都按这个比例投。";
  const before = history.value[at.value - 1].paid;
  const moves = now.value.paid.map((n, i) => n - before[i]);
  const say = (i: number, verb: string) => `${names[i]}从 ${show(before[i], 1)} ${verb}到 ${show(now.value.paid[i], 1)}`;
  if (!winners.value.length) return "三网的净流入都不是正数，没有可分的比例。";
  if (Math.max(...moves) < 0.0005) return "和上一条规则的结果一样。";
  return `换规则后，${say(moves.indexOf(Math.max(...moves)), "升")}，${say(moves.indexOf(Math.min(...moves)), "降")}。`;
});

const narrow = useNarrow();
const TALL = computed(() => (narrow.value ? 3.6 : 2.6)); // 最高的柱子
const X = (i: number) => (i - 1) * 2.75;
const asked = useSpring(() => [...now.value.said, ...now.value.lost, now.value.bar], 700);
const paid = useSpring(() => now.value.paid, 300);
// 有柱子超过六成时整组缩小，100% 也装得下
const fit = useSpring(() => [Math.max(0.6, ...now.value.paid, ...now.value.said.map((n, i) => n + now.value.lost[i]))], 300);
const tall = computed(() => TALL.value / fit.value[0]); // 份额 100% 的高度
const solids = computed((): Solid[] => {
  const bar = asked.value[6];
  const rod = { z: 0, d: 0.16 };
  return [
    ...names.flatMap((name, i): Solid[] => {
      const [said, lost] = [asked.value[i], asked.value[i + 3]].map((n) => Math.max(0, n) * tall.value);
      const slab = { x: X(i) - 0.62, z: 0, w: 1.18, d: 1.3 };
      return [
        { ...slab, key: "说" + i, h: said },
        { ...slab, key: "扣" + i, y: said + 0.05, h: lost - 0.05, tone: 1 },
        { key: "得" + i, x: X(i) + 0.62, z: 0.08, w: 1.18, d: 1.46, h: Math.max(0.02, paid.value[i] * tall.value), blue: 1 },
      ];
    }),
    // 门槛是一道横杆，只穿过黑柱那一排的前后
    { ...rod, key: "bar", x: 0, w: 8.1, y: bar * tall.value, h: bar > 0.01 ? 0.1 : 0 },
    ...[-4.05, 4.05].map((x) => ({ ...rod, key: "leg" + x, x, w: 0.16, h: bar * tall.value })),
  ];
});

const lit = ref<string>();
const told = computed(() => {
  const i = lit.value && /^[说扣得]/.test(lit.value) ? +lit.value.slice(1) : Math.max(0, names.indexOf(winners.value[0]));
  const { said, paid, bar } = now.value;
  const { cut, gated } = era.value;
  const kept = cut && subnets.value[i][cut] ? ` × (1 − ${show(subnets.value[i][cut])})` : "";
  const gate = gated ? `，门槛 ${show(bar, 1)}，通过 ${show(pass(said[i], bar), 1)}，归一后分到 ${show(paid[i], 1)}` : "，直接按占比分";
  return `${names[i]}：${read.value.unit(subnets.value[i][era.value.read])}${kept}，占 ${show(said[i], 1)}${gate}。`;
});
const marks = computed((): Mark[] =>
  names.flatMap((name, i): Mark[] => [
    { key: name, at: [X(i), 0, 1], text: name, note: read.value.unit(subnets.value[i][era.value.read]), side: "bottom" },
    paid.value[i] * tall.value > 0.8
      ? { key: "得" + i, at: [X(i) + 0.62, paid.value[i] * tall.value - 0.32, 0.81], text: show(now.value.paid[i], 1), side: "on", pale: true }
      : // 矮柱子的数字放到上面，有横杆时放到横杆上面
        { key: "得" + i, at: [X(i) + 0.62, Math.max(paid.value[i], asked.value[6]) * tall.value + 0.1, -0.2], text: show(now.value.paid[i], 1), blue: true },
  ]),
);
const handles = computed((): Handle[] => {
  const { read: key, cut } = era.value;
  const kept = subnets.value.map((subnet) => subnet[key] * (1 - (cut ? subnet[cut] : 0)));
  const sum = kept.reduce((a, b) => a + b, 0) || 1;
  const { min, max, step, name, unit } = read.value;
  return names.map((who, i) => {
    const value = subnets.value[i][key];
    return {
      key: String(i),
      at: [X(i) - 0.62, (asked.value[i] + asked.value[i + 3]) * tall.value, 0.3],
      along: [0, Math.max(0.12, 1 - kept[i] / sum) * (tall.value / sum), 0],
      value,
      min,
      max,
      step,
      name: `拖动${who}的${name}`,
      text: unit(value),
    };
  });
});
const drag = (i: string, value: number) => (subnets.value[+i][era.value.read] = value);

const go = (i: number) => (at.value = Math.min(eras.length - 1, Math.max(0, i)));
const rail = dragWithin((x) => go(Math.floor(x * eras.length)));
function key(event: KeyboardEvent) {
  const to = { ArrowRight: at.value + 1, ArrowDown: at.value + 1, ArrowLeft: at.value - 1, ArrowUp: at.value - 1, Home: 0, End: 99 }[event.key];
  if (to === undefined) return;
  event.preventDefault();
  go(to);
}
const cursor = useSpring(() => [at.value], 420);
</script>

<template>
  <figure class="lab" style="--tall: 330px; --tall-phone: 240px">
    <strong>还是这三个子网，换一条规则，谁领先？</strong>
    <p class="result">
      <span>按「{{ era.name }}」，</span><b>{{ headline }}</b>
      <small>{{ shift }}</small>
    </p>
    <Blocks
      v-model:lit="lit"
      :solids="solids"
      :marks="marks"
      :handles="handles"
      :stage="[8.1, TALL, 1.5]"
      :yaw="-0.24"
      :pitch="0.34"
      :pad="[8, 14, 44]"
      alt="三个子网各有两根柱子。左柱是当前规则认的占比，斜线是被扣掉的，右柱是分到的份额，横杆是价格门槛。"
      @drag="drag"
    />
    <div
      class="rail"
      role="slider"
      tabindex="0"
      aria-label="分配规则的时期"
      aria-valuemin="0"
      :aria-valuemax="eras.length - 1"
      :aria-valuenow="at"
      :aria-valuetext="`${era.from} 起，${era.name}`"
      :style="{ '--n': eras.length }"
      v-on="rail"
      @keydown="key"
    >
      <i class="cursor" :style="{ translate: cursor[0] * 100 + '%' }"></i>
      <span v-for="(rule, k) in eras" :key="rule.key" :class="{ on: k === at }">
        <span class="mini">
          <i v-for="(n, i) in history[k].paid" :key="i" :class="{ best: leads(n, history[k].paid) }" :style="{ height: n * 100 + '%' }"></i>
        </span>
        <b>{{ rule.short }}</b>
        <small>{{ rule.from.slice(2, 7) }}</small>
      </span>
    </div>
    <p class="formula">{{ told }}</p>
    <details>
      <summary>改烧毁和未成熟资金的假设</summary>
      <label class="dial">
        <span>乙扣下的矿工奖励</span>
        <input v-model.number="subnets[1].burned" v-fill type="range" min="0" max="0.95" step="0.05" :aria-valuetext="show(subnets[1].burned)" />
        <output>{{ show(subnets[1].burned) }}</output>
      </label>
      <label class="dial">
        <span>丙的未成熟资金</span>
        <input v-model.number="subnets[2].immature" v-fill type="range" min="0" max="0.95" step="0.05" :aria-valuetext="show(subnets[2].immature)" />
        <output>{{ show(subnets[2].immature) }}</output>
      </label>
      <div class="choices"><button type="button" :disabled="!changed" @click="subnets = original()">恢复原例</button></div>
      <p class="note">三网根比例相同。门槛取第 2 名，主网先后取第 32、48 名。时期条各格等宽，日期是规则起始日。</p>
    </details>
    <figcaption>数字是教学假设。每组左柱是当前规则认的占比，右柱是分到的份额，斜线是被扣掉的，横杆是价格门槛。有柱子超过 60% 时整组等比缩小。</figcaption>
  </figure>
</template>

<style scoped>
.result :is(span, b) {
  display: inline-block;
}
.rail {
  position: relative;
  display: grid;
  grid-template-columns: repeat(var(--n), 1fr);
  margin-top: 10px;
  border-top: 3px solid var(--ink);
  cursor: ew-resize;
  touch-action: pan-y;
  user-select: none;
}
.cursor {
  position: absolute;
  inset: 0 auto 0 0;
  width: calc(100% / var(--n));
  background: var(--paper);
  box-shadow: inset 0 5px var(--blue);
}
.rail > span {
  position: relative;
  padding: 12px 0 8px;
  text-align: center;
  line-height: 1.35;
}
.rail b {
  display: block;
  font-size: 14px;
  font-weight: 600;
  white-space: nowrap;
}
.rail small {
  color: var(--muted);
  font-size: 13px;
}
.rail .on b {
  color: var(--blue);
}
.mini {
  display: flex;
  justify-content: center;
  align-items: end;
  gap: 2px;
  height: 46px;
  margin-bottom: 6px;
}
.mini i {
  width: 14px;
  min-height: 2px;
  background: color-mix(in srgb, var(--ink) 34%, var(--ground));
}
.mini .best {
  background: var(--ink);
}
.on .mini .best {
  background: var(--blue);
}
@media (max-width: 720px) {
  .result :is(span, b) {
    display: block;
  }
  .formula {
    min-height: 3.2em;
  }
  .rail {
    margin-inline: -8px;
  }
  .rail b,
  .rail small {
    font-size: 13px;
    letter-spacing: -0.02em;
  }
  .mini i {
    width: 9px;
  }
}
</style>
