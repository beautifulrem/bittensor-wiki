<script setup lang="ts">
import { computed, nextTick, ref } from "vue";
import type { Vector } from "./board";
import Blocks from "./Blocks.vue";
import { useSpring } from "./motion";
import { things, type Piece } from "./objects";
import type { Mark } from "./solids";
import { stories } from "./stories";

const open = ref(0);
const lit = ref<string>();
const thing = computed(() => things[stories[open.value].id]);

// 七件实物用同一批积木，多出来的缩成零。每块八个数，最后三个数是场地的宽、高、深，镜头按它取景。都由弹簧带着走。
const COUNT = Math.max(...Object.values(things).map(({ pieces }) => pieces.length));
const SPARE = { x: 0, z: 0, w: 0.01, d: 0.01, h: 0 };
const goal = computed(() => {
  const { pieces } = thing.value;
  const list = Array.from({ length: COUNT }, (_, i) => {
    const { x, z, w, d, h, y = 0, tone = 0, blue = 0 } = pieces[i] ?? { ...SPARE, x: pieces[i % pieces.length].x, z: pieces[i % pieces.length].z };
    return [x, z, w, d, h, y, tone, blue];
  });
  const most = (size: (piece: Piece) => number) => Math.max(...pieces.map(size));
  return [
    ...list.flat(),
    most(({ x, w }) => 2 * Math.abs(x) + w),
    most(({ y = 0, h }) => y + h),
    most(({ z, d }) => 2 * Math.abs(z) + d),
  ];
});
const moving = useSpring(() => goal.value, 260);
const stage = computed(() => moving.value.slice(-3) as Vector);
const busy = computed(() => moving.value.some((n, i) => Math.abs(n - goal.value[i]) > 0.15)); // 积木快到位了才写字
const solids = computed(() =>
  Array.from({ length: COUNT }, (_, i) => {
    const [x, z, w, d, h, y, tone, blue] = moving.value.slice(i * 8, i * 8 + 8).map((n, k) => (k > 1 ? Math.max(0, n) : n));
    return { key: String(i), x, z, w, d, h, y, tone, blue };
  }),
);
const marks = computed((): Mark[] => {
  const { marks, pieces } = thing.value;
  const piece = pieces[Number(lit.value ?? -1)];
  if (!piece?.tell) return marks.map((mark, i) => ({ ...mark, key: "m" + i }));
  // 指着一块时写出它是什么，原来浮在上方的字先让开
  return [
    ...marks.filter(({ side }) => side).map((mark, i) => ({ ...mark, key: "m" + i })),
    { key: "tell", at: [piece.x, (piece.y ?? 0) + piece.h + 0.1, piece.z - piece.d / 2], text: piece.tell, blue: !!piece.blue },
  ];
});

// 手机上答案展开在问题下面，收起前一份会让整页变短，按下的那一行要留在原处。
async function choose(i: number, event: MouseEvent) {
  const row = event.currentTarget as Element;
  const { top } = row.getBoundingClientRect();
  lit.value = undefined;
  open.value = i;
  await nextTick();
  scrollBy({ top: row.getBoundingClientRect().top - top, behavior: "instant" });
}
</script>

<template>
  <section class="questions" id="阅读路线">
    <h2>先挑一个问题</h2>
    <template v-for="(story, i) in stories" :key="story.id">
      <h3 :style="{ order: i * 3 }">
        <button type="button" :aria-expanded="i === open" :aria-controls="'steps-' + story.id" @click="choose(i, $event)">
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
    <figure :class="{ busy }" :style="{ order: open * 3 + 1 }">
      <Blocks v-model:lit="lit" :solids="solids" :marks="marks" :stage="stage" :pad="[36, 40, 48]" :pitch="0.56" :alt="thing.note" />
      <figcaption>{{ thing.note }}</figcaption>
    </figure>
  </section>
</template>

<style scoped>
.questions {
  display: grid;
  grid-template: auto repeat(8, auto) 1fr / minmax(0, 1.3fr) minmax(0, 1fr);
  column-gap: clamp(24px, 3vw, 48px);
  overflow-anchor: none;
}
.VPHome .vp-doc .questions h2 {
  grid-area: 1 / 1;
  order: -1;
  margin: 0 0 -6px; /* 和第一个问题同一行，不把那行撑高 */
}
.vp-doc figure {
  --tall: 460px;
  --tall-phone: 260px;
  grid-area: 2 / 1 / -1;
  margin: 0;
}
.busy :deep(.mark) {
  opacity: 0;
  transition: none;
}
.vp-doc figcaption {
  max-width: 40em;
  min-height: 3.2em;
  margin: 0;
  font-size: 14px;
  line-height: 1.6;
  text-wrap: pretty;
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
/* 七份答案叠在问题下面的同一格，问题那几行不动 */
.answer {
  grid-area: 9 / 2;
  padding-top: 12px;
  border-top: 1px solid var(--line);
  visibility: hidden;
}
.answer.open {
  visibility: visible;
}
.vp-doc .answer p {
  margin: 0 0 6px;
  color: var(--muted);
  font-size: 15px;
  line-height: 1.65;
}
.vp-doc .answer ol {
  display: grid;
  margin: 0;
  padding: 0;
  list-style: none;
}
.vp-doc .answer li {
  display: grid;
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
@media (max-width: 860px) {
  .questions {
    display: flex;
    flex-direction: column;
  }
  .VPHome .vp-doc .questions h2 {
    margin-bottom: 10px;
  }
  .vp-doc figcaption {
    margin-bottom: 8px;
  }
  .answer {
    padding: 0 0 10px;
    border: 0;
  }
  .answer:not(.open) {
    display: none;
  }
  .vp-doc .answer a {
    min-height: 44px;
  }
}
</style>
