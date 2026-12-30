<script setup lang="ts">
import { computed, ref, watch } from "vue";
import Blocks from "./Blocks.vue";
import { useSpring } from "./motion";
import { useNarrow } from "./narrow";
import type { Handle, Mark, Solid } from "./solids";

const SEATS = 64;
const DAY = 7200; // 一天评一次分，刚好错过上次
const NEWCOMER = 41; // 甲坐的席位
const SHIELDS = [5000, 8000]; // 默认免疫期，以及比评分周期更长的一种
const shield = ref(SHIELDS[0]);
const now = ref(3000);
const hours = (blocks: number) => (blocks / 300).toFixed(1);

interface Seat {
  uid: number;
  born: number; // 注册在第几块，甲在第 0 块
  emission: number; // 上一轮的排放
}
// 老席位的排放是示意，多数人拿得少，少数人拿得多
let seed = 11;
const start: Seat[] = Array.from({ length: SEATS }, (_, uid) => {
  seed = (seed * 48271) % 2147483647;
  return uid === NEWCOMER ? { uid, born: 0, emission: 0 } : { uid, born: -9000 - uid, emission: 0.1 + 1.5 * (seed / 2147483647) ** 4 };
});
const arrivals = ref<number[]>([]); // 每个新人在第几块到
const left = (born: number, block = now.value) => shield.value + born - block;
// 老席位多于 10 个就在里面选，否则选新席位。排放最低的先走，相同则注册早的先走，再相同则编号小的先走。
// UID 0 归子网主，受保护。
function leaves(seats: Seat[], block: number) {
  const [old, fresh] = [true, false].map((done) => seats.filter(({ uid, born }) => uid && left(born, block) <= 0 === done));
  return (old.length > 10 ? old : fresh).sort((a, b) => a.emission - b.emission || a.born - b.born || a.uid - b.uid)[0].uid;
}
const state = computed(() => {
  const seats = [...start];
  let lost: number | undefined; // 甲在第几块被换掉
  let taken: number | undefined; // 最近一个新人坐了哪一席
  let last: number | undefined; // 他在第几块到
  // 满一天，甲和这之前来的新人都拿到第一次评分
  const grade = (block: number) => {
    if (block < DAY) return;
    for (const seat of seats) if (seat.born >= 0 && seat.born < DAY) seats[seat.uid] = { ...seat, emission: 0.62 };
  };
  for (const block of arrivals.value) {
    if (block > now.value) continue;
    grade(block);
    [taken, last] = [leaves(seats, block), block];
    if (taken === NEWCOMER && lost === undefined) lost = block;
    seats[taken] = { uid: taken, born: block, emission: 0 };
  }
  grade(now.value);
  return { seats, lost, taken, last, next: leaves(seats, now.value) };
});
const who = (uid: number) => (uid === NEWCOMER && state.value.lost === undefined ? `甲（UID ${uid}）` : ` UID ${uid} `);
function arrive() {
  arrivals.value = [...arrivals.value.filter((block) => block <= now.value), now.value];
}
watch(shield, () => (arrivals.value = []));

function jiaStatus() {
  if (now.value < DAY) return left(0) > 0 ? `甲还剩 ${hours(left(0))} 小时免疫期` : "甲也已过免疫期";
  return shield.value > DAY ? "免疫期覆盖了首次评分结算，甲已拿到排放" : `甲已拿到首次评分，但中途曾有 ${hours(DAY - shield.value)} 小时失去免疫保护`;
}

function reason(target: Seat, lost?: number) {
  if (lost !== undefined) return `甲已在第 ${hours(lost)} 小时被新节点顶替。`;
  const fallback = "已过免疫期的旧席位不足 11 个（触发保留下限），改为在免疫期内按排放与注册先后淘汰";
  if (target.uid === NEWCOMER) {
    if (left(0) > 0) return `${fallback}。`;
    return now.value < DAY ? "甲已过免疫期，且首次评分尚未结算（当前排放为 0）。" : "甲已过免疫期，且当前排放在已过免疫期的席位中最低。";
  }
  const why = left(target.born) > 0 ? fallback : "该席位在已过免疫期的节点中排放最低";
  return `${why}；${jiaStatus()}。`;
}

// 刚来过人就报结果，否则报现在来人会怎样。小字说下一个轮到谁。
const told = computed(() => {
  const { seats, lost, taken, last, next } = state.value;
  if (last === now.value) {
    const then = `下一笔新注册将替换${who(next).trimEnd()}。`;
    return lost === last && taken === NEWCOMER
      ? { text: "", blue: "甲被淘汰，席位转归新节点", more: `UID ${NEWCOMER} 改绑新 hotkey，原注册费不退。${then}` }
      : { text: `UID ${taken} 被淘汰，席位转归新节点`, blue: "", more: `UID 编号保留，历史权重记录清零。${then}` };
  }
  const newcomerNext = next === NEWCOMER && lost === undefined;
  return {
    text: newcomerNext ? "此时若有新注册，" : `此时若有新注册，最先淘汰 UID ${next}`,
    blue: newcomerNext ? "最先淘汰甲" : "",
    more: reason(seats[next], lost),
  };
});

const CELL = 0.8;
const narrow = useNarrow();
const across = computed(() => (narrow.value ? 8 : 16));
const wide = computed(() => across.value * CELL);
const deep = computed(() => (SEATS / across.value) * CELL);
const spot = (uid: number) => [(uid % across.value) * CELL + (CELL - wide.value) / 2, Math.floor(uid / across.value) * CELL + (CELL - deep.value) / 2];
const RAISED = 0.6;
const UNIT = 1.5; // 排放 1 画多高
const drawn = useSpring(
  () => [now.value, shield.value, ...state.value.seats.flatMap(({ uid, emission }) => [emission, Number(uid === state.value.next)])],
  380,
);
// 前面一条是甲的头一天：蓝的一段受保护，斜线一段没有
const END = 8000;
const RAIL = 0.5;
const T = (block: number) => (block / END - 0.5) * wide.value;
const edge = computed(() => deep.value / 2 + 0.6);
const solids = computed((): Solid[] => {
  const till = drawn.value[1];
  const part = (key: string, from: number, to: number, look: Partial<Solid>) => ({
    key, x: T((from + to) / 2), z: edge.value, w: Math.max(0.01, T(to) - T(from) - 0.05), d: 0.45, h: to > from ? RAIL : 0, ...look,
  });
  return [
    ...state.value.seats.map(({ uid, born }): Solid => {
      const [x, z] = spot(uid);
      const [emission, raised] = drawn.value.slice(uid * 2 + 2, uid * 2 + 4).map((n) => Math.max(0, n));
      const mine = uid === NEWCOMER && state.value.lost === undefined;
      const tone = !uid || uid === state.value.next ? 1 : born >= 0 ? 0 : 0.5;
      return { key: "u" + uid, x, z, w: CELL - 0.08, d: CELL - 0.08, y: RAISED * raised, h: 0.14 + emission * UNIT, ...(mine ? { blue: 1 } : { tone }) };
    }),
    part("guard", 0, till, { blue: 1 }),
    part("gap", till, DAY, { tone: 1 }),
    part("rest", Math.max(till, DAY), END, { tone: 0.5 }),
  ];
});
const lit = ref<string>();
const pointed = computed(() => (lit.value?.startsWith("u") ? state.value.seats[+lit.value.slice(1)] : undefined));
const marks = computed((): Mark[] => {
  const { seats, next, lost, taken } = state.value;
  const above = (uid: number, text: string, blue = false): Mark => {
    const [x, z] = spot(uid);
    return { key: text, at: [x, seats[uid].emission * UNIT + 0.14 + (uid === next ? RAISED : 0), z], text, blue };
  };
  const face = (from: number, to: number) => [T((from + to) / 2), RAIL / 2, edge.value + 0.23] as Mark["at"];
  const tick = (block: number, text: string): Mark => ({ key: "t" + block, at: [T(block), 0, edge.value + 0.4], text, side: "bottom" });
  const mine = lost === undefined;
  return [
    ...(mine ? [above(NEWCOMER, next === NEWCOMER ? "甲，待淘汰" : "甲", true)] : []),
    ...(mine && next === NEWCOMER ? [] : [above(next, "待淘汰")]),
    ...(taken !== undefined && taken !== next ? [above(taken, "新节点")] : []),
    { key: "guard", at: face(0, shield.value), text: "甲的免疫期", side: "on", pale: true },
    ...(shield.value < DAY ? [{ key: "gap", at: face(shield.value, DAY), text: "无保护空窗", side: "on" } as Mark, tick(shield.value, `${hours(shield.value)} 小时`)] : []),
    tick(0, "甲注册"),
    tick(DAY, "24 小时评分"),
  ];
});
const handles = computed((): Handle[] => [
  {
    key: "now",
    at: [T(drawn.value[0]), RAIL + 0.36, edge.value],
    along: [wide.value / END, 0, 0],
    value: now.value,
    min: 0,
    max: END,
    step: 100,
    name: "注册后经过时长",
    text: `${hours(now.value)} 小时，${told.value.text}${told.value.blue}`,
  },
]);
</script>

<template>
  <figure class="lab" style="--tall: 325px; --tall-phone: 305px">
    <strong>满员子网的免疫期与淘汰顺序</strong>
    <p class="result">
      {{ told.text }}<b>{{ told.blue }}</b>
      <small v-if="!pointed">{{ told.more }}</small>
      <small v-else-if="!pointed.uid">UID 0 归子网主，固定豁免，不参与淘汰排序。</small>
      <small v-else>
        {{ who(pointed.uid).trim() }}：{{ left(pointed.born) > 0 ? `还剩 ${hours(left(pointed.born))} 小时免疫期` : "已过免疫期" }}，{{ pointed.emission ? "上一轮已有排放" : "还没赶上首次评分，当前排放为 0" }}。
      </small>
    </p>
    <Blocks
      v-model:lit="lit"
      :solids="solids"
      :marks="marks"
      :handles="handles"
      :stage="[wide, narrow ? 1.6 : 2.4, deep + 1.7]"
      :yaw="-0.12"
      :pitch="narrow ? 0.72 : 0.62"
      :pad="[12, 10, 28]"
      alt="64 个 UID 席位，柱高表示上一轮排放。蓝色为新注册节点甲，黑色为后续新节点，向上抬起的为最先被淘汰的席位；前排长条标出甲的免疫期。"
      @drag="(_, value) => (now = value)"
    />
    <div class="choices" role="group" aria-label="免疫期长度">
      <button v-for="n in SHIELDS" :key="n" type="button" :aria-pressed="shield === n" @click="shield = n">免疫期 {{ n.toLocaleString() }} 块</button>
      <button type="button" class="go" @click="arrive">注册新节点</button>
    </div>
    <figcaption>
      设子网满额 64 席、每 24 小时集中更新一次评分，且节点甲刚错过上一轮评分。柱高对应上一轮排放（数值为示意）；后排左角斜线席位为子网主 UID 0，免于淘汰。
    </figcaption>
  </figure>
</template>
