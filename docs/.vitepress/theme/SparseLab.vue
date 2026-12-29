<script setup lang="ts">
import { computed, ref, shallowRef } from "vue";
import Blocks from "./Blocks.vue";
import { useSpring } from "./motion";
import type { Solid } from "./solids";

const SIDE = 64;
const N = SIDE * SIDE;
const KEEP = 0.95; // 没传的误差并入下一轮时乘的系数

// 教学数据。各处改动的大小用固定的随机数生成，附近的位置大小相近。
let seed = 7;
function random() {
  seed = (seed * 48271) % 2147483647;
  return seed / 2147483647;
}
const normal = () => Math.sqrt(-2 * Math.log(random())) * Math.cos(2 * Math.PI * random());
const rough = Array.from({ length: N }, (_, i) => {
  const [x, z] = [(i % SIDE) / SIDE, Math.floor(i / SIDE) / SIDE];
  return 0.0045 * Math.exp(0.7 * Math.sin(6.5 * x + 1) * Math.cos(5 * z) + 0.45 * Math.sin(13 * z + 5 * x));
});
const fresh = () => rough.map((size) => size * normal());

const changes = shallowRef(fresh());
const round = ref(1);
const exponent = ref(6); // 滑杆按 2 的次方走
const sent = computed(() => Math.round(2 ** exponent.value));
const sorted = ref(false);
const ranks = computed(() => {
  const order = changes.value.map((_, i) => i).sort((a, b) => Math.abs(changes.value[b]) - Math.abs(changes.value[a]));
  const rank = new Array<number>(N);
  order.forEach((i, n) => (rank[i] = n));
  return rank;
});
function next() {
  const more = fresh();
  changes.value = changes.value.map((left, i) => more[i] + (ranks.value[i] < sent.value ? 0 : KEEP * left));
  round.value++;
}

const CELL = 0.112;
const TALL = 38;
const drawn = useSpring(
  () =>
    changes.value.flatMap((change, i) => {
      const n = sorted.value ? ranks.value[i] : N - 1 - i; // 重排后最大的一行在最前面
      return [Math.min(2, Math.abs(change) * TALL), (n % SIDE) - 31.5, 31.5 - Math.floor(n / SIDE)];
    }),
  90,
);
const front = useSpring(() => [exponent.value], 420);
const full = computed(() => blocks.value?.drawn);
const blocks = ref<InstanceType<typeof Blocks>>();
const lit = ref<string>();
const pointed = computed(() => (lit.value && lit.value !== "rest" ? +lit.value : undefined));
const solids = computed(() => {
  const line = 2 ** front.value[0];
  const all: Solid[] = [];
  for (let i = 0; i < N; i++) {
    const up = Math.min(1, Math.max(0, line - ranks.value[i]));
    if (!full.value && !up) continue;
    const [h, x, z] = [drawn.value[i * 3], drawn.value[i * 3 + 1], drawn.value[i * 3 + 2]];
    const blue = up > 0.5 || i === pointed.value ? 1 : 0;
    all.push({ key: String(i), x: x * CELL, z: z * CELL, w: CELL - 0.012, d: CELL - 0.012, h: h + 0.03 + 0.3 * up, tone: blue ? 0 : 0.5, blue });
  }
  // 没有显卡时只画选中的，其余并成一块底板
  if (!full.value) all.push({ key: "rest", x: 0, z: 0, w: SIDE * CELL, d: SIDE * CELL, h: 0.16, y: -0.16, tone: 0.5 });
  return all;
});
const part = computed(() => {
  const share = N / sent.value;
  return Number.isInteger(share) ? `1/${share.toLocaleString()}` : `${((sent.value / N) * 100).toFixed(1)}%`;
});
</script>

<template>
  <figure class="lab" style="--tall: 420px; --tall-phone: 290px">
    <strong>4,096 处改动，每处都要传吗？</strong>
    <p class="result">
      <template v-if="sent < N">只传最大的 <b>{{ sent.toLocaleString() }} 处</b>，占 {{ part }}</template>
      <template v-else><b>4,096 处</b>全传</template>
      <small v-if="pointed !== undefined">
        这一处改了 {{ Math.abs(changes[pointed]).toFixed(4) }}，第 {{ (ranks[pointed] + 1).toLocaleString() }} 大，{{ ranks[pointed] < sent ? "本轮传出去" : "留在本地" }}。
      </small>
      <small v-else-if="sent === N">没有留在本地的改动。</small>
      <small v-else-if="round === 1">其余 {{ (N - sent).toLocaleString() }} 处留在本地，乘 0.95 后加进下一轮。</small>
      <small v-else>第 {{ round }} 轮。上一轮没传的乘 0.95 垫在底下，积几轮就可能选上。</small>
    </p>
    <Blocks
      ref="blocks"
      :solids="solids"
      :stage="[SIDE * CELL, 1.75, SIDE * CELL]"
      :yaw="-0.5"
      :pitch="0.62"
      :pad="[8, 4, 8]"
      alt="64 乘 64 的积木，每块是一处改动，高低是改动的大小。选中的变蓝并高出一截。"
      @update:lit="lit = $event"
    />
    <label class="dial">
      <span>传多少处</span>
      <input v-model.number="exponent" v-fill type="range" min="0" max="12" step="0.25" :aria-valuetext="`${sent} 处`" />
      <output>{{ sent.toLocaleString() }} 处</output>
    </label>
    <div class="choices">
      <button type="button" :aria-pressed="sorted" @click="sorted = !sorted">按大小重排</button>
      <button type="button" class="go" @click="next">训练下一轮</button>
    </div>
    <figcaption>
      改动的大小是教学数据，每组 4,096 处和传 64 处是训练报告里的设置。通信还要传位置，处数的比例不能当成字节压缩率。
    </figcaption>
  </figure>
</template>
