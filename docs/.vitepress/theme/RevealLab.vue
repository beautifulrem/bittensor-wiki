<script setup lang="ts">
import { computed, ref, shallowRef, watch } from "vue";
import Blocks from "./Blocks.vue";
import PlayBar from "./PlayBar.vue";
import { useSpring } from "./motion";
import { usePlay } from "./play";
import type { Handle, Mark, Solid } from "./solids";

// 位置都从第 40 轮第 1 块数起，这一块记作 1。第 42 轮第 1 块是 721，第 43 轮第 1 块是 1,081。
const TEMPO = 360;
const OPEN = 2 * TEMPO + 1;
const pulses = [
  { name: "脉冲按时到", at: OPEN },
  { name: "第 15 块到", at: OPEN + 14 },
  { name: "没来", at: Infinity },
];
const pulse = shallowRef(pulses[0]);
const sent = ref(1); // 第 40 轮第几块提交
const stop = computed(() => Math.min(pulse.value.at, 3 * TEMPO + 1));
const opened = computed(() => pulse.value.at <= 3 * TEMPO);

const root = ref<HTMLElement>();
const { at, playing, seek, toggle } = usePlay(root, () => stop.value - sent.value, 4);
watch([sent, pulse], () => seek(stop.value - sent.value));
const now = computed(() => sent.value + at.value);
const over = computed(() => now.value >= stop.value);
// 正文按约数写，这里也取到整十
const about = (blocks: number) => Math.round(blocks / 10) * 10;
const waited = (blocks: number) =>
  blocks < 300 ? `${Math.round(blocks / 5)} 分钟` : `${(blocks / 300).toFixed(1)} 小时`;

const ROUND = 2.15; // 一轮有多长
const X = (n: number) => ((n - 1) / TEMPO - 1.75) * ROUND;
const DECK = 0.5;
const DEEP = 2.4;
const BOX = 1.5;
const SCORES = [1.35, 0.5, 0.9];
const lid = useSpring(() => [Number(over.value && opened.value), Number(over.value && !opened.value)], 130);
const place = useSpring(() => [sent.value], 420);

const solids = computed((): Solid[] => {
  const [open, lost] = lid.value.map((n) => Math.max(0, n));
  const from = X(place.value[0]);
  const x = X(place.value[0] + at.value);
  const body = BOX * (1 - 0.88 * Math.min(1, open + lost)); // 打开时露出分数，删除时压扁
  const top = DECK + body;
  const trail = Math.max(0, x - BOX / 2 - from);
  return [
    ...[0, 1, 2, 3].map((i): Solid => {
      const w = i < 3 ? ROUND : ROUND / 2; // 第 43 轮只画开头
      return { key: "deck" + i, x: X(1 + i * TEMPO) + w / 2, z: 0, w: w - 0.06, d: DEEP, h: DECK, tone: 0.5 };
    }),
    { key: "trail", x: from + trail / 2, z: 0, w: trail, d: 0.7, h: trail && 0.24, y: DECK, blue: 1 },
    { key: "body", x, z: 0, w: BOX, d: BOX, h: body, y: DECK, tone: 1 },
    { key: "lid", x, z: -0.95 * open, w: BOX, d: BOX, h: 0.16, y: top + 2 * open * (1 - open), tone: 1 },
    ...SCORES.map((score, i): Solid => ({ key: "s" + i, x: x + (i - 1) * 0.44, z: 0.1, w: 0.38, d: 0.9, h: open > 0.02 ? score * open : 0, y: top })),
  ];
});
const marks = computed((): Mark[] => {
  const x = X(place.value[0] + at.value);
  return [
    ...[40, 41, 42, 43].map((n, i): Mark => ({ key: "r" + n, at: [X(1 + (i < 3 ? i + 0.5 : 3.25) * TEMPO), 0, DEEP / 2], text: `第 ${n} 轮`, side: "bottom" })),
    over.value
      ? opened.value
        ? { key: "box", at: [x, DECK + 1.6, 0], text: "评分写入", blue: true }
        : { key: "box", at: [x, DECK + 0.4, -0.6], text: "整批删除" }
      : { key: "box", at: [x, DECK + BOX + 0.16, -0.5], text: "密文", note: "只有提交者知道内容" },
  ];
});
const handles = computed((): Handle[] => [
  {
    key: "sent",
    at: [X(place.value[0]), DECK, DEEP / 2],
    along: [ROUND / TEMPO, 0, 0],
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
  <figure ref="root" class="lab" style="--tall: 350px; --tall-phone: 230px">
    <strong>第 40 轮交的评分，什么时候公开？</strong>
    <p class="result">
      <template v-if="!over">第 {{ 40 + Math.floor((now - 1) / TEMPO) }} 轮，已封存约 {{ about(at) }} 块</template>
      <template v-else-if="opened">
        等约 {{ about(at) }} 块，<b>第 42 轮第 {{ stop - OPEN + 1 }} 块打开</b>
      </template>
      <template v-else>等到第 43 轮，还没打开就删了</template>
      <small v-if="!over">评分按哪一轮交的归批，提前或推后几块都在第 40 批。</small>
      <small v-else-if="pulse.at === OPEN">合 {{ waited(at) }}。早交多等，晚交少等，打开的时刻一样。</small>
      <small v-else-if="opened">第 42 轮第 1 块就取出过这一批。签名没到，留在队里逐块重试。</small>
      <small v-else>整个第 42 轮都在重试。第 43 轮第 1 块起，第 40 批过期，这张评分作废。</small>
    </p>
    <Blocks
      :solids="solids"
      :marks="marks"
      :handles="handles"
      :stage="[ROUND * 3.5, 2.1, DEEP]"
      :yaw="0.28"
      :pitch="0.46"
      :pad="[16, 34, 34]"
      alt="四块平台是第 40 到 43 轮。斜线箱子是加密的评分，从提交的位置出发，走到第 42 轮，脉冲到了才打开，露出黑色的分数。"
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
      周期 360 块，延迟 2 轮，每块按 12 秒计。蓝条是封存的时间，箱里三个分数是示意。解开以后还要过业务校验，不通过也会丢弃。
    </figcaption>
  </figure>
</template>
