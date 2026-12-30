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
const people = ({ cuts }: Row) =>
  cuts.length > 1
    ? `两套机制分属 ${cuts.map(({ keys }) => keys).join(" 与 ")} 个外部收款冷钥`
    : cuts.length
      ? `共 ${cuts[0].keys} 个外部收款冷钥`
      : "无外部收款冷钥";
const leader = ({ cuts }: Row) =>
  cuts.length > 1 ? `头名各占 ${cuts.map(({ top }) => percent(top)).join("、")}` : cuts.length ? `头名占外部激励的 ${percent(cuts[0].top)}` : "无外部激励席位";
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
    <strong>头部与样本子网的排放、市值与头名占比</strong>
    <p class="result">
      <span>{{ row.name }}{{ answer.by }}</span><span><b>{{ answer.says }}</b></span>
      <small aria-live="polite">
        第 {{ row.rank }} 名，{{ row.work }}。{{ answer.more }}。{{ row.note && row.note + "。" }}
        <a v-if="row.page" :href="`/subnets/${row.page}/`">子网专篇</a>
      </small>
    </p>
    <div class="choices" role="group" aria-label="排序">
      <button v-for="({ name }, key) in orders" :key="key" type="button" :aria-pressed="order === key" @click="sort(key)">{{ name }}</button>
    </div>
    <p class="head" aria-hidden="true">
      <span></span><span>{{ byCap ? "市值 τ" : "TAO／天" }}</span><span></span><span>外部头名占比</span>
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
        <span class="track"><i class="brick" :class="picked === one.name ? 'paid' : 'said'" :style="{ width: (amount(one) / most) * 100 + '%' }"></i></span>
        <span class="value">{{ written(one) }}</span>
        <span class="track whole">
          <template v-for="(cut, i) in one.cuts" :key="i">
            <i class="brick paid" :style="{ width: cut.top * cut.size + '%' }"></i>
            <i class="brick said" :style="{ width: (100 - cut.top) * cut.size + '%' }"></i>
          </template>
          <i v-if="!one.cuts.length" class="brick cut" style="width: 100%"></i>
        </span>
        <span class="value">{{ share(one) }}</span>
      </button>
    </TransitionGroup>
    <figcaption>左列为整个子网的日排放或市值；右列只算外部矿工拿到的激励，蓝色为头名占比，斜纹表示激励全归子网主名下席位。Affine 两套机制按 9∶1 预算权重绘制，Minos 未公开权重按各半绘制。</figcaption>
  </figure>
</template>

<style scoped>
.board {
  --columns: 78px minmax(0, 1fr) 48px minmax(0, 1fr) 50px;
}
.result small {
  min-height: 3.2em;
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
.brick {
  --z: 6px;
  height: 14px;
  transition: width 0.28s var(--ease-out);
}
.whole .brick:not(:last-child)::after {
  display: none;
}
button[aria-pressed="true"] .name {
  color: var(--blue);
  font-weight: 700;
}
@media (max-width: 720px) {
  .result small {
    min-height: 4.8em;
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
