<script setup lang="ts">
import { computed, onMounted, ref, watch } from "vue";
import { data as lessons } from "../lessons.data";
import Blocks from "./Blocks.vue";
import { useSpring } from "./motion";
import { useNarrow } from "./narrow";
import { headings } from "./reading";
import type { Mark, Solid } from "./solids";

const roles = [...new Set(lessons.map(({ role }) => role))];
const count = new Map<string, number>();
for (const { from } of lessons) for (const name of from) count.set(name, (count.get(name) ?? 0) + 1);
const events = [...count].filter(([, n]) => n > 2).sort((a, b) => b[1] - a[1]);

const chosen = ref<string>(); // 一个事件或一个角色
const event = computed(() => (roles.includes(chosen.value!) ? undefined : chosen.value));
const lit = ref<string>();
const pointed = computed(() => (lit.value ? lessons[+lit.value] : undefined));
const about = computed(() => chosen.value ?? events[0][0]); // 未选时默认展示关联经验最多的事件
const raised = computed(() => lessons.map(({ from, role }) => role === about.value || from.includes(about.value)));
const shown = computed(() => raised.value.map((on) => on || !chosen.value));
const total = computed(() => shown.value.filter(Boolean).length);

// 一格一条教训，每排最多十条，高度是同一来源一共教了几条
const ROW = 10;
const narrow = useNarrow();
const cell = computed(() => (narrow.value ? [0.72, 0.9] : [1, 0.74])); // 一格的宽和深
const names = computed(() => (narrow.value ? 2 : 1.2)); // 左边留给角色名的宽度
const wide = computed(() => 0.9 * (ROW * cell.value[0] + names.value)); // 最长的一排在最后面，看上去窄，场地可以收一成
const left = computed(() => names.value - wide.value / 2);
const GAP = 0.45; // 角色之间空开几格
const places: number[][] = [];
const middles: number[] = []; // 每个角色几排的正中
let row = 0;
for (const name of roles) {
  const start = row;
  lessons.filter((lesson) => lesson.role === name).forEach((_, i) => places.push([i % ROW, row + Math.floor(i / ROW)]));
  row = places[places.length - 1][1] + 1;
  middles.push((start + row - 1) / 2);
  row += GAP;
}
const ROWS = row - GAP;
const Z = (n: number) => (n - (ROWS - 1) / 2) * cell.value[1];
const drawn = useSpring(() => raised.value.map(Number), 300);
const solids = computed(() =>
  lessons.map(({ from }, i): Solid => {
    const [x, z] = places[i];
    const near = pointed.value ? from.some((name) => pointed.value!.from.includes(name)) : !roles.includes(about.value) && raised.value[i];
    const tall = 0.15 * Math.max(...from.map((name) => count.get(name)!));
    const on = Math.max(0, drawn.value[i]);
    return { key: String(i), x: left.value + (x + 0.5) * cell.value[0], z: Z(z), w: cell.value[0] - 0.08, d: cell.value[1] - 0.08, h: 0.12 + tall * on, tone: 0.5 * (1 - on), blue: Number(near) };
  }),
);
const marks = computed((): Mark[] =>
  roles.map((name, i) => ({ key: name, at: [left.value, 0, Z(middles[i])], text: name, side: "left", blue: chosen.value === name })),
);

const body = ref<HTMLElement>();
const items = () => [...body.value!.querySelectorAll<HTMLElement>("li")];
let outline: typeof headings.value | undefined; // 目录里的全部标题
// 没有剩下教训的标题一起收起，目录里也不列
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
  outline ??= headings.value;
  headings.value = outline.filter(({ el }) => !(el as HTMLElement).hidden);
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
    <strong>按参与角色与事件来源归类的工程经验分布</strong>
    <p class="result">
      <template v-if="event">{{ event }} 归纳出 <b>{{ total }}&nbsp;条经验</b></template>
      <template v-else-if="chosen">面向{{ chosen }}的共 <b>{{ total }}&nbsp;条</b></template>
      <template v-else>{{ events[0][0] }} 关联经验最多，共 <b>{{ events[0][1] }}&nbsp;条</b></template>
      <small v-if="pointed">{{ pointed.text }}（{{ pointed.from.join("、") }}）</small>
      <small v-else>共 {{ lessons.length }} 条，每格对应一条，柱高表示同一来源关联的条目总数。{{ chosen ? `当前已过滤显示匹配的 ${total} 条。` : "点击单格可定位至正文对应条目。" }}</small>
    </p>
    <Blocks
      v-model:lit="lit"
      :solids="solids"
      :marks="marks"
      :stage="[wide, 0.5, ROWS * cell[1]]"
      :yaw="-0.1"
      :pitch="1"
      :pad="[4, 20, 6]"
      alt="每排对应一类参与角色，每格对应一条经验记录，柱高表示同一来源关联的总条数。悬停单格时同源条目同步标蓝。"
      @pick="open"
    />
    <div class="choices" role="group" aria-label="按事件看">
      <button type="button" :aria-pressed="!chosen" @click="chosen = undefined">全部 {{ lessons.length }}</button>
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
@media (max-width: 720px) {
  .lessons .choices button {
    flex: 0 1 auto;
    padding-inline: 11px;
  }
}
</style>
