<script setup lang="ts">
import NetworkField from "./NetworkField.vue";

const paths = [
  { title: "网络入门", link: "/start/roles/", detail: "从一台 GPU 出发，认识网络里的三种角色。" },
  { title: "TAO 经济", link: "/start/one-tao/", detail: "追踪一枚 TAO，算清质押、分红和退出。" },
  { title: "子网研究", link: "/subnets/cases/", detail: "对比不同子网怎样训练模型、验证成果。" },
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
        <p>理解去中心化 AI 网络的运作方式。<br />从矿工交付一次计算，到链上分配每一笔奖励。</p>
        <div class="actions">
          <a href="/start/overview/">开始阅读
            <svg viewBox="0 0 20 20"><path d="M2 10H18M11 3L18 10L11 17" /></svg>
          </a>
          <a href="#全部页面">
            <svg viewBox="0 0 20 20"><path d="M2 2H8V8H2ZM12 2H18V8H12ZM2 12H8V18H2ZM12 12H18V18H12Z" /></svg>
            全部目录
          </a>
        </div>
      </div>
      <NetworkField />
    </div>
    <nav id="阅读路线" aria-label="阅读路线">
      <a v-for="(path, i) in paths" :key="path.link" :href="path.link">
        <svg class="model" aria-hidden="true" viewBox="-75 -75 150 150" fill="none" stroke="currentColor">
          <g v-if="i === 0">
            <path v-for="n in 9" :key="n" d="M-63 0L0 -30L63 0L0 30Z" :transform="`translate(0 ${(n-5) * 7.5})`" />
          </g>
          <g v-else-if="i === 1" transform="rotate(35)">
            <ellipse v-for="n in 17" :key="n" rx="48" ry="23" :cy="(n-9) * 4.7" />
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
        <span class="number">YUMA / 交互试算</span>
        <h2>同一张评分表，分红为什么不同？</h2>
        <p>移动一位验证者的质押占比，看两代共识怎样分配奖励。</p>
        <a href="/mechanisms/yuma/#试算一轮">试算一轮 →</a>
      </div>
      <div class="generations">
        <a href="/history/yuma-1/"><b>Yuma 1</b>支持面与早期设计</a>
        <a href="/mechanisms/yuma-2/"><b>Yuma 2</b>先乘质押，再记份额</a>
        <a href="/mechanisms/yuma-3/"><b>Yuma 3</b>先记评分，再乘质押</a>
      </div>
    </section>
  </div>
</template>

<style src="../../assets/home.css"></style>
