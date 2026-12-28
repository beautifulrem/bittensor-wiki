<script setup lang="ts">
import { ref } from "vue";
import NetworkField from "./NetworkField.vue";
import { settle } from "./yuma";

const paths = [
  { title: "网络入门", link: "/start/roles/", detail: "从一台 GPU 出发，认识网络里的三种角色。" },
  { title: "TAO 经济", link: "/start/one-tao/", detail: "追踪一枚 TAO，算清质押、分红和退出。" },
  { title: "子网研究", link: "/subnets/cases/", detail: "对比不同子网怎样训练模型、验证成果。" },
];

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
  <div class="atlas" id="top">
    <div class="cover">
      <div class="cover-copy">
        <a class="edition" href="/mechanisms/parameters/">
          <span></span> 运行时 v602 <i></i> 2026.12.26
        </a>
        <h1 id="读懂-bittensor">Bittensor<br /><span>中文维基</span></h1>
        <p>理解去中心化 AI 网络的运作方式。<br />从矿工交付一次计算，到链上分配每一笔奖励。</p>
        <div class="actions">
          <a href="/start/overview/"
            >开始阅读
            <svg viewBox="0 0 20 20"><path d="M2 10H18M11 3L18 10L11 17" /></svg>
          </a>
          <a href="#全部页面">
            <svg viewBox="0 0 20 20">
              <path d="M2 2H8V8H2ZM12 2H18V8H12ZM2 12H8V18H2ZM12 12H18V18H12Z" />
            </svg>
            全部目录
          </a>
        </div>
      </div>
      <NetworkField />
    </div>
    <nav id="阅读路线" aria-label="阅读路线">
      <a v-for="(path, i) in paths" :key="path.link" :href="path.link">
        <svg
          class="model"
          aria-hidden="true"
          viewBox="-75 -75 150 150"
          fill="none"
          stroke="currentColor"
        >
          <g v-if="i === 0">
            <path
              v-for="n in 9"
              :key="n"
              d="M-63 0L0 -30L63 0L0 30Z"
              :transform="`translate(0 ${(n - 5) * 7.5})`"
            />
          </g>
          <g v-else-if="i === 1" transform="rotate(35)">
            <ellipse v-for="n in 17" :key="n" rx="48" ry="23" :cy="(n - 9) * 4.7" />
          </g>
          <g v-else transform="rotate(-36)">
            <ellipse v-for="n in 18" :key="n" rx="58" ry="23" :transform="`rotate(${n * 10})`" />
          </g>
        </svg>
        <span class="number">0{{ i + 1 }}</span>
        <strong>{{ path.title }}</strong>
        {{ path.detail }}
        <svg class="jump" viewBox="0 0 20 20"><path d="M4 16L16 4M4 4H16V16" /></svg>
      </a>
    </nav>
    <section class="spotlight" aria-label="Yuma 专题">
      <div>
        <span class="number">YUMA　/　交互试算</span>
        <h2>同一张评分表，分红为什么不同？</h2>
        <p>
          把验证者丙的质押从 49% 调到 51%，观察分红在哪一步跳升。Yuma 2 先乘质押再记录份额，Yuma 3
          先记录评分再乘质押。
        </p>
        <p class="assumptions">教学示例 · 原质押 50 / 30 / 20，乙不变，调整后第一轮，β = 100%。</p>
        <a href="/mechanisms/yuma/#试算一轮">完整试算 →</a>
        <a href="/history/yuma-1/">早期设计 ↗</a>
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
    </section>
  </div>
</template>

<style src="../../assets/home.css"></style>
