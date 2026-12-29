<script setup lang="ts">
import { computed, onUnmounted, ref } from "vue";
import Blocks from "./Blocks.vue";
import Dial from "./Dial.vue";
import { useSpring } from "./motion";
import { settle } from "./yuma";
import { useNarrow } from "./narrow";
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
const TALL = 3.2;
const narrow = useNarrow();
const step = computed(() => (narrow.value ? 0.095 : 0.14));
const DEEP = 1.1;
const OUT = 0.7; // 丙的积木比甲乙多伸出来多少
const X = (n: number) => (n - LAST / 2 - 0.5) * step.value + 0.42;
const bygone = computed(() => ({ x: X(1) - 0.62, w: 0.5 })); // 移动之前的一片，宽一些
const parts = useSpring(() => [old.value, ...history.value.map((r) => r[version.value])].flat(), 380);
const others = useSpring(
  () => history.value.map((r) => r[version.value === "classic" ? "modern" : "classic"][2]),
  380,
);
const front = useSpring(() => [round.value, Number(carry.value)], 800); // 走到第几轮，把手和积木都跟着它
const filled = (n: number) => Math.min(1, Math.max(0, front.value[0] - n + 1));
const face = (share: number, n: number) => DEEP / 2 + (share < parts.value[n * 3 + 2] ? OUT : 0);
const solids = computed((): Solid[] => [
  ...Array.from({ length: LAST + 1 }, (_, n) => {
    const on = n ? filled(n) : front.value[1];
    const [first, second, third] = parts.value.slice(n * 3, n * 3 + 3).map((share) => share * on * TALL);
    const base = { ...(n ? { x: X(n), w: step.value - 0.02 } : bygone.value), z: 0, d: DEEP };
    return [
      { ...base, key: `丙${n}`, z: OUT / 2, d: DEEP + OUT, h: n ? Math.max(0.04, third) : third, tone: on > 0.5 ? 0 : 0.5, blue: on },
      { ...base, key: `乙${n}`, h: second - 0.03, y: third + 0.03, tone: 0.5 },
      { ...base, key: `甲${n}`, h: first - 0.03, y: third + second + 0.03, tone: 0.5 },
    ];
  }).flat(),
  // 挡住片与片之间透过来的底色
  { key: "back", x: X(0.5) + (front.value[0] * step.value) / 2, z: -DEEP / 2 - 0.02, w: front.value[0] * step.value, d: 0.04, h: TALL * 0.97 },
  // 另一版里丙的分红，刻成正面的一道黑线
  ...others.value.map((share, i) => ({
    key: "另",
    x: X(i + 1),
    z: face(share, i + 1),
    w: step.value + 0.01,
    d: 0.04,
    h: filled(i + 1) > 0.9 ? 0.07 : 0,
    y: share * TALL,
  })),
]);

const lit = ref<string>();
// 指着哪一片就写哪一轮，平时写当前这轮
const told = computed(() => {
  const n = +(lit.value?.match(/\d+/)?.[0] ?? round.value);
  const shares = n ? history.value[n - 1][version.value] : old.value;
  return `${n ? `第 ${n} 轮` : "迁移前"}：甲 ${show(shares[0], 1)}，乙 ${show(shares[1], 1)}，丙 ${show(shares[2], 1)}`;
});
const marks = computed((): Mark[] => {
  const start = carry.value ? 0 : 1; // 没有旧记录时，名字贴着第 1 轮
  const [upper, middle, lower] = parts.value.slice(start * 3);
  const x = start ? X(0.5) : bygone.value.x - bygone.value.w / 2;
  const second = lower + middle / 2;
  const gap = narrow.value ? 0.14 : 0.09; // 两个名字至少隔开一行字
  const early = round.value < 13; // 线还短时，字写在线的后面
  const spot = early ? round.value : Math.ceil(round.value * 0.6);
  const other = versions.find(({ key }) => key !== version.value)!;
  const share = others.value[spot - 1];
  return [
    { key: "other", at: [X(early ? spot + 0.5 : spot), share * TALL + 0.07, face(share, spot)], text: `${other.name} 里的丙`, side: early ? "right" : "top" },
    ...[
      { text: "甲", y: Math.max(second + gap, lower + middle + upper / 2) },
      { text: "乙", y: second },
      { text: "丙", y: lower / 2, blue: true },
    ].map(({ y, ...look }): Mark => ({ key: look.text, at: [x, y * TALL, DEEP / 2], side: "left", ...look })),
    ...(carry.value ? [{ key: "old", at: [bygone.value.x, 0, DEEP / 2 + OUT] as Mark["at"], text: "迁移前", side: "bottom" as const }] : []),
    ...[1, 10, 25, 50].map((n): Mark => ({ key: "n" + n, at: [X(n), 0, DEEP / 2 + OUT], text: n === 1 ? "1" : `第 ${n} 轮`, side: "bottom" })),
  ];
});
const handles = computed((): Handle[] => [
  {
    key: "round",
    at: [X(front.value[0]), TALL + 0.1, DEEP / 2],
    along: [step.value, 0, 0],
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
  <figure class="lab" style="--tall: 350px; --tall-phone: 240px">
    <strong>质押迁移后历史债券与分红的多轮收敛</strong>
    <p class="result">
      第 {{ round }} 轮，丙分到 <b>{{ show(now[version][2]) }}</b>
      <small v-if="carry">迁移前丙占 20% 质押、分红 {{ show(before) }}；维持相同评分矩阵连续结算后渐近收敛至 {{ show(settled) }}。</small>
      <small v-else>不带入历史债券时，首轮即达稳态值 {{ show(settled) }}，后续轮次保持不变。</small>
    </p>
    <Blocks
      v-model:lit="lit"
      :solids="solids"
      :marks="marks"
      :handles="handles"
      :stage="[LAST * step + 0.85, TALL, DEEP + OUT * 2]"
      :yaw="-0.22"
      :pitch="0.36"
      :pad="[14, 14, 28]"
      alt="五十列薄片对应连续五十轮结算。蓝色为丙的分红占比，灰色为甲与乙的分红占比。"
      @drag="(_, value) => go(value)"
    />
    <div class="choices">
      <button v-for="{ key, name } in versions" :key="key" type="button" :aria-pressed="version === key" @click="version = key">
        {{ name }}
      </button>
      <button type="button" class="go" @click="play">{{ playing ? "暂停推演" : "连续推演 50 轮" }}</button>
    </div>
    <Dial v-model="percent" name="丙的质押占比" :min="1" :max="69" :text="percent + '%'" />
    <p class="formula">{{ told }}</p>
    <details>
      <summary>历史债券开关与扣除系数 β</summary>
      <label><input v-model="carry" type="checkbox" /> 带入稳态历史债券（迁移前按 50 / 30 / 20 质押连续提交相同评分）</label>
      <div class="choices" role="group" aria-label="超额评分的扣除比例 β">
        <button v-for="b in [0, 0.5, 1]" :key="b" type="button" :aria-pressed="penalty === b" @click="penalty = b">
          β = {{ b * 100 }}%
        </button>
      </div>
      <p>第 {{ round }} 轮丙在 Yuma 2 中获配 {{ show(now.classic[2]) }}，在 Yuma 3 中获配 {{ show(now.modern[2]) }}；矿工 A 每轮固定获配 {{ show(now.incentive[0]) }}。</p>
    </details>
    <figcaption>
      按固定更新率 10% 连续推算（忽略定点取整）。每列薄片对应一轮结算，总高为 100%；乙固定占 30% 质押，β 同时作用于历史债券与当轮评分。
    </figcaption>
  </figure>
</template>
