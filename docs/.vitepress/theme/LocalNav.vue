<script setup lang="ts">
// 窄屏上留在顶部的一条：全部章节、正在读的一节、读到哪里。
import { computed, ref, watch } from "vue";
import { useRoute } from "vitepress";
import { useSidebar } from "vitepress/theme-without-fonts";
import ReadingBar from "./ReadingBar.vue";
import { headings, seen } from "./reading";
import { openSearch } from "./search";

defineProps<{ open: boolean }>();
defineEmits<{ "open-menu": [] }>();

const { hasSidebar } = useSidebar();
const route = useRoute();
const listing = ref(false);
const root = ref<HTMLElement>();
const toggle = ref<HTMLButtonElement>();
const now = computed(() => headings.value[seen.value[0]]);
watch(() => route.path, () => (listing.value = false));

function outside(event: Event) {
  if (!root.value?.contains(event.target as Node)) listing.value = false;
}
watch(listing, (on) => (on ? addEventListener : removeEventListener)("pointerdown", outside));
function escape() {
  listing.value = false;
  toggle.value?.focus();
}
</script>

<template>
  <div v-if="hasSidebar" ref="root" class="local-nav" @keydown.esc="listing && escape()">
    <button class="menu" type="button" :aria-expanded="open" aria-controls="VPSidebarNav" @click="$emit('open-menu')">
      章节
    </button>
    <button class="search" type="button" aria-label="搜索" @click="openSearch()">
      <span class="vp-icon DocSearch-Search-Icon" />
    </button>
    <button
      v-if="headings.length"
      ref="toggle"
      class="now"
      type="button"
      :aria-expanded="listing"
      aria-controls="local-outline"
      @click="listing = !listing"
    >
      <span>{{ now?.title ?? "本页目录" }}</span>
      <small>{{ Math.max(0, seen[0]) + Number(!!now) }}/{{ headings.length }}</small>
    </button>
    <nav v-if="listing" id="local-outline" aria-label="本页目录" @click="listing = false">
      <a href="#" class="top">返回顶部</a>
      <a
        v-for="({ link, title, deep }, i) in headings"
        :key="link"
        :href="link"
        :class="{ deep }"
        :aria-current="i === seen[0] ? 'location' : undefined"
      >
        {{ title }}
      </a>
    </nav>
    <ReadingBar />
  </div>
</template>

<style scoped>
.local-nav {
  position: sticky;
  top: 0;
  z-index: var(--vp-z-index-local-nav);
  display: grid;
  grid-template-columns: auto 44px minmax(0, 1fr);
  height: 50px;
  background: var(--paper);
  font-size: 14px;
}
button {
  display: flex;
  align-items: center;
  gap: 10px;
  height: 44px;
  font-size: inherit;
}
button:focus-visible {
  outline-offset: -4px;
}
.menu {
  padding: 0 12px 0 24px;
  font-weight: 650;
}
.search {
  justify-content: center;
}
.search .vp-icon {
  width: 18px;
  height: 18px;
}
.menu::before {
  content: "";
  width: 14px;
  height: 14px;
  background: linear-gradient(currentColor 4px, transparent 0) 0 0 / 100% 5px;
}
.now {
  grid-column: 3;
  justify-content: end;
  padding: 0 24px 0 0;
  color: var(--muted);
}
.now span {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: var(--ink);
}
small {
  flex: none;
  font-size: 13px;
  font-variant-numeric: tabular-nums;
}
.now::after {
  content: "";
  flex: none;
  width: 8px;
  height: 8px;
  margin-top: -4px;
  border: solid currentColor;
  border-width: 0 2px 2px 0;
  rotate: 45deg;
  transition: rotate 0.2s var(--ease-out);
}
.now[aria-expanded="true"]::after {
  margin-top: 4px;
  rotate: 225deg;
}
nav {
  position: absolute;
  top: 100%;
  right: 16px;
  left: 16px;
  overflow: auto;
  max-height: calc(100dvh - 130px);
  border: 2px solid var(--ink);
  background: var(--paper);
  overscroll-behavior: contain;
}
nav a {
  display: flex;
  align-items: center;
  min-height: 44px;
  padding: 8px 14px;
  line-height: 1.5;
}
nav a.deep {
  padding-left: 32px;
  color: var(--muted);
}
nav a[aria-current] {
  background: var(--blue);
  color: var(--paper);
}
.top {
  border-bottom: 1px solid var(--line);
  color: var(--blue);
  font-weight: 650;
}
.reading-bar {
  grid-column: 1 / -1;
}
@media (min-width: 960px) {
  .local-nav {
    top: var(--vp-nav-height);
    grid-template-columns: minmax(0, 1fr);
    height: 44px;
    margin-left: var(--vp-sidebar-width);
    width: auto;
    border-bottom: 1px solid var(--line);
  }
  .menu,
  .search,
  .reading-bar {
    display: none;
  }
  .now {
    grid-column: 1;
    justify-content: start;
    padding-inline: 32px;
  }
  nav {
    right: auto;
    left: 32px;
    width: 340px;
  }
}
@media (min-width: 1280px) {
  .local-nav {
    display: none;
  }
}
@media (hover: hover) {
  nav a:not([aria-current]):hover {
    background: var(--ground);
  }
}
@media print {
  .local-nav {
    display: none;
  }
}
</style>
