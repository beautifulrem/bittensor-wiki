---
layout: home
title: 全部目录
---

<script setup lang="ts">
import { computed, ref } from "vue"
import { sections } from "./.vitepress/sections"

const filter = ref("")
const directory = computed(() => {
  const term = filter.value.trim().toLowerCase()
  return sections.map(({ text, items }) => ({
    text,
    items: items.filter(page => page.link !== "/directory/" && (text + " " + page.text).toLowerCase().includes(term))
  })).filter(group => group.items.length)
})
</script>

# 全部目录

<div class="directory-search">
  <input v-model="filter" type="search" aria-label="筛选目录" placeholder="按章节或标题筛选" />
  <span role="status">{{ directory.reduce((n, group) => n + group.items.length, 0) }} 篇</span>
</div>
<nav class="wiki-directory" aria-label="全部目录">
  <section v-for="group in directory" :key="group.text">
    <h3>{{ group.text }} <small>{{ group.items.length }}</small></h3>
    <div>
      <a v-for="page in group.items" :key="page.link" :href="page.link">{{ page.text }}</a>
    </div>
  </section>
  <p v-if="!directory.length">没有匹配的标题，请换个关键词或使用顶部的全文搜索。</p>
</nav>
