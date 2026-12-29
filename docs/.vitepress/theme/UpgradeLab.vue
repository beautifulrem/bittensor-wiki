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
      : [{ at: i + 0.5, h: 0.05, text: "待出块" }],
  ),
);
</script>

<template>
  <WalkLab
    v-model="at"
    title="运行时代码写入块与新版本首次执行块的单块延迟"
    alt="四根柱体对应相邻四个区块。下半段为该区块实际执行的运行时版本，顶盖为链上存储的代码版本；顶盖在 9,781,144 块变为 v602，实际执行顺延至下一块生效。"
    :to="4"
    :step="1"
    :inset="0.5"
    name="观测区块"
    :text="`区块 ${now.id}，执行 v${now.run}，存着 v${now.code}`"
    :bars="bars"
    :tags="tags"
    :ticks="blocks.map(({ id }, i) => [i + 0.5, '…' + id.slice(-3)])"
    :tall="2"
    style="--tall: 205px; --tall-phone: 190px"
  >
    <template #result>
      第 {{ now.id }} 块执行 <b v-if="now.run === 602">v602</b><template v-else>v601</template>
      <small>{{ now.run === now.code ? `链上存储的运行时代码同为 v${now.code}。` : `新代码 v${now.code} 已在本块写入存储，自下一区块起正式执行。` }}</small>
    </template>
    柱体下段为该块实际执行的运行时版本（对应 LastRuntimeUpgrade 读数），顶盖为块末存储的 WASM 代码版本。
  </WalkLab>
</template>
