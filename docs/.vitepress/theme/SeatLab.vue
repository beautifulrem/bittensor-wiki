<script setup lang="ts">
import { computed, ref, watch } from "vue";
import Blocks from "./Blocks.vue";
import PlayBar from "./PlayBar.vue";
import { useSpring } from "./motion";
import { usePlay } from "./play";
import type { Mark, Solid } from "./solids";

const SEATS = 256;
const DAY = 7200; // 一天评一次分，刚好错过上次
const YOU = 217;
const SHIELDS = [5000, 8000]; // 默认免疫期，以及比评分周期更长的一种
const shield = ref(SHIELDS[0]);
const hours = (blocks: number) => (blocks / 300).toFixed(1);

const root = ref<HTMLElement>();
const { at, playing, seek, toggle } = usePlay(root, () => DAY, 6);
const now = computed(() => Math.floor(at.value));

interface Seat {
  uid: number;
  born: number; // 注册在第几块，你在第 0 块
  emission: number; // 上一轮的排放
}
// 老席位的排放是示意，多数人拿得少，少数人拿得多
let seed = 11;
const start: Seat[] = Array.from({ length: SEATS }, (_, uid) => {
  seed = (seed * 48271) % 2147483647;
  return uid === YOU ? { uid, born: 0, emission: 0 } : { uid, born: -9000 - uid, emission: 0.07 + 1.6 * (seed / 2147483647) ** 7 };
});
const arrivals = ref<number[]>([]); // 每个新人在第几块到
// 免疫期满的人里，排放最低的先走；相同则注册早的先走，再相同则编号小的先走。UID 0 归子网主，受保护。
const queue = (seats: Seat[], block: number) =>
  seats
    .filter(({ uid, born }) => uid && block - born >= shield.value)
    .sort((a, b) => a.emission - b.emission || a.born - b.born || a.uid - b.uid);
const state = computed(() => {
  const seats = [...start];
  let lost: number | undefined;
  for (const block of arrivals.value) {
    if (block > now.value) continue;
    const { uid } = queue(seats, block)[0];
    if (uid === YOU && !seats[YOU].born) lost = block;
    seats[uid] = { uid, born: block, emission: 0 };
  }
  if (now.value >= DAY) for (const seat of seats) if (now.value - seat.born >= DAY && !seat.emission) seats[seat.uid] = { ...seat, emission: 0.62 };
  return { seats, lost, next: queue(seats, now.value)[0].uid };
});
const safe = computed(() => now.value < shield.value);
function arrive() {
  arrivals.value = [...arrivals.value.filter((block) => block <= now.value), now.value];
}
watch(shield, () => (arrivals.value = []));
function replay() {
  if (now.value >= DAY) arrivals.value = [];
  toggle();
}

const CELL = 0.46;
const spot = (uid: number) => [((uid % 16) - 7.5) * CELL, (Math.floor(uid / 16) - 7.5) * CELL];
const RAISED = 0.8;
// 每席三个数：排放，是否在免疫期，是否排在下一个出局（悬空提起来）
const drawn = useSpring(
  () =>
    state.value.seats.flatMap(({ uid, born, emission }) => [
      emission,
      Number(now.value - born < shield.value),
      Number(uid === state.value.next),
    ]),
  260,
);
const solids = computed(() =>
  state.value.seats.flatMap(({ uid }): Solid[] => {
    const [x, z] = spot(uid);
    const [emission, shielded, raised] = drawn.value.slice(uid * 3, uid * 3 + 3).map((n) => Math.max(0, n));
    const base = 0.45 * shielded; // 免疫期内垫着底座，期满就沉下去
    const mine = uid === YOU && state.value.lost === undefined;
    const look = mine ? { blue: 1 } : { tone: !uid || uid === state.value.next ? 1 : 0.5 };
    const seat = { key: "u" + uid, x, z, w: CELL - 0.07, d: CELL - 0.07 };
    return [
      { ...seat, y: base + RAISED * raised, h: 0.12 + emission, ...look },
      { ...seat, h: base > 0.01 ? base : 0 },
    ];
  }),
);
const lit = ref<string>();
const pointed = computed(() => (lit.value ? state.value.seats[+lit.value.slice(1)] : undefined));
const marks = computed((): Mark[] => {
  const { seats, next, lost } = state.value;
  const above = (uid: number, text: string, blue: boolean, note?: string): Mark => {
    const [x, z] = spot(uid);
    return { key: text, at: [x, seats[uid].emission + 0.15 + (uid === next ? RAISED : now.value - seats[uid].born < shield.value ? 0.45 : 0), z], text, note, blue };
  };
  if (lost !== undefined) return [above(YOU, "换了主人", false), above(next, "下一个出局", false)];
  if (next === YOU) return [above(YOU, "你，下一个出局", true)];
  return [above(YOU, "你", true, safe.value ? "免疫期内" : undefined), above(next, "下一个出局", false)];
});
</script>

<template>
  <figure ref="root" class="lab" style="--tall-phone: 260px">
    <strong>256 个席位坐满了，再来一个人，谁走？</strong>
    <p class="result">
      <template v-if="state.lost !== undefined">第 {{ hours(state.lost) }} 小时，你的席位给了新人</template>
      <template v-else-if="now >= DAY && !safe">首次评分到了，此前 <b>{{ hours(DAY - shield) }} 小时没有保护</b></template>
      <template v-else-if="now >= DAY">首次评分到了，<b>免疫期撑到了这时</b></template>
      <template v-else-if="safe">第 {{ hours(now) }} 小时，走的是 UID {{ state.next }}</template>
      <template v-else>第 {{ hours(now) }} 小时，<b>走的是你</b></template>
      <small v-if="pointed && pointed.uid">
        UID {{ pointed.uid }}，{{ now - pointed.born < shield ? `免疫期还剩 ${hours(shield + pointed.born - now)} 小时` : "免疫期已过" }}，{{ pointed.emission ? "上一轮有排放" : "还没有评分，排放是 0" }}。
      </small>
      <small v-else-if="pointed">UID 0 归子网主，不参加淘汰。</small>
      <small v-else-if="state.lost !== undefined">编号 UID {{ YOU }} 没变，换了人。旧的票都清掉，注册费不退。</small>
      <small v-else-if="now >= DAY">有了排放，就和其他老席位一起比高低。</small>
      <small v-else-if="safe">它在免疫期已过的席位里排放最低。你还有 {{ hours(shield - now) }} 小时的保护。</small>
      <small v-else>免疫期过了，首次评分还没来。你的排放是 0，比谁都低。</small>
    </p>
    <Blocks
      :solids="solids"
      :marks="marks"
      :stage="[CELL * 16, 1.2, CELL * 16]"
      :yaw="-0.5"
      :pitch="0.72"
      :pad="[12, 0, 8]"
      alt="16 乘 16 的席位，高低是上一轮的排放。蓝色是你，垫着底座的在免疫期内，提起来的是下一个出局的人。"
      @update:lit="lit = $event"
    />
    <PlayBar :at="now" :end="DAY" :playing="playing" name="注册后过了多少块" :text="`${hours(now)} 小时`" @seek="seek" @toggle="replay" />
    <div class="choices" role="group" aria-label="免疫期多长">
      <button v-for="n in SHIELDS" :key="n" type="button" :aria-pressed="shield === n" @click="shield = n">免疫期 {{ n.toLocaleString() }} 块</button>
      <button type="button" class="go" :disabled="now >= DAY" @click="arrive">来一个新人</button>
    </div>
    <figcaption>
      按一天评一次、你刚好错过上次评分举例，每块 12 秒。积木高低是上一轮排放，数值为示意。有底座的在免疫期内，提起来的是下一个出局的人。UID 0 设为子网主的席位，不参加淘汰。
    </figcaption>
  </figure>
</template>
