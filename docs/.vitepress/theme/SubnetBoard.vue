<script setup lang="ts">
import { computed, ref } from "vue";
import { data as rows, type Row } from "../subnets.data";

// 头名占比按机制的预算合起来算，只用来排序和画长度
const top = ({ cuts }: Row) => cuts.reduce((sum, { top, size }) => sum + top * size, 0);
const orders = {
  daily: { name: "按每日发放", of: (row: Row) => row.daily },
  top: { name: "按头名占比", of: top },
  cap: { name: "按市值", of: (row: Row) => row.cap },
};
const order = ref<keyof typeof orders>("daily");
function sort(key: keyof typeof orders) {
  order.value = key;
  picked.value = sorted.value[0].name;
}
const sorted = computed(() => [...rows].sort((a, b) => orders[order.value].of(b) - orders[order.value].of(a)));
const picked = ref(rows[0].name);
const row = computed(() => rows.find(({ name }) => name === picked.value)!);

const byCap = computed(() => order.value === "cap");
const amount = (one: Row) => (byCap.value ? one.cap : one.daily);
const most = computed(() => Math.max(...rows.map(amount)));
const written = (one: Row) => (byCap.value ? `${one.cap}K` : one.daily.toFixed(1));
const percent = (top: number) => (top === 100 ? "100%" : top.toFixed(1) + "%");
const share = ({ cuts }: Row) => (cuts.length > 1 ? "两机制" : cuts.length ? percent(cuts[0].top) : "无");
const people = ({ cuts }: Row) => (cuts.length ? `给了 ${cuts.map(({ keys }) => keys).join(" 和 ")} 个外部收款者` : "没有外部收款者");
const leader = ({ cuts }: Row) =>
  cuts.length > 1 ? `头名各拿 ${cuts.map(({ top }) => percent(top)).join("、")}` : cuts.length ? `头名拿走外部激励的 ${percent(cuts[0].top)}` : "没有头名";
const told = (one: Row) => (one.cuts.length ? `${people(one)}，${leader(one)}` : people(one));
// 标题答当前排序问的那一项，其余写在小字里
const answer = computed(() => {
  const one = row.value;
  const daily = `每天 ${one.daily.toFixed(1)} TAO`;
  return {
    daily: { by: ` ${daily}，`, says: people(one), more: leader(one) },
    top: { by: "\u00a0", says: one.cuts.length ? leader(one) : people(one), more: one.cuts.length ? `${daily}，${people(one)}` : daily },
    cap: { by: "\u00a0", says: `市值 ${one.cap}K TAO`, more: `${daily}，${people(one)}` },
  }[order.value];
});
</script>

<template>
  <figure class="lab board">
    <strong>分得多的子网，奖励给了多少人？</strong>
    <p class="result">
      <span>{{ row.name }}{{ answer.by }}</span><b>{{ answer.says }}</b>
      <small aria-live="polite">
        第 {{ row.rank }} 名，{{ row.work }}。{{ answer.more }}。{{ row.note && row.note + "。" }}
        <a v-if="row.page" :href="`./${row.page}`">看个案</a>
      </small>
    </p>
    <div class="choices" role="group" aria-label="排序">
      <button v-for="({ name }, key) in orders" :key="key" type="button" :aria-pressed="order === key" @click="sort(key)">{{ name }}</button>
    </div>
    <p class="head" aria-hidden="true">
      <span></span><span>{{ byCap ? "市值 τ" : "TAO／天" }}</span><span></span><span>外部头名占多少</span>
    </p>
    <TransitionGroup tag="div" name="row" class="rows">
      <button
        v-for="one in sorted"
        :key="one.name"
        type="button"
        :aria-pressed="picked === one.name"
        :aria-label="`${one.name}，${byCap ? '市值' : '每天'} ${written(one)} TAO，${told(one)}`"
        @click="picked = one.name"
        @focus="picked = one.name"
        @pointerenter="picked = one.name"
      >
        <span class="name">{{ one.name }}</span>
        <span class="track"><i class="bar" :style="{ width: (amount(one) / most) * 100 + '%' }"></i></span>
        <span class="value">{{ written(one) }}</span>
        <span class="track whole">
          <template v-for="(cut, i) in one.cuts" :key="i">
            <i class="bar first" :style="{ width: cut.top * cut.size + '%' }"></i>
            <i class="bar rest" :style="{ width: (100 - cut.top) * cut.size + '%' }"></i>
          </template>
          <i v-if="!one.cuts.length" class="bar own" style="width: 100%"></i>
        </span>
        <span class="value">{{ share(one) }}</span>
      </button>
    </TransitionGroup>
    <figcaption>左列算整个子网。右列只看外部矿工，蓝色是头名，斜线全归子网主。Affine 的两机制按 9∶1 画，Minos 没有比例，各半画。</figcaption>
  </figure>
</template>

<style scoped>
.board {
  --columns: 78px minmax(0, 1fr) 48px minmax(0, 1fr) 50px;
}
.result small {
  min-height: 3.2em;
}
.result :is(span, b) {
  display: inline-block;
}
.result a {
  color: var(--blue);
  text-decoration: underline;
  text-underline-offset: 3px;
}
.head,
.rows button {
  display: grid;
  grid-template-columns: var(--columns);
  gap: 12px;
  align-items: center;
  font-size: 14px;
}
.head {
  margin: 12px 0 2px;
  color: var(--muted);
  font-size: 13px;
  line-height: 1.4;
}
.head span {
  white-space: nowrap;
}
.head span:last-child {
  grid-column: 4 / 6;
}
.rows {
  position: relative;
}
.rows button {
  width: 100%;
  height: 27px;
  text-align: left;
  color: var(--ink);
}
.row-move {
  transition: transform 0.28s var(--ease-out);
}
.name {
  white-space: nowrap;
}
.value {
  font-variant-numeric: tabular-nums;
}
.track {
  display: flex;
  height: 20px;
  padding: 6px 6px 0 0;
}
/* 一根厚条：正面，加顶面和右侧面 */
.bar {
  position: relative;
  height: 14px;
  background: var(--face);
  --face: var(--ink);
  --top: color-mix(in srgb, var(--face) 72%, var(--paper));
  transition: width 0.28s var(--ease-out);
}
.bar::before,
.bar::after {
  content: "";
  position: absolute;
}
.bar::before {
  left: 0;
  right: 0;
  bottom: 100%;
  height: 6px;
  background: var(--top);
  transform: skewX(-45deg);
  transform-origin: bottom;
}
.bar::after {
  top: 0;
  bottom: 0;
  left: 100%;
  width: 6px;
  background: color-mix(in srgb, var(--face) 86%, var(--paper));
  transform: skewY(-45deg);
  transform-origin: left;
}
.whole .bar:not(:last-child)::after {
  display: none;
}
.first {
  --face: var(--blue);
}
.own {
  --face: var(--gray);
  background: repeating-linear-gradient(135deg, var(--ink) 0 2px, var(--paper) 2px 6px);
}
button[aria-pressed="true"] .name {
  color: var(--blue);
  font-weight: 700;
}
button[aria-pressed="true"] .track:not(.whole) .bar {
  --face: var(--blue);
}
@media (max-width: 720px) {
  .result small {
    min-height: 4.8em;
  }
  .result :is(span, b) {
    display: block;
  }
  .board {
    --columns: 65px minmax(0, 1fr) 38px minmax(0, 1fr) 42px;
  }
  .head,
  .rows button {
    gap: 6px;
    font-size: 13px;
  }
}
</style>
