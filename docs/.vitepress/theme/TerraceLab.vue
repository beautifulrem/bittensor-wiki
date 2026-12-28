<script setup lang="ts">
import { computed, ref } from "vue";
import Blocks from "./Blocks.vue";
import { useSpring } from "./motion";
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
        { key: "hers", name: "小林选的验证者", amount: 50, parts: [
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
const visible = (part: Placed): boolean => !part.up || (open.value.has(part.up.key) && visible(part.up));
const shown = computed(() => all.filter(visible));
function toggle(key?: string) {
  if (!key || key === "all" || !find(key).parts) return;
  const next = new Set(open.value);
  if (next.has(key)) next.delete(key);
  else for (let part: Placed | undefined = find(key); part; part = part.up) next.add(part.key);
  open.value = next;
  picked.value = key;
}
const lit = ref<string>();
const picked = ref("root");
const chosen = computed(() => {
  const part = find(lit.value ?? picked.value);
  return visible(part) ? part : part.up!;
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
const shift: Record<string, number> = { take: 0.2, owner: 0.3, root: 0.12, rest: -0.2 }; // 窄块的名字让开一点
const marks = computed((): Mark[] => [
  ...shown.value
    .filter((part) => !(part.parts && open.value.has(part.key)))
    .map(({ key, name, amount, from, level }): Mark => ({
      key,
      at: [X(from + amount / 2) - (shift[key] ?? 0), STEP * (level + 1), -0.24 * level - 1.2 + 0.2 * level],
      text: String(amount),
      note: name,
      blue: chosen.value.key === key,
    })),
  { key: "base", at: [0, 0, 1.5], text: "360 枚", side: "bottom" },
]);
const of = (part: Placed, whole: Placed) => `${+((part.amount / whole.amount) * 100).toFixed(2)}%`;

// 按在积木上没有转动镜头，才算点了一下
let down = [0, 0];
function tap(event: MouseEvent) {
  if (Math.hypot(event.clientX - down[0], event.clientY - down[1]) < 6) toggle(lit.value);
}
</script>

<template>
  <figure class="lab" style="--tall: 360px; --tall-phone: 220px">
    <strong>360 枚 alpha，一层层切给谁？</strong>
    <p class="result">
      {{ chosen.name }} <b>{{ chosen.amount }} 枚</b>
      <small v-if="chosen.up && chosen.up.up">
        占「{{ chosen.up.name }}」那 {{ chosen.up.amount }} 枚的 {{ of(chosen, chosen.up) }}，占全部 360 枚的 {{ of(chosen, all[0]) }}。<template v-if="chosen.key === 'stakers'">小林占其中 1%，是 0.45 枚。</template>
      </small>
      <small v-else-if="chosen.up">占全部 360 枚的 {{ of(chosen, all[0]) }}。</small>
      <small v-else>先切成三份。点任何一块，看它还能怎么切。</small>
    </p>
    <Blocks
      :class="{ dense: open.has('hers') }"
      @update:lit="lit = $event"
      :solids="solids"
      :marks="marks"
      :stage="[LONG, STEP * 4.4, 3]"
      :yaw="0.3"
      :pitch="0.5"
      :pad="[16, 40, 26]"
      alt="底层长条是 360 枚 alpha。往上每一层都压在它所属的那份上面，宽度按同一把尺子画。"
      @pointerdown="down = [$event.clientX, $event.clientY]"
      @click="tap"
    />
    <div class="choices" role="group" aria-label="再切哪一份">
      <button v-for="part in cuts" :key="part.key" type="button" :aria-pressed="open.has(part.key) && visible(part)" @click="toggle(part.key)">
        切{{ part.name }} {{ part.amount }}
      </button>
    </div>
    <figcaption>每层都按同一比例画，根网的 19.44 枚已经含在验证者的 41% 里，不能再加一遍。</figcaption>
  </figure>
</template>

<style scoped>
/* 手机上切到最细时，名字排不下，只留点中那块的 */
@media (max-width: 720px) {
  .dense :deep(.mark:not(.blue) small) {
    display: none;
  }
}
</style>
