<script setup lang="ts">
import { computed, ref } from "vue";
import { simulatePool } from "./economy";
import { dragWithin, useSpring } from "./motion";

const taoReserve = ref(100);
const alphaReserve = ref(1000);
const taoWeight = ref(0.5);
const direction = ref<"buy" | "sell">("buy");
const amountIn = ref(10);
const chargeFee = ref(false);
const afterYearTax = ref(false);

const state = computed(() =>
  simulatePool({
    taoReserve: taoReserve.value,
    alphaReserve: alphaReserve.value,
    taoWeight: taoWeight.value,
    direction: direction.value,
    amountIn: amountIn.value,
    chargeFee: chargeFee.value,
    afterYearTax: afterYearTax.value,
    outsideAlpha: 2000,
  }),
);

const preTaxCompare = computed(() =>
  simulatePool({
    taoReserve: taoReserve.value,
    alphaReserve: alphaReserve.value,
    taoWeight: taoWeight.value,
    direction: direction.value,
    amountIn: amountIn.value,
    chargeFee: chargeFee.value,
    afterYearTax: false,
    outsideAlpha: 2000,
  }),
);

function setDirection(next: "buy" | "sell") {
  if (direction.value === next) return;
  direction.value = next;
  amountIn.value = next === "buy" ? 10 : 100;
}

// 兑换曲线：横轴是池中 TAO，纵轴是 alpha，两者按权重保持乘积不变。
const W = 640;
const H = 300;
const MOST = { buy: 200, sell: 2000 }; // 滑杆允许的最大一笔，图要装得下
const span = computed(() => Math.max(state.value.tao0 * 2.4, (state.value.tao0 + MOST.buy) * 1.05));
const top = computed(() =>
  Math.max(state.value.alpha0 * 2.4, (state.value.alpha0 + MOST.sell) * 1.05),
);
const alphaAt = (tao: number) =>
  state.value.alpha0 * (state.value.tao0 / tao) ** (state.value.wTao / state.value.wAlpha);
// 从曲线碰到图顶的地方画起，取点按比例加密，陡的一段才不会折。
const curve = computed(() => {
  const { tao0, alpha0, wTao, wAlpha } = state.value;
  const from = tao0 * (alpha0 / top.value) ** (wAlpha / wTao);
  return Array.from({ length: 97 }, (_, i) => {
    const tao = from * (span.value / from) ** (i / 96);
    return `${(tao / span.value) * W},${H - (alphaAt(tao) / top.value) * H}`;
  }).join(" ");
});
const dot = useSpring(() => [state.value.tao0, state.value.tao1]);
const place = (tao: number) => [
  (tao / span.value) * W,
  Math.max(0, H - (alphaAt(tao) / top.value) * H),
];
const before = computed(() => place(dot.value[0]));
const after = computed(() => place(dot.value[1]));
// 往右拖是投入 TAO，往左拖是卖出 alpha。
const drag = dragWithin((x) => {
  const tao = Math.max(x * span.value, 1e-6);
  const buy = tao >= state.value.tao0;
  const [size, min, max, step] = buy
    ? [tao - state.value.tao0, 1, MOST.buy, 1]
    : [alphaAt(tao) - state.value.alpha0, 10, MOST.sell, 10];
  direction.value = buy ? "buy" : "sell";
  amountIn.value = Math.min(max, Math.max(min, Math.round(size / step) * step));
});

const presets = [
  { name: "等权", ratio: "1 ∶ 1", weight: 0.5, reserve: 100 },
  { name: "偏权", ratio: "2 ∶ 3", weight: 0.4, reserve: 100 },
  { name: "平方", ratio: "2 ∶ 1", weight: 2 / 3, reserve: 90 },
];

function applyPreset(preset: (typeof presets)[number]) {
  afterYearTax.value = false;
  chargeFee.value = false;
  direction.value = "buy";
  amountIn.value = 10;
  taoReserve.value = preset.reserve;
  alphaReserve.value = 1000;
  taoWeight.value = preset.weight;
}
</script>

<template>
  <figure class="diagram economy-lab">
    <strong>这笔兑换能拿到多少？</strong>
    <div class="presets compact weights" role="group" aria-label="切换 TAO 与 alpha 权重示例">
      <button
        v-for="preset in presets"
        :key="preset.name"
        type="button"
        :aria-pressed="
          taoReserve === preset.reserve && alphaReserve === 1000 && taoWeight === preset.weight
        "
        @click="applyPreset(preset)"
      >
        {{ preset.name }} <span>{{ preset.ratio }}</span>
        <i aria-hidden="true"><i :style="{ width: preset.weight * 100 + '%' }"></i></i>
      </button>
    </div>
    <label>
      池中 TAO 储备　{{ taoReserve }} TAO
      <input v-model.number="taoReserve" v-fill type="range" min="20" max="1000" step="10" />
    </label>
    <label>
      池中 alpha 储备　{{ alphaReserve }} alpha
      <input v-model.number="alphaReserve" v-fill type="range" min="200" max="10000" step="100" />
    </label>
    <label>
      权重　TAO {{ (taoWeight * 100).toFixed(1) }}%，alpha
      {{ ((1 - taoWeight) * 100).toFixed(1) }}%
      <input v-model.number="taoWeight" v-fill type="range" min="0.1" max="0.9" step="0.05" />
    </label>
    <fieldset>
      <legend>交易方向</legend>
      <div class="presets compact">
        <button type="button" :aria-pressed="direction === 'buy'" @click="setDirection('buy')">
          质押，买 alpha
        </button>
        <button type="button" :aria-pressed="direction === 'sell'" @click="setDirection('sell')">
          撤出，卖 alpha
        </button>
      </div>
    </fieldset>
    <label v-if="direction === 'buy'">
      投入数量　{{ amountIn }} TAO
      <input v-model.number="amountIn" v-fill type="range" min="1" :max="MOST.buy" step="1" />
    </label>
    <label v-else>
      卖出数量　{{ amountIn }} alpha
      <input v-model.number="amountIn" v-fill type="range" min="10" :max="MOST.sell" step="10" />
    </label>
    <label><input v-model="chargeFee" type="checkbox" /> 扣除输入侧兑换费（33 / 65,535）</label>
    <label>
      <input v-model="afterYearTax" type="checkbox" />
      先经历一年 18% 池税（双边储备同乘 0.82，现价不变、池深变浅）
    </label>

    <div aria-live="polite">
      <strong
        >换出 {{ state.amountOut.toFixed(4) }} {{ direction === "buy" ? "alpha" : "TAO" }}，价格冲击 {{ (state.slippage * 100).toFixed(2) }}%</strong
      >
      <svg :viewBox="`-8 -26 ${W + 16} ${H + 58}`" aria-hidden="true">
        <path :d="`M0 0V${H}H${W}`" class="axis" />
        <rect
          class="trade"
          :x="Math.min(before[0], after[0])"
          :y="Math.min(before[1], after[1])"
          :width="Math.abs(after[0] - before[0])"
          :height="Math.abs(after[1] - before[1])"
        />
        <polyline :points="curve" />
        <circle :cx="before[0]" :cy="before[1]" r="6" class="start" />
        <circle :cx="after[0]" :cy="after[1]" r="11" class="now" />
        <text y="-12">池中 alpha</text>
        <text :x="W" :y="H + 24" text-anchor="end">池中 TAO</text>
        <rect
          class="surface"
          :width="W"
          :height="H"
          @pointerdown="drag.pointerdown"
          @pointermove="drag.pointermove"
        />
      </svg>
      <small>左右拖动圆点。往右是投入 TAO，往左是卖出 alpha。色块的宽和高就是两边储备的变化。</small>
      <div class="reserves">
        <div
          v-for="[name, before, after] in [
            ['TAO', state.tao0, state.tao1] as const,
            ['alpha', state.alpha0, state.alpha1] as const,
          ]"
          :key="name"
        >
          <b
            >{{ name }}　{{ after > before ? "增加" : "减少" }}
            {{ Math.abs(after - before).toFixed(2) }}</b
          >
          <div class="level" v-for="(value, i) in [before, after]" :key="i">
            {{ i ? "成交后" : "成交前" }}
            <span><i :style="{ width: (value / Math.max(before, after)) * 100 + '%' }"></i></span>
            {{ value.toFixed(2) }}
          </div>
        </div>
        <small>每种资产各用一把尺，只比较同一组的上下两条。</small>
      </div>
    </div>
    <button type="button" @click="applyPreset(presets[0])">恢复等权示例</button>
    <details>
      <summary>查看手续费、成交均价和估值</summary>
      <p>交易前边际现价 <code>{{ state.spotBefore.toFixed(5) }} TAO / alpha</code>。</p>
      <p>
        中间过程：扣费 <code>{{ state.fee.toFixed(5) }}</code> 后净入池
        <code>d = {{ state.netIn.toFixed(5) }}</code>，幂指数
        <code>w_in / (1 − w_in) = {{ state.exponent.toFixed(3) }}</code>，输出侧留存比例
        <code>{{ (state.retainedRatio * 100).toFixed(2) }}%</code>。
      </p>
      <p>
        成交结果：换出
        <code>{{ state.amountOut.toFixed(4) }} {{ direction === "buy" ? "alpha" : "TAO" }}</code
        >，整笔均价
        <code>{{ state.effectivePrice.toFixed(5) }} TAO / alpha</code>（相对交易前现价冲击
        <code>{{ (state.slippage * 100).toFixed(2) }}%</code>），成交后新现价变为
        <code>{{ state.spotAfter.toFixed(5) }} TAO / alpha</code>。
      </p>
      <b v-if="afterYearTax">
        池税前后对照：边际现价保持 {{ preTaxCompare.spotBefore.toFixed(5) }} TAO / alpha
        不变，但同笔交易换出量从 {{ preTaxCompare.amountOut.toFixed(4) }} 降至
        {{ state.amountOut.toFixed(4) }} {{ direction === "buy" ? "alpha" : "TAO" }}。
      </b>
      <b v-else>
        市值兑现对照：假定池外流通 2,000 枚 alpha，按现价算账面市值为
        {{ state.paperMarketCap.toFixed(2) }} TAO；若一次性全部卖回池子，最多只能换出
        {{ state.extractableTao.toFixed(2) }} TAO（池中总共只有 {{ state.tao0.toFixed(2) }} TAO）。
      </b>
    </details>
    <figcaption>
      单笔固定权重实数模拟，忽略 <code>Q96</code> 幂函数 1 rao 向上保护舍入与单笔输入上限（1,000
      倍输入侧储备）。协议逐块注资会另调权重，见正文。
    </figcaption>
  </figure>
</template>

<style scoped>
svg {
  width: 100%;
  margin-top: 0.8rem;
}
polyline {
  fill: none;
  stroke: var(--ink);
  stroke-width: 2.5;
}
.axis {
  fill: none;
  stroke: var(--muted);
}
.trade {
  fill: color-mix(in srgb, var(--gray) 34%, transparent);
}
.start {
  fill: var(--vp-c-bg);
  stroke: var(--ink);
  stroke-width: 2.5;
}
.now {
  fill: var(--blue);
  stroke: var(--vp-c-bg);
  stroke-width: 3;
}
text {
  fill: var(--muted);
  font-size: 15px;
}
.surface {
  fill: transparent;
  cursor: ew-resize;
  touch-action: pan-y;
}
.weights i {
  display: block;
  height: 6px;
  background: var(--gray);
}
.weights button > i {
  margin: 6px 8px;
}
.weights i i {
  background: var(--blue);
}
.weights span {
  white-space: nowrap;
}
.level {
  display: grid;
  grid-template-columns: auto 1fr 9ch;
  align-items: center;
  gap: 0.5rem;
  text-align: right;
  margin-top: 0.35rem;
}
.reserves b {
  display: block;
  margin-top: 1rem;
}
.level span {
  background: var(--line);
}
.level i {
  display: block;
  height: 0.9rem;
  background: var(--ink);
}
.level:last-child i {
  background: var(--blue);
}
</style>
