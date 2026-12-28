<script setup lang="ts">
import { computed, ref } from "vue";
import Blocks from "./Blocks.vue";
import { useSpring } from "./motion";
import { useNarrow } from "./narrow";
import type { Mark, Solid } from "./solids";

// 用户调用恶意合约，合约再调用预编译。蓝色是预编译认定的调用者，和它因此能动的钱。
const cases = [
  { name: "CALL", caller: 1, open: 1, result: ["预编译看到的是合约，只能动", "合约自己的钱"], note: "用户的资产碰不到。" },
  { name: "DELEGATECALL", caller: 0, open: 1, result: ["预编译把合约当成用户，能转走", "用户的钱"], note: "这种调用保留上级调用者的身份。" },
  { name: "452 之后", caller: -1, open: 0, result: ["合约再用 DELEGATECALL，会被", "直接拒绝"], note: "只读和以太坊标准预编译照旧。" },
];
const names = ["用户", "恶意合约", "预编译"];
const picked = ref(1);
const now = computed(() => cases[picked.value]);
const lit = ref<string>();
const narrow = useNarrow();
const gap = computed(() => (narrow.value ? 1.95 : 3.3)); // 相邻两方的距离
const box = computed(() => (narrow.value ? 1.35 : 1.9));
const TALL = 1.1;
const FRONT = 1.5; // 钱放在主人前面
const X = (i: number) => (i - 1) * gap.value;
// 身份牌在谁头上、有多高，第二段调用伸出多远，两边的钱各推出去多少
const state = useSpring(() => {
  const { caller, open } = now.value;
  return [Math.max(0, caller), Number(caller >= 0), open, Number(caller === 0), Number(caller === 1)];
}, 260);
const solids = computed((): Solid[] => {
  const [holder, shown, open, ...moved] = state.value;
  const room = gap.value - box.value;
  const reach = room * (0.3 + 0.7 * open);
  const badge = { z: 0, w: box.value * 0.8, d: 0.95, h: 0.3 * Math.max(0, shown), y: 0.06 + TALL, blue: 1 };
  return [
    { key: "floor", x: 0, z: 0.6, w: 2 * gap.value + box.value + 0.3, d: 2.9, h: 0.06, tone: 0.5 },
    ...names.map((_, i) => ({ key: "party" + i, x: X(i), z: 0, w: box.value, d: 1.3, h: TALL, y: 0.06, tone: i === 2 ? 0.5 : 0 })),
    { key: "call0", x: -gap.value / 2, z: 0, w: room, d: 0.44, h: 0.36, y: 0.06 },
    { key: "call1", x: (box.value + reach) / 2, z: 0, w: reach, d: 0.44, h: 0.36, y: 0.06 },
    { ...badge, key: "holder", x: X(holder) },
    { ...badge, key: "seen", x: X(2) },
    // 能动的钱从一摞摊开，往右走
    ...moved.flatMap((far, i) =>
      [0, 1, 2].map((n) => ({
        key: `money${i}-${n}`,
        x: X(i) + far * (n + 1) * 0.2 * gap.value,
        z: FRONT,
        w: box.value * 0.44,
        d: 0.62,
        h: 0.2,
        y: 0.06 + (1 - far) * n * 0.22 + far * n * 0.04,
        tone: far > 0.4 ? 0 : 0.5,
        blue: Number(far > 0.4),
      })),
    ),
  ];
});
const marks = computed((): Mark[] => {
  const { caller } = now.value;
  return [
    ...names.map((text, i): Mark => ({ key: "name" + i, at: [X(i), 0.06 + TALL * 0.68, 0.65], text, side: "on", pale: i < 2 })),
    ...["用户的钱", "合约的钱"].map((text, i): Mark => ({ key: "money" + i, at: [X(i), 0, FRONT + 0.45], text, note: caller === i ? "能动" : "动不了", blue: caller === i, side: "bottom" })),
    { key: "seen", at: [X(2), 0.06 + TALL + 0.3, 0], text: caller < 0 ? "拒绝" : `看到的是${caller ? "合约" : "用户"}`, blue: caller >= 0 },
  ];
});
</script>

<template>
  <figure class="lab caller">
    <strong>恶意合约调用预编译，能动谁的钱？</strong>
    <p class="result" aria-live="polite">
      {{ now.result[0] }} <b>{{ now.result[1] }}</b>
      <small>{{ now.note }}</small>
    </p>
    <Blocks
      v-model:lit="lit"
      :solids="solids"
      :marks="marks"
      :stage="[2 * gap + box + 0.3, TALL + 0.36, 3.6]"
      :yaw="-0.2"
      :pitch="0.52"
      :pad="[14, 30, 40]"
      :alt="`从左到右是用户、恶意合约和预编译。${now.name}：${now.result.join('')}。`"
    />
    <div class="choices" role="group" aria-label="调用方式">
      <button v-for="({ name }, i) in cases" :key="name" type="button" :aria-pressed="picked === i" @click="picked = i">{{ name }}</button>
    </div>
  </figure>
</template>

<style scoped>
figure.caller {
  --tall: 340px;
  --tall-phone: 270px;
}
@media (max-width: 720px) {
  .VPDoc .vp-doc .caller .result {
    min-height: calc(2.7em + 32px);
  }
}
</style>
