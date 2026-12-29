<script setup lang="ts">
import { computed, ref } from "vue";
import Blocks from "./Blocks.vue";
import { useSpring } from "./motion";
import { useNarrow } from "./narrow";
import type { Handle, Mark, Solid } from "./solids";

// 甲六成质押，给 X 三分之一，余下给 Z。乙四成，给 Y 和 Z 各一半。甲可以从 Z 匀一点给 Y。
const given = ref(0); // 甲给 Y 的分数
const names = ["X", "Y", "Z"];
const scores = computed(() => [
  [1 / 3, 0],
  [given.value, 1 / 2],
  [2 / 3 - given.value, 1 / 2],
]);
const STAKE = [0.6, 0.4];
const total = (row: number[]) => row[0] * STAKE[0] + row[1] * STAKE[1];
const ranks = computed(() => scores.value.map(total));
const trust = computed(() => scores.value.map((row) => total(row.map((n) => Number(n > 0)))));
const pay = computed(() => {
  const raw = ranks.value.map((r, i) => r / (1 + Math.exp(-10 * (trust.value[i] - 0.5))));
  const sum = raw.reduce((a, b) => a + b, 0);
  return raw.map((n) => n / sum);
});
const show = (n: number, digits = 2) => (n * 100).toFixed(digits) + "%";

const TALL = 2.6; // 1 分有多高，100% 奖励也是这么高
const DEEP = 1.3;
const FLOOR = 0.16; // 垫板：黑色的一段算作支持
const narrow = useNarrow();
const wide = computed(() => (narrow.value ? 1.2 : 1.7)); // 全部质押有多宽
const slim = computed(() => wide.value * 0.37); // 奖励那根柱子
const left = (i: number) => (i - 1) * wide.value * 1.62 - (wide.value + slim.value + 0.1) / 2;
const high = useSpring(() => [...scores.value.flat(), ...pay.value], 800);
const backed = useSpring(() => scores.value.flat().map((n) => Number(n > 0)), 380);
const solids = computed((): Solid[] =>
  names.flatMap((name, i): Solid[] => [
    ...[0, 1].flatMap((who): Solid[] => {
      const base = { x: left(i) + wide.value * (who ? 0.8 : 0.3), z: 0, w: wide.value * STAKE[who] - 0.04, d: DEEP };
      return [
        { ...base, key: `floor${name}${who}`, h: FLOOR, tone: 0.5 * (1 - backed.value[i * 2 + who]), d: DEEP + 0.3 },
        { ...base, key: name + who, h: high.value[i * 2 + who] * TALL, y: FLOOR + 0.02 },
      ];
    }),
    { key: "pay" + name, x: left(i) + wide.value + 0.1 + slim.value / 2, z: 0, w: slim.value, d: DEEP + 0.3, h: high.value[6 + i] * TALL + FLOOR, blue: 1 },
  ]),
);
const marks = computed((): Mark[] =>
  // X 的奖励往左写，甲给 Y 的积木升高时才挡不住
  names.flatMap((name, i): Mark[] => [
    { key: "r" + name, at: [left(i) + wide.value / 2, 0, DEEP / 2 + 0.15], text: `${name} 得 ${ranks.value[i].toFixed(4).replace(/0{1,3}$/, "")}`, note: `支持度 ${show(trust.value[i], 0)}`, side: "bottom" },
    { key: "p" + name, at: [left(i) + wide.value + 0.1 + slim.value / 2 - (i ? 0 : 0.4), high.value[6 + i] * TALL + FLOOR, -DEEP / 2], text: show(pay.value[i]), blue: true },
  ]),
);
const handles = computed((): Handle[] => [
  {
    key: "given",
    at: [left(1) + wide.value * 0.4, FLOOR + 0.02 + high.value[2] * TALL, DEEP / 2],
    along: [0, TALL, 0],
    value: given.value,
    min: 0,
    max: 0.6,
    step: 0.001,
    name: "拖动甲给 Y 的分数",
    text: `甲给 Y ${given.value}，Y 得 ${show(pay.value[1])}`,
  },
]);
</script>

<template>
  <figure class="lab" style="--tall: 330px; --tall-phone: 230px">
    <strong>甲匀一点分数给 Y，奖励会变多少？</strong>
    <p class="result">
      甲给 Y {{ given }}，Y 得 <b>{{ show(pay[1]) }}</b>
      <small v-if="given">支持 Y 的质押从 40% 变成 100%，Y 的排名分从 0.2 变成 {{ +ranks[1].toFixed(4) }}。</small>
      <small v-else>X 和 Y 的排名分都是 0.2。支持 X 的质押有 60%，支持 Y 的只有 40%。</small>
    </p>
    <Blocks
      :solids="solids"
      :marks="marks"
      :handles="handles"
      :stage="[wide * 4.7, 2.05, DEEP + 0.3]"
      :yaw="0.24"
      :pitch="0.42"
      :pad="[8, 22, 44]"
      alt="三组积木，分别是矿工 X、Y、Z。积木的宽是评分者的质押，高是给的分数，蓝色柱子是得到的奖励。"
      @drag="(_, value) => (given = value)"
    />
    <div class="choices" role="group" aria-label="甲给 Y 的分数">
      <button v-for="n in [0, 0.001, 0.1]" :key="n" type="button" :aria-pressed="given === n" @click="given = n">{{ n ? `给 ${n}` : "不给" }}</button>
    </div>
    <figcaption>每组左边是甲，占六成质押，右边是乙，占四成。积木正面的面积是排名分，没给分的一段垫板是灰的，蓝色是占矿工奖励的比例。</figcaption>
  </figure>
</template>
