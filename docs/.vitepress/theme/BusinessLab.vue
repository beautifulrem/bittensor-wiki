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
  },
  {
    name: "矿工",
    subsidy: state.value.minerSubsidyUsd,
    sales: state.value.minerExternalUsd,
    cost: minerCostUsd.value,
  },
]);
const scale = computed(() =>
  Math.max(...accounts.value.map((a) => Math.max(a.subsidy + a.sales, a.cost))),
);

function applyRank(kind: "r20" | "r48" | "r60" | "r80") {
  if (kind === "r20") {
    priceSteps.value = 140;
    poolTao.value = 2000;
  } else if (kind === "r48") {
    priceSteps.value = 56;
    poolTao.value = 600;
  } else if (kind === "r60") {
    priceSteps.value = 39;
    poolTao.value = 500;
  } else {
    priceSteps.value = 15;
    poolTao.value = 200;
  }
}

function reset() {
  applyRank("r48");
  externalUsd.value = 0;
  ownerCostUsd.value = 25000;
  minerCostUsd.value = 45000;
  alphaHalved.value = false;
}
</script>

<template>
  <figure class="diagram economy-lab">
    <strong>子网 30 天经营收支模拟 · 协议补贴对比外部收入</strong>
    <div class="presets">
      <button
        type="button"
        :aria-pressed="priceSteps === 140 && poolTao === 2000"
        @click="applyRank('r20')"
      >
        前 20 名（0.0140 · 2,000 TAO 池）
      </button>
      <button
        type="button"
        :aria-pressed="priceSteps === 56 && poolTao === 600"
        @click="applyRank('r48')"
      >
        第 48 名基准（0.0056 · 600 TAO 池）
      </button>
      <button
        type="button"
        :aria-pressed="priceSteps === 39 && poolTao === 500"
        @click="applyRank('r60')"
      >
        第 60 名（0.0039 · 500 TAO 池）
      </button>
      <button
        type="button"
        :aria-pressed="priceSteps === 15 && poolTao === 200"
        @click="applyRank('r80')"
      >
        第 80 名（0.0015 · 200 TAO 池）
      </button>
    </div>
    <label>
      子网 alpha 现价　{{ (priceSteps / 10000).toFixed(4) }} TAO / alpha（固定 1 TAO = 165 美元）
      <input v-model.number="priceSteps" type="range" min="10" max="200" step="1" />
    </label>
    <label>
      兑换池 TAO 储备　{{ poolTao }} TAO
      <input v-model.number="poolTao" type="range" min="100" max="3000" step="100" />
    </label>
    <label>
      外部客户月实付总额（假设 80% 结给矿工机主、20% 归团队）　${{ externalUsd.toLocaleString() }}
      / 月
      <input v-model.number="externalUsd" type="range" min="0" max="120000" step="5000" />
    </label>
    <label>
      子网团队月研发与评测开支　${{ ownerCostUsd.toLocaleString() }} / 月
      <input v-model.number="ownerCostUsd" type="range" min="5000" max="80000" step="5000" />
    </label>
    <label>
      全体活跃矿工月硬件与电费总成本　${{ minerCostUsd.toLocaleString() }} / 月
      <input v-model.number="minerCostUsd" type="range" min="5000" max="120000" step="5000" />
    </label>
    <label>
      <input v-model="alphaHalved" type="checkbox" />
      模拟该子网发生首次 alpha 减半（参与者毛发放从 1 枚 / 块降至 0.5 枚 / 块）
    </label>
    <button type="button" @click="reset">恢复第 48 名基准</button>

    <div aria-live="polite">
      <div class="measures">
        <strong>谁的月收入还没越过成本线？</strong>
        <div v-for="a in accounts" :key="a.name">
          <b>{{ a.name }} · {{ a.subsidy + a.sales >= a.cost ? "已覆盖成本" : "尚有缺口" }}</b>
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
        <small>两条用同一美元刻度。竖线是各自的月成本，收入超过竖线的部分才是结余。</small>
      </div>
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
    </div>
    <figcaption>
      教学估算：假设每日卖盘后有协议买入或市场买盘把次日现价维持在同一水平；若无买盘承接，连续抛售会持续压低现价与池深，实际变现额会显著低于上值。
    </figcaption>
  </figure>
</template>

<style scoped>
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
