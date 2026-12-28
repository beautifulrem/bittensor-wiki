<script setup lang="ts">
import { computed, ref } from "vue";
import Blocks from "./Blocks.vue";
import { simulatePool, swap } from "./economy";
import { useSpring } from "./motion";
import type { Handle, Mark, Solid } from "./solids";

const presets = [
  { name: "等权 1 ∶ 1", weight: 0.5, tao: 100 },
  { name: "偏权 2 ∶ 3", weight: 0.4, tao: 100 },
  { name: "平方 2 ∶ 1", weight: 2 / 3, tao: 90 },
];
const MOST = 1.8; // 储备最多涨到开盘时的几倍，图要装得下
const start = ref({ tao: 100, alpha: 1000 }); // 开盘时的储备，图的比例尺按它定
const pool = ref({ tao: 100, alpha: 1000 });
const weight = ref(0.5);
const trade = ref(40); // 正数是投入 TAO，负数是卖出 alpha
const chargeFee = ref(false);
const tax = ref(false);
const deals = ref<string[]>([]);

const rate = computed(() => start.value.alpha / start.value.tao);
const buying = computed(() => trade.value >= 0);
const input = (n: number) => (n >= 0 ? n : Math.max(10, Math.round((-n * rate.value) / 10) * 10));
const settle = (afterYearTax: boolean) =>
  simulatePool({
    taoReserve: pool.value.tao,
    alphaReserve: pool.value.alpha,
    taoWeight: weight.value,
    direction: buying.value ? "buy" : "sell",
    amountIn: input(trade.value),
    chargeFee: chargeFee.value,
    afterYearTax,
    outsideAlpha: 2000,
  });
const state = computed(() => settle(tax.value));
const unit = computed(() => (buying.value ? "alpha" : "TAO"));
const paid = computed(() => `${input(trade.value)} ${buying.value ? "TAO" : "alpha"}`);
// 按成交前的现价本来能换到多少
const ideal = computed(() => {
  const { netIn, spotBefore } = state.value;
  return buying.value ? netIn / spotBefore : netIn * spotBefore;
});
const formula = computed(() => {
  const { tao0, alpha0, netIn, exponent, amountOut } = state.value;
  const [from, to] = buying.value ? [tao0, alpha0] : [alpha0, tao0];
  const f = (n: number) => +n.toFixed(2);
  const power = Math.abs(exponent - 1) < 1e-9 ? "" : ` 的 ${f(exponent)} 次方`;
  return `${f(to)} ×（1 − ${f(from)} ÷ ${f(from + netIn)}${power}）= ${amountOut.toFixed(2)} ${unit.value}`;
});
const range = computed(() => ({
  min: -Math.max(0, Math.floor(start.value.tao * MOST - pool.value.alpha / rate.value)),
  max: Math.max(0, Math.floor(start.value.tao * MOST - pool.value.tao)),
}));

function reset(preset = { weight: weight.value, tao: start.value.tao, alpha: start.value.alpha }) {
  start.value = { tao: preset.tao, alpha: preset.alpha };
  pool.value = { ...start.value };
  weight.value = preset.weight;
  deals.value = [];
}
function choose(preset: (typeof presets)[number]) {
  reset({ ...preset, alpha: 1000 });
  trade.value = 10;
}
function resize(side: "tao" | "alpha", value: number) {
  reset({ weight: weight.value, ...start.value, [side]: value });
  trade.value = Math.max(range.value.min, Math.min(range.value.max, trade.value));
}
function deal() {
  const { amountOut, tao1, alpha1 } = state.value;
  deals.value = [...deals.value, `${paid.value} 换到 ${amountOut.toFixed(2)} ${unit.value}`].slice(-3);
  pool.value = { tao: tao1, alpha: alpha1 };
  tax.value = false;
  trade.value = Math.max(range.value.min, Math.min(range.value.max, trade.value));
}

// 左右是 TAO，前后是 alpha，角点沿兑换曲线走。
const SIDE = 3.9;
const TALL = 0.8;
const drawn = useSpring(() => {
  const { tao0, alpha0, tao1, alpha1 } = state.value;
  const { tao, alpha } = start.value;
  const miss = buying.value ? alpha1 - (alpha0 - ideal.value) : tao1 - (tao0 - ideal.value);
  return [tao0 / tao, alpha0 / alpha, tao1 / tao, alpha1 / alpha, Math.max(0, miss) / (buying.value ? alpha : tao)];
}, 420);
const X = (n: number) => (n - MOST / 2) * SIDE;
const Z = (n: number) => (MOST / 2 - n) * SIDE;
function slab(key: string, [x0, x1, z0, z1]: number[], look: Partial<Solid>): Solid {
  const gap = 0.05;
  const [w, d] = [(x1 - x0) * SIDE - gap, (z1 - z0) * SIDE - gap];
  return { key, x: X((x0 + x1) / 2), z: Z((z0 + z1) / 2), w: Math.max(0.01, w), d: Math.max(0.01, d), h: w > 0 && d > 0 ? TALL : 0, ...look };
}
const curve = computed(() => {
  const [t, a] = drawn.value;
  const power = weight.value / (1 - weight.value);
  return Array.from({ length: 41 }, (_, i) => 0.4 + i * 0.04)
    .map((x) => [x, a * (t / x) ** power])
    .filter(([x, z]) => x < MOST && z < 1.3);
});
const solids = computed(() => {
  const [t0, a0, t1, a1, miss] = drawn.value;
  const taken = { blue: 1, y: 0.34 };
  const lost = { tone: 1, y: TALL, h: 0.1 };
  return [
    slab("rest", [0, Math.min(t0, t1), 0, Math.min(a0, a1)], { tone: 0.5 }),
    ...(t1 >= t0
      ? [
          slab("in", [t0, t1, 0, a1], {}),
          slab("out", [0, t0, a1, a0], taken),
          slab("miss", [0, t0, a1 - miss, a1], lost),
        ]
      : [
          slab("in", [0, t1, a0, a1], {}),
          slab("out", [t1, t0, 0, a0], taken),
          slab("miss", [t1 - miss, t1, 0, a0], lost),
        ]),
    ...curve.value.map(([x, z], i) => ({ key: "c" + i, x: X(x), z: Z(z), w: 0.07, d: 0.07, h: 0.05 })),
  ];
});
const lit = ref<string>();
const marks = computed((): Mark[] => {
  const [t0, a0, t1, a1] = drawn.value;
  const { tao1, alpha1, amountOut } = state.value;
  const buy = t1 >= t0;
  return [
    { key: "tao", at: [X(Math.min(t0, t1) / 2), 0, Z(0)], text: `池里的 TAO ${tao1.toFixed(1)}`, side: "bottom" },
    { key: "alpha", at: [X(0), TALL / 2, Z(Math.min(a0, a1) / 2)], text: `alpha ${alpha1.toFixed(0)}`, side: "left" },
    ...(trade.value
      ? [
          {
            key: "got",
            at: [X(buy ? t0 / 2 : (t0 + t1) / 2), 1.2, Z(a0)] as Mark["at"],
            text: `拿走 ${amountOut.toFixed(2)}`,
            blue: true,
          },
        ]
      : []),
  ];
});
const handles = computed((): Handle[] => {
  const [, , t, a] = drawn.value;
  const power = weight.value / (1 - weight.value);
  const one = SIDE / start.value.tao;
  return [
    {
      key: "corner",
      at: [X(t), TALL + 0.1, Z(a)],
      along: [one, 0, ((power * a) / t) * one],
      value: trade.value,
      ...range.value,
      step: 1,
      name: "拖动角点改变这笔兑换",
      text: buying.value ? `投入 ${paid.value}` : `卖出 ${paid.value}`,
    },
  ];
});
const outside = computed(() => {
  const { tao0, alpha0, spotBefore, wAlpha } = state.value;
  return { paper: 2000 * spotBefore, real: swap(2000, alpha0, tao0, wAlpha) };
});
</script>

<template>
  <figure class="lab">
    <strong>这笔兑换能拿到多少？</strong>
    <p class="result">
      {{ buying ? "投入" : "卖出" }} {{ paid }}，拿到 <b>{{ state.amountOut.toFixed(2) }} {{ unit }}</b>
      <small v-if="trade">
        均价比现价{{ buying ? "贵" : "低" }} {{ (state.slippage * 100).toFixed(1) }}%。按现价本可拿到
        {{ ideal.toFixed(2) }}，斜线是差的 {{ (ideal - state.amountOut).toFixed(2) }}。
      </small>
      <small v-else>往右拖角点是投入 TAO，往左拖是卖出 alpha。</small>
    </p>
    <Blocks
      v-model:lit="lit"
      :solids="solids"
      :marks="marks"
      :handles="handles"
      :stage="[SIDE * MOST, 1.1, SIDE * MOST]"
      :yaw="-0.5"
      :pitch="0.78"
      :pad="[24, -48, 16]"
      alt="池子的俯视积木图。左右长度是 TAO 储备，前后长度是 alpha 储备，角点沿兑换曲线移动。"
      @drag="(_, value) => (trade = value)"
    />
    <label class="dial">
      <span>卖 alpha ／ 投 TAO</span>
      <input v-model.number="trade" v-fill type="range" :min="range.min" :max="range.max" step="1" :aria-valuetext="paid" />
      <output>{{ paid }}</output>
    </label>
    <div class="choices" role="group" aria-label="TAO 与 alpha 的权重">
      <button
        v-for="preset in presets"
        :key="preset.name"
        type="button"
        :aria-pressed="weight === preset.weight"
        @click="choose(preset)"
      >
        {{ preset.name }}
      </button>
      <button type="button" class="go" :disabled="!trade" @click="deal">成交，再来一笔</button>
    </div>
    <p v-if="deals.length" class="note" aria-live="polite">
      {{ deals.join("；") }}。<button type="button" @click="reset()">恢复开盘储备</button>
    </p>
    <p class="formula">{{ formula }}</p>
    <details>
      <summary>改储备、权重和费用</summary>
      <label class="dial">
        <span>TAO 储备</span>
        <input :value="start.tao" v-fill type="range" min="20" max="1000" step="10" @input="resize('tao', +($event.target as HTMLInputElement).value)" />
        <output>{{ start.tao }}</output>
      </label>
      <label class="dial">
        <span>alpha 储备</span>
        <input :value="start.alpha" v-fill type="range" min="200" max="10000" step="100" @input="resize('alpha', +($event.target as HTMLInputElement).value)" />
        <output>{{ start.alpha.toLocaleString() }}</output>
      </label>
      <label class="dial">
        <span>TAO 权重</span>
        <input v-model.number="weight" v-fill type="range" min="0.1" max="0.9" step="0.05" />
        <output>{{ (weight * 100).toFixed(1) }}%</output>
      </label>
      <label><input v-model="chargeFee" type="checkbox" /> 扣除输入侧兑换费（33 / 65,535）</label>
      <label><input v-model="tax" type="checkbox" /> 先经历一年 18% 池税：两边储备同乘 0.82，现价不变</label>
      <p>
        成交前现价 {{ state.spotBefore.toFixed(5) }} TAO / alpha，整笔均价 {{ state.effectivePrice.toFixed(5) }}，成交后现价
        {{ state.spotAfter.toFixed(5) }}。<template v-if="chargeFee">手续费 {{ state.fee.toFixed(5) }}。</template>
      </p>
      <p v-if="tax">没有池税时，同一笔能换到 {{ settle(false).amountOut.toFixed(2) }} {{ unit }}。</p>
      <p>
        池外若有 2,000 枚 alpha，按现价值 {{ outside.paper.toFixed(2) }} TAO。一次全部卖回池子，只能换到
        {{ outside.real.toFixed(2) }} TAO。
      </p>
    </details>
    <figcaption>
      按固定权重做实数计算，忽略链上的取整和单笔输入上限（输入侧储备的 1,000 倍）。逐块注资会另调权重，见正文。
    </figcaption>
  </figure>
</template>
