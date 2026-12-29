<script setup lang="ts">
import { computed, ref } from "vue";
import Blocks from "./Blocks.vue";
import Dial from "./Dial.vue";
import { simulateSubnetBusiness } from "./economy";
import { useSpring } from "./motion";
import { useNarrow } from "./narrow";
import type { Handle, Mark, Solid } from "./solids";

// 各名次的示例：现价是 TAO / alpha，池深是 TAO
const RANKS = [
  { name: "48 名", price: 0.0056, pool: 600 },
  { name: "60 名", price: 0.0039, pool: 500 },
  { name: "80 名", price: 0.0015, pool: 200 },
];
const TOP = 110_000;
const customers = ref(0);
const ownerCost = ref(25_000);
const minerCost = ref(45_000);
const halved = ref(false);
const narrow = useNarrow();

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
const asked = computed(() => plots.value[2]); // 标题问的第 80 名
// 还不够开支的名次各要多少，超出滑杆的单独说
const wanting = computed(() => {
  const text = (list: typeof plots.value) => list.map(({ name, need }) => `第 ${name}需 ${usd(Math.ceil(need))}`).join("，");
  const unpaid = plots.value.filter((plot) => !plot.paid);
  const [near, far] = [unpaid.filter(({ need }) => need <= TOP), unpaid.filter(({ need }) => need > TOP)];
  return [near.length ? text(near) + " 方可双向收支平衡。" : "", far.length ? text(far) + "（超出当前滑杆上限）。" : ""].join("");
});
const short = ({ ownerNetUsd, minerNetUsd }: (typeof plots.value)[number]) =>
  ownerNetUsd >= 0 ? "矿工亏损" : minerNetUsd >= 0 ? "团队亏损" : "双向亏损";
const usd = (n: number) => (n < -0.5 ? "−$" : "$") + Math.abs(Math.round(n)).toLocaleString();

// 三块地用同一把美元尺子。每块地后排是矿工，前排是团队，左边是收入，右边是成本。
const TALL = 1.55 / 1e5; // 每美元的高度
const X = (i: number) => -0.95 + i * 1.85;
const ROWS = [
  { key: "miner", name: "矿工", z: -0.52, share: 0.8 },
  { key: "owner", name: "团队", z: 0.52, share: 0.2 },
];
const SOURCE = -2.85;
const paying = useSpring(() => [customers.value], 800);
const drawn = useSpring(() => [
  minerCost.value,
  ownerCost.value,
  ...plots.value.flatMap((plot) => [plot.minerSubsidyUsd, plot.ownerSubsidyUsd]),
], 420);
const solids = computed(() => {
  const [pay, ...rest] = [...paying.value, ...drawn.value].map((n) => Math.max(0, n) * TALL);
  const [costs, subsidies] = [rest.slice(0, 2), rest.slice(2)];
  const list: Solid[] = [
    { key: "pay", x: SOURCE, z: 0.52, w: 0.7, d: 0.7, h: Math.max(0.02, pay) },
    { key: "track", x: SOURCE, z: 0.1, w: 0.7, d: 0.1, h: TOP * TALL, tone: 0.5 }, // 客户付款能升到的高度
  ];
  RANKS.forEach((_, i) =>
    ROWS.forEach(({ key, z, share }, j) => {
      const [subsidy, sales, cost] = [subsidies[i * 2 + j], pay * share, costs[j]];
      const place = { z, w: 0.78, d: 0.9 };
      const left = { ...place, x: X(i) - 0.4 };
      list.push({ key: `${i} ${key} subsidy`, ...left, h: subsidy, blue: 1 });
      list.push({ key: `${i} ${key} sales`, ...left, y: subsidy, h: sales });
      list.push({ key: `${i} ${key} gap`, ...left, y: subsidy + sales, h: Math.max(0, cost - subsidy - sales), tone: 1 });
      list.push({ key: `${i} ${key} cost`, ...place, x: X(i) + 0.4, h: cost, tone: 0.5 });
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
  return `第 ${plot.name}${name}：补贴变现 ${usd(subsidy)}，客户分成 ${usd(sales)}，扣除月成本后${net < 0 ? "亏损" : "结余"} ${usd(Math.abs(net))}。`;
});
const marks = computed((): Mark[] => [
  { key: "pay", at: [SOURCE, 0, 0.95], text: "客户付款", note: usd(customers.value), side: "bottom" },
  // 每个名次够开支的那一刻，标在立尺上
  ...plots.value
    .filter(({ need }) => need > 0 && need <= TOP)
    .map(({ name, need, paid }): Mark => ({ key: "need " + name, at: [SOURCE - 0.35, need * TALL, 0.15], text: name, note: narrow.value ? undefined : usd(Math.ceil(need)), side: "left", blue: paid })),
  ...plots.value.map((plot, i): Mark => ({
    key: plot.name,
    at: [X(i), 0, 0.95],
    text: plot.name,
    note: plot.paid ? "收支平衡" : short(plot),
    side: "bottom",
    blue: plot.paid,
  })),
  ...ROWS.map(({ key, name, z }): Mark => ({ key, at: [X(2) + 0.88, z < 0 ? 0.5 : 0.2, z], text: name, side: "right" })),
]);
const handles = computed((): Handle[] => [
  {
    key: "source",
    at: [SOURCE, paying.value[0] * TALL + 0.06, 0.52],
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
    <strong>第 48、60、80 名子网的补贴变现与外部订单平衡线</strong>
    <p class="result">
      <span>{{ customers ? `客户月付 ${usd(customers)}` : "无外部订单" }}，</span><template v-if="asked.paid"><b>第 80 名亦达收支平衡</b></template
      ><template v-else>第 80 名{{ { 双向亏损: "团队与矿工均亏损", 团队亏损: "团队未回本", 矿工亏损: "矿工未回本" }[short(asked)] }}</template>
      <small>{{ pointed ?? (wanting || "三档排名的团队与矿工收入均已覆盖月度成本。") }}</small>
    </p>
    <Blocks
      v-model:lit="lit"
      :solids="solids"
      :marks="marks"
      :handles="handles"
      :stage="[6.6, 2.2, 1.94]"
      :yaw="-0.3"
      :pitch="0.36"
      :pad="[24, 6, 42]"
      alt="左侧立尺表示客户月付款及各名次收支平衡点。右侧三组分别对应第 48、60、80 名，每组后排为矿工、前排为团队；左柱下方为补贴变现、上方为客户收入，右柱为月成本，斜线为月度缺口。"
      @drag="(_, value) => (customers = value)"
    />
    <Dial v-model="customers" name="客户每月付款" :max="TOP" :step="1000" :text="usd(customers)" />
    <div class="choices" role="group" aria-label="每块发给参与者的 alpha">
      <button type="button" :aria-pressed="!halved" @click="halved = false">每块 1 枚 alpha</button>
      <button type="button" :aria-pressed="halved" @click="halved = true">减半后 0.5 枚</button>
    </div>
    <details>
      <summary>调整运营成本与三档排名收支明细</summary>
      <Dial v-model="minerCost" name="矿工月成本" :min="5000" :max="120000" :step="5000" :text="usd(minerCost)" />
      <Dial v-model="ownerCost" name="团队月成本" :min="5000" :max="40000" :step="5000" :text="usd(ownerCost)" />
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
      每组左柱为月度收入（上方深色段为客户付款），右柱为月度成本，斜线为收支缺口。1&nbsp;TAO 按 165 美元折算，外部收入按矿工 80%、团队 20% 切分；模型假设每日抛售变现后有等量买盘补回池深，否则实际变现额更低。
    </figcaption>
  </figure>
</template>

<style scoped>
.vp-doc figure.lab {
  --tall: 366px;
  --tall-phone: 212px;
}
</style>
