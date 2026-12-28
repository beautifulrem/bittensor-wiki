<script setup lang="ts">
import { ref, watch } from "vue";
import { headings, seen } from "./reading";

const list = ref<HTMLElement>();
watch(seen, ([first]) => list.value?.children[first]?.scrollIntoView({ block: "nearest" }));
</script>

<template>
  <nav v-if="headings.length" class="outline" aria-labelledby="outline-title">
    <h2 id="outline-title">本页目录</h2>
    <ul ref="list">
      <li v-for="({ link, title, deep }, i) in headings" :key="link">
        <a
          :href="link"
          :class="{ deep, seen: i >= seen[0] && i <= seen[1] }"
          :aria-current="i === seen[0] ? 'location' : undefined"
        >
          {{ title }}
        </a>
      </li>
    </ul>
  </nav>
</template>

<style scoped>
h2 {
  margin-bottom: 8px;
  font-size: 14px;
  font-weight: 650;
  line-height: 20px;
}
a {
  position: relative;
  display: block;
  padding: 4px 0 4px 18px;
  color: var(--muted);
  font-size: 13px;
  line-height: 19.5px;
  text-wrap: pretty;
  transition: color 0.15s;
}
a.deep {
  padding-left: 32px;
}
/* 每节一块，屏幕里露出的几块是蓝的 */
a::before {
  content: "";
  position: absolute;
  inset: 0 auto 2px 0;
  width: 6px;
  background: var(--line);
  transition: background 0.15s;
}
.seen {
  color: var(--ink);
}
.seen::before {
  background: var(--blue);
}
.seen,
.seen::before {
  transition-duration: 0s;
}
@media (hover: hover) {
  a:hover {
    color: var(--blue);
  }
}
</style>
