<script setup lang="ts">
const routes = [
  { title: "初识网络", link: "/start/roles/", detail: "矿工、验证者和子网主各自做什么？" },
  {
    title: "追踪一枚 TAO",
    link: "/start/one-tao/",
    detail: "从显卡出租到个人分红，算一遍能换回多少。",
  },
  { title: "研究子网", link: "/subnets/overview/", detail: "对照各子网的任务、发放份额和市值。" },
];
</script>

<template>
  <div class="wiki-intro" id="top">
    <div>
      <span class="wiki-version">运行时 v602　/　2026.12.26</span>
      <h1 id="读懂-bittensor">读懂 Bittensor</h1>
      <p>矿工提供服务，验证者给出评分。链上如何把这些评分换算成每个人的奖励？</p>
      <div class="wiki-actions">
        <a href="/start/overview/">开始阅读 →</a>
        <a href="/mechanisms/parameters/">参数速查</a>
      </div>
    </div>
    <figure>
      <div class="wiki-flow">
        <img
          src="../../assets/network.webp"
          width="1983"
          height="793"
          alt="矿工交付成果，验证者提交权重，链上结算奖励"
        />
      </div>
      <figcaption><span>矿工交付</span><span>验证者评分</span><span>链上分奖</span></figcaption>
    </figure>
  </div>
  <nav id="阅读路线" class="wiki-routes" aria-label="阅读路线">
    <a v-for="(route, i) in routes" :key="route.link" :href="route.link">
      <span>0{{ i + 1 }}</span>
      <strong>{{ route.title }} ↗</strong>
      {{ route.detail }}
    </a>
  </nav>
  <section class="wiki-focus" aria-label="Yuma 专题">
    <div>
      <span>机制专题　/　YUMA</span>
      <h2>同一张评分表，分红为什么不同？</h2>
      <p>从早期的支持度到两种历史记录，逐格算出一轮分红。</p>
      <a href="/mechanisms/yuma/#试算一轮">打开交互试算 →</a>
    </div>
    <nav aria-label="分代阅读">
      <a href="/history/yuma-1/"><b>Yuma 1</b>支持面与早期设计</a>
      <a href="/mechanisms/yuma-2/"><b>Yuma 2</b>先乘质押，再记份额</a>
      <a href="/mechanisms/yuma-3/"><b>Yuma 3</b>先记评分，再乘质押</a>
    </nav>
  </section>
</template>
