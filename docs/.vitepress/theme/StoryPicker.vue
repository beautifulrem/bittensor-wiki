<script setup lang="ts">
import { computed, ref } from "vue";
import Blocks from "./Blocks.vue";
import { useSpring } from "./motion";
import { STAGE, things } from "./objects";
import { stories } from "./stories";

const open = ref(0);
const thing = computed(() => things[stories[open.value].id]);

// 七件实物用同一批积木，多出来的缩成零。每块八个数，由弹簧带着走。
const COUNT = Math.max(...Object.values(things).map(({ pieces }) => pieces.length));
const SPARE = { x: 0, z: 0, w: 0.01, d: 0.01, h: 0 };
const moving = useSpring(
  () =>
    Array.from({ length: COUNT }, (_, i) => {
      const { pieces } = thing.value;
      const { x, z, w, d, h, y = 0, tone = 0, blue = 0 } = pieces[i] ?? { ...SPARE, x: pieces[i % pieces.length].x, z: pieces[i % pieces.length].z };
      return [x, z, w, d, h, y, tone, blue];
    }).flat(),
  120,
);
const solids = computed(() =>
  Array.from({ length: COUNT }, (_, i) => {
    const [x, z, w, d, h, y, tone, blue] = moving.value.slice(i * 8, i * 8 + 8).map((n, k) => (k > 1 ? Math.max(0, n) : n));
    return { key: String(i), x, z, w, d, h, y, tone, blue };
  }),
);
const marks = computed(() => thing.value.marks.map((mark, i) => ({ ...mark, key: String(i) })));
</script>

<template>
  <section class="questions" id="阅读路线">
    <h2>先挑一个问题</h2>
    <template v-for="(story, i) in stories" :key="story.id">
      <h3 :style="{ order: i * 3 }">
        <button type="button" :aria-expanded="i === open" :aria-controls="'steps-' + story.id" @click="open = i">
          {{ story.title }}<small>{{ story.label }}</small>
        </button>
      </h3>
      <div :id="'steps-' + story.id" class="answer" :class="{ open: i === open }" :style="{ order: i * 3 + 2 }">
        <p>{{ story.intro }}</p>
        <ol>
          <li v-for="[title, label, href] in story.steps" :key="href">
            <a :href="href">{{ title }}<small>{{ label }}</small></a>
          </li>
        </ol>
      </div>
    </template>
    <figure :style="{ order: open * 3 + 1 }">
      <Blocks :solids="solids" :marks="marks" :stage="STAGE" :pad="[12, 36, 40]" :alt="thing.note" />
      <figcaption>{{ thing.note }}</figcaption>
    </figure>
  </section>
</template>

<style scoped>
.questions {
  display: grid;
  grid-template: auto repeat(14, auto) 1fr / minmax(0, 1.15fr) minmax(0, 1fr);
  column-gap: clamp(32px, 4vw, 64px);
}
.VPHome .vp-doc .questions h2 {
  grid-area: 1 / 2;
  order: -1;
  margin: 0 0 14px;
}
.vp-doc figure {
  --tall: 540px;
  --tall-phone: 290px;
  grid-area: 1 / 1 / -1;
  align-self: center;
  margin: 0;
}
.vp-doc figcaption {
  max-width: 40em;
  min-height: 3.2em;
  margin: 0 auto;
  font-size: 14px;
  line-height: 1.6;
  text-align: center;
  text-wrap: balance;
  font-variant-numeric: tabular-nums;
}
.vp-doc h3 {
  grid-column: 2;
  margin: 0;
  border-top: 1px solid var(--line);
  letter-spacing: 0;
}
h3 button {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 20px;
  width: 100%;
  min-height: 46px;
  padding: 9px 0;
  font-size: 18px;
  font-weight: 600;
  line-height: 1.5;
  text-align: left;
}
h3 button[aria-expanded="true"] {
  color: var(--blue);
}
small {
  flex: none;
  color: var(--muted);
  font-size: 14px;
  font-weight: 400;
}
/* 展开和收起同时进行，总高度基本不变 */
.answer {
  grid-column: 2;
  height: 0;
  overflow: clip;
  visibility: hidden;
  transition: height 0.26s var(--ease-out), visibility 0.26s;
}
.answer.open {
  height: auto;
  visibility: visible;
}
.vp-doc .answer p {
  margin: 0 0 4px;
  color: var(--muted);
  font-size: 15px;
  line-height: 1.65;
}
.vp-doc .answer ol {
  min-height: 200px;
  margin: 0;
  padding: 0 0 10px;
  list-style: none;
}
.vp-doc .answer li {
  margin: 0;
}
.vp-doc .answer a {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
  min-height: 38px;
  padding-left: 14px;
  border-left: 3px solid var(--blue);
  color: var(--ink);
  font-weight: 500;
  line-height: 1.5;
  text-decoration: none;
}
@media (hover: hover) {
  h3 button:hover,
  .vp-doc .answer a:hover {
    color: var(--blue);
  }
  .vp-doc .answer a:hover {
    text-decoration: underline;
  }
}
@media (prefers-reduced-motion: reduce) {
  .answer {
    transition: none;
  }
}
@media (max-width: 860px) {
  .questions {
    display: flex;
    flex-direction: column;
  }
  .vp-doc figure {
    align-self: stretch;
  }
  .vp-doc figcaption {
    margin-bottom: 8px;
    text-align: left;
    text-wrap: pretty;
  }
  .vp-doc .answer a {
    min-height: 44px;
  }
  .vp-doc .answer ol {
    min-height: 0;
  }
}
</style>
