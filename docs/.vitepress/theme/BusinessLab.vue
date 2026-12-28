<script setup lang="ts">
import { computed, ref } from "vue";
import Blocks from "./Blocks.vue";
import { simulateSubnetBusiness } from "./economy";
import { useSpring } from "./motion";
import type { Handle, Mark, Solid } from "./solids";

// 各名次的示例：现价是 TAO / alpha，池深是 TAO
const RANKS = [
  { name: "80 名", price: 0.0015, pool: 200 },
  { name: "60 名", price: 0.0039, pool: 500 },
  { name: "48 名", price: 0.0056, pool: 600 },
  { name: "20 名", price: 0.014, pool: 2000 },
];
const TOP = 80_000;
const customers = ref(0);
const ownerCost = ref(25_000);
const minerCost = ref(45_000);
const halved = ref(false);

const plots = computed(() =>
  RANKS.map((rank) => {
    const book = simulateSubnetBusiness({
      spotPrice: rank.price,
      poolTao: rank.pool,
      taoUsd: 165,
      externalUsd: customers.value,
      ownerCostUsd: ownerCost.value,
      minerCostUsd: minerCost.value,
      alphaHalved: halved.value,
    });
    // 两边都够开支时，客户每月至少要付多少
    const need = Math.max(0, (ownerCost.value - book.ownerSubsidyUsd) / 0.2, (minerCost.value - book.minerSubsidyUsd) / 0.8);
    return { ...rank, ...book, need, paid: book.ownerNetUsd >= 0 && book.minerNetUsd >= 0 };
  }),
);
const worst = computed(() => plots.value.find((plot) => plot.paid));
const nearest = computed(() => plots.value.filter((plot) => !plot.paid).at(-1));
const usd = (n: number) => (n < -0.5 ? "−$" : "$") + Math.abs(Math.round(n)).toLocaleString();

// 四块地用同一把美元尺子。每块地后排是矿工，前排是团队，左边是收入，右边是成本。
const TALL = 1.08 / 1e5; // 每美元的高度
const X = (i: number) => -1.46 + i * 1.34;
const ROWS = [
  { key: "miner", name: "矿工", z: -0.44, share: 0.8 },
  { key: "owner", name: "团队", z: 0.44, share: 0.2 },
];
const SOURCE = -2.78;
const paying = useSpring(() => [customers.value], 800);
const drawn = useSpring(() => [
  minerCost.value,
  ownerCost.value,
  ...plots.value.flatMap((plot) => [plot.minerSubsidyUsd, plot.ownerSubsidyUsd]),
], 420);
const solids = computed(() => {
  const [pay, ...rest] = [...paying.value, ...drawn.value].map((n) => Math.max(0, n) * TALL);
  const [costs, subsidies] = [rest.slice(0, 2), rest.slice(2)];
  const list: Solid[] = [{ key: "pay", x: SOURCE, z: 0.44, w: 0.62, d: 0.76, h: Math.max(0.02, pay) }];
  RANKS.forEach((_, i) =>
    ROWS.forEach(({ key, z, share }, j) => {
      const [subsidy, sales, cost] = [subsidies[i * 2 + j], pay * share, costs[j]];
      const place = { z, w: 0.58, d: 0.76 };
      const left = { ...place, x: X(i) - 0.3 };
      list.push({ key: `${i} ${key} subsidy`, ...left, h: subsidy, blue: 1 });
      list.push({ key: `${i} ${key} sales`, ...left, y: subsidy, h: sales });
      list.push({ key: `${i} ${key} gap`, ...left, y: subsidy + sales, h: Math.max(0, cost - subsidy - sales), tone: 1 });
      list.push({ key: `${i} ${key} cost`, ...place, x: X(i) + 0.3, h: cost, tone: 0.5 });
    }),
  );
  return list;
});
const lit = ref<string>();
const pointed = computed(() => {
  const [i, who] = lit.value?.split(" ") ?? [];
  const plot = who && plots.value[+i];
  if (!plot) return;
  const [name, subsidy, sales, net] =
    who === "miner"
      ? ["矿工", plot.minerSubsidyUsd, plot.minerExternalUsd, plot.minerNetUsd]
      : ["团队", plot.ownerSubsidyUsd, plot.ownerExternalUsd, plot.ownerNetUsd];
  return `第 ${plot.name}的${name}：补贴 ${usd(subsidy)}，客户 ${usd(sales)}，付完成本${net < 0 ? "缺" : "余"} ${usd(Math.abs(net))}。`;
});
const marks = computed((): Mark[] => [
  { key: "pay", at: [SOURCE, 0, 0.85], text: "客户付款", note: usd(customers.value), side: "bottom" },
  ...plots.value.map((plot, i): Mark => ({
    key: plot.name,
    at: [X(i), 0, 0.85],
    text: plot.name,
    note: plot.paid ? "都够" : plot.ownerNetUsd >= 0 ? "矿工缺" : plot.minerNetUsd >= 0 ? "团队缺" : "都缺",
    side: "bottom",
    blue: plot.paid,
  })),
  ...ROWS.map(({ key, name, z }): Mark => ({ key, at: [X(3) + (z < 0 ? 0.8 : 0.6), z < 0 ? 0.3 : 0.12, z], text: name, side: "right" })),
]);
const handles = computed((): Handle[] => [
  {
    key: "source",
    at: [SOURCE, paying.value[0] * TALL + 0.06, 0.44],
    along: [0, TALL, 0],
    value: customers.value,
    min: 0,
    max: TOP,
    step: 1000,
    name: "客户每月付款",
    text: usd(customers.value),
  },
]);
</script>

<template>
  <figure class="lab">
    <strong>子网跌到第 80 名，还付得起成本吗？</strong>
    <p class="result">
      <span>客户每月付 {{ usd(customers) }}，</span><template v-if="worst"><b>第 {{ worst.name }}</b>也够开支</template
      ><template v-else><b>四个名次</b>都不够</template>
      <small v-if="pointed">{{ pointed }}</small>
      <small v-else-if="nearest">第 {{ nearest.name }}要客户付到 {{ usd(Math.ceil(nearest.need)) }}，团队和矿工才都够。</small>
      <small v-else>四个名次的团队和矿工都付得起成本。</small>
    </p>
    <Blocks
      v-model:lit="lit"
      :solids="solids"
      :marks="marks"
      :handles="handles"
      :stage="[6.2, 2.84, 1.76]"
      :yaw="-0.3"
      :pitch="0.36"
      :pad="[24, 4, 46]"
      alt="四块地，每块后排是矿工、前排是团队。每对积木左边是收入，下面一截是补贴，上面一截是客户付的，右边是成本，斜线是每月的缺口。"
      @drag="(_, value) => (customers = value)"
    />
    <label class="dial">
      <span>客户每月付款</span>
      <input v-model.number="customers" v-fill type="range" min="0" :max="TOP" step="1000" :aria-valuetext="usd(customers)" />
      <output>{{ usd(customers) }}</output>
    </label>
    <div class="choices" role="group" aria-label="每块发给参与者的 alpha">
      <button type="button" :aria-pressed="!halved" @click="halved = false">每块 1 枚 alpha</button>
      <button type="button" :aria-pressed="halved" @click="halved = true">减半后 0.5 枚</button>
    </div>
    <details>
      <summary>改成本，看四个名次的账</summary>
      <label class="dial">
        <span>矿工月成本</span>
        <input v-model.number="minerCost" v-fill type="range" min="5000" max="120000" step="5000" :aria-valuetext="usd(minerCost)" />
        <output>{{ usd(minerCost) }}</output>
      </label>
      <label class="dial">
        <span>团队月成本</span>
        <input v-model.number="ownerCost" v-fill type="range" min="5000" max="80000" step="5000" :aria-valuetext="usd(ownerCost)" />
        <output>{{ usd(ownerCost) }}</output>
      </label>
      <table>
        <thead>
          <tr><th>名次</th><th>现价</th><th>池深</th><th>团队结余</th><th>矿工结余</th></tr>
        </thead>
        <tbody>
          <tr v-for="plot in plots" :key="plot.name">
            <td>第 {{ plot.name }}</td>
            <td>{{ plot.price }}</td>
            <td>{{ plot.pool }}</td>
            <td>{{ usd(plot.ownerNetUsd) }}</td>
            <td>{{ usd(plot.minerNetUsd) }}</td>
          </tr>
        </tbody>
      </table>
    </details>
    <figcaption>
      每对积木左边是收入，上面一截是客户付的，右边是成本，斜线是缺口。1&nbsp;TAO 按 165 美元算，客户付款 80% 给矿工，20% 归团队。假设每天卖出后有买盘把池子补回原样，否则收入更低。
    </figcaption>
  </figure>
</template>

<style scoped>
.vp-doc figure.lab {
  --tall-phone: 216px;
}
.VPDoc .vp-doc .lab table {
  display: table;
  width: 100%;
}
.VPDoc .vp-doc .lab table tr > :nth-child(n) {
  min-width: 0;
  padding: 9px 6px 9px 0;
  background: none;
  box-shadow: none;
}
@media (max-width: 720px) {
  .result span {
    display: block;
  }
}
</style>
