<script setup lang="ts">
import { computed, ref } from "vue";
import Blocks from "./Blocks.vue";
import { useSpring } from "./motion";
import { useNarrow } from "./narrow";
import type { Handle, Mark, Solid } from "./solids";

const ROOT = 5.77 * 0.18; // 根网 TAO 577 万，乘折算系数，单位百万
const LOW = 0.05;
const CAP = 21;
const place = (million: number) => Math.log(million / LOW) / Math.log(CAP / LOW); // 滑杆按倍数走
const dial = ref(place(6.46));
const issued = computed(() => LOW * (CAP / LOW) ** dial.value);
const root = (million: number) => (41 * ROOT) / (ROOT + million); // 根网每 100 枚切走几枚
const cut = computed(() => root(issued.value));

type Group = "miner" | "local" | "root" | "owner";
const names: Record<Group, string> = { miner: "矿工", local: "本地分红", root: "根网", owner: "子网主" };
const groups = Object.keys(names) as Group[];
const share = computed(() => ({ miner: 41, local: 41 - cut.value, root: cut.value, owner: 18 }));
// 100 块从下往上排：矿工 41、验证者槽位 41、子网主 18。根网从验证者那段的顶上切。
const owner = (i: number): Group => (i < 41 ? "miner" : i < 82 - Math.round(cut.value) ? "local" : i < 82 ? "root" : "owner");

// 每层 5 × 2 块，数一层就是 10 枚
const CELL = 0.32;
const SPOTS: Record<Group, number> = { miner: -1.1, local: 0.73, root: 2.56, owner: 4.39 };
const SOURCE = -3.3;
const SLIT = 0.13; // 源头那一摞在 41 和 82 处留一道缝
const spot = (n: number) => [((n % 5) - 2) * CELL, Math.floor(n / 10) * CELL, (0.5 - (Math.floor(n / 5) % 2)) * CELL];
const ends = computed(() => {
  const count: Partial<Record<Group, number>> = {};
  return Array.from({ length: 100 }, (_, i) => {
    // 根网从顶上往下数，加减时只挪边上那几块
    const n = i < 82 ? (owner(i) === "root" ? 81 - i : i - (i < 41 ? 0 : 41)) : (count.owner = (count.owner ?? -1) + 1);
    const [x, y, z] = spot(n);
    return [SPOTS[owner(i)] + x, y, z];
  });
});
const flown = useSpring(() => ends.value.flat(), 120);

const lit = ref<string>();
const pinned = ref<Group>();
const group = computed(() => (lit.value ? owner(+lit.value.slice(1)) : pinned.value));
const chosen = computed(() => group.value ?? "root");

const solids = computed((): Solid[] => {
  const size = { w: CELL - 0.025, d: CELL - 0.025, h: CELL - 0.015 };
  const look = (i: number) => {
    const blue = Number(owner(i) === chosen.value);
    return { blue, tone: blue ? 0 : owner(i) === "owner" ? 1 : 0.5 };
  };
  const pieces = Array.from({ length: 100 }, (_, i) => {
    const [x, y, z] = spot(i);
    const [tx, ty, tz] = flown.value.slice(i * 3, i * 3 + 3);
    const lift = SLIT * (Number(i >= 41) + Number(i >= 82));
    const [gx] = ends.value[i];
    const way = Math.min(1, Math.abs(gx - tx) / 1.7); // 还在路上时抬高一些
    return [
      { key: "a" + i, x: SOURCE + x, z, y: y + lift, ...size, ...look(i) },
      { key: "b" + i, x: tx, z: tz, y: ty + 3.2 * way * (1 - way), loose: way > 0.01, ...size, ...look(i) },
    ];
  }).flat();
  // 从源头那一段连到收款那一摞的虚线
  const own = Array.from({ length: 100 }, (_, i) => i).filter((i) => owner(i) === chosen.value);
  const from = [SOURCE + 2.6 * CELL, ((own[0] + own[own.length - 1]) / 20 + 0.5) * CELL + (own[0] < 41 ? 0 : own[0] < 82 ? SLIT : 2 * SLIT)];
  const to = [SPOTS[chosen.value], (Math.ceil(own.length / 10) + 0.15) * CELL];
  const path = Array.from({ length: 22 }, (_, k): Solid => {
    const t = (k + 0.5) / 22;
    const top = Math.min(3.3, Math.max(from[1], to[1]) + 0.4); // 再高就出画面了
    const y = (1 - t) ** 2 * from[1] + 2 * t * (1 - t) * (2 * top - (from[1] + to[1]) / 2) + t * t * to[1];
    return { key: "p" + k, x: from[0] + (to[0] - from[0]) * t, z: 0, y, w: 0.07, d: 0.07, h: 0.07, blue: 1, loose: true };
  });
  return [...pieces, ...path];
});
const show = (n: number) => +n.toFixed(1);
const narrow = useNarrow();
const marks = computed((): Mark[] => [
  ...groups.map((key): Mark => ({
    key,
    at: [SPOTS[key], 0, 0.4],
    text: String(show(share.value[key])),
    note: names[key],
    side: "bottom",
    blue: key === chosen.value,
  })),
  { key: "all", at: [SOURCE, 0, 0.4], text: "100", note: "刚铸出", side: "bottom" },
  ...[["矿工", 41, 20], ["验证者", 41, 61], ["子网主", 18, 91]].map(([name, count, middle]): Mark => ({
    key: "from" + name,
    at: [SOURCE - 2.6 * CELL, (+middle / 10) * CELL + SLIT * Math.floor(+middle / 41), CELL],
    text: String(name),
    note: narrow.value ? undefined : String(count), // 手机上三行太挤
    side: "left",
  })),
]);
// 在源头上直接推根网那一刀
const handles = computed((): Handle[] => [
  {
    key: "cut",
    at: [SOURCE + 2.6 * CELL, ((82 - cut.value) / 10) * CELL + SLIT, CELL],
    along: [0, -CELL / 10, 0],
    value: cut.value,
    min: root(CAP),
    max: root(LOW),
    step: 0.1,
    name: "根网切走几枚",
    text: `${show(cut.value)} 枚`,
  },
]);
const reasons: Record<Group, string> = {
  miner: "由拆分向量定下，和子网发过多少 alpha 无关。",
  local: "验证者的 41 枚先让根网切一块，余下的才归本地验证者和质押者。",
  root: "从验证者的 41 枚里切。子网发出的 alpha 越多，切得越少。",
  owner: "由子网主自己写进拆分向量，上限 33%。",
};
</script>

<template>
  <figure class="lab" style="--tall: 350px; --tall-phone: 195px">
    <strong>新铸 100 枚 alpha，各方拿几枚？</strong>
    <p class="result">
      {{ names[chosen] }}拿 <b>{{ show(share[chosen]) }} 枚</b>
      <small>{{ reasons[chosen] }}</small>
    </p>
    <Blocks
      @update:lit="lit = $event"
      :solids="solids"
      :marks="marks"
      :handles="handles"
      :stage="[10, 3.5, 1]"
      :yaw="0.26"
      :pitch="0.34"
      :pad="[24, 10, 48]"
      alt="左边一摞是刚铸出的 100 枚，右边四摞是各方拿到的，一小块是 1 枚。指着任何一块，两头同一方的都会变蓝。"
      @drag="(_, value) => (dial = place((41 * ROOT) / value - ROOT))"
    />
    <div class="choices" role="group" aria-label="看哪一方的来处">
      <button v-for="key in groups" :key="key" type="button" :aria-pressed="chosen === key" @click="pinned = key">
        {{ names[key] }}
      </button>
    </div>
    <label class="dial">
      <span>子网已发出的 alpha</span>
      <input v-model.number="dial" v-fill type="range" min="0" max="1" step="0.005" :aria-valuetext="`${Math.round(issued * 100)} 万枚`" />
      <output>{{ Math.round(issued * 100).toLocaleString() }} 万</output>
    </label>
    <figcaption>
      一小块 1 枚，一层 10 枚，根网的零头四舍五入成整块。按默认向量和正文的公式计算，根网 TAO 取 577 万。实际分配要看该子网的向量。
    </figcaption>
  </figure>
</template>
