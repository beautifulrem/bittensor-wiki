<script setup lang="ts">
import { ref } from "vue";
import { settle } from "./yuma";

const stake = ref(50);
const versions = [
  { label: "Yuma 2", key: "classic", link: "/mechanisms/yuma-2/" },
  { label: "Yuma 3", key: "modern", link: "/mechanisms/yuma-3/" },
] as const;
// 同一张评分表从历史质押 50 / 30 / 20 移到新分布后的第一轮。
const samples = Array.from({ length: 69 }, (_, i) => settle(i + 1, true, 1, 1));
const curves = versions.map(({ key }) =>
  samples.map((result, i) => `${i * 5},${(160 - result[key][2] * 200).toFixed(2)}`).join(" "),
);
</script>
<template>
  <section class="spotlight" aria-label="Yuma 专题">
    <div>
      <h2>质押过半，分红怎么变？</h2>
      <p>评分不变，只调整验证者丙的质押。Yuma 2 先乘质押再记份额，Yuma 3 先记评分再乘质押。</p>
      <div class="threshold" role="group" aria-label="比较过半前后的质押占比">
        <button
          v-for="n in [49, 50, 51]"
          :key="n"
          type="button"
          :aria-pressed="stake === n"
          @click="stake = n"
        >
          {{ n }}%
        </button>
      </div>
      <label for="compare-stake">丙的质押占比　{{ stake }}%</label>
      <input
        id="compare-stake"
        v-model.number="stake"
        type="range"
        min="1"
        :max="samples.length"
        :aria-valuetext="stake + '%'"
      />
    </div>
    <div class="comparison">
      <div class="readings">
        <a v-for="version in versions" :key="version.key" :href="version.link">
          {{ version.label }} · 丙的分红
          <output for="compare-stake"
            >{{ (100 * samples[stake - 1][version.key][2]).toFixed(2) }}%</output
          >
        </a>
      </div>
      <svg viewBox="-4 -6 348 178" aria-hidden="true">
        <path d="M0 0H340M0 40H340M0 80H340M0 120H340M0 160H340" stroke="#34405a" />
        <g fill="#b9c5df" font-size="11">
          <text y="15">80%</text>
          <text y="75">40%</text>
          <text y="172">1%</text>
          <text x="340" y="172" text-anchor="end">69%</text>
        </g>
        <path :d="`M${(stake - 1) * 5} 0v160`" stroke="#fff" stroke-dasharray="3 3" />
        <g v-for="(version, i) in versions" :key="version.key">
          <polyline
            :points="curves[i]"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            :stroke-dasharray="i === 0 ? '5 2' : undefined"
          />
          <circle
            :cx="(stake - 1) * 5"
            :cy="160 - samples[stake - 1][version.key][2] * 200"
            r="4"
            fill="currentColor"
          />
        </g>
      </svg>
    </div>
    <footer>
      <span>教学示例 · 原质押比 50 / 30 / 20，乙不变。调整后第一轮，β = 100%。</span>
      <a href="/mechanisms/yuma/#试算一轮">调整更多条件 →</a>
      <a href="/history/yuma-1/">早期规则</a>
    </footer>
  </section>
</template>
