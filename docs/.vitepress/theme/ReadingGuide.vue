<script setup lang="ts">
import { useData } from "vitepress";
import { onMounted, shallowRef, watch } from "vue";
import { picture, stories } from "./stories";

const { hash } = useData();
const selected = shallowRef(stories[0]);
onMounted(() => {
  watch(
    hash,
    (value) => {
      selected.value = stories.find((story) => "#" + story.id === value) ?? stories[0];
    },
    { immediate: true },
  );
});
</script>

<template>
  <div class="reader-map">
    <header>
      <h1>阅读指南</h1>
      <nav aria-label="选择阅读主题">
        <a
          v-for="story in stories"
          :key="story.id"
          :href="'#' + story.id"
          :aria-current="selected === story ? 'location' : undefined"
        >
          {{ story.label }}
        </a>
      </nav>
    </header>
    <div class="reading">
      <span v-for="story in stories" :key="story.id" :id="story.id" />
      <section
        v-for="story in stories"
        v-show="selected === story"
        :key="story.id"
        :aria-label="story.label"
      >
        <div class="story-cover">
          <div>
            <h2>{{ story.title }}</h2>
            <p>{{ story.intro }}</p>
          </div>
          <img :src="picture(story.id)" width="1200" height="800" alt="" loading="lazy" />
        </div>
        <ol>
          <li v-for="[title, label, href] in story.steps" :key="href">
            <a :href="href">
              <strong>{{ title }}</strong>
              <span>{{ label }}</span>
            </a>
          </li>
        </ol>
      </section>
    </div>
  </div>
</template>

<style scoped>
.reader-map {
  display: grid;
  grid-template-columns: 210px minmax(0, 1fr);
  gap: clamp(28px, 5vw, 72px);
  margin-top: clamp(32px, 4vw, 56px);
}
.vp-doc .reader-map h1 {
  margin: 0 0 24px;
  font-size: clamp(36px, 3.4vw, 46px);
}
.vp-doc .reader-map a {
  color: var(--ink);
  text-decoration: none;
}
nav a {
  display: block;
  margin-left: -12px;
  padding: 9px 12px;
}
.vp-doc .reader-map nav a[aria-current] {
  background: var(--ink);
  color: var(--paper);
}
.reading {
  position: relative;
}
.reading > span {
  position: absolute;
  top: -110px;
}
.story-cover {
  display: grid;
  grid-template-columns: 1fr 1.1fr;
  align-items: center;
}
.story-cover > div {
  padding-block: clamp(16px, 2vw, 28px);
}
.vp-doc .story-cover h2 {
  margin: 0 0 14px;
  font: 650 clamp(24px, 2.4vw, 34px) / 1.35 var(--vp-font-family-base);
}
.story-cover p {
  margin: 0;
  line-height: 1.75;
  text-wrap: pretty;
}
.story-cover img {
  width: 100%;
  height: auto;
}
ol {
  margin: 12px 0 0;
  padding: 0;
  list-style: none;
  counter-reset: step;
}
li {
  margin: 0;
  border-bottom: 1px solid var(--line);
  counter-increment: step;
}
li a {
  display: grid;
  grid-template-columns: 1.6em 1fr auto;
  align-items: baseline;
  padding: 18px 0;
}
li a::before {
  content: counter(step);
  font: 650 18px/1 var(--vp-font-family-base);
  color: var(--blue);
}
li strong {
  font-size: 18px;
  font-weight: 550;
}
li span {
  color: var(--muted);
  font-size: 14px;
}
@media (hover: hover) {
  nav a:not([aria-current]):hover {
    background: var(--wash);
  }
  li a:hover strong {
    color: var(--blue);
  }
}
@media (max-width: 860px) {
  .reader-map {
    display: block;
  }
  nav {
    display: flex;
    flex-wrap: wrap;
    margin-bottom: 20px;
  }
  nav a {
    margin: 0;
  }
}
@media (max-width: 640px) {
  .story-cover {
    grid-template-columns: 1fr;
  }
  li a {
    grid-template-columns: 1.6em 1fr;
    gap: 2px 0;
  }
  li span {
    grid-column: 2;
  }
}
</style>
