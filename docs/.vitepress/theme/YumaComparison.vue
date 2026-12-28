<script setup lang="ts">
import { computed, ref } from "vue";
import { dragWithin, useSpring } from "./motion";
import { settle } from "./yuma";

const stake = ref(50);
const versions = [
  { label: "Yuma 2", key: "classic", link: "/mechanisms/yuma-2/" },
  { label: "Yuma 3", key: "modern", link: "/mechanisms/yuma-3/" },
] as const;
// 同一张评分表从历史质押 50 / 30 / 20 移到新分布后的第一轮。
const samples = Array.from({ length: 69 }, (_, i) => settle(i + 1, true, 1, 1));
const W = 680;
const H = 320;
const x = (n: number) => ((n - 1) / (samples.length - 1)) * W;
const y = (share: number) => H - share * 400;
const curves = versions.map(({ key }) =>
  samples.map((result, i) => `${x(i + 1)},${y(result[key][2]).toFixed(1)}`).join(" "),
);
const now = computed(() => samples[stake.value - 1]);
// 指针跟手，两个圆点再用弹簧赶到曲线上。过半时的断崖因此看得见。
const dots = useSpring(() => [y(now.value.classic[2]), y(now.value.modern[2])]);
const drag = dragWithin((at) => (stake.value = Math.round(1 + at * (samples.length - 1))));
</script>

<template>
  <section class="compare" aria-label="Yuma 专题">
    <div>
      <h2>质押过半，分红怎么变？</h2>
      <p>评分不变，只调整验证者丙的质押。Yuma 2 先乘质押再记份额，Yuma 3 先记评分再乘质押。</p>
      <dl>
        <div v-for="version in versions" :key="version.key" :class="version.key">
          <dt>
            <a :href="version.link">{{ version.label }}</a> 给丙的分红
          </dt>
          <dd>{{ (100 * now[version.key][2]).toFixed(2) }}%</dd>
        </div>
      </dl>
    </div>
    <div>
      <svg
        :viewBox="`-46 -14 ${W + 60} ${H + 46}`"
        aria-hidden="true"
      >
        <g v-for="n in [0, 0.2, 0.4, 0.6, 0.8]" :key="n">
          <path :d="`M0 ${y(n)}H${W}`" class="grid" />
          <text x="-10" :y="y(n) + 5" text-anchor="end">{{ n * 100 }}%</text>
        </g>
        <text :y="H + 26">1%</text>
        <text :x="x(50)" :y="H + 26" text-anchor="middle">50%</text>
        <text :x="W" :y="H + 26" text-anchor="end">69%</text>
        <path :d="`M${x(50)} 0V${H}`" class="half" />
        <g v-for="(version, i) in versions" :key="version.key" :class="version.key">
          <polyline :points="curves[i]" />
        </g>
        <path :d="`M${x(stake)} 0V${H}`" class="cursor" />
        <g v-for="(version, i) in versions" :key="version.key" :class="version.key">
          <circle :cx="x(stake)" :cy="dots[i]" r="8" />
        </g>
        <rect
          :width="W"
          :height="H"
          fill="transparent"
          @pointerdown="drag.pointerdown"
          @pointermove="drag.pointermove"
        />
      </svg>
      <label>
        丙的质押 <output>{{ stake }}%</output>
        <input v-model.number="stake" v-fill type="range" min="1" :max="samples.length" />
      </label>
    </div>
    <footer>
      教学示例。原质押比 50 / 30 / 20，乙不变，显示调整后的第一轮，β = 100%。<a
        href="/mechanisms/yuma/#试算一轮"
        >调整更多条件</a
      >，或看<a href="/history/yuma-1/">早期规则</a>。
    </footer>
  </section>
</template>

<style scoped>
.compare {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1.5fr);
  gap: 24px clamp(28px, 4vw, 64px);
  margin-bottom: clamp(56px, 7vw, 96px);
  padding: clamp(20px, 3vw, 44px);
  background: var(--ground);
}
.vp-doc .compare h2 {
  margin-bottom: 14px;
  font: 650 clamp(24px, 2.4vw, 32px) / 1.35 var(--vp-font-family-base);
}
p {
  margin: 0;
  line-height: 1.75;
}
dl {
  margin: 28px 0 0;
  font-variant-numeric: tabular-nums;
}
dd {
  margin: 0 0 14px;
  font: 600 clamp(34px, 3.6vw, 52px) / 1.15 var(--vp-font-family-base);
}
.vp-doc .compare a {
  color: inherit;
}
.classic {
  color: var(--ink);
  stroke: var(--ink);
  fill: var(--ink);
}
.modern {
  color: var(--blue);
  stroke: var(--blue);
  fill: var(--blue);
}
svg {
  width: 100%;
  overflow: visible;
}
polyline {
  fill: none;
  stroke-width: 3;
}
circle {
  stroke: var(--ground);
  stroke-width: 2.5;
}
text {
  fill: var(--ink);
  font-size: 14px;
}
.grid {
  stroke: color-mix(in srgb, var(--ink) 18%, transparent);
}
.half {
  stroke: var(--ink);
  stroke-dasharray: 2 5;
}
.cursor {
  stroke: var(--ink);
  stroke-width: 1.5;
}
rect {
  cursor: ew-resize;
  touch-action: pan-y;
}
label {
  display: block;
  padding: 0 calc(1.9% - 6px) 0 calc(6.2% - 6px);
}
output {
  font-weight: 650;
  font-variant-numeric: tabular-nums;
}
footer {
  grid-column: 1 / -1;
  font-size: 14px;
}
@media (max-width: 860px) {
  .compare {
    grid-template-columns: minmax(0, 1fr);
  }
  dl {
    display: flex;
    gap: 24px;
    margin-top: 18px;
  }
  text {
    font-size: 22px;
  }
}
</style>
