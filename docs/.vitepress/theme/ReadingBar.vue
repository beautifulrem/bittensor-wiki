<script setup lang="ts">
import { read } from "./reading";
</script>

<template>
  <i class="reading-bar" :style="{ '--read': read / 36 }" aria-hidden="true" />
</template>

<style scoped>
/* 一排 36 块，读过的填蓝。 */
.reading-bar {
  display: block;
  height: 6px;
  background: linear-gradient(var(--blue), var(--blue)) no-repeat 0 / calc(100% * var(--read)) var(--line);
  mask: linear-gradient(90deg, #000 calc(100% - 2px), transparent 0) 0 / calc(100% / 36);
}
@media print {
  .reading-bar {
    display: none;
  }
}
</style>
