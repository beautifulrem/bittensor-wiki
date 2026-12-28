<script setup lang="ts">
import { loading, read } from "./reading";
</script>

<template>
  <i class="reading-bar" :class="{ loading }" :style="{ '--read': read / 36 }" aria-hidden="true" />
</template>

<style scoped>
/* 一排 36 块，读过的填蓝。页面下载慢时，一段蓝块来回走，表示点击已经生效。 */
.reading-bar {
  display: block;
  height: 6px;
  background: linear-gradient(var(--blue), var(--blue)) no-repeat 0 / calc(100% * var(--read)) var(--line);
  mask: linear-gradient(90deg, #000 calc(100% - 2px), transparent 0) 0 / calc(100% / 36);
}
.loading {
  background-size: calc(100% / 9);
  animation: wait 0.9s steps(8) infinite alternate;
}
@keyframes wait {
  to {
    background-position: 100%;
  }
}
@media print {
  .reading-bar {
    display: none;
  }
}
</style>
