<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import Blocks from "./Blocks.vue";
import LinkedRows from "./LinkedRows.vue";
import { useSpring } from "./motion";
import { useNarrow } from "./narrow";
import { data } from "./record.data";
import type { Handle, Mark, Solid } from "./solids";

// 表格写在 docs/events/index.md 里，这里读同一份数据来画图，并按类型筛选表里的行。
const { events } = data;
const ALL = "全部";
const REST = "其他";
const types = [ALL, "密钥和供应链", "评分争议", "验证者故障", "治理争议", "升级副作用", REST];
const fits = (i: number, type: string) => type === ALL || (events[i].type || REST) === type;
const count = (type: string) => events.filter((_, i) => fits(i, type)).length;

const FIRST = 2020;
const LAST = 2026; // 这一年按月分列，之前一年一列
const YEARS = LAST - FIRST;
const columns = [
  ...Array.from({ length: YEARS }, (_, i) => String(FIRST + i)),
  ...Array.from({ length: 12 }, (_, i) => String(i + 1)),
];
const place = events.map(({ year, time }) => (+year < LAST ? +year - FIRST : YEARS + parseInt(time) - 1));
const highest = Math.max(...columns.map((_, n) => place.filter((c) => c === n).length));

const type = ref(ALL);
const picked = ref(events.length - 1);
const lit = ref<string>();
const shown = computed(() => (lit.value?.startsWith("e") ? +lit.value.slice(1) : picked.value));
const current = computed(() => events[shown.value]);
const whole = (text: string) => text.replaceAll("-of-", "-\u2060of-\u2060"); // 2-of-3 不拆成两行
const list = computed(() => events.map((_, i) => i).filter((i) => fits(i, type.value)));

function filter(next: string) {
  type.value = next;
  if (!list.value.includes(picked.value)) picked.value = list.value.at(-1)!;
  const url = new URL(location.href);
  if (next === ALL) url.searchParams.delete("type");
  else url.searchParams.set("type", next);
  history.replaceState(history.state, "", url);
}
const pick = (key?: string) => key?.startsWith("e") && (picked.value = +key.slice(1));

// 横屏时每列往上摞，手机上时间往下走，每行往右排。
const narrow = useNarrow();
const there = useSpring(() => events.map((_, i) => Number(fits(i, type.value))), 300);
const LAYER = 0.42; // 一块连同缝隙的厚度
const LOW = 0.36; // 手机上的厚度，矮一些才不挡后一行
const BRICK = 0.66; // 手机上一块的长度
const DEEP = 1.15;
const across = highest * BRICK;
const wide = computed(() => (narrow.value ? [0.52, 0.52] : [0.84, 0.66])); // 一年和一个月各占多宽
const total = computed(() => YEARS * wide.value[0] + 0.4 + 12 * wide.value[1]);
const along = (n: number) => {
  const [year, month] = wide.value;
  const from = n < YEARS ? (n + 0.5) * year : YEARS * year + 0.4 + (n - YEARS + 0.5) * month;
  return from - total.value / 2;
};
const solids = computed((): Solid[] => {
  const piles = columns.map(() => 0);
  const plates = [0, YEARS].map((n, i): Solid => {
    const long = (n ? 12 : YEARS) * wide.value[i];
    const middle = along(n) + (long - wide.value[i]) / 2;
    const plate = { key: "plate" + i, h: 0.06, tone: 0.5 };
    return narrow.value
      ? { ...plate, x: 0, z: middle, w: across + 0.1, d: long }
      : { ...plate, x: middle, z: 0, w: long, d: DEEP + 0.4 };
  });
  const bricks = events.map((event, i): Solid => {
    const n = place[i];
    const from = piles[n]++;
    const full = 0.6 + 0.4 * there.value[i]; // 不属于这一类的收细，仍留在原处
    const thick = (wide.value[n < YEARS ? 0 : 1] - 0.08) * full;
    const on = i === picked.value;
    const brick = { key: "e" + i, tone: on || (event.link && fits(i, type.value)) ? 0 : 0.5, blue: Number(on), loose: type.value !== ALL && fits(i, type.value) }; // 宽的不把下面细的罩黑
    return narrow.value
      ? { ...brick, x: (from + 0.5) * BRICK - across / 2, z: along(n), w: (BRICK - 0.06) * full, d: thick, h: LOW, y: 0.06 }
      : { ...brick, x: along(n), z: 0, w: thick, d: DEEP * full, h: LAYER - 0.04, y: 0.06 + from * LAYER };
  });
  return [...plates, ...bricks];
});
const marks = computed(() =>
  columns.map((text, n): Mark => {
    const mark = { key: "c" + n, blue: n === place[shown.value] };
    return narrow.value
      ? { ...mark, text: n < YEARS ? text : text + " 月", at: [-across / 2, LOW / 2, along(n)], side: "left" }
      : { ...mark, text, at: [along(n), 0, DEEP / 2 + 0.2], side: "bottom" };
  }),
);

// 把手停在选中的那一列，拖过空着的年月时跳到下一件。
const column = computed(() => place[picked.value]);
const stop = useSpring(() => [column.value], 800);
const handles = computed((): Handle[] => {
  const n = column.value;
  const from = Math.floor(stop.value[0]);
  const spot = along(from) + (along(from + 1) - along(from)) * (stop.value[0] - from);
  const step = wide.value[n < YEARS ? 0 : 1];
  const { year, time, text } = events[picked.value];
  return [
    {
      key: "time",
      at: narrow.value ? [across / 2 + 0.55, 0, spot] : [spot, -1.05, DEEP / 2 + 0.2],
      along: narrow.value ? [0, 0, step] : [step, 0, 0],
      value: n,
      min: 0,
      max: columns.length - 1,
      step: 1,
      name: "拖动年月",
      text: `${year}-${time}，${text}`,
    },
  ];
});
function slide(_: string, n: number) {
  if (n === column.value) return;
  const next = n > column.value ? list.value.find((i) => place[i] >= n) : list.value.filter((i) => place[i] <= n).at(-1);
  if (next !== undefined) picked.value = list.value.filter((i) => place[i] === place[next]).at(-1)!; // 这一列最上面的一件
}

onMounted(() => {
  const asked = new URLSearchParams(location.search).get("type");
  if (asked && types.includes(asked)) filter(asked);
});
</script>

<template>
  <figure class="lab record">
    <strong>什么时候出过什么事？</strong>
    <p class="result" aria-live="polite">
      <small>{{ current.year }}-{{ current.time }}<template v-if="current.type"> · {{ current.type }}</template><a v-if="current.link" :href="current.link">看经过和教训</a></small>
      {{ whole(current.text) }}
    </p>
    <Blocks
      v-model:lit="lit"
      :solids="solids"
      :marks="marks"
      :handles="handles"
      :stage="narrow ? [across, LOW, total] : [total, highest * LAYER, DEEP]"
      :yaw="narrow ? 0 : -0.14"
      :pitch="narrow ? 1.12 : 0.26"
      :pad="narrow ? [44, 6, 6] : [26, 8, 54]"
      :alt="`${events.length} 件事按时间排成的积木，${LAST} 年有 ${place.filter((n) => n >= YEARS).length} 件。`"
      @pick="pick"
      @drag="slide"
    />
    <label class="dial">
      <span>按时间翻看</span>
      <input
        v-fill
        type="range"
        min="0"
        :max="list.length - 1"
        :value="list.indexOf(picked)"
        :aria-valuetext="`${current.year}-${current.time}，${current.text}`"
        @input="picked = list[+($event.target as HTMLInputElement).value]"
      />
      <output>{{ list.indexOf(picked) + 1 }} / {{ list.length }}</output>
    </label>
    <div class="choices" role="group" aria-label="按类型筛选">
      <button v-for="name in types" :key="name" type="button" :aria-pressed="type === name" @click="filter(name)">
        {{ name }} {{ count(name) }}
      </button>
    </div>
    <figcaption><i class="own"></i>单独成页<i></i>只写在下表。{{ type === ALL ? `${narrow ? "长短" : "高低"}是收录条数。` : "收细的不属于这一类。" }}</figcaption>
  </figure>
  <LinkedRows class="rows" :on="shown" :hide="(i) => !fits(i, type)" @hover="lit = $event === undefined ? undefined : 'e' + $event" @pick="picked = $event">
    <slot />
  </LinkedRows>
</template>

<style scoped>
figure.record {
  --tall: 330px;
  --tall-phone: 345px;
}
.VPDoc .vp-doc .record .result {
  min-height: 4.05em;
  font-size: 24px;
}
.record .result small {
  min-height: 0;
  margin: 0 0 2px;
}
.record .result a {
  margin-left: 14px;
  color: var(--blue);
  font-weight: 600;
}
.record .choices {
  gap: 6px;
}
.record .choices button {
  flex: 1 1 auto;
  padding-inline: 4px;
  font-size: 14px;
}

figcaption i {
  display: inline-block;
  width: 12px;
  height: 12px;
  margin: 0 6px 0 14px;
  background: color-mix(in srgb, var(--ink) 38%, var(--paper));
  vertical-align: -1px;
}
figcaption .own {
  margin-left: 0;
  background: var(--ink);
}

/* 年份停在左边，直到这一年翻完。 */
.rows {
  display: grid;
  grid-template-columns: 76px minmax(0, 1fr);
  column-gap: 20px;
}
.VPDoc .vp-doc .rows > :deep(h2) {
  position: sticky;
  top: calc(var(--vp-nav-height) + 6px);
  align-self: start;
  margin: 22px 0 0;
  background: var(--paper); /* 后一年盖住前一年 */
  font-size: 23px;
  font-variant-numeric: tabular-nums;
}
.vp-doc .rows :deep(table) {
  display: table;
  width: 100%;
  margin: 26px 0 0;
  border-collapse: separate;
  border-spacing: 0;
  overflow: visible;
}
.rows :deep(thead) {
  position: absolute;
  clip-path: inset(50%);
}
.vp-doc .rows :deep(td) {
  padding: 8px 0 7px;
  font-size: 15px;
  line-height: 24px;
  vertical-align: baseline;
}
.vp-doc .rows :deep(td:first-child) {
  width: 62px;
}
.vp-doc .rows :deep(td:last-child) {
  width: 104px;
  padding-left: 16px;
  color: var(--muted);
  font-size: 13px;
  text-align: right;
  white-space: nowrap;
}
@media (max-width: 720px) {
  .VPDoc .vp-doc .record .result {
    min-height: 5.6em;
    font-size: 17px;
  }
  .record .choices button:last-child {
    flex: none;
    padding-inline: 14px;
  }
  .rows {
    display: block;
  }
  .VPDoc .vp-doc .rows > :deep(h2) {
    z-index: 2;
    top: 48px;
    margin: 0;
    padding: 14px 0 6px;
    background: var(--paper);
  }
  .vp-doc .rows :deep(table) {
    margin-top: 0;
  }
  .vp-doc .rows :deep(tr:not([hidden])) {
    display: grid;
    grid-template-columns: 58px 1fr;
    border-top: 1px solid var(--line);
    padding-block: 8px;
  }
  /* 一行折成几行后，左边的蓝条仍要和整行一样高 */
  .rows :deep(tr.on) {
    box-shadow: -10px 0 var(--ground), -14px 0 var(--blue);
  }
  .rows :deep(tr.on td:first-child) {
    box-shadow: none;
  }
  .vp-doc .rows :deep(td) {
    min-width: 0;
    padding: 0;
    border: 0;
  }
  .vp-doc .rows :deep(td:last-child) {
    grid-column: 2;
    padding: 0;
    text-align: left;
  }
  .vp-doc .rows :deep(td:last-child:empty) {
    display: none;
  }
}
</style>
