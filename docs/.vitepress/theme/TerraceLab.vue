<script setup lang="ts">
import { computed, ref, watch } from "vue";
import Blocks from "./Blocks.vue";
import { useSpring } from "./motion";
import { useNarrow } from "./narrow";
import type { Mark, Solid } from "./solids";

interface Part {
  key: string;
  name: string;
  amount: number;
  parts?: Part[];
  owner?: boolean;
}
// 正文第三步到分红那一步的数，父块总等于子块之和
const budget: Part = {
  key: "all",
  name: "参与者",
  amount: 360,
  parts: [
    { key: "miner", name: "矿工", amount: 147.6, parts: [
      { key: "a", name: "矿工甲", amount: 57.4 },
      { key: "b", name: "矿工乙", amount: 90.2 },
    ] },
    { key: "owner", name: "子网主", amount: 64.8, owner: true },
    { key: "validator", name: "验证者", amount: 147.6, parts: [
      { key: "root", name: "根网", amount: 19.44 },
      { key: "local", name: "本地分红", amount: 128.16, parts: [
        { key: "rest", name: "其余验证者", amount: 78.16 },
        { key: "hers", name: "目标验证者", amount: 50, parts: [
          { key: "take", name: "抽成", amount: 5 },
          { key: "stakers", name: "质押者", amount: 45 },
        ] },
      ] },
    ] },
  ],
};
interface Placed extends Part {
  from: number; // 左边缘对应的枚数
  level: number;
  up?: Placed;
}
const all: Placed[] = [];
(function place(part: Part, from: number, level: number, up?: Placed) {
  const placed = { ...part, from, level, up };
  all.push(placed);
  for (const child of part.parts ?? []) {
    place(child, from, level + 1, placed);
    from += child.amount;
  }
})(budget, 0, 0);
const find = (key: string) => all.find((part) => part.key === key)!;
const cuts = all.filter((part) => part.parts && part.up); // 能再切一刀的，开始时全部切开

const open = ref(new Set(["all", ...cuts.map((part) => part.key)]));
const narrow = useNarrow();
watch(narrow, (on) => on && (open.value = new Set(["all", "miner", "validator"]))); // 手机上先切到名字都排得下
const visible = (part: Placed): boolean => !part.up || (open.value.has(part.up.key) && visible(part.up));
const shown = computed(() => all.filter(visible));
function toggle(key?: string) {
  if (!key || key === "all" || !find(key).parts) return;
  const next = new Set(open.value);
  if (next.has(key) && visible(find(key))) next.delete(key);
  else for (let part: Placed | undefined = find(key); part; part = part.up) next.add(part.key);
  open.value = next;
  picked.value = key;
  lit.value = undefined; // 触屏点过的积木不会自己放下
}
const lit = ref<string>();
const picked = ref("root");
const chosen = computed(() => {
  let part = find(lit.value ?? picked.value);
  while (!visible(part)) part = part.up!;
  return part;
});

const LONG = 8.6;
const STEP = 0.52;
const risen = useSpring(() => all.map((part) => Number(visible(part))), 260);
const X = (amount: number) => (amount / 360 - 0.5) * LONG;
const solids = computed(() => {
  const tops = new Map<Placed | undefined, number>([[undefined, 0]]); // 下面一层收起时，上面的跟着落下去
  return all.map((part, i): Solid => {
    const { key, amount, from, level, owner } = part;
    const up = Math.max(0, risen.value[i]);
    const y = tops.get(part.up)!;
    tops.set(part, y + STEP * up);
    const blue = Number(chosen.value.key === key);
    return {
      key,
      x: X(from + amount / 2),
      z: -0.24 * level, // 一层比一层往后退，前沿都露得出来
      w: (amount / 360) * LONG - 0.05,
      d: 3 - 0.48 * level,
      h: up > 0.02 ? STEP * up : 0,
      y: y + (lit.value === key ? 0.1 : 0),
      ...(blue ? { blue } : { tone: owner ? 1 : 0.5 }),
    };
  });
});
const shift: Record<string, number> = { take: 0.08, owner: 0.34, root: 0, rest: 0.15 }; // 窄块的名字让开一点
const tight = computed(() => narrow.value && visible(find("hers"))); // 手机上再往下切，右边几块的名字排不下
const marks = computed((): Mark[] => [
  ...shown.value
    .filter((part) => !(part.parts && open.value.has(part.key)))
    .map(({ key, name, amount, from, level }): Mark => ({
      key,
      at: [X(from + amount / 2) - (tight.value && key === "rest" ? -0.1 : shift[key] ?? 0), STEP * (level + 1), -0.24 * level - 1.2 + 0.2 * level],
      text: String(amount),
      note: tight.value && level > 2 && chosen.value.key !== key ? undefined : name,
      blue: chosen.value.key === key,
    })),
  { key: "base", at: [0, 0, 1.5], text: "360 枚", side: "bottom" },
]);
const of = (part: Placed, whole: Placed) => `${+((part.amount / whole.amount) * 100).toFixed(2)}%`;
</script>

<template>
  <figure class="lab" style="--tall: 360px; --tall-phone: 220px">
    <strong>单轮 360 枚 alpha 从子网总预算到质押者的逐层切分</strong>
    <p class="result">
      {{ chosen.name }} <b>{{ chosen.amount }} 枚</b>
      <small v-if="chosen.up && chosen.up.up">
        占上级「{{ chosen.up.name }}」（{{ chosen.up.amount }} 枚）的 {{ of(chosen, chosen.up) }}，占单轮总预算 360 枚的 {{ of(chosen, all[0]) }}。<template v-if="chosen.key === 'stakers'">持仓占该池 1% 的质押者获配 0.45 枚。</template>
      </small>
      <small v-else-if="chosen.up">占单轮总预算 360 枚的 {{ of(chosen, all[0]) }}。</small>
      <small v-else>首层按矿工、子网主、验证者三方切分；点击任一模块可展开或收起下级拆分。</small>
    </p>
    <Blocks
      @update:lit="lit = $event"
      :solids="solids"
      :marks="marks"
      :stage="[LONG, STEP * 4.4, 3]"
      :yaw="0.3"
      :pitch="0.5"
      :pad="[16, 40, 26]"
      alt="底层长条代表单轮 360 枚 alpha 总预算，向上各层依次拆分为下级归属份额，各层宽度统一按枚数等比绘制。"
      @pick="toggle"
    />
    <div class="choices" role="group" aria-label="展开或收起各层级拆分">
      <button v-for="part in cuts" :key="part.key" type="button" :aria-pressed="open.has(part.key) && visible(part)" @click="toggle(part.key)">
        {{ part.name }} {{ part.amount }}
      </button>
    </div>
    <figcaption>各层横宽统一按枚数等比缩放，上级模块宽度恒等于其下级子项之和。</figcaption>
  </figure>
</template>
