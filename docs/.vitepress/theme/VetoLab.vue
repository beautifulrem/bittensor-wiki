<script setup lang="ts">
import { computed, ref, watch } from "vue";
import WalkLab from "./WalkLab.vue";

const [FROM, READY, LAST] = [500, 600, 700];
const at = ref(560);
const gone = ref<{ by: "本人" | "代理"; at: number }>(); // 公告被谁在哪一块移除
watch(at, (now) => {
  if (gone.value && now < gone.value.at) gone.value = undefined; // 往回拖，公告还在
});
const ready = computed(() => at.value >= READY);

const STEP = 10;
const bars = computed(() =>
  [FROM, READY].flatMap((start, row) =>
    Array.from({ length: (LAST - FROM) / STEP }, (_, i) => {
      const from = FROM + i * STEP;
      const past = from <= at.value;
      const can = from >= start && !(gone.value && from >= Math.min(gone.value.at, LAST - STEP));
      return { from, to: from + STEP, row, h: can ? 1 : 0.06, blue: past && can && row === 1, tone: past && can ? 0 : 0.5 };
    }),
  ),
);
</script>

<template>
  <WalkLab
    v-model="at"
    title="第 500 块公告，延迟 100 块，谁能动手？"
    alt="两排积木，每块是十个区块。后排是本人可以否决的时段，前排是代理可以执行的时段，从第 600 块开始。"
    :from="FROM"
    :to="LAST"
    :step="1"
    name="现在是第几块"
    :text="`第 ${at} 块，${gone ? '公告已经移除' : ready ? '本人和代理都能提交' : '只有本人能否决'}`"
    :bars="bars"
    :tags="[
      { at: 520, h: 1, text: '本人否决' },
      ...(gone ? [] : [{ at: 650, h: 0.5, row: 1, text: '代理执行', side: 'on' as const, pale: at >= 670 }]),
    ]"
    :ticks="[[500, '500 公告'], [600, '600'], [700, '700']]"
    :rows="2"
    :tall="1.5"
    :pitch="0.55"
    style="--tall: 210px; --tall-phone: 180px"
  >
    <template #result>
      <template v-if="gone">第 {{ gone.at }} 块，{{ gone.by === "本人" ? "公告被否决" : "代理提交了调用" }}</template>
      <template v-else-if="ready">第 {{ at }} 块，<b>谁先提交谁算</b></template>
      <template v-else>第 {{ at }} 块，只有本人能动</template>
      <small>{{
        gone
          ? gone.by === "本人"
            ? "公告没了，代理不能再用它。"
            : "公告用掉了，本人来不及否决。操作成没成，看内层结果。"
          : ready
            ? "延迟到了也不会自动执行，要等代理来提交。"
            : `代理还要等 ${READY - at} 块。`
      }}</small>
    </template>
    <template #controls>
      <div class="choices">
        <button type="button" :disabled="!!gone" @click="gone = { by: '本人', at }">本人否决</button>
        <button type="button" :disabled="!!gone || !ready" @click="gone = { by: '代理', at }">代理执行</button>
        <button v-if="gone" type="button" @click="gone = undefined">放回公告</button>
      </div>
    </template>
    一块积木是十个区块，灰色还没到。第 700 块只是图的边，延迟过后没有截止时间。
  </WalkLab>
</template>
