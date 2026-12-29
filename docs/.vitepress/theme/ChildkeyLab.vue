<script setup lang="ts">
import { computed, ref } from "vue";
import Blocks from "./Blocks.vue";
import { useSpring } from "./motion";
import { useNarrow } from "./narrow";
import type { Handle, Mark, Solid } from "./solids";

const OWN = { 老陈: 1600, 小周: 300 };
const GATE = 1000;
const GROSS = 110; // 小周这一轮的毛分红
const MOST = 1300; // 全数对调，小周 1,600，老陈 300
const lent = ref(800);
const sameOwner = ref(false);
const narrow = useNarrow();
const parent = computed(() => OWN.老陈 - lent.value);
const child = computed(() => OWN.小周 + lent.value);
const passed = computed(() => child.value >= GATE);
const fromLent = computed(() => (GROSS * lent.value) / child.value); // 借来的权重对应的分红
const fee = computed(() => (sameOwner.value ? 0 : fromLent.value * 0.1));
const pools = computed(() => {
  const own = passed.value ? fromLent.value - fee.value : 0;
  return [
    { name: "老陈", gross: own, take: 0.1 },
    { name: "小周", gross: passed.value ? GROSS - own : 0, take: 0.05 },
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
  const all = OWN.小周 + b; // 分红和小周的横梁画得一样长，上下对齐就是按权重分
  const cut = OWN.小周 + take * all;
  const div = { h: 0.06 + 0.8 * on, blue: on, tone: on > 0.5 ? 0 : 0.5 };
  return [
    beam("keep", 0, 0, OWN.老陈 - b, { h: tall.value[0] }),
    beam("gone", 0, OWN.老陈 - b, OWN.老陈, { h: 0.08, tone: 0.5 }),
    beam("own", 1, 0, OWN.小周, { h: tall.value[1] }),
    beam("lent", 1, OWN.小周, OWN.小周 + b, { h: tall.value[1] }),
    beam("ownPay", 2, 0, OWN.小周, div),
    beam("fee", 2, OWN.小周, cut, { h: 0.8 * on, y: 0.3 * on, tone: 1 }),
    beam("lentPay", 2, on > 0.01 ? cut : OWN.小周, all, div),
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
  const cut = OWN.小周 + (fee.value / GROSS) * child.value;
  const split = [
    under("ownPay", OWN.小周 * 0.4, { text: f(GROSS - fromLent.value), note: "小周", blue: true }),
    under("fee", (OWN.小周 + cut) / 2, { text: f(fee.value), note: "抽成" }),
    under("lentPay", (cut + child.value) / 2, { text: f(fromLent.value - fee.value), note: "老陈", blue: true }),
  ].filter(({ key }) => key !== "fee" || fee.value);
  const rows = [["老陈", f(parent.value)], ["小周", f(child.value)], ["分红", passed.value ? f(GROSS) : "0"]];
  return [
    ...rows.map(([text, n], i): Mark => ({ key: "row" + i, at: [X(-70), 0.3, LANE[i]], text, note: narrow.value ? undefined : n, side: "left" })),
    { key: "gate", at: [X(GATE), 1.42, LANE[0] - 0.8], text: "门槛 1,000" },
    ...(passed.value ? split : [under("none", child.value / 2, { text: "没到门槛" })]),
  ];
});
const handles = computed((): Handle[] => [
  {
    key: "lent",
    at: [X(OWN.老陈 - size.value[0]), tall.value[0] + 0.1, LANE[0]],
    along: [-UNIT, 0, 0],
    value: lent.value,
    min: 0,
    max: MOST,
    step: 10,
    name: "拖动老陈借出的权重",
    text: `借出 ${f(lent.value)}，小周有 ${f(child.value)}，老陈剩 ${f(parent.value)}`,
  },
]);
</script>

<template>
  <figure class="lab childkey">
    <strong>老陈借出多少，小周才够门槛？</strong>
    <p class="result">
      借出 {{ f(lent) }}，小周有 <b>{{ f(child) }}</b>
      <small v-if="passed">过了 1,000 的门槛，还要排进前 K 名。老陈自己剩 {{ f(parent) }}，低于门槛。</small>
      <small v-else-if="parent < GATE">还差 {{ f(GATE - child) }}。老陈剩 {{ f(parent) }}，两人都不到门槛。</small>
      <small v-else>还差 {{ f(GATE - child) }}。老陈剩 {{ f(parent) }}，仍够门槛。</small>
    </p>
    <Blocks
      v-model:lit="lit"
      :solids="solids"
      :marks="marks"
      :handles="handles"
      :stage="[8.1, 1.2, 5.2]"
      :yaw="-0.15"
      :pitch="narrow ? 0.95 : 0.7"
      :pad="[narrow ? 8 : 32, 26, 36]"
      alt="三根横梁。前两根的长度是老陈和小周的投票权重，过了 1,000 的门槛就立起来。第三根是小周这一轮的分红，抽成切成斜线。"
      @drag="(_, value) => (lent = value)"
    />
    <label class="dial">
      <span>老陈借出的权重</span>
      <input v-model.number="lent" v-fill type="range" min="0" :max="MOST" step="10" :aria-valuetext="handles[0].text" />
      <output>{{ +((lent / OWN.老陈) * 100).toFixed(1) }}%</output>
    </label>
    <div class="choices">
      <button type="button" :aria-pressed="sameOwner" @click="sameOwner = !sameOwner">两把热钥匙同属一个 coldkey</button>
    </div>
    <p class="formula">
      <template v-if="passed">
        110 × {{ f(lent) }} ÷ {{ f(child) }} = {{ f(fromLent) }}，{{ sameOwner ? "同一 coldkey 不抽成" : `抽 10% 是 ${f(fee)}` }}。老陈
        {{ f(fromLent - fee) }}，小周 {{ f(GROSS - fromLent + fee) }}。
      </template>
      <template v-else>小周至少要借到 700，才能按本例取得普通许可并参加分红。</template>
    </p>
    <details>
      <summary>两份分红怎样进各自的质押池</summary>
      <p>再假设老陈的验证者抽成是 10%，小周是 5%，两边都不用补押金。剩下的按份额分给全池，验证者自己有份额时也参加。</p>
      <p v-for="pool in pools" :key="pool.name">
        {{ pool.name }}这边 {{ f(pool.gross) }} 枚，本人抽成 {{ f(pool.gross * pool.take) }}，全池分配
        {{ f(pool.gross * (1 - pool.take)) }}。
      </p>
    </details>
    <figcaption>代币一直在老陈名下，浅灰是借出权重后留下的位置。毛分红假设为 110 枚 alpha，不计根网质押和其他委托。</figcaption>
  </figure>
</template>

<style scoped>
figure.lab.childkey {
  --tall: 370px;
  --tall-phone: 250px;
}
</style>
