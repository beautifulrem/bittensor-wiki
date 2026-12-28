<script setup lang="ts">
import { computed, ref } from "vue";
import { simulateSubnetBusiness } from "./economy";

const priceSteps = ref(56); // 0.0056 TAO / alpha (SN17 第 48 名近似现价)
const poolTao = ref(600);
const externalUsd = ref(0);
const ownerCostUsd = ref(25000);
const minerCostUsd = ref(45000);
const alphaHalved = ref(false);

const state = computed(() =>
  simulateSubnetBusiness({
    spotPrice: priceSteps.value / 10000,
    poolTao: poolTao.value,
    taoUsd: 165,
    externalUsd: externalUsd.value,
    ownerCostUsd: ownerCostUsd.value,
    minerCostUsd: minerCostUsd.value,
    alphaHalved: alphaHalved.value,
  }),
);

const baseline = simulateSubnetBusiness({
  spotPrice: 0.0056,
  poolTao: 600,
  taoUsd: 165,
  externalUsd: 0,
  ownerCostUsd: 25000,
  minerCostUsd: 45000,
  alphaHalved: false,
});

const accounts = computed(() => [
  {
    name: "团队",
    subsidy: state.value.ownerSubsidyUsd,
    sales: state.value.ownerExternalUsd,
    cost: ownerCostUsd.value,
    net: state.value.ownerNetUsd,
  },
  {
    name: "矿工",
    subsidy: state.value.minerSubsidyUsd,
    sales: state.value.minerExternalUsd,
    cost: minerCostUsd.value,
    net: state.value.minerNetUsd,
  },
]);
const scale = computed(() =>
  Math.max(...accounts.value.map((a) => Math.max(a.subsidy + a.sales, a.cost))),
);

const ranks = [
  { label: "前 20 名", price: 140, pool: 2000 },
  { label: "第 48 名", price: 56, pool: 600 },
  { label: "第 60 名", price: 39, pool: 500 },
  { label: "第 80 名", price: 15, pool: 200 },
];

function applyRank(rank: (typeof ranks)[number]) {
  priceSteps.value = rank.price;
  poolTao.value = rank.pool;
}

function reset() {
  applyRank(ranks[1]);
  externalUsd.value = 0;
  ownerCostUsd.value = 25000;
  minerCostUsd.value = 45000;
  alphaHalved.value = false;
}
</script>

<template>
  <figure class="diagram economy-lab">
    <strong>子网跌到第 80 名，还够付电费吗？</strong>
    <div class="presets rank" role="group" aria-label="按排名切换价格和池深示例">
      <button
        v-for="rank in ranks"
        :key="rank.label"
        type="button"
        :aria-pressed="priceSteps === rank.price && poolTao === rank.pool"
        @click="applyRank(rank)"
      >
        {{ rank.label }}
      </button>
    </div>
    <label>
      每枚 alpha 价格　{{ (priceSteps / 10000).toFixed(4) }} TAO
      <input v-model.number="priceSteps" v-fill type="range" min="10" max="200" step="1" />
    </label>
    <label>
      兑换池 TAO 储备　{{ poolTao }} TAO
      <input v-model.number="poolTao" v-fill type="range" min="100" max="3000" step="100" />
    </label>
    <label>
      客户每月付款　${{ externalUsd.toLocaleString() }}
      <input v-model.number="externalUsd" v-fill type="range" min="0" max="120000" step="5000" />
    </label>
    <label>
      团队每月研发与评测　${{ ownerCostUsd.toLocaleString() }}
      <input v-model.number="ownerCostUsd" v-fill type="range" min="5000" max="80000" step="5000" />
    </label>
    <label>
      矿工每月硬件与电费　${{ minerCostUsd.toLocaleString() }}
      <input v-model.number="minerCostUsd" v-fill type="range" min="5000" max="120000" step="5000" />
    </label>
    <label>
      <input v-model="alphaHalved" type="checkbox" />
      模拟 alpha 减半（每块从 1 枚降至 0.5 枚）
    </label>

    <div aria-live="polite">
      <div class="measures">
        <div v-for="a in accounts" :key="a.name">
          <b
            >{{ a.name }}每月{{ a.net >= 0 ? "结余" : "还差" }} ${{
              Math.abs(Math.round(a.net)).toLocaleString()
            }}</b
          >
          <div class="segments" aria-hidden="true">
            <i :style="{ width: (a.subsidy / scale) * 100 + '%' }"></i>
            <i :style="{ width: (a.sales / scale) * 100 + '%' }"></i>
            <span :style="{ left: (a.cost / scale) * 100 + '%' }"></span>
          </div>
          <div class="legend">
            <span>补贴变现 ${{ Math.round(a.subsidy).toLocaleString() }}</span>
            <span>客户付款分成 ${{ Math.round(a.sales).toLocaleString() }}</span>
          </div>
        </div>
        <small
          >竖线为各自的月成本。按 30 天、1 TAO = 165 美元，客户付款的 80% 给矿工，20%
          归团队。</small
        >
      </div>
    </div>
    <button type="button" @click="reset">恢复第 48 名基准</button>
    <details>
      <summary>查看变现、开支和基准对照</summary>
      <p>
        中间过程（30 天共 {{ state.monthlyGrossAlpha.toLocaleString() }} 枚 alpha，按默认 18 / 41 /
        41 拆分）：团队每天分得 <code>{{ state.ownerDailyAlpha }}</code> 枚、矿工每天共分得
        <code>{{ state.minerDailyAlpha }}</code> 枚；每日合并卖盘按现价账面折合
        <code>{{ state.paperDailyTao.toFixed(2) }} TAO</code>，计入当日池深滑点后变现
        <code>{{ state.realizedDailyTao.toFixed(2) }} TAO</code>。
      </p>
      <p>
        子网团队月账：协议补贴变现
        <code>${{ Math.round(state.ownerSubsidyUsd).toLocaleString() }}</code>（账面
        <code>${{ Math.round(state.ownerPaperUsd).toLocaleString() }}</code>）+ 外部留成
        <code>${{ Math.round(state.ownerExternalUsd).toLocaleString() }}</code> − 固定开支
        <code>${{ ownerCostUsd.toLocaleString() }}</code> =
        <strong
          >{{ state.ownerNetUsd >= 0 ? "+" : "−" }}${{
            Math.abs(Math.round(state.ownerNetUsd)).toLocaleString()
          }}</strong
        >。
      </p>
      <p>
        全体矿工月账：协议补贴变现
        <code>${{ Math.round(state.minerSubsidyUsd).toLocaleString() }}</code>（账面
        <code>${{ Math.round(state.minerPaperUsd).toLocaleString() }}</code>）+ 外部结算
        <code>${{ Math.round(state.minerExternalUsd).toLocaleString() }}</code> − 硬件总成本
        <code>${{ minerCostUsd.toLocaleString() }}</code> =
        <strong
          >{{ state.minerNetUsd >= 0 ? "+" : "−" }}${{
            Math.abs(Math.round(state.minerNetUsd)).toLocaleString()
          }}</strong
        >。
      </p>
      <b>
        对照第 48 名零外部收入基准（团队 +${{
          Math.round(baseline.ownerNetUsd).toLocaleString()
        }}、矿工 +${{ Math.round(baseline.minerNetUsd).toLocaleString() }}）：{{
          state.ownerNetUsd >= 0 && state.minerNetUsd >= 0
            ? "当前参数下团队与矿工总体均可覆盖硬成本。"
            : "当前参数下至少一方入不敷出，若无外部订单补足，算力或评测将逐步流失。"
        }}
      </b>
    </details>
    <figcaption>
      教学估算：假设每日卖盘后有协议买入或市场买盘把次日现价维持在同一水平；若无买盘承接，连续抛售会持续压低现价与池深，实际变现额会显著低于上值。
    </figcaption>
  </figure>
</template>

<style scoped>
.diagram .presets.rank {
  grid-template-columns: repeat(4, minmax(0, 1fr));
}
@media (max-width: 420px) {
  .diagram .presets.rank {
    grid-template-columns: 1fr 1fr;
  }
}
.measures .segments {
  position: relative;
  overflow: visible;
  background: var(--line);
  margin: 0.65rem 0;
}
.segments span {
  position: absolute;
  inset-block: -0.32rem;
  border-left: 2px solid var(--ink);
  box-shadow: -1px 0 var(--vp-c-bg);
  transform: translateX(-1px);
}
</style>
