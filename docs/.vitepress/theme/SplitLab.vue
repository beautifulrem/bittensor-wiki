<script setup lang="ts">
import { computed, ref } from "vue";
import Blocks from "./Blocks.vue";
import Dial from "./Dial.vue";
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
  return Array.from({ length: 100 }, (_, i) => {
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
    name: "根网分流枚数",
    text: `${show(cut.value)} 枚`,
  },
]);
const reasons: Record<Group, string> = {
  miner: "由子网拆分向量直接设定，不受累计已发行 alpha 影响。",
  local: "验证者槽位的 41 枚先按根网权重占比划出基线分红，余下归本地验证者与质押者。",
  root: "自验证者槽位的 41 枚中按根网权重比例划出；子网累计已发行 alpha 越多，根网分流越少。",
  owner: "由子网主写入拆分向量，协议上限为 33%。",
};
</script>

<template>
  <figure class="lab" style="--tall: 350px; --tall-phone: 195px">
    <strong>新铸 100 枚 alpha 在子网三方与根网基线间的切分</strong>
    <p class="result">
      {{ names[chosen] }}获配 <b>{{ show(share[chosen]) }} 枚</b>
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
      alt="左侧一摞为新铸出的 100 枚 alpha，右侧四摞对应四方获配份额，单个立方体代表 1 枚。悬停任意立方体时，源头与去向的同属份额同步标蓝。"
      @drag="(_, value) => (dial = place((41 * ROOT) / value - ROOT))"
    />
    <div class="choices" role="group" aria-label="收益归属方">
      <button v-for="key in groups" :key="key" type="button" :aria-pressed="chosen === key" @click="pinned = key">
        {{ names[key] }}
      </button>
    </div>
    <Dial v-model="dial" name="子网已发出的 alpha" :max="1" :step="0.005" :text="`${Math.round(issued * 100).toLocaleString()} 万`" :spoken="`${Math.round(issued * 100)} 万枚`" />
    <figcaption>
      单个立方体代表 1 枚 alpha，每层 10 枚，根网零头在图示中四舍五入为整格。按默认拆分向量与正文公式计算，根网质押取 577 万 TAO；具体子网的实际比例取决于其链上拆分向量。
    </figcaption>
  </figure>
</template>
