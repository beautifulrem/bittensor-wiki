<script setup lang="ts">
import ConsensusMachine from "./ConsensusMachine.vue";
import EventTape from "./EventTape.vue";
import NetworkField from "./NetworkField.vue";
import { total } from "./place";
import StoryPicker from "./StoryPicker.vue";
import SubnetShares from "./SubnetShares.vue";
</script>

<template>
  <main class="home" id="top">
    <NetworkField>
      <div class="intro">
        <h1 id="读懂-bittensor">Bittensor 中文维基</h1>
        <p>
          基于主网运行时源码与归档区块，记录 Bittensor 的激励共识、代币经济、子网工程实现与链上事件，现收录
          {{ total }} 篇条目。
        </p>
        <p class="actions">
          <a href="/start/overview/">阅读网络概览</a>
          <a href="/directory/">浏览全部目录</a>
        </p>
      </div>
    </NetworkField>

    <SubnetShares />
    <ConsensusMachine />
    <EventTape />
    <StoryPicker />
  </main>
</template>
