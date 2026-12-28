<script setup lang="ts">
import { computed, onMounted, ref, watch } from "vue";
import { data as lessons } from "../lessons.data";
import Blocks from "./Blocks.vue";
import { useSpring } from "./motion";
import { useNarrow } from "./narrow";
import type { Mark, Solid } from "./solids";

const roles = [...new Set(lessons.map(({ role }) => role))];
const count = new Map<string, number>();
for (const { from } of lessons) for (const name of from) count.set(name, (count.get(name) ?? 0) + 1);
const events = [...count].filter(([, n]) => n > 2).sort((a, b) => b[1] - a[1]);

const chosen = ref<string>(); // 一个事件或一个角色
const event = computed(() => (roles.includes(chosen.value!) ? undefined : chosen.value));
const lit = ref<string>();
const pointed = computed(() => (lit.value ? lessons[+lit.value] : undefined));
const shown = computed(() =>
  lessons.map(({ from, role }) => !chosen.value || role === chosen.value || from.includes(chosen.value)),
);
const total = computed(() => shown.value.filter(Boolean).length);

// 一格一条教训，每排最多十条，高度是同一来源一共教了几条
const ROW = 10;
const narrow = useNarrow();
const cell = computed(() => (narrow.value ? [0.66, 0.9] : [0.84, 0.74])); // 一格的宽和深
const left = computed(() => (narrow.value ? -2.3 : -3.4)); // 左边留给角色名
const places: number[][] = [];
const starts: number[] = [];
let row = 0;
for (const name of roles) {
  starts.push(row);
  lessons.filter((lesson) => lesson.role === name).forEach((_, i) => places.push([i % ROW, row + Math.floor(i / ROW)]));
  row = places[places.length - 1][1] + 1;
}
const ROWS = row;
const Z = (n: number) => (n - (ROWS - 1) / 2) * cell.value[1];
const drawn = useSpring(() => shown.value.map(Number), 300);
const solids = computed(() =>
  lessons.map(({ from }, i): Solid => {
    const [x, z] = places[i];
    const near = pointed.value ? from.some((name) => pointed.value!.from.includes(name)) : !!event.value && shown.value[i];
    const tall = 0.26 * Math.max(...from.map((name) => count.get(name)!));
    const on = Math.max(0, drawn.value[i]);
    return { key: String(i), x: left.value + (x + 0.5) * cell.value[0], z: Z(z), w: cell.value[0] - 0.08, d: cell.value[1] - 0.08, h: 0.06 + tall * on, tone: 0.5 * (1 - on), blue: Number(near) };
  }),
);
const marks = computed((): Mark[] =>
  roles.map((name, i) => ({ key: name, at: [left.value, 0, Z(starts[i])], text: name, side: "left", blue: chosen.value === name })),
);

const body = ref<HTMLElement>();
const items = () => [...body.value!.querySelectorAll<HTMLElement>("li")];
// 没有剩下教训的标题一起收起
function filter() {
  items().forEach((item, i) => (item.hidden = !shown.value[i]));
  let left = [false, false]; // 往回看，这个小节和这一章还有没有教训
  for (const part of ([...body.value!.children] as HTMLElement[]).reverse()) {
    if (part.tagName === "UL") {
      part.hidden = !part.querySelector("li:not([hidden])");
      left = left.map((seen) => seen || !part.hidden);
    } else if (part.tagName === "H3") {
      part.hidden = !left[0];
      left[0] = false;
    } else if (part.tagName === "H2") {
      part.hidden = !left[1];
      left = [false, false];
    }
  }
  const query = chosen.value ? "?" + new URLSearchParams({ see: chosen.value }) : "";
  history.replaceState(history.state, "", location.pathname + query + location.hash);
}
onMounted(() => {
  watch(chosen, filter, { flush: "post" });
  const see = new URLSearchParams(location.search).get("see");
  chosen.value = [...events.map(([name]) => name), ...roles].find((name) => name === see);
});
const toggle = (name: string) => (chosen.value = chosen.value === name ? undefined : name);
function open(key?: string) {
  if (!key) return;
  if (!shown.value[+key]) chosen.value = undefined;
  requestAnimationFrame(() => {
    const item = items()[+key];
    item.scrollIntoView({ block: "center", behavior: "instant" });
    item.animate([{ background: "var(--sky)" }, { background: "transparent" }], { duration: 1200, easing: "ease-out" });
  });
}
</script>

<template>
  <figure class="lab lessons" style="--tall: 370px; --tall-phone: 270px">
    <strong>哪次事件教得最多，教给了谁？</strong>
    <p class="result">
      <template v-if="event">{{ event }} 留下 <b>{{ total }} 条教训</b></template>
      <template v-else-if="chosen">写给{{ chosen }}的有 <b>{{ total }} 条</b></template>
      <template v-else>{{ events[0][0] }} 教得最多，<b>{{ events[0][1] }} 条</b></template>
      <small v-if="pointed">{{ pointed.text }}（{{ pointed.from.join("、") }}）</small>
      <small v-else>共 {{ lessons.length }} 条，一格一条，越高表示同一来源教得越多。点一格跳到原文。</small>
    </p>
    <Blocks
      v-model:lit="lit"
      :solids="solids"
      :marks="marks"
      :stage="[narrow ? 8.6 : 9.6, 1.1, ROWS * cell[1]]"
      :yaw="-0.13"
      :pitch="narrow ? 0.98 : 0.82"
      :pad="[4, 4, 4]"
      alt="每排是一类读者，每块积木是一条教训，高度是同一来源一共有几条。指着一块，同一来源的都变蓝。"
      @pick="open"
    />
    <div class="choices" role="group" aria-label="按事件看">
      <button v-for="[name, n] in events" :key="name" type="button" :aria-pressed="chosen === name" @click="toggle(name)">
        {{ name }} {{ n }}
      </button>
    </div>
    <div class="choices" role="group" aria-label="按角色看">
      <button v-for="name in roles" :key="name" type="button" :aria-pressed="chosen === name" @click="toggle(name)">
        {{ name }}
      </button>
    </div>
  </figure>
  <div ref="body"><slot /></div>
</template>

<style scoped>
.lessons {
  padding-bottom: 12px;
}
.lessons .result small {
  min-height: 3.2em;
}
.result b {
  display: inline-block;
}
@media (max-width: 720px) {
  .lessons .choices button {
    flex: 0 1 auto;
    padding-inline: 11px;
  }
}
</style>
