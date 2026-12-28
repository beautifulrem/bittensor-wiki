<script setup lang="ts">
import NetworkField from "./NetworkField.vue";
</script>

<template>
  <div class="atlas" id="top">
    <div class="cover">
      <div class="cover-copy">
        <h1 id="读懂-bittensor">Bittensor<br /><span>中文维基</span></h1>
        <p>矿工交付算力，验证者打分。奖励怎么分？</p>
        <div class="actions">
          <a href="/start/overview/">从概览开始 <span aria-hidden="true">→</span></a>
          <a href="/directory/">全部目录</a>
        </div>
      </div>
      <NetworkField />
    </div>
    <nav id="阅读路线" aria-label="探索维基">
      <a href="/subnets/cases/">
        <img src="../../assets/templar-nodes.webp" width="1774" height="887" alt="" />
        <div><strong>子网案例</strong>各地的 GPU 怎样一起训练模型？</div>
      </a>
      <a href="/guide/"><strong>阅读指南</strong>一张显卡的第一笔奖励</a>
      <a href="/lab/"><strong>交互试算</strong>质押过半，分红怎么变？</a>
    </nav>
  </div>
</template>
