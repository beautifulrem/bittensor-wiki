<script setup lang="ts">
import NetworkField from "./NetworkField.vue";

const paths = [
  { title: "阅读指南", link: "/guide/", detail: "从一张显卡的第一笔奖励说起。" },
  { title: "交互试算", link: "/lab/", detail: "质押刚过一半，分红怎么变了？" },
  { title: "子网案例", link: "/subnets/cases/", detail: "散落各地的 GPU 怎么一起训练？" },
];
</script>

<template>
  <div class="atlas" id="top">
    <div class="cover">
      <div class="cover-copy">
        <a class="edition" href="/mechanisms/parameters/">
          <span></span> 运行时 v602 <i></i> 2026.12.26
        </a>
        <h1 id="读懂-bittensor">Bittensor<br /><span>中文维基</span></h1>
        <p>从一次计算到一笔奖励，读懂去中心化 AI。</p>
        <div class="actions">
          <a href="/start/overview/"
            >开始阅读
            <svg viewBox="0 0 20 20"><path d="M2 10H18M11 3L18 10L11 17" /></svg>
          </a>
          <a href="/directory/">
            <svg viewBox="0 0 20 20">
              <path d="M2 2H8V8H2ZM12 2H18V8H12ZM2 12H8V18H2ZM12 12H18V18H12Z" />
            </svg>
            全部目录
          </a>
        </div>
      </div>
      <NetworkField />
    </div>
    <nav id="阅读路线" aria-label="探索维基">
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
        <span class="teaser">{{ path.detail }}</span>
        <svg class="jump" viewBox="0 0 20 20"><path d="M4 16L16 4M4 4H16V16" /></svg>
      </a>
    </nav>
  </div>
</template>
