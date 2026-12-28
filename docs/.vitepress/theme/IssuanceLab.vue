<script setup lang="ts">
import { computed, ref } from "vue";
import Blocks from "./Blocks.vue";
import { issuanceSchedule } from "./economy";
import { useSpring } from "./motion";
import type { Handle, Mark, Solid } from "./solids";

const DAY = 86_400_000;
const NOW = Date.UTC(2026, 11, 26); // 第 0 天，主网区块 9,805,628
const ISSUED = 11_871_744;
const CAP = 21_000_000;
// 已经发生的两点：2021-11-02 Nakamoto 带入 546,113 枚，2025-12-15 第一次减半
const PAST = [
  [(Date.UTC(2021, 10, 2) - NOW) / DAY, 546_113],
  [(Date.UTC(2025, 11, 15) - NOW) / DAY, CAP / 2],
  [0, ISSUED],
];
const END = 4700; // 图画到 2039 年底
const TIMES = ["一", "二", "三", "四", "五"];

const issued = ref(ISSUED);
const removed = ref(400);
const recycle = ref(false);

// 每次减半在第几天。被回收的 TAO 要重新发一遍，所以只有回收会拖慢计数。
function halvings(recycled: number) {
  const days = [PAST[1][0]];
  let [day, at] = [0, ISSUED];
  while (days.length < 5) {
    const { daysToNext, nextThreshold } = issuanceSchedule(at, recycled, "recycle");
    day += daysToNext ?? Infinity;
    days.push(day);
    at = nextThreshold;
  }
  return days;
}
// 发到这个数量是第几天，以及某一天发到多少
function dayOf(amount: number, recycled: number) {
  const past = PAST.findIndex(([, n]) => amount <= n);
  if (past >= 0) {
    const [[a, from], [b, to]] = [PAST[Math.max(0, past - 1)], PAST[Math.max(1, past)]];
    return a + ((b - a) * (amount - from)) / (to - from);
  }
  const { stage, dailyIssuanceAdvance } = issuanceSchedule(amount, recycled, "recycle");
  const ran = amount - Math.max(ISSUED, CAP * (1 - 1 / 2 ** stage!)); // 这一级里走了多少
  return (stage === 1 ? 0 : halvings(recycled)[stage! - 1]) + (ran && ran / dailyIssuanceAdvance);
}
function reach(recycled: number) {
  let [day, at] = [0, ISSUED];
  for (;;) {
    const { daysToNext, nextThreshold, dailyIssuanceAdvance } = issuanceSchedule(at, recycled, "recycle");
    if (daysToNext === null) return at; // 再也走不动
    if (day + daysToNext > END) return at + (END - day) * dailyIssuanceAdvance;
    [day, at] = [day + daysToNext, nextThreshold];
  }
}

const recycled = computed(() => (recycle.value ? removed.value : 0));
const most = computed(() => reach(recycled.value));
const amount = computed(() => Math.min(issued.value, most.value));
const state = computed(() => issuanceSchedule(amount.value, removed.value, recycle.value ? "recycle" : "burn"));
const next = computed(() => state.value.stage!);
const when = computed(() => halvings(recycled.value)[next.value]);
const late = computed(() => when.value - halvings(0)[next.value]);
const date = (day: number) => new Date(NOW + day * DAY).toISOString().slice(0, 10).split("-").map(Number);
const spell = (day: number) => date(day).map((n, i) => n + " " + "年月日"[i]).join(" ");
const wan = (n: number) => (n / 1e4).toLocaleString("en", { maximumFractionDigits: 1 }) + " 万";
const signed = (n: number) => (n < 0 ? "−" : "+") + Math.abs(n).toLocaleString();
const long = (days: number) => (days < 730 ? Math.round(days).toLocaleString() + " 天" : (days / 365.25).toFixed(1) + " 年");

// 左右是日期，高是每块发多少，所以正面的面积就是发出的 TAO。
const WIDE = 6.4;
const TALL = 2.4;
const DEEP = 1.3;
const X = (day: number) => ((day - PAST[0][0]) / (END - PAST[0][0]) - 0.5) * WIDE;
const drawn = useSpring(() => [removed.value, recycled.value, amount.value], 380);
const scene = computed(() => {
  const [off, back, at] = drawn.value;
  const slow = Math.max(0, back);
  const limit = Math.min(at, reach(slow));
  return {
    off: Math.max(0, off),
    ends: halvings(slow).map((day) => Math.min(day, END)),
    burn: halvings(0),
    front: dayOf(Math.max(PAST[0][1], limit), slow),
  };
});
const solids = computed(() => {
  const { off, ends, burn, front } = scene.value;
  const list: Solid[] = [];
  ends.forEach((end, n) => {
    const start = n ? ends[n - 1] : PAST[0][0];
    const [a, b] = [0, front].sort((p, q) => p - q).map((day) => Math.min(end, Math.max(start, day)));
    const tall = TALL / 2 ** n;
    [start, a, b, end].slice(1).forEach((to, i) => {
      const from = [start, a, b][i];
      const w = X(to) - X(from) - 0.02;
      const cut = from >= 0 ? Math.min(tall, (off / 7200) * TALL) : 0;
      const place = { x: X((from + to) / 2), z: 0, w: Math.max(0.01, w), d: DEEP };
      const shown = w > 0 ? 1 : 0;
      const ahead = from >= front - 1e-6;
      list.push({ key: `${n} step ${i}`, ...place, h: (tall - cut) * shown, blue: ahead ? 0 : 1, tone: ahead ? 0.5 : 0 });
      list.push({ key: `${n} off ${i}`, ...place, y: tall - cut, h: cut * shown, tone: 1 });
    });
  });
  // 前面的窄条：下一次减半比销毁时晚多少
  const [from, to] = [burn[next.value], ends[next.value]].map((day) => X(Math.min(day, END)));
  list.push({ key: "late", x: (from + to) / 2, z: DEEP / 2 + 0.25, w: Math.max(0.01, to - from), d: 0.28, h: to - from > 0.02 ? 0.09 : 0, tone: 1 });
  return list;
});
const lit = ref<string>();
const pointed = computed(() => {
  const n = parseInt(lit.value ?? "");
  if (isNaN(n)) return;
  const days = [PAST[0][0], ...halvings(recycled.value)];
  const end = days[n + 1] === Infinity ? "，此后不再减半" : `到 ${spell(days[n + 1])}`;
  return `第${TIMES[n]}级从 ${spell(days[n])}${end}，每块发 ${1 / 2 ** n} TAO。`;
});
const marks = computed((): Mark[] => {
  const { ends } = scene.value;
  const list: Mark[] = [];
  ends.forEach((end, n) => {
    const start = n ? ends[n - 1] : PAST[0][0];
    if (X(end) - X(start) < 0.7) return; // 太窄，写不下
    list.push({ key: "rate" + n, at: [X((start + end) / 2), TALL / 2 ** n, -DEEP / 2], text: n ? String(1 / 2 ** n) : "每块 1 TAO" });
    if (end < END)
      list.push({
        key: "end" + n,
        at: [X(end), 0, DEEP / 2 + 0.4],
        text: String(date(end)[0]),
        note: n === next.value && late.value > 30 ? `晚 ${long(late.value)}` : date(end)[1] + " 月",
        side: "bottom",
        blue: n === next.value,
      });
  });
  return list;
});
const handles = computed((): Handle[] => {
  const { front } = scene.value;
  const { stage } = issuanceSchedule(drawn.value[2], 0);
  const perDay = issued.value < ISSUED ? 7200 / 2 ** stage! : state.value.dailyIssuanceAdvance;
  return [
    {
      key: "front",
      at: [X(front), TALL / 2 ** stage!, DEEP / 2],
      along: [((X(1) - X(0)) * 1e4) / Math.max(perDay, 50), 0, 0],
      value: amount.value / 1e4,
      min: 55,
      max: most.value / 1e4,
      step: 1,
      name: "已发出的 TAO",
      text: `已发 ${wan(amount.value)}，约在 ${spell(dayOf(amount.value, recycled.value))}`,
    },
  ];
});
function reset() {
  issued.value = ISSUED;
  removed.value = 400;
  recycle.value = false;
}
</script>

<template>
  <figure class="lab">
    <strong>下一次减半在哪一天？</strong>
    <p class="result">
      <template v-if="when === Infinity">第{{ TIMES[next] }}次减半<b>不会到来</b></template>
      <template v-else>第{{ TIMES[next] }}次减半{{ next ? "约在" : "是" }} <b>{{ spell(when) }}</b></template>
      <small v-if="pointed">{{ pointed }}</small>
      <small v-else-if="when === Infinity">
        每天新发 {{ state.dailyGross.toLocaleString() }}，回收 {{ removed.toLocaleString() }}，已发数量停在 {{ wan(amount) }}。
      </small>
      <small v-else>
        {{ amount === ISSUED ? "" : "约 " }}{{ spell(dayOf(amount, recycled)) }}{{ amount === ISSUED ? "已发" : "发到" }}
        {{ wan(amount) }}，离门槛还差 {{ wan(state.gapToNext) }}<template v-if="late > 1">。回收让减半晚了 {{ long(late) }}</template>。
      </small>
    </p>
    <Blocks
      v-model:lit="lit"
      :solids="solids"
      :marks="marks"
      :handles="handles"
      :stage="[WIDE, TALL, DEEP + 0.5]"
      :yaw="-0.34"
      :pitch="0.42"
      :pad="[20, 34, 44]"
      alt="减半阶梯。左右是日期，每级的高度是每块新发的 TAO，正面的面积是发出的总量。蓝色已发，灰色未发，斜线是被移除的部分。"
      @drag="(_, value) => (issued = value * 1e4)"
    />
    <label class="dial">
      <span>每天移除</span>
      <input v-model.number="removed" v-fill type="range" min="0" max="3600" step="50" :aria-valuetext="`${removed} TAO`" />
      <output>{{ removed.toLocaleString() }} TAO</output>
    </label>
    <div class="choices" role="group" aria-label="移除的 TAO 怎样记账">
      <button type="button" :aria-pressed="!recycle" @click="recycle = false">销毁（现行）</button>
      <button type="button" :aria-pressed="recycle" @click="recycle = true">回收（旧规则）</button>
      <button type="button" class="back" @click="reset">复位</button>
    </div>
    <details>
      <summary>档位和两本账怎么算</summary>
      <p>
        档位：剩余比例 1 − {{ wan(amount) }} ÷ 2,100 万 = {{ (state.remainingShare * 100).toFixed(2) }}%，取倒数再求以 2 为底的对数，得
        {{ state.residual.toFixed(4) }}，向下取整为 {{ state.stage }}。每块发 1 ÷ 2<sup>{{ state.stage }}</sup> =
        {{ state.blockEmission }} TAO。
      </p>
      <p>
        每天的变化：余额总量 <code>Balances.TotalIssuance</code> {{ signed(state.dailyCirculatingNet) }}，减半计数
        <code>SubtensorModule.TotalIssuance</code> {{ signed(state.dailyIssuanceAdvance) }}。
      </p>
    </details>
    <figcaption>
      斜线是池税、根网注册费等移除的 TAO。销毁的仍算已发，回收的要重新发一遍。按每天 7,200 块连续推算，起点是 2021-11-02 的 Nakamoto。
    </figcaption>
  </figure>
</template>

<style scoped>
.lab {
  --tall-phone: 240px;
}
.lab .choices .back {
  margin: 0 -10px 0 auto;
  padding-inline: 10px;
  border: 0;
  text-decoration: underline;
  text-underline-offset: 3px;
}
@media (max-width: 720px) {
  .result b {
    display: block;
  }
  .lab .choices .back {
    flex: none;
  }
}
</style>
