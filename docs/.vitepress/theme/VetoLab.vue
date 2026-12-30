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
    title="延时代理的 100 块公告期与否决窗口"
    alt="前后两排柱子，每格代表十个区块。后排为本人可否决的区块，前排为第 600 块起代理可提交执行的区块。"
    :from="FROM"
    :to="LAST"
    :step="1"
    name="当前区块高度"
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
      <template v-else-if="ready">第 {{ at }} 块，<b>按链上提交先后生效</b></template>
      <template v-else>第 {{ at }} 块，仅本人可否决</template>
      <small>{{
        gone
          ? gone.by === "本人"
            ? "公告已被本人撤销，代理无法凭该公告执行调用。"
            : "代理已消耗该公告提交调用；内层操作是否成功另看目标函数返回事件。"
          : ready
            ? "跨过延迟期后不会自动触发，须由代理显式提交 proxy_announced。"
            : `离代理可执行还差 ${READY - at} 块。`
      }}</small>
    </template>
    <template #controls>
      <div class="choices">
        <button type="button" :disabled="!!gone" @click="gone = { by: '本人', at }">本人否决</button>
        <button type="button" :disabled="!!gone || !ready" @click="gone = { by: '代理', at }">代理执行</button>
        <button v-if="gone" type="button" @click="gone = undefined">重置公告</button>
      </div>
    </template>
    每格代表 10 块；灰色高柱是还未走到的区块，灰色矮格表示当时还不能执行或公告已结束。第 700 块只是图的右边界，延迟期满后公告不会过期。
  </WalkLab>
</template>
