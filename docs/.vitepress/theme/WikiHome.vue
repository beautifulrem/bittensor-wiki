<script setup lang="ts">
import { ref } from "vue";
import { sections } from "../sections";
import ConsensusMachine from "./ConsensusMachine.vue";
import EventTape from "./EventTape.vue";
import NetworkField from "./NetworkField.vue";
import SubnetShares from "./SubnetShares.vue";
import { picture, stories } from "./stories";

const pages = sections.reduce((n, group) => n + group.items.length, 0);
const shown = ref(stories[0].id);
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

    <section class="questions" id="阅读路线">
      <h2>先挑一个问题</h2>
      <ol>
        <li v-for="story in stories" :key="story.id">
          <a
            :href="'/guide/#' + story.id"
            :class="{ shown: shown === story.id }"
            @pointerenter="shown = story.id"
            @focus="shown = story.id"
          >
            {{ story.title }}
            <small>{{ story.label }}</small>
          </a>
        </li>
      </ol>
      <div class="pictures" aria-hidden="true">
        <img
          v-for="story in stories"
          :key="story.id"
          :src="picture(story.id)"
          :class="{ shown: shown === story.id }"
          width="1200"
          height="800"
          alt=""
          loading="lazy"
        />
      </div>
    </section>

    <EventTape />
  </div>
</template>
