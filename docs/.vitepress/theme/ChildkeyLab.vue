<script setup lang="ts">
import { computed, ref } from "vue";
import Blocks from "./Blocks.vue";
import Dial from "./Dial.vue";
import { useSpring } from "./motion";
import { useNarrow } from "./narrow";
import type { Handle, Mark, Solid } from "./solids";

const OWN = { 父方: 1600, 子方: 300 };
const GATE = 1000;
const GROSS = 110; // 子方这一轮的毛分红
const MOST = 1300; // 全数对调，子方 1,600，父方 300
const lent = ref(800);
const sameOwner = ref(false);
const parent = computed(() => OWN.父方 - lent.value);
const child = computed(() => OWN.子方 + lent.value);
const passed = computed(() => child.value >= GATE);
const fromLent = computed(() => (GROSS * lent.value) / child.value); // 借来的权重对应的分红
const fee = computed(() => (sameOwner.value ? 0 : fromLent.value * 0.1));
const pools = computed(() => {
  const own = passed.value ? fromLent.value - fee.value : 0;
  return [
    { name: "父热钥甲", gross: own, take: 0.1 },
    { name: "子热钥乙", gross: passed.value ? GROSS - own : 0, take: 0.05 },
  ];
});
const f = (n: number) => (+n.toFixed(2)).toLocaleString();

const UNIT = 0.0047; // 一枚 alpha 的长度
const X = (n: number) => n * UNIT - 3.45;
const LANE = [-1.9, 0, 1.9];
const DEEP = 1.35;
const narrow = useNarrow(); // 窄屏从更高处看，三行名字才分得开
const size = useSpring(() => [lent.value], 800);
const tall = useSpring(() => [parent.value, child.value].map((n) => (n >= GATE ? 0.8 : 0.26)), 420);
const paid = useSpring(() => [passed.value ? 1 : 0, fee.value / GROSS], 380);
function beam(key: string, lane: number, from: number, to: number, look: Partial<Solid> & { h: number }): Solid {
  return { key, x: X((from + to) / 2), z: LANE[lane], w: Math.max(0.01, (to - from) * UNIT - 0.04), d: DEEP, ...look, h: to - from > 1 ? look.h : 0 };
}
const solids = computed((): Solid[] => {
  const [b] = size.value;
  const [on, take] = paid.value;
  const all = OWN.子方 + b; // 分红和子方的横梁画得一样长，上下对齐就是按权重分
  const cut = OWN.子方 + take * all;
  const div = { h: 0.06 + 0.8 * on, blue: on, tone: on > 0.5 ? 0 : 0.5 };
  return [
    beam("keep", 0, 0, OWN.父方 - b, { h: tall.value[0] }),
    beam("gone", 0, OWN.父方 - b, OWN.父方, { h: 0.08, tone: 0.5 }),
    beam("own", 1, 0, OWN.子方, { h: tall.value[1] }),
    beam("lent", 1, OWN.子方, OWN.子方 + b, { h: tall.value[1] }),
    beam("ownPay", 2, 0, OWN.子方, div),
    beam("fee", 2, OWN.子方, cut, { h: 0.8 * on, y: 0.3 * on, tone: 1 }),
    beam("lentPay", 2, on > 0.01 ? cut : OWN.子方, all, div),
    // 门框横跨两根横梁
    ...[LANE[0] - 0.8, LANE[1] + 0.8].map((z) => ({ key: "leg" + z, x: X(GATE), z, w: 0.12, d: 0.12, h: 1.3 })),
    { key: "gate", x: X(GATE), z: (LANE[0] + LANE[1]) / 2, w: 0.12, d: 3.5, h: 0.12, y: 1.3 },
  ];
});
const lit = ref<string>();
const marks = computed((): Mark[] => {
  const under = (key: string, n: number, look: Partial<Mark>): Mark => ({
    key, at: [X(n), 0, LANE[2] + DEEP / 2], text: "", side: "bottom", ...look,
  });
  const cut = OWN.子方 + (fee.value / GROSS) * child.value;
  const split = [
    under("ownPay", OWN.子方 * 0.4, { text: f(GROSS - fromLent.value), note: "子方", blue: true }),
    under("fee", (OWN.子方 + cut) / 2, { text: f(fee.value), note: "抽成" }),
    under("lentPay", (cut + child.value) / 2, { text: f(fromLent.value - fee.value), note: "父方", blue: true }),
  ].filter(({ key }) => key !== "fee" || fee.value);
  const rows = [["父方", f(parent.value)], ["子方", f(child.value)], ["分红", passed.value ? f(GROSS) : "0"]];
  return [
    ...rows.map(([text, n], i): Mark => ({ key: "row" + i, at: [X(-70), 0.3, LANE[i]], text, note: narrow.value ? undefined : n, side: "left" })),
    { key: "gate", at: [X(GATE), 1.42, LANE[0] - 0.8], text: "门槛 1,000" },
    ...(passed.value ? split : [under("none", child.value / 2, { text: "未达门槛" })]),
  ];
});
const handles = computed((): Handle[] => [
  {
    key: "lent",
    at: [X(OWN.父方 - size.value[0]), tall.value[0] + 0.1, LANE[0]],
    along: [-UNIT, 0, 0],
    value: lent.value,
    min: 0,
    max: MOST,
    step: 10,
    name: "拖动父热钥甲借出的权重",
    text: `借出 ${f(lent.value)}，子热钥乙有 ${f(child.value)}，父热钥甲剩 ${f(parent.value)}`,
  },
]);
</script>

<template>
  <figure class="lab childkey">
    <strong>父子热钥（childkey）权重借用与分账</strong>
    <p class="result">
      借出 {{ f(lent) }}，子热钥乙合计 <b>{{ f(child) }}</b>
      <small v-if="passed">已过 1,000 权重门槛（仍需排入前 K 名许可位）；父热钥甲余下 {{ f(parent) }}，低于门槛。</small>
      <small v-else-if="parent < GATE">距门槛还差 {{ f(GATE - child) }}；父热钥甲余下 {{ f(parent) }}，双方均未达门槛。</small>
      <small v-else>距门槛还差 {{ f(GATE - child) }}；父热钥甲余下 {{ f(parent) }}，仍高于门槛。</small>
    </p>
    <Blocks
      v-model:lit="lit"
      :solids="solids"
      :marks="marks"
      :handles="handles"
      :stage="[8.1, 1.2, 5.2]"
      :yaw="-0.15"
      :pitch="narrow ? 0.95 : 0.7"
      :pad="[narrow ? 8 : 32, 26, narrow ? 50 : 40]"
      alt="三根横梁。前两根表示父热钥甲与子热钥乙的投票权重，跨过 1,000 门槛后升起；第三根表示子热钥乙本轮的毛分红，斜线部分为子方抽成。"
      @drag="(_, value) => (lent = value)"
    />
    <Dial v-model="lent" name="父热钥甲借出的权重" :max="MOST" :step="10" :text="`${+((lent / OWN.父方) * 100).toFixed(1)}%`" :spoken="handles[0].text" />
    <div class="choices">
      <button type="button" :aria-pressed="sameOwner" @click="sameOwner = !sameOwner">两个 hotkey 同属一个 coldkey</button>
    </div>
    <p class="formula">
      <template v-if="passed">
        110 × {{ f(lent) }} ÷ {{ f(child) }} = {{ f(fromLent) }}，{{ sameOwner ? "同一 coldkey 免收子热钥抽成" : `子方抽 10% 得 ${f(fee)}` }}。父热钥甲分到
        {{ f(fromLent - fee) }}，子热钥乙分到 {{ f(GROSS - fromLent + fee) }}。
      </template>
      <template v-else>本例中子热钥乙至少要借入 700 权重，才能达到 1,000 权重门槛并参与分红。</template>
    </p>
    <details>
      <summary>两份分红进入各自质押池后的二次分配</summary>
      <p>设父热钥甲的验证者抽成为 10%，子热钥乙为 5%，且两边都无需回补押金，扣完抽成后按持仓比例分给池内质押者（验证者自持份额同样按比例分）。</p>
      <p v-for="pool in pools" :key="pool.name">
        {{ pool.name }}池入账 {{ f(pool.gross) }} 枚，验证者抽成 {{ f(pool.gross * pool.take) }}，池内质押者共分
        {{ f(pool.gross * (1 - pool.take)) }}。
      </p>
    </details>
    <figcaption>质押代币始终留在父热钥甲名下，浅灰段表示借出权重后的原位。毛分红设为 110 枚 alpha，不计根网质押与其他子热钥借用。</figcaption>
  </figure>
</template>

<style scoped>
figure.lab.childkey {
  --tall: 370px;
  --tall-phone: 250px;
}
</style>
