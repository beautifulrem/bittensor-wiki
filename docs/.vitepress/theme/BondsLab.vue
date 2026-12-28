<script setup lang="ts">
import { computed, onUnmounted, ref } from "vue";
import Blocks from "./Blocks.vue";
import { useSpring } from "./motion";
import { settle } from "./yuma";
import type { Handle, Mark, Solid } from "./solids";

const LAST = 50;
const versions = [
  { key: "classic", name: "Yuma 2" },
  { key: "modern", name: "Yuma 3" },
] as const;
const version = ref<"classic" | "modern">("classic");
const percent = ref(50); // 丙移动后的质押占比，移动前是 20%
const round = ref(LAST);
const carry = ref(true);
const penalty = ref(1);

// 每一轮、每一版的分红，顺序是甲乙丙
const history = computed(() =>
  Array.from({ length: LAST }, (_, i) => settle(percent.value, carry.value, i + 1, penalty.value)),
);
const old = computed(() => settle(20, true, 1, penalty.value)[version.value]);
const before = computed(() => old.value[2]);
const settled = computed(() => settle(percent.value, false, 1, penalty.value)[version.value][2]);
const now = computed(() => history.value[round.value - 1]);
const show = (n: number, digits = 2) => (100 * n).toFixed(digits) + "%";

let timer: ReturnType<typeof setInterval> | undefined;
const playing = ref(false);
function stop() {
  clearInterval(timer);
  playing.value = false;
}
function play() {
  if (playing.value) return stop();
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return void (round.value = LAST);
  round.value = 1;
  playing.value = true;
  timer = setInterval(() => ++round.value >= LAST && stop(), 40);
}
function go(to: number) {
  stop();
  round.value = Math.min(LAST, to);
}
onUnmounted(stop);

// 一轮是一片，从下往上叠着丙、乙、甲的分红，总高 100%。
const TALL = 3.8;
const STEP = 0.12;
const DEEP = 1.1;
const OUT = 0.7; // 丙的积木比甲乙多伸出来多少
const X = (n: number) => (n - LAST / 2) * STEP;
const parts = useSpring(() => [old.value, ...history.value.map((r) => r[version.value])].flat(), 380);
const others = useSpring(
  () => history.value.map((r) => r[version.value === "classic" ? "modern" : "classic"][2]),
  380,
);
const filled = useSpring(() => history.value.map((_, i) => Number(i < round.value)), 420);
const face = (share: number, n: number) => DEEP / 2 + (share < parts.value[n * 3 + 2] ? OUT : 0);
const solids = computed((): Solid[] => [
  ...Array.from({ length: LAST + 1 }, (_, n) => {
    const on = n ? filled.value[n - 1] : Number(carry.value);
    const [first, second, third] = parts.value.slice(n * 3, n * 3 + 3).map((share) => share * on * TALL);
    const base = { x: X(n) - (n ? 0 : STEP * 1.6), z: 0, w: n ? STEP - 0.02 : STEP * 2.4, d: DEEP };
    return [
      { ...base, key: `丙${n}`, z: OUT / 2, d: DEEP + OUT, h: Math.max(0.04, third), tone: on > 0.5 ? 0 : 0.5, blue: on },
      { ...base, key: `乙${n}`, h: second - 0.03, y: third + 0.03, tone: 0.5 },
      { ...base, key: `甲${n}`, h: first - 0.03, y: third + second + 0.03, tone: 0.5 },
    ];
  }).flat(),
  // 另一版里丙的分红，刻成正面的一道黑线
  ...others.value.map((share, i) => ({
    key: "另",
    x: X(i + 1),
    z: face(share, i + 1),
    w: STEP + 0.01,
    d: 0.04,
    h: 0.07 * filled.value[i],
    y: share * TALL,
  })),
]);

const lit = ref<string>();
// 指着哪一片就写哪一轮，平时写当前这轮
const told = computed(() => {
  const n = +(lit.value?.slice(1) || round.value);
  const shares = n ? history.value[n - 1][version.value] : old.value;
  return `${n ? `第 ${n} 轮` : "移动之前"}：甲 ${show(shares[0], 1)}，乙 ${show(shares[1], 1)}，丙 ${show(shares[2], 1)}`;
});
const marks = computed((): Mark[] => {
  const [first, second, third] = parts.value;
  const x = X(0) - STEP * 2.8;
  const spot = Math.max(13, Math.ceil(round.value * 0.7));
  const other = versions.find(({ key }) => key !== version.value)!;
  return [
    { key: "other", at: [X(spot), others.value[spot - 1] * TALL + 0.07, face(others.value[spot - 1], spot)], text: `${other.name} 里的丙` },
    ...[
      { text: "甲", y: third + second + first / 2 },
      { text: "乙", y: third + second / 2 },
      { text: "丙", y: third / 2, blue: true },
    ].map(({ y, ...look }): Mark => ({ key: look.text, at: [x, y * TALL, DEEP / 2], side: "left", ...look })),
  ];
});
const handles = computed((): Handle[] => [
  {
    key: "round",
    at: [X(round.value), TALL + 0.1, DEEP / 2],
    along: [STEP, 0, 0],
    value: round.value,
    min: 1,
    max: LAST,
    step: 1,
    name: "拖动轮数",
    text: `第 ${round.value} 轮，丙分到 ${show(now.value[version.value][2])}`,
  },
]);
</script>

<template>
  <figure class="lab bonds">
    <strong>质押移过来以后，分红几轮才跟上？</strong>
    <p class="result">
      第 {{ round }} 轮，丙分到 <b>{{ show(now[version][2]) }}</b>
      <small v-if="carry">丙占 20% 时分到 {{ show(before) }}。照同样的票一直投下去，最后停在 {{ show(settled) }}。</small>
      <small v-else>没有旧记录，第一轮就是 {{ show(settled) }}，以后不变。</small>
    </p>
    <Blocks
      v-model:lit="lit"
      :solids="solids"
      :marks="marks"
      :handles="handles"
      :stage="[LAST * STEP + 0.8, TALL, DEEP + OUT * 2]"
      :yaw="-0.22"
      :pitch="0.36"
      :pad="[14, 24, 16]"
      alt="五十片积木，一片是一轮。蓝色是丙的分红，灰色是甲和乙的分红。"
      @drag="(_, value) => go(value)"
    />
    <div class="choices">
      <button v-for="{ key, name } in versions" :key="key" type="button" :aria-pressed="version === key" @click="version = key">
        {{ name }}
      </button>
      <button type="button" @click="go(round < LAST ? round + 1 : 1)">{{ round < LAST ? "再过一轮" : "回到第一轮" }}</button>
      <button type="button" class="go" @click="play">{{ playing ? "停下" : "连过五十轮" }}</button>
    </div>
    <label class="dial">
      <span>丙的质押占比</span>
      <input v-model.number="percent" v-fill type="range" min="1" max="69" :aria-valuetext="percent + '%'" />
      <output>{{ percent }}%</output>
    </label>
    <p class="formula">{{ told }}</p>
    <details>
      <summary>改历史和扣除比例 β</summary>
      <label><input v-model="carry" type="checkbox" /> 带入历史：移动前一直按 50 / 30 / 20 投同样的票</label>
      <div class="choices" role="group" aria-label="超额评分的扣除比例 β">
        <button v-for="b in [0, 0.5, 1]" :key="b" type="button" :aria-pressed="penalty === b" @click="penalty = b">
          β = {{ b * 100 }}%
        </button>
      </div>
      <p>这一轮丙在 Yuma 2 里分到 {{ show(now.classic[2]) }}，在 Yuma 3 里分到 {{ show(now.modern[2]) }}。矿工 A 每一轮都拿 {{ show(now.incentive[0]) }}。</p>
    </details>
    <figcaption>
      教学试算，更新率固定 10%，忽略定点取整。一片是一轮，三人合计 100%，最左边是移动之前。乙固定占 30%，β 同时用于旧记录和新票。
    </figcaption>
  </figure>
</template>

<style scoped>
figure.lab.bonds {
  --tall-phone: 240px;
}
</style>
