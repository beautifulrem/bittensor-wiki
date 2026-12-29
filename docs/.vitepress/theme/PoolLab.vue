<script setup lang="ts">
import { computed, ref } from "vue";
import Blocks from "./Blocks.vue";
import Dial from "./Dial.vue";
import { simulatePool, swap } from "./economy";
import { useSpring } from "./motion";
import type { Handle, Mark, Solid } from "./solids";

const presets = [
  { name: "等权 1∶1", weight: 0.5 },
  { name: "偏权 2∶3", weight: 0.4 },
  { name: "平方 2∶1", weight: 2 / 3 },
];
const MOST = 1.5; // 一笔最多把储备推到成交前的几倍，图要装得下
const open = ref({ tao: 90, alpha: 1000 }); // 开盘时的储备
const pool = ref({ ...open.value }); // 这一笔成交前的储备，图的比例尺按它定
const weight = ref(0.5);
const trade = ref(40); // 正数是投入 TAO，负数是卖出 alpha
const chargeFee = ref(false);
const tax = ref(false);
const last = ref("");

const rate = computed(() => open.value.alpha / open.value.tao);
const buying = computed(() => trade.value >= 0);
const input = (n: number) => (n >= 0 ? n : Math.max(10, Math.round((-n * rate.value) / 10) * 10));
const settle = (afterYearTax: boolean, amount = trade.value) =>
  simulatePool({
    taoReserve: pool.value.tao,
    alphaReserve: pool.value.alpha,
    taoWeight: weight.value,
    direction: amount >= 0 ? "buy" : "sell",
    amountIn: input(amount),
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
  const left = `${f(from)} ÷ ${f(from + netIn)}`; // 输入侧原来占成交后的几成
  const kept = Math.abs(exponent - 1) < 1e-9 ? left : `(${left}) 的 ${f(exponent)} 次方`;
  return `${f(to)} ×（1 − ${kept}）= ${amountOut.toFixed(2)} ${unit.value}`;
});
const range = computed(() => ({
  min: -Math.floor((pool.value.alpha * (MOST - 1)) / rate.value),
  max: Math.floor(pool.value.tao * (MOST - 1)),
}));

function refill(next: { tao: number; alpha: number }) {
  pool.value = { ...next };
  trade.value = Math.max(range.value.min, Math.min(range.value.max, trade.value));
}
function resize(next: Partial<typeof open.value> = {}) {
  open.value = { ...open.value, ...next };
  last.value = "";
  refill(open.value);
}
function deal() {
  const { amountOut, tao1, alpha1 } = state.value;
  last.value = `${paid.value} 换出 ${amountOut.toFixed(2)} ${unit.value}`;
  tax.value = false;
  refill({ tao: tao1, alpha: alpha1 });
}

// 左右是 TAO，前后是 alpha，角点沿兑换曲线走。
const SIDE = 3.9;
const TALL = 0.8;
const drawn = useSpring(() => {
  const { tao0, alpha0, tao1, alpha1 } = state.value;
  const { tao, alpha } = pool.value;
  // 少拿的那些还留在池里，画在余下的储备上，最多铺满
  const miss = buying.value ? Math.min(alpha1, ideal.value - alpha0 + alpha1) : Math.min(tao1, ideal.value - tao0 + tao1);
  return [tao0 / tao, alpha0 / alpha, tao1 / tao, alpha1 / alpha, miss / (buying.value ? alpha : tao)];
}, 420);
const X = (n: number) => (n - MOST / 2) * SIDE;
const Z = (n: number) => (MOST / 2 - n) * SIDE;
function slab(key: string, [x0, x1, z0, z1]: number[], look: Partial<Solid>): Solid {
  const gap = 0.05;
  const [w, d] = [(x1 - x0) * SIDE - gap, (z1 - z0) * SIDE - gap];
  const h = w > 0 && d > 0 ? (look.h ?? TALL) : 0;
  return { key, x: X((x0 + x1) / 2), z: Z((z0 + z1) / 2), w: Math.max(0.01, w), d: Math.max(0.01, d), ...look, h };
}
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
  ];
});
const lit = ref<string>();
const marks = computed((): Mark[] => {
  const [t0, a0, t1, a1] = drawn.value;
  const { tao1, alpha1, amountOut } = state.value;
  const buy = t1 >= t0;
  return [
    { key: "tao", at: [X(t1 / 2), 0, Z(0)], text: `池内 TAO ${tao1.toFixed(1)}`, side: "bottom" },
    { key: "alpha", at: [X(0), TALL / 2, Z(Math.min(a0, a1) / 2)], text: `alpha ${alpha1.toFixed(0)}`, side: "left" },
    ...(trade.value
      ? [
          {
            key: "got",
            at: (buy ? [X(0) - 0.15, 1, Z((a0 + a1) / 2)] : [X(t0) + 0.4, 0.8, Z(a0 / 5)]) as Mark["at"],
            text: amountOut.toFixed(2),
            note: "换出",
            side: buy ? ("left" as const) : ("right" as const),
            blue: true,
          },
        ]
      : []),
  ];
});
// 每一种买卖成交后角点停在哪里，拖动时取离指针最近的一处
const stops = computed(() =>
  Array.from({ length: range.value.max - range.value.min + 1 }, (_, i): Mark["at"] => {
    const { tao1, alpha1 } = settle(tax.value, range.value.min + i);
    return [X(tao1 / pool.value.tao), TALL + 0.1, Z(alpha1 / pool.value.alpha)];
  }),
);
const handles = computed((): Handle[] => {
  const [, , t, a] = drawn.value;
  const power = weight.value / (1 - weight.value);
  const steep = (power * a) / t; // 曲线在这一点有多陡
  const dx = buying.value ? SIDE / pool.value.tao : (SIDE * rate.value) / pool.value.alpha / steep;
  return [
    {
      key: "corner",
      at: [X(t), TALL + 0.1, Z(a)],
      along: [dx, 0, steep * dx],
      stops: stops.value,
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
    <strong>加权恒定乘积池的单笔兑换输出与价格滑点</strong>
    <p class="result">
      <span>{{ buying ? "投入" : "卖出" }} {{ paid }}，换出</span> <b>{{ state.amountOut.toFixed(2) }} {{ unit }}</b>
      <small v-if="trade">
        成交均价较入场前现价{{ buying ? "高出" : "折让" }} {{ (state.slippage * 100).toFixed(1) }}%；按无滑点现价折算为
        {{ ideal.toFixed(2) }}，斜纹标示滑点差额 {{ (ideal - state.amountOut).toFixed(2) }}。
      </small>
      <small v-else>向右拖动曲线角点模拟投入 TAO 买入，向左拖动模拟卖出 alpha。</small>
    </p>
    <Blocks
      v-model:lit="lit"
      :solids="solids"
      :marks="marks"
      :handles="handles"
      :stage="[SIDE * MOST, 1.1, SIDE * MOST]"
      :yaw="-0.5"
      :pitch="0.78"
      :pad="[24, -34, 16]"
      alt="兑换池储备俯视图。横轴长度为 TAO 储备，纵深长度为 alpha 储备，角点沿恒定加权乘积曲线移动。"
      @drag="(_, value) => (trade = value)"
    />
    <Dial v-model="trade" name="卖 alpha ／ 投 TAO" v-bind="range" :text="paid" />
    <div class="choices" role="group" aria-label="TAO 与 alpha 的权重">
      <button
        v-for="preset in presets"
        :key="preset.name"
        type="button"
        :aria-pressed="weight === preset.weight"
        @click="weight = preset.weight"
      >
        {{ preset.name }}
      </button>
      <button type="button" class="go" :disabled="!trade" @click="deal">执行兑换<span>并继续</span></button>
    </div>
    <p class="formula note" :aria-live="last ? 'polite' : 'off'">
      <template v-if="last">上一笔 {{ last }}。<button type="button" @click="resize()">恢复开盘储备</button></template>
      <template v-else>{{ formula }}</template>
    </p>
    <details>
      <summary>储备规模、池权重与税费参数</summary>
      <Dial :model-value="open.tao" name="TAO 储备" :min="20" :max="1000" :step="10" :text="String(open.tao)" @update:model-value="resize({ tao: $event })" />
      <Dial :model-value="open.alpha" name="alpha 储备" :min="200" :max="10000" :step="100" :text="open.alpha.toLocaleString()" @update:model-value="resize({ alpha: $event })" />
      <Dial v-model="weight" name="TAO 权重" :min="0.1" :max="0.9" :step="0.05" :text="`${(weight * 100).toFixed(1)}%`" />
      <label><input v-model="chargeFee" type="checkbox" /> 扣除输入侧兑换费（33 / 65,535）</label>
      <label><input v-model="tax" type="checkbox" /> 先经历一年 18% 池税：两边储备同乘 0.82，现价不变</label>
      <p>
        成交前现价 {{ state.spotBefore.toFixed(5) }} TAO / alpha，整笔均价 {{ state.effectivePrice.toFixed(5) }}，成交后现价
        {{ state.spotAfter.toFixed(5) }}。<template v-if="chargeFee">手续费 {{ state.fee.toFixed(5) }}。</template>
      </p>
      <p v-if="tax">未计入池税缩表时，同额输入可换出 {{ settle(false).amountOut.toFixed(2) }} {{ unit }}。</p>
      <p>
        池外 2,000 枚 alpha 按当前边际现价估值为 {{ outside.paper.toFixed(2) }} TAO；若单笔全额售回池内，实际仅能换出
        {{ outside.real.toFixed(2) }} TAO。
      </p>
    </details>
    <figcaption>
      按固定池权重作连续实数推算，省略链上定点取整与单笔输入上限（输入侧储备的 1,000 倍）；协议逐块配对注资另会动态调整池权重。
    </figcaption>
  </figure>
</template>

<style scoped>
.vp-doc figure.lab {
  --tall: 380px;
  --tall-phone: 210px;
}
@media (max-width: 720px) {
  .formula {
    min-height: 3.2em;
  }
  .lab .choices {
    flex-wrap: nowrap;
    gap: 6px;
  }
  .lab .choices button {
    padding-inline: 4px;
    font-size: 14px;
  }
  .go span {
    display: none;
  }
}
</style>
