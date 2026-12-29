<script setup lang="ts">
import { computed, ref } from "vue";
import Blocks from "./Blocks.vue";
import { swap } from "./economy";
import { useSpring } from "./motion";
import type { Handle, Mark, Solid } from "./solids";

const [TAO, ALPHA] = [1000, 10000]; // 开始时的池子，两边等权
const STAKE = 100; // 受害者投入的 TAO
const MOST = 200;
const front = ref(100); // 攻击者抢先投入的 TAO

function run(front: number) {
  const bought = swap(front, TAO, ALPHA, 0.5);
  const got = swap(STAKE, TAO + front, ALPHA - bought, 0.5);
  const back = swap(bought, ALPHA - bought - got, TAO + front + STAKE, 0.5);
  return { got, back, price: (TAO + front) / (ALPHA - bought) };
}
const alone = run(0).got;
const now = computed(() => run(front.value));
const lost = computed(() => alone - now.value.got);

// 从左到右是块里的先后。两边的高是 TAO，中间的高是 alpha
const PER_TAO = 0.0125;
const PER_ALPHA = 0.003;
const X = [-3, 0, 3];
const DEEP = 1.7;
const drawn = useSpring(() => [front.value], 800);
const solids = computed((): Solid[] => {
  const [put] = drawn.value;
  const { got, back } = run(put);
  const side = { z: 0, w: 1.7, d: DEEP };
  const middle = { x: X[1], z: 0, w: 2.6, d: DEEP };
  const high = Math.max(0.02, put * PER_TAO);
  return [
    { key: "in", x: X[0], ...side, h: high },
    { key: "got", ...middle, h: got * PER_ALPHA, blue: 1 },
    { key: "lost", ...middle, y: got * PER_ALPHA + 0.03, h: Math.max(0, (alone - got) * PER_ALPHA - 0.03), tone: 1 },
    { key: "back", x: X[2], ...side, h: high },
    { key: "won", x: X[2], ...side, y: high + 0.03, h: Math.max(0, (back - put) * PER_TAO), blue: 1 },
  ];
});
const lit = ref<string>();
const marks = computed((): Mark[] => {
  const [put] = drawn.value;
  const { got, back } = now.value;
  const foot = { side: "bottom" } as const;
  return [
    { key: "1", at: [X[0], 0, DEEP / 2], text: "1 攻击者先买", note: `投 ${front.value} TAO`, ...foot },
    { key: "2", at: [X[1], 0, DEEP / 2], text: "2 受害者质押", note: `投 ${STAKE} TAO`, ...foot },
    { key: "3", at: [X[2], 0, DEEP / 2], text: "3 攻击者卖出", note: `收回 ${back.toFixed(2)} TAO`, ...foot },
    { key: "got", at: [X[1], (run(put).got * PER_ALPHA) / 2, DEEP / 2], text: `${got.toFixed(2)} alpha`, side: "on", pale: true },
    ...(front.value
      ? ([
          { key: "lost", at: [X[1], alone * PER_ALPHA, -DEEP / 2], text: `少拿 ${lost.value.toFixed(2)}` },
          { key: "won", at: [X[2], run(put).back * PER_TAO, -DEEP / 2], text: `赚 ${(back - front.value).toFixed(2)}`, blue: true },
        ] satisfies Mark[])
      : []),
  ];
});
const handles = computed((): Handle[] => [
  {
    key: "front",
    at: [X[0], drawn.value[0] * PER_TAO, 0],
    along: [0, PER_TAO, 0],
    value: front.value,
    min: 0,
    max: MOST,
    step: 5,
    name: "攻击者抢先投入的 TAO",
    text: `${front.value} TAO`,
  },
]);
</script>

<template>
  <figure class="lab" style="--tall: 350px; --tall-phone: 230px">
    <strong>抢跑的人投得越多，受害者少拿多少？</strong>
    <p class="result">
      受害者拿到 <b>{{ now.got.toFixed(2) }} alpha</b>
      <small v-if="front">
        比没人抢跑少 {{ ((lost / alone) * 100).toFixed(2) }}%。轮到这笔质押时，现价已从 0.100 推到 {{ now.price.toFixed(3) }}。
      </small>
      <small v-else>没人抢跑，100 TAO 按自己造成的滑点成交。往上拖左边的方块试试。</small>
    </p>
    <Blocks
      v-model:lit="lit"
      :solids="solids"
      :marks="marks"
      :handles="handles"
      :stage="[7.7, 2.9, DEEP]"
      :yaw="-0.26"
      :pitch="0.4"
      :pad="[14, 22, 48]"
      alt="从左到右是同一块里的三笔交易。左边黑块是攻击者投入的 TAO，中间蓝块是受害者拿到的 alpha，斜线是少拿的部分，右边是攻击者收回的 TAO，蓝色是赚到的。"
      @drag="(_, value) => (front = value)"
    />
    <label class="dial">
      <span>攻击者先投</span>
      <input v-model.number="front" v-fill type="range" min="0" :max="MOST" step="5" :aria-valuetext="`${front} TAO`" />
      <output>{{ front }} TAO</output>
    </label>
    <figcaption>开始时池里有 1,000 TAO 和 10,000 alpha，两边等权，不计兑换费和交易费。两侧的高是 TAO，中间的高是 alpha，不能互相比较。</figcaption>
  </figure>
</template>
