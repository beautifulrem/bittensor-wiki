<script setup lang="ts">
import DefaultTheme, { useSidebar } from "vitepress/theme-without-fonts";
import { sections } from "../sections";
import { usePlace } from "./place";
import PreviewCard from "./PreviewCard.vue";
import { trackReading } from "./reading";
import ReadingBar from "./ReadingBar.vue";

const { chapter, at } = usePlace();
const { hasSidebar } = useSidebar();
trackReading();
</script>

<template>
  <DefaultTheme.Layout>
    <template #layout-top>
      <ReadingBar v-if="hasSidebar" class="on-nav beside" />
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
    <template #layout-bottom>
      <PreviewCard />
    </template>
  </DefaultTheme.Layout>
</template>
