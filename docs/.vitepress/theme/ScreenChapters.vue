<script setup lang="ts">
import { inject } from "vue";
import { sections } from "../sections";

const close = inject<() => void>("close-screen");
</script>

<template>
  <nav aria-label="章节">
    <a v-for="{ text, items } in sections" :key="text" :href="'/directory/#' + text" @click="close">
      {{ text }}<small>{{ items.length }}</small>
    </a>
  </nav>
</template>

<style scoped>
nav {
  display: grid;
  grid-template-columns: 1fr 1fr;
  column-gap: 24px;
  margin-top: 20px;
  border-top: 2px solid var(--ink);
}
a {
  display: flex;
  align-items: center;
  justify-content: space-between;
  min-height: 44px;
  border-bottom: 1px solid var(--line);
  font-weight: 550;
}
small {
  color: var(--muted);
  font-size: 13px;
}
</style>
