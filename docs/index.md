---
layout: home
title: Bittensor 中文维基
---

<script setup lang="ts">
import { onMounted } from "vue"
import WikiHome from "./.vitepress/theme/WikiHome.vue"

// 已发布的首页书签随栏目迁移。
onMounted(() => {
  const anchor = location.hash.slice(1)
  for (const [page, names] of [
    ["guide", ["按学习目标选路线", "怎么读这些页面"]],
    ["lab", ["先算一遍再查答案"]],
    ["directory", ["全部页面", "按目的找页面"]],
  ] as const) {
    if (names.some(name => encodeURIComponent(name) === anchor)) location.replace("/" + page + "/")
  }
})
</script>

<WikiHome />
