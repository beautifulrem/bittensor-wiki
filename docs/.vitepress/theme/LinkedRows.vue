<script setup lang="ts">
// 包住 Markdown 表格，让表里的行和图互相指认。行号跨表连续数。
import { onMounted, ref, watchEffect } from "vue";

const props = defineProps<{ on: number; hide?: (row: number) => boolean }>();
const emit = defineEmits<{ hover: [row?: number]; pick: [row: number] }>();
const root = ref<HTMLElement>();
onMounted(() => {
  const tables = [...root.value!.querySelectorAll("table")];
  const rows = [...root.value!.querySelectorAll<HTMLElement>("tbody tr")];
  rows.forEach((row, i) => {
    row.addEventListener("pointerenter", (event) => event.pointerType === "mouse" && emit("hover", i));
    row.addEventListener("pointerleave", () => emit("hover"));
    row.addEventListener("click", () => emit("pick", i));
  });
  watchEffect(() => {
    rows.forEach((row, i) => {
      row.hidden = !!props.hide?.(i);
      row.classList.toggle("on", i === props.on);
    });
    if (!props.hide) return;
    for (const table of tables) {
      // 整张表都筛掉时，连同上面的标题一起收起。
      let part: Element = table;
      while (part.parentElement !== root.value) part = part.parentElement!;
      const empty = !table.querySelector("tbody tr:not([hidden])");
      part.toggleAttribute("hidden", empty);
      part.previousElementSibling?.toggleAttribute("hidden", empty);
    }
  });
});
</script>

<template>
  <div ref="root"><slot /></div>
</template>

<style scoped>
div :deep(tbody tr) {
  cursor: pointer;
}
.vp-doc div :deep(tr.on:nth-child(n)) {
  background: var(--ground);
}
div :deep(tr.on td:first-child) {
  color: var(--blue);
  font-weight: 650;
  box-shadow: -10px 0 var(--ground), -14px 0 var(--blue);
}
div :deep(td:first-child) {
  min-width: 108px;
}
@media (min-width: 721px) {
  div :deep(td:first-child) {
    white-space: nowrap;
  }
}
div :deep([hidden]) {
  display: none !important;
}
</style>
