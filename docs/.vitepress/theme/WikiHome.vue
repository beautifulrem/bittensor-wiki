<script setup lang="ts">
import { sections } from "../sections";
import ConsensusMachine from "./ConsensusMachine.vue";
import EventTape from "./EventTape.vue";
import NetworkField from "./NetworkField.vue";
import StoryPicker from "./StoryPicker.vue";
import SubnetShares from "./SubnetShares.vue";

const pages = sections.reduce((n, group) => n + group.items.length, 0);
</script>

<template>
  <div class="home" id="top">
    <NetworkField>
      <div class="intro">
        <h1 id="读懂-bittensor">Bittensor 中文维基</h1>
        <p>
          矿工交付算力，验证者打分，链按共识发币。这里有 {{ pages }}
          篇文章，讲现在的规则、改过的规则和出过的事。
        </p>
        <p class="actions">
          <a href="/start/overview/">从概览开始</a>
          <a href="/directory/">查全部目录</a>
        </p>
      </div>
    </NetworkField>

    <SubnetShares />
    <ConsensusMachine />
    <EventTape />
    <StoryPicker />
  </div>
</template>
