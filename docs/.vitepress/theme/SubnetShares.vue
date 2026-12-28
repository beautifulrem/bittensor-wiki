<script setup lang="ts">
import { computed, ref } from "vue";
import type { Vector } from "./board";
import Blocks from "./Blocks.vue";
import { useSpring } from "./motion";
import { useNarrow } from "./narrow";
import network from "./network.json";
import type { Handle, Mark, Solid } from "./solids";

// 名称和数量与首页沙盘同一快照，业务说明取自《头部子网一览》。
const WORK: Record<number, string> = {
  51: "GPU 出租",
  64: "模型推理",
  4: "机密计算",
  120: "模型改进",
  8: "交易竞赛",
  53: "可验证推理",
  44: "原视频分析，转向智能体",
  107: "基因分析竞赛",
  3: "模型训练竞赛",
  114: "原上下文压缩，现为应用",
  75: "存储",
  56: "训练与压缩锦标赛",
  15: "智能体代码竞赛",
};
const LISTED = 24;
let sum = 0;
const subnets = [...network.subnets]
  .sort((a, b) => b.tao - a.tao)
  .map(({ netuid, name, tao }) => {
    const start = sum;
    sum += tao;
    return { netuid, name, tao, start };
  });
const total = sum;
const nameOf = ({ netuid, name }: { netuid: number; name: string }) => `SN${netuid} ${name}`.trim();
const end = (n: number) => subnets[n].start + subnets[n].tao;
const chosen = ref(subnets.findIndex((_, n) => end(n) >= total / 2));
const current = computed(() => subnets[chosen.value]);
const percent = (n: number) => ((n / total) * 100).toFixed(n / total < 0.001 ? 2 : 1) + "%";

// 3,600 枚排成一根长条，每块的长度就是份额。窄屏把长条折成三行。
const narrow = useNarrow();
const shape = computed(() => (narrow.value ? { rows: 3, long: 7, tall: 1, deep: 1.4 } : { rows: 1, long: 14, tall: 1.5, deep: 1.7 }));
const STEP = 2; // 折行时每行的前后距离
const row = (tao: number) => Math.min(shape.value.rows - 1, Math.floor((tao / total) * shape.value.rows + 1e-9));
function spot(tao: number, on = row(tao)) {
  const { rows, long } = shape.value;
  return { x: ((tao / total) * rows - on - 0.5) * long, z: (on - (rows - 1) / 2) * STEP };
}
const raised = useSpring(() => subnets.map((_, n) => Number(n === chosen.value)), 420);
const solids = computed(() => {
  const { rows, tall, deep } = shape.value;
  return subnets.flatMap(({ start, tao }, n) => {
    const list: Solid[] = [];
    const up = Math.max(0, raised.value[n]);
    for (let on = row(start); on <= row(start + tao); on++) {
      const from = Math.max(start, (on * total) / rows);
      const to = Math.min(start + tao, ((on + 1) * total) / rows);
      const [a, b] = [spot(from, on), spot(to, on)];
      list.push({
        key: n + "-" + on,
        x: (a.x + b.x) / 2,
        z: a.z + 0.25 * up,
        w: Math.max(0.004, b.x - a.x),
        d: deep,
        h: tall + 0.45 * up,
        tone: n > chosen.value ? 0.5 : 0,
        blue: up,
      });
    }
    return list;
  });
});

const lit = ref<string>();
const pointed = computed(() => (lit.value ? parseInt(lit.value) : undefined));
const marks = computed((): Mark[] => {
  const { rows, tall, deep } = shape.value;
  const label = (n: number, key: string): Mark => {
    const { start, tao, name, netuid } = subnets[n];
    const first = Math.min(start + tao, ((row(start) + 1) * total) / rows); // 折成两段的写在第一段上
    const { x, z } = spot((start + first) / 2, row(start));
    return { key, at: [x, tall + 0.45 * raised.value[n], z - deep / 2], text: name || "SN" + netuid, note: String(tao), blue: n === chosen.value };
  };
  const near = (n: number) => [chosen.value, pointed.value].some((m) => m !== undefined && m !== n && Math.abs(m - n) < (n < 4 ? 1 : 3));
  const from = end(chosen.value);
  const rest: Mark[] =
    narrow.value || pointed.value !== undefined || from > total * 0.8
      ? []
      : [{ key: "rest", at: [spot((from + total) / 2).x, tall, -deep / 2], text: `其余 ${subnets.length - chosen.value - 1} 个`, note: `${Math.round(total - from).toLocaleString("en-US")} TAO` }];
  return [
    ...subnets.slice(0, narrow.value ? 1 : 4).flatMap((_, n) => (near(n) || n === chosen.value ? [] : [label(n, "s" + n)])),
    label(chosen.value, "chosen"),
    ...rest,
    ...(pointed.value === undefined || pointed.value === chosen.value ? [] : [label(pointed.value, "lit")]),
  ];
});
const handles = computed((): Handle[] => {
  const stops = subnets.map(({ start, tao }): Vector => {
    const { x, z } = spot(start + tao / 2);
    return [x, 0, z + shape.value.deep / 2 + 0.3];
  });
  const { tao } = current.value;
  return [
    {
      key: "rank",
      at: stops[chosen.value],
      along: [1, 0, 0],
      stops,
      value: chosen.value + 1,
      min: 1,
      max: subnets.length,
      step: 1,
      name: "名次",
      text: `第 ${chosen.value + 1} 名 ${nameOf(current.value)}，每天 ${tao} TAO`,
    },
  ];
});
function pick(key?: string) {
  if (key) chosen.value = parseInt(key);
  lit.value = undefined;
}
</script>

<template>
  <section class="shares">
    <h2>每天新发 3,600&nbsp;枚&nbsp;TAO，<br />分给了谁？</h2>
    <div class="reading" aria-live="polite">
      <p class="result">
        前 {{ chosen + 1 }} 个子网拿走 <b>{{ percent(end(chosen)) }}</b><template v-if="chosen < subnets.length - 1">，其余 {{ subnets.length - chosen - 1 }} 个分剩下的</template>
      </p>
      <p>
        第 {{ chosen + 1 }} 名 {{ nameOf(current) }}{{ WORK[current.netuid] && "，" + WORK[current.netuid] }}，每天
        {{ current.tao }} TAO，占 {{ percent(current.tao) }}。
      </p>
    </div>
    <Blocks
      v-model:lit="lit"
      class="beam"
      :solids="solids"
      :marks="marks"
      :handles="handles"
      :stage="narrow ? [7, 1.4, 5.4] : [14, 1.95, 1.9]"
      :yaw="narrow ? -0.3 : -0.13"
      :pitch="narrow ? 0.75 : 0.42"
      :pad="narrow ? [16, 40, 30] : [64, 48, 36]"
      :alt="`全部 ${subnets.length} 个子网按份额从大到小排成一根长条，每块的长度是它分到的 TAO。`"
      @drag="(_, value) => (chosen = value - 1)"
      @pick="pick"
    />
    <ol>
      <li v-for="(subnet, n) in subnets.slice(0, LISTED)" :key="subnet.netuid">
        <button
          type="button"
          :aria-pressed="n === chosen"
          :class="{ lit: n === pointed }"
          @click="chosen = n"
          @pointerenter="$event.pointerType === 'mouse' && (lit = n + '-0')"
          @pointerleave="lit = undefined"
        >
          <span>{{ n + 1 }}</span>
          <b>{{ subnet.name }}</b>
          <small>{{ WORK[subnet.netuid] }}</small>
          {{ subnet.tao.toFixed(2) }}
        </button>
      </li>
    </ol>
    <p class="source">
      主网区块 {{ network.block.toLocaleString("en-US") }} 的快照，按这一块的速度折算成一天。发放量不等于客户收入。<a
        href="/subnets/overview/"
        >头部子网一览</a
      >另比较了市值和矿工收入。
    </p>
  </section>
</template>

<style scoped>
.shares {
  display: grid;
  grid-template-columns: minmax(0, 1.25fr) minmax(0, 1fr);
  align-items: end;
  column-gap: clamp(24px, 4vw, 64px);
  font-variant-numeric: tabular-nums;
}
.VPHome .vp-doc .shares h2 {
  margin: 0;
  text-wrap: balance;
}
.vp-doc .reading p {
  margin: 0;
  line-height: 1.65;
}
.beam {
  --tall: clamp(290px, 26vw, 370px);
  --tall-phone: 350px;
  grid-column: 1 / -1;
  margin-inline: calc(50% - 50vw);
}
.vp-doc ol {
  grid-column: 1 / -1;
  display: grid;
  grid: repeat(6, auto) / auto-flow minmax(0, 1fr);
  column-gap: 28px;
  margin: 0;
  padding: 0;
  list-style: none;
}
.vp-doc li {
  margin: 0;
}
li button {
  display: flex;
  align-items: baseline;
  gap: 8px;
  width: 100%;
  min-height: 32px;
  padding: 4px 6px;
  border-top: 1px solid var(--line);
  font-size: 14px;
  line-height: 1.6;
  text-align: left;
  white-space: nowrap;
  transition: background-color 0.15s ease;
}
li span {
  width: 1.4em;
  color: var(--muted);
}
li b {
  font-weight: 600;
}
li small {
  flex: 1;
  overflow: hidden;
  color: var(--muted);
  font-size: 13px;
  text-overflow: ellipsis;
}
li button[aria-pressed="true"] {
  background: var(--blue);
  color: var(--paper);
}
li button[aria-pressed="true"] :is(span, small) {
  color: inherit;
}
li button.lit:not([aria-pressed="true"]) {
  background: var(--wash);
  transition-duration: 0s;
}
.vp-doc .source {
  grid-column: 1 / -1;
  margin: 12px 0 0;
  color: var(--muted);
  font-size: 14px;
  line-height: 1.7;
}
@media (max-width: 860px) {
  .shares {
    grid-template-columns: minmax(0, 1fr);
  }
  .reading {
    margin-top: 10px;
  }
}
@media (max-width: 720px) {
  .reading p:last-child {
    min-height: 3.3em;
  }
  .vp-doc ol {
    grid-template-rows: repeat(6, auto);
    column-gap: 16px;
  }
  li:nth-child(n + 13),
  li small {
    display: none;
  }
  li button {
    min-height: 40px;
    align-items: center;
  }
  li b {
    flex: 1;
    overflow: hidden;
    text-overflow: ellipsis;
  }
}
</style>
