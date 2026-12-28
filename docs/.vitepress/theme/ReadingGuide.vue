<script setup lang="ts">
import { useData } from "vitepress";
import { computed, onMounted, ref, shallowRef, watch } from "vue";
import { data } from "./articles.data";
import Blocks from "./Blocks.vue";
import { useSpring } from "./motion";
import { opened } from "./opened";
import { lengthOf } from "./reading";
import type { Handle, Mark, Solid } from "./solids";
import { stories } from "./stories";

// 长的路线排在后面，短的排在前面，互相不挡。
const routes = stories
  .map(({ id, label, title, intro, steps }) => {
    let at = 0;
    const stairs = steps.map(([ask, name, href], n) => {
      const long = lengthOf(href);
      return { key: `${id}-${n}`, n, ask, name, href, path: href.split("#")[0], from: at, long, end: (at += long) };
    });
    return { id, label, title, intro, stairs, total: at };
  })
  .sort((a, b) => b.total - a.total);
const longest = routes[0].total;

const { hash } = useData();
const seen = ref<string[]>([]);
const route = shallowRef(routes.find(({ id }) => id === stories[0].id)!);
const minute = ref(1); // 走到这条路线的第几分钟
const step = computed(() => route.value.stairs.find(({ end }) => minute.value < end) ?? route.value.stairs.at(-1)!);
const stand = ({ from, long }: { from: number; long: number }) => (minute.value = from + long / 2);
stand(route.value.stairs[0]);

// 左右是阅读时间，前后是七条路线，一级台阶是一篇。
const narrow = ref(false);
const long = computed(() => (narrow.value ? 8.4 : 13.4)); // 窄屏把路线收短，图才占得满
const X = (n: number) => (n / longest - 0.5) * long.value;
const Z = (row: number) => row - 3;
const row = computed(() => routes.indexOf(route.value));
const high = (path: string, n: number) => (seen.value.includes(path) ? 0.1 : 0.32 + n * 0.14);
const flat = routes.flatMap((from, r) => from.stairs.map((stair) => ({ ...stair, r, route: from })));
const drawn = useSpring(() => [X(minute.value), high(step.value.path, step.value.n), Z(row.value)], 420);
const heights = useSpring(() => flat.map(({ path, n }) => high(path, n)));
const solids = computed(() =>
  flat.map(({ key, r, from, long: mine, path }, i): Solid => ({
    key,
    x: X(from + mine / 2),
    z: Z(r),
    w: X(from + mine) - X(from) - 0.04,
    d: 0.77,
    h: heights.value[i],
    tone: r === row.value || path === step.value.path ? 0 : 0.5,
    blue: Number(path === step.value.path),
  })),
);
const marks = computed(() =>
  routes.map(({ id, label }, r): Mark => ({ key: id, at: [X(0), 0.2, Z(r)], text: label, side: "left", blue: r === row.value })),
);
const handles = computed((): Handle[] => [
  {
    key: "walk",
    at: [drawn.value[0], drawn.value[1] + 0.12, drawn.value[2]],
    along: [long.value / longest, 0, 0],
    value: minute.value,
    min: 0,
    max: route.value.total,
    step: 0.5,
    name: `沿${route.value.label}路线移动`,
    text: `第 ${Math.round(minute.value)} 分钟，${step.value.ask}`,
  },
]);

const lit = ref<string>();
const shown = computed(() => flat.find(({ key }) => key === lit.value) ?? { ...step.value, route: route.value });
let down = [0, 0];
function choose(event: MouseEvent) {
  const found = flat.find(({ key }) => key === lit.value);
  if (!found || Math.hypot(event.clientX - down[0], event.clientY - down[1]) > 6) return;
  route.value = found.route;
  stand(found);
  history.replaceState(history.state, "", "#" + found.route.id);
}

// 要排在弹簧之后，弹簧才跟得上这里的改动。
onMounted(() => {
  narrow.value = innerWidth < 720;
  seen.value = opened();
  watch(
    hash,
    (value) => {
      route.value = routes.find(({ id }) => "#" + id === value) ?? route.value;
      stand(route.value.stairs.find(({ path }) => !seen.value.includes(path)) ?? route.value.stairs[0]);
    },
    { immediate: true },
  );
});
</script>

<template>
  <div class="map">
    <header>
      <h1>阅读指南</h1>
      <nav aria-label="选择阅读路线">
        <a v-for="{ id, label, total } in routes" :key="id" :href="'#' + id" :aria-current="route.id === id || undefined">
          {{ label }}<small>{{ total }} 分钟</small>
        </a>
      </nav>
    </header>
    <p class="how">一级台阶是一篇文章，长度是阅读时间，按每分钟 400 字估算。打开过的会压平。</p>
    <div class="board" @pointerdown.capture="down = [$event.clientX, $event.clientY]" @click="choose">
      <Blocks
        v-model:lit="lit"
        :solids="solids"
        :marks="narrow ? [] : marks"
        :handles="handles"
        :stage="[long, 0.9, 7]"
        :yaw="-0.22"
        :pitch="0.72"
        :pad="narrow ? [14, 0, 14] : [66, 14, 14]"
        alt="七条阅读路线，每条是一排台阶。一级台阶是一篇文章，长度是阅读时间。"
        @drag="(_, value) => (minute = value)"
      />
      <section class="here">
        <h2>{{ shown.ask }}</h2>
        <p>{{ data[shown.path].lead }}</p>
        <a :href="shown.href">读{{ shown.name }}，约 {{ shown.long }} 分钟</a>
      </section>
    </div>
    <section class="route">
      <h2>{{ route.title }}</h2>
      <p>{{ route.intro }}</p>
      <ol>
        <li v-for="stair in route.stairs" :key="stair.key" :class="{ now: shown.key === stair.key }">
          <a :href="stair.href" @pointerenter="lit = stair.key" @pointerleave="lit = undefined" @focus="stand(stair)">
            <b>{{ stair.ask }}</b>
            <small>{{ stair.name }}，{{ stair.long }} 分钟{{ seen.includes(stair.path) ? "，打开过" : "" }}</small>
          </a>
        </li>
      </ol>
    </section>
  </div>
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
  --tall: 480px;
  position: relative;
}
.here {
  position: absolute;
  right: 0;
  bottom: 12px;
  width: 400px;
}
.vp-doc .here h2 {
  margin: 0 0 6px;
}
.here p {
  display: -webkit-box;
  overflow: hidden;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 4;
}
.vp-doc .map .here a {
  display: inline-block;
  margin-top: 12px;
  padding: 10px 18px;
  background: var(--blue);
  color: var(--paper);
  font-weight: 600;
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
  margin: 14px 0 0;
  padding: 0;
  list-style: none;
}
.vp-doc .route li {
  flex: 1 1 0;
  margin: 0;
  border-top: 14px solid var(--ink);
}
.vp-doc .route li.now {
  border-color: var(--blue);
}
li a {
  display: block;
  padding: 10px 16px 10px 0;
  line-height: 1.5;
}
li b {
  font-weight: 600;
}
li.now b {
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
  .here {
    width: 340px;
  }
}
@media (max-width: 860px) {
  .map {
    margin-top: 20px;
  }
  .vp-doc .map h1 {
    font-size: 32px;
  }
  .here {
    position: static;
    width: auto;
    min-height: 210px;
  }
  .route {
    grid-template-columns: 1fr;
    margin-top: 28px;
  }
  .vp-doc .route ol {
    grid-column: 1;
    flex-direction: column;
    gap: 0;
  }
  .vp-doc .route li {
    border-top: 1px solid var(--line);
    border-left: 14px solid var(--ink);
  }
  li a {
    padding: 8px 0 8px 12px;
  }
}
</style>
