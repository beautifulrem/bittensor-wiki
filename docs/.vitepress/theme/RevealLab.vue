<script setup lang="ts">
import { computed, ref, shallowRef, watch } from "vue";
import Blocks from "./Blocks.vue";
import PlayBar from "./PlayBar.vue";
import { useSpring } from "./motion";
import { useNarrow } from "./narrow";
import { usePlay } from "./play";
import type { Handle, Mark, Solid } from "./solids";

// 位置都从第 40 轮第 1 块数起，这一块记作 1。第 42 轮第 1 块是 721，第 43 轮第 1 块是 1,081。
const TEMPO = 360;
const OPEN = 2 * TEMPO + 1;
const LOST = 3 * TEMPO + 1;
const pulses = [
  { name: "脉冲按时到", at: OPEN },
  { name: "第 180 块才到", at: OPEN + 179 },
  { name: "没来", at: Infinity },
];
const pulse = shallowRef(pulses[0]);
const sent = ref(1); // 第 40 轮第几块提交
const stop = computed(() => Math.min(pulse.value.at, LOST));
const opened = computed(() => pulse.value.at < LOST);

const root = ref<HTMLElement>();
const { at, playing, seek, toggle } = usePlay(root, () => stop.value - sent.value, 4);
const now = computed(() => sent.value + at.value);
const over = computed(() => now.value >= stop.value);
// 改提交的位置或脉冲时，时钟停在原来那一块。原来已经走完的，仍然走完。
watch([sent, stop], ([from, end], [before, last]) => {
  const was = before + at.value;
  seek(Math.max(0, (was >= last ? end : Math.min(was, end)) - from));
});
// 正文按约数写，这里也取到整十
const about = (blocks: number) => Math.round(blocks / 10) * 10;
const waited = (blocks: number) =>
  blocks < 300 ? `${Math.round(blocks / 5)} 分钟` : `${(blocks / 300).toFixed(1)} 小时`;

const narrow = useNarrow();
const round = computed(() => (narrow.value ? 1.55 : 2.4)); // 一轮有多长
const X = (n: number) => ((n - 1) / TEMPO - 1.75) * round.value;
const DECK = 0.55;
const TALL = 1.6;
const WIDE = 0.5; // 箱子和签名的左边对准所在的那一块
const RAIL = 1.5; // 前面一条是 Drand 的时钟
const SCORES = [1.6, 1.1, 0.6];
const clock = useSpring(() => [sent.value, now.value], 800);
const arrived = computed(() => over.value && clock.value[1] > stop.value - 10);
const end = useSpring(() => [Number(arrived.value && opened.value), Number(arrived.value && !opened.value)], 260);

const solids = computed((): Solid[] => {
  const [open, lost] = end.value.map((n) => Math.max(0, n));
  const [from, x] = clock.value.map(X);
  const slot = X(OPEN);
  const last = X(LOST) + round.value / 2;
  const box = { x: x + WIDE / 2, w: WIDE };
  const rail = { z: RAIL, d: 0.75, h: 0.3, tone: 0.5 };
  return [
    ...[0, 1, 2, 3].map((i): Solid => {
      const w = i < 3 ? round.value : round.value / 2; // 第 43 轮只画开头
      return { key: "deck" + i, x: X(1 + i * TEMPO) + w / 2, z: 0, w: w - 0.05, d: 2.1, h: DECK, tone: 0.5 };
    }),
    // 第 42 轮开头留着一个缺口，等那一个脉冲的签名
    { ...rail, key: "rail0", x: (X(1) + slot) / 2, w: slot - X(1) - 0.05 },
    { ...rail, key: "rail1", x: (slot + WIDE + last) / 2, w: last - slot - WIDE - 0.05 },
    { key: "pulse", x: X(Math.min(pulse.value.at, LOST)) + WIDE / 2, z: RAIL, w: WIDE - 0.08, d: 0.7, h: open && 0.8, y: 1.6 * Math.max(0, 1 - open) + (pulse.value.at > OPEN ? 0.3 : 0) },
    { key: "trail", x: (from + x) / 2, z: 0, w: Math.max(0, x - from), d: 0.8, h: x - from > 0.02 ? 0.16 : 0, y: DECK, tone: 0.22 },
    { ...box, key: "box", z: 0, d: 1.7, h: TALL * (1 - 0.92 * open), y: DECK, tone: lost },
    ...SCORES.map((score, i): Solid => ({ key: "s" + i, x: box.x, w: 0.42, z: (i - 1) * 0.55, d: 0.48, h: score * open, y: DECK + TALL * (1 - 0.92 * open), blue: 1 })),
  ];
});
const marks = computed((): Mark[] => {
  const x = X(clock.value[1]) + WIDE / 2;
  const top = DECK + TALL;
  return [
    ...[40, 41, 42, 43].map((n, i): Mark => ({ key: "r" + n, at: [X(1 + (i < 3 ? i + 0.5 : 3.25) * TEMPO), 0, RAIL + 0.38], text: `第 ${n} 轮`, side: "bottom" })),
    !arrived.value
      ? { key: "box", at: [x, top, -0.85], text: "密文" }
      : opened.value
        ? { key: "box", at: [x, top + 0.13, -0.55], text: "评分写入", blue: true }
        : { key: "box", at: [x, top, -0.85], text: "整批删除" },
    arrived.value && opened.value
      ? { key: "pulse", at: [X(pulse.value.at) + WIDE, 0.7, RAIL + 0.35], text: "签名到了", side: "right" }
      : { key: "pulse", at: [X(OPEN) + WIDE / 2, 0.3, RAIL], text: "等签名" },
    { key: "rail", at: [X(530), 0.3, RAIL], text: "Drand", side: "on" },
  ];
});
const handles = computed((): Handle[] => [
  {
    key: "sent",
    at: [X(clock.value[0]), DECK, 1.05],
    along: [round.value / TEMPO, 0, 0],
    value: sent.value,
    min: 1,
    max: TEMPO,
    step: 1,
    name: "在第 40 轮第几块提交",
    text: `第 ${sent.value} 块`,
  },
]);
</script>

<template>
  <figure ref="root" class="lab" style="--tall: 320px; --tall-phone: 220px">
    <strong>第 40 轮交的评分，什么时候公开？</strong>
    <p class="result">
      <template v-if="!over">第 {{ 40 + Math.floor((now - 1) / TEMPO) }} 轮，已封存约 {{ about(at) }} 块</template>
      <b v-else-if="opened">第 42 轮第 {{ stop - OPEN + 1 }} 块打开</b>
      <template v-else>等到第 43 轮，还没打开就删了</template>
      <small v-if="!over">在第 40 轮的任何一块提交，都归第 40 批。</small>
      <small v-else-if="pulse.at === OPEN">等了约 {{ about(at) }} 块，合 {{ waited(at) }}。早交多等，晚交少等，打开的时刻一样。</small>
      <small v-else-if="opened">等了约 {{ about(at) }} 块。第 1 块取出时签名没到，留在队里逐块重试。</small>
      <small v-else>整个第 42 轮都在重试。第 43 轮第 1 块起，第 40 批过期，这张评分作废。</small>
    </p>
    <Blocks
      :solids="solids"
      :marks="marks"
      :handles="handles"
      :stage="[round * 3.5, 2.1, 3.2]"
      :yaw="0.22"
      :pitch="0.44"
      :pad="[6, 26, 30]"
      alt="四块平台是第 40 到 43 轮，前面一条是 Drand 的时钟，在第 42 轮开头缺一块。黑色箱子是加密的评分，从提交的位置往右走，缺的签名落下时打开，露出蓝色的分数。"
      @drag="(_, value) => (sent = value)"
    />
    <PlayBar :at="Math.round(at)" :end="stop - sent" :playing="playing" name="提交后过了多少块" :text="waited(at)" @seek="seek" @toggle="toggle" />
    <label class="dial">
      <span>第 40 轮第几块提交</span>
      <input v-model.number="sent" v-fill type="range" min="1" :max="TEMPO" step="1" />
      <output>第 {{ sent }} 块</output>
    </label>
    <div class="choices" role="group" aria-label="Drand 脉冲何时上链">
      <button v-for="p in pulses" :key="p.name" type="button" :aria-pressed="pulse === p" @click="pulse = p">
        {{ p.name }}
      </button>
    </div>
    <figcaption>
      周期 360 块，延迟 2 轮，每块按 12 秒计。后排是子网的轮次，前排是 Drand 的时钟，三个分数是示意。解开以后还要过业务校验，不通过也会丢弃。
    </figcaption>
  </figure>
</template>
