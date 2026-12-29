<script setup lang="ts">
import { useData } from "vitepress";
import { computed, onMounted, ref, shallowRef, watch } from "vue";
import Blocks from "./Blocks.vue";
import { useSpring } from "./motion";
import { useNarrow } from "./narrow";
import { opened } from "./opened";
import { lengthOf } from "./minutes";
import type { Handle, Mark, Solid } from "./solids";
import { stories } from "./stories";
import { stay } from "./travel";

// 短的路线排在后面，右上角空出来写说明。
const routes = stories
  .map(({ id, label, title, intro, steps }) => {
    let at = 0;
    const stairs = steps.map(([ask, name, href, says], n) => {
      const long = lengthOf(href);
      return { key: `${id}-${n}`, n: n + 1, ask, name, href, says, path: href.split("#")[0], from: at, long, end: (at += long) };
    });
    return { id, label, title, intro, stairs, total: at };
  })
  .sort((a, b) => a.total - b.total);
const longest = routes.at(-1)!.total;

const { hash } = useData();
const seen = ref<string[]>([]);
const tabs = stories.map(({ id }) => routes.find((route) => route.id === id)!);
const route = shallowRef(tabs[0]);
const minute = ref(1); // 走到这条路线的第几分钟
const step = computed(() => route.value.stairs.find(({ end }) => minute.value < end) ?? route.value.stairs.at(-1)!);
const stand = ({ from, long }: { from: number; long: number }) => (minute.value = from + long / 2);
stand(route.value.stairs[0]);

// 左右是阅读时间，前后是七条路线，一块是一篇。窄屏只摆选中的那条，占满整行。
const narrow = useNarrow();
const rows = computed(() => (narrow.value ? [route.value] : routes));
const flat = computed(() => rows.value.flatMap((from, r) => from.stairs.map((stair) => ({ ...stair, r, route: from }))));
const LABEL = 1.1; // 左边留给路线名
const scale = computed(() => (narrow.value ? 7 / route.value.total : 13 / longest));
const X = (n: number) => (narrow.value ? n * scale.value - 3.5 : n * scale.value - 6.5 + LABEL / 2);
const Z = (r: number) => (r - (rows.value.length - 1) / 2) * 1.02;
const DEEP = 0.86;

const lit = ref<string>();
const shown = computed(() => flat.value.find(({ key }) => key === lit.value) ?? { ...step.value, route: route.value });
// 选中的路线高出一截，正在说明的那一块最高
const high = (key: string, of = route.value) => (key === shown.value.key ? 1.1 : of === route.value ? 0.8 : 0.5);
const heights = useSpring(() => flat.value.map(({ key, route: of }) => high(key, of)));
const drawn = useSpring(() => [X(minute.value), high(step.value.key), Z(rows.value.indexOf(route.value))], 800);
const solids = computed(() =>
  flat.value.map(({ key, r, from, end, path }, i): Solid => ({
    key,
    x: X((from + end) / 2),
    z: Z(r),
    w: X(end) - X(from) - 0.05,
    d: DEEP,
    h: heights.value[i],
    tone: seen.value.includes(path) || key === shown.value.key ? 0 : 0.5,
    blue: Number(key === shown.value.key),
  })),
);
const marks = computed((): Mark[] => {
  const top = Z(rows.value.indexOf(route.value));
  return [
    ...(narrow.value ? [] : routes.map(({ id, label }, r): Mark => ({
      key: id, at: [X(0) - 0.55, 0.3, Z(r)], text: label, side: "left", blue: label === shown.value.route.label,
    }))),
    // 序号和下面的清单对应，把手站着的那一块不写
    ...route.value.stairs.filter(({ key }) => key !== step.value.key).map(({ key, n, from, end, path }): Mark => ({
      key, at: [X((from + end) / 2), high(key), top], text: String(n), side: "on", pale: seen.value.includes(path) || key === lit.value,
    })),
  ];
});
const handles = computed((): Handle[] => [
  {
    key: "walk",
    at: [drawn.value[0], drawn.value[1] * 0.6, drawn.value[2] + DEEP / 2],
    along: [scale.value, 0, 0],
    value: minute.value,
    min: 0,
    max: route.value.total,
    step: 0.5,
    name: `沿${route.value.label}路线移动`,
    text: `第 ${Math.round(minute.value)} 分钟，${step.value.ask}`,
  },
]);

function pick(key?: string) {
  const found = flat.value.find((stair) => stair.key === key);
  if (!found) return;
  route.value = found.route;
  stand(found);
  history.replaceState(history.state, "", "#" + found.route.id);
}
function walk(value: number) {
  minute.value = value;
  lit.value = undefined; // 触屏点过的那一块不再占着说明
}
// 从这条路线里第一篇没打开过的开始
function start(to = route.value) {
  route.value = to;
  stand(to.stairs.find(({ path }) => !seen.value.includes(path)) ?? to.stairs[0]);
  lit.value = undefined;
}

// 要排在弹簧之后，弹簧才跟得上这里的改动。
onMounted(() => {
  seen.value = opened();
  watch(hash, (value) => start(tabs.find(({ id }) => "#" + id === value)), { immediate: true });
});
</script>

<template>
  <main class="map">
    <i v-for="{ id } in tabs" :id="id" :key="id" class="spot" />
    <header>
      <h1>阅读指南</h1>
      <nav aria-label="选择阅读路线">
        <a
          v-for="tab in tabs"
          :key="tab.id"
          :href="'#' + tab.id"
          :aria-current="route === tab || undefined"
          @click="start(tab), stay()"
        >
          {{ tab.label }}<small>{{ tab.total }} 分钟</small>
        </a>
      </nav>
    </header>
    <p class="how">每格对应一篇文章，横宽按每分钟 400 字折算阅读时长；灰色表示本机尚未访问。</p>
    <div class="board">
      <Blocks
        :lit="lit"
        :solids="solids"
        :marks="marks"
        :handles="handles"
        :stage="narrow ? [7, 1.1, 1] : [13 + LABEL, 0.7, 7]"
        :yaw="narrow ? -0.1 : 0.08"
        :pitch="narrow ? 0.62 : 0.7"
        :pad="narrow ? [4, 4, 10] : [4, 8, 6]"
        alt="七条阅读路线排成七行，单格对应一篇文章，横宽代表预计阅读时长。"
        @drag="(_, value) => walk(value)"
        @pick="pick"
        @update:lit="lit = $event ?? lit"
        @pointerleave="$event.pointerType === 'mouse' && (lit = undefined)"
      />
      <section class="here">
        <h2>{{ shown.ask }}</h2>
        <p>{{ shown.says }}</p>
        <a :href="shown.href">阅读《{{ shown.name }}》，约 {{ shown.long }} 分钟</a>
      </section>
    </div>
    <section class="route">
      <h2>{{ route.title }}</h2>
      <p>{{ route.intro }}</p>
      <ol>
        <li v-for="stair in route.stairs" :key="stair.key" :class="{ now: shown.key === stair.key }">
          <a :href="stair.href" @pointerenter="lit = stair.key" @pointerleave="lit = undefined" @focus="stand(stair)">
            <b>{{ stair.ask }}</b>
            <small>{{ stair.name }} · {{ stair.long }} 分钟{{ seen.includes(stair.path) ? " · 已读" : "" }}</small>
          </a>
        </li>
      </ol>
    </section>
  </main>
</template>

<style scoped>
.map {
  margin-top: 28px;
}
header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 32px;
}
.vp-doc .map h1 {
  margin: 0;
  font-size: 40px;
}
.vp-doc .map h2 {
  font-size: 24px;
  line-height: 1.4;
}
.vp-doc .map p {
  margin: 0;
  line-height: 1.7;
}
.vp-doc .map a {
  color: var(--ink);
  text-decoration: none;
}
.vp-doc .map .how {
  margin-top: 4px;
  color: var(--muted);
  font-size: 14px;
}
small {
  display: block;
  color: var(--muted);
  font-size: 13px;
  font-weight: 400;
}
nav {
  display: flex;
  margin-right: -14px;
}
nav a {
  flex: none;
  padding: 7px 14px;
  font-weight: 600;
  line-height: 1.4;
}
.vp-doc .map nav a[aria-current] {
  background: var(--blue);
  color: var(--paper);
}
nav a[aria-current] small {
  color: inherit;
}
.board {
  --tall: 470px;
  --tall-phone: 145px;
  position: relative;
}
.board :deep(.on) {
  -webkit-text-stroke: 0;
}
/* 暗色下积木都是浅的，序号一律用深字 */
.dark .board :deep(.on) {
  color: var(--paper);
}
/* 高度固定，沿路线拖动时按钮不动 */
.here {
  position: absolute;
  top: -8px;
  right: 0;
  width: 400px;
}
.vp-doc .here h2 {
  margin: 0 0 6px;
}
.vp-doc .map .here p {
  min-height: 3.4em;
}
.vp-doc .map .here a {
  display: inline-block;
  margin-top: 12px;
  padding: 10px 18px;
  background: var(--blue);
  color: var(--paper);
  font-weight: 600;
  text-autospace: normal;
  transition: scale .12s var(--ease-out);
}
.here a:active {
  scale: .97;
}
.route {
  display: grid;
  grid-template-columns: auto 1fr;
  align-items: baseline;
  gap: 0 24px;
}
.vp-doc .route h2 {
  margin: 0;
}
.vp-doc .route ol {
  grid-column: 1 / 3;
  display: flex;
  gap: 4px;
  min-height: 84px; /* 标题占两行时 */
  margin: 8px 0 0;
  padding: 0;
  list-style: none;
}
.vp-doc .route li {
  flex: 1 1 0;
  margin: 0;
  counter-increment: step;
}
li a {
  display: block;
  position: relative;
  padding: 8px 12px 8px 24px;
  line-height: 1.5;
}
li a::before {
  content: counter(step);
  position: absolute;
  left: 0;
  font-weight: 600;
}
li b {
  font-weight: 600;
}
li.now b,
li.now a::before {
  color: var(--blue);
}
@media (max-width: 1100px) {
  header {
    display: block;
  }
  nav {
    overflow-x: auto;
    margin: 8px -24px 0;
    padding-inline: 10px;
    scrollbar-width: none;
  }
  .board {
    --tall: clamp(300px, 38vw, 380px);
  }
  .here {
    position: static;
    width: auto;
  }
  .route {
    margin-top: 28px;
  }
}
@media (min-width: 721px) and (max-width: 1100px) {
  .board :deep(.blocks) {
    margin-left: 28px; /* 图变小，路线名的字没有变小 */
  }
}
@media (max-width: 860px) {
  .map {
    margin-top: 20px;
  }
  .vp-doc .map h1 {
    font-size: 32px;
  }
  .vp-doc .here h2 {
    font-size: 21px;
  }
  .route {
    grid-template-columns: 1fr;
  }
  .vp-doc .route ol {
    grid-column: 1;
    flex-direction: column;
    gap: 0;
  }
  li a {
    padding: 6px 0 14px 24px;
  }
}
</style>
