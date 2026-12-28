<script setup lang="ts">
import { computed, ref } from "vue";
import { simulatePool } from "./economy";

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

function applyPreset(kind: "equal" | "skew40" | "square") {
  afterYearTax.value = false;
  chargeFee.value = false;
  direction.value = "buy";
  amountIn.value = 10;
  if (kind === "equal") {
    taoReserve.value = 100;
    alphaReserve.value = 1000;
    taoWeight.value = 0.5;
  } else if (kind === "skew40") {
    taoReserve.value = 100;
    alphaReserve.value = 1000;
    taoWeight.value = 0.4;
  } else {
    taoReserve.value = 90;
    alphaReserve.value = 1000;
    taoWeight.value = 2 / 3;
  }
}

function reset() {
  applyPreset("equal");
}
</script>

<template>
  <figure class="diagram economy-lab">
    <strong>带权 AMM 兑换池 · 滑点、池税与市值兑现实验</strong>
    <div class="presets">
      <button
        type="button"
        :aria-pressed="taoReserve === 100 && alphaReserve === 1000 && taoWeight === 0.5"
        @click="applyPreset('equal')"
      >
        等权基准（50% ∶ 50%）
      </button>
      <button
        type="button"
        :aria-pressed="taoReserve === 100 && alphaReserve === 1000 && taoWeight === 0.4"
        @click="applyPreset('skew40')"
      >
        偏权现价例（40% ∶ 60%）
      </button>
      <button
        type="button"
        :aria-pressed="
          taoReserve === 90 && alphaReserve === 1000 && Math.abs(taoWeight - 2 / 3) < 1e-6
        "
        @click="applyPreset('square')"
      >
        平方手算例（2/3 ∶ 1/3）
      </button>
    </div>
    <label>
      池中 TAO 储备　{{ taoReserve }} TAO
      <input v-model.number="taoReserve" type="range" min="20" max="1000" step="10" />
    </label>
    <label>
      池中 alpha 储备　{{ alphaReserve }} alpha
      <input v-model.number="alphaReserve" type="range" min="200" max="10000" step="100" />
    </label>
    <label>
      TAO 侧权重 <code>w_TAO</code>　{{ (taoWeight * 100).toFixed(1) }}%（alpha 侧
      {{ ((1 - taoWeight) * 100).toFixed(1) }}%）
      <input v-model.number="taoWeight" type="range" min="0.1" max="0.9" step="0.05" />
    </label>
    <fieldset>
      <legend>交易方向</legend>
      <div class="presets">
        <button type="button" :aria-pressed="direction === 'buy'" @click="setDirection('buy')">
          用 TAO 买 alpha（质押）
        </button>
        <button type="button" :aria-pressed="direction === 'sell'" @click="setDirection('sell')">
          卖 alpha 换 TAO（撤出）
        </button>
      </div>
    </fieldset>
    <label v-if="direction === 'buy'">
      投入数量　{{ amountIn }} TAO
      <input v-model.number="amountIn" type="range" min="1" max="200" step="1" />
    </label>
    <label v-else>
      卖出数量　{{ amountIn }} alpha
      <input v-model.number="amountIn" type="range" min="10" max="2000" step="10" />
    </label>
    <label><input v-model="chargeFee" type="checkbox" /> 扣除输入侧兑换费（33 / 65,535）</label>
    <label>
      <input v-model="afterYearTax" type="checkbox" />
      先经历一年 18% 池税（双边储备同乘 0.82，现价不变、池深变浅）
    </label>
    <button type="button" @click="reset">恢复等权示例</button>

    <div aria-live="polite">
      <div class="reserves">
        <strong>这笔交易怎样改变池子？</strong>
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
      <p>
        交易前池状态：有效储备 <code>{{ state.tao0.toFixed(2) }} TAO</code> 与
        <code>{{ state.alpha0.toFixed(2) }} alpha</code>，边际现价
        <code>{{ state.spotBefore.toFixed(5) }} TAO / alpha</code>。
      </p>
      <p>
        中间过程：扣费 <code>{{ state.fee.toFixed(5) }}</code> 后净入池
        <code>d = {{ state.netIn.toFixed(5) }}</code>，幂指数
        <code>w_in / (1 − w_in) = {{ state.exponent.toFixed(3) }}</code>，输出侧留存比例
        <code>{{ (state.retainedRatio * 100).toFixed(2) }}%</code>。
      </p>
      <p>
        成交结果：换出
        <code>{{ state.amountOut.toFixed(4) }} {{ direction === "buy" ? "alpha" : "TAO" }}</code
        >，整笔均价 <code>{{ state.effectivePrice.toFixed(5) }} TAO / alpha</code>（相对买前现价冲击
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
    </div>
    <figcaption>
      单笔固定权重实数模拟，忽略 <code>Q96</code> 幂函数 1 rao 向上保护舍入与单笔输入上限（1,000
      倍输入侧储备）。协议逐块注资会另调权重，见正文。
    </figcaption>
  </figure>
</template>

<style scoped>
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
  background: var(--slate);
}
.level:last-child i {
  background: var(--blue);
}
</style>
