<script setup lang="ts">
import { computed, ref } from "vue";
import WalkLab from "./WalkLab.vue";

// 每一块执行时用的版本，和执行完链上存着的代码
const blocks = [
  { id: "9,781,143", run: 601, code: 601 },
  { id: "9,781,144", run: 601, code: 602 },
  { id: "9,781,145", run: 602, code: 602 },
  { id: "9,781,146", run: 602, code: 602 },
];
const at = ref(1.5);
const now = computed(() => blocks[Math.floor(at.value)]);
const LID = 0.34;
const bars = computed(() =>
  blocks.flatMap(({ run, code }, i) => {
    const out = i <= at.value;
    const look = (version: number) => ({ from: i + 0.06, to: i + 0.94, tone: 0.5, blue: out && version === 602 });
    return [
      { ...look(run), h: out ? 1 - LID - 0.03 : 0.05 },
      { ...look(code), h: out ? LID : 0, y: out ? 1 - LID : 0 },
    ];
  }),
);
const tags = computed(() =>
  blocks.flatMap(({ run, code }, i) =>
    i <= at.value
      ? [
          { at: i + 0.5, h: 0.32, text: `v${run}`, side: "on" as const, pale: run === 602 },
          { at: i + 0.5, h: 1, text: `存 v${code}`, blue: code === 602 },
        ]
      : [{ at: i + 0.5, h: 0.05, text: "还没出" }],
  ),
);
</script>

<template>
  <WalkLab
    v-model="at"
    title="代码写进去了，这一块用的是新版吗？"
    alt="四块积木是相邻四个区块。下半截是这一块执行的版本，盖子是链上存着的代码。盖子在 9,781,144 变成 602，下半截晚一块才变。"
    :to="4"
    :step="1"
    :inset="0.5"
    name="看到第几块"
    :text="`区块 ${now.id}，执行 v${now.run}，存着 v${now.code}`"
    :bars="bars"
    :tags="tags"
    :ticks="blocks.map(({ id }, i) => [i + 0.5, '…' + id.slice(-3)])"
    :tall="2"
    style="--tall: 205px; --tall-phone: 190px"
  >
    <template #result>
      第 {{ now.id }} 块执行 <b v-if="now.run === 602">v602</b><template v-else>v601</template>
      <small>{{ now.run === now.code ? `存着的代码也是 v${now.code}。` : `代码已经写成 v${now.code}，下一块才用上。` }}</small>
    </template>
    下半截是这一块执行的版本，LastRuntimeUpgrade 读到的是它。盖子是链上存着的代码。
  </WalkLab>
</template>
