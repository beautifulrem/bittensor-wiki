<script setup lang="ts">
import DefaultTheme, { useSidebar } from "vitepress/theme-without-fonts";
import { defineAsyncComponent, onMounted, watch } from "vue";
import { sections } from "../sections";
import { usePlace } from "./place";
import PreviewCard from "./PreviewCard.vue";
import { loading, trackReading } from "./reading";
import ReadingBar from "./ReadingBar.vue";
import { remember } from "./search";
import SiteFooter from "./SiteFooter.vue";

const MissingPage = defineAsyncComponent(() => import("./MissingPage.vue"));
const { path, chapter, at } = usePlace();
const { hasSidebar } = useSidebar();
trackReading();
onMounted(() => {
  watch(path, (link) => at.value >= 0 && remember(link), { immediate: true });
  // 指到搜索按钮就先取索引，打开时不用等
  const warm = () => (import("./SearchBox.vue"), import("../search.data"));
  document.querySelector(".VPNavBarSearch")?.addEventListener("pointerenter", warm, { once: true });
});
</script>

<template>
  <DefaultTheme.Layout>
    <template #layout-top>
      <ReadingBar v-if="hasSidebar || loading" class="on-nav" :class="{ beside: hasSidebar }" />
    </template>
    <template #doc-before>
      <nav v-if="chapter" class="chapter" aria-label="当前位置">
        <a href="/directory/">全部目录</a>
        <span aria-hidden="true">/</span>
        <a :href="'/directory/#' + chapter.text">{{ chapter.text }}</a>
        <span>{{ at + 1 }}/{{ chapter.items.length }}</span>
      </nav>
    </template>
    <template #nav-screen-content-after>
      <nav class="screen-chapters" aria-label="章节">
        <a v-for="{ text, items } in sections" :key="text" :href="items[0].link">
          {{ text }}<small>{{ items.length }}</small>
        </a>
      </nav>
    </template>
    <template #not-found><MissingPage /></template>
    <template #layout-bottom>
      <SiteFooter />
      <PreviewCard />
    </template>
  </DefaultTheme.Layout>
</template>
