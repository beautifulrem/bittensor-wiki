<script setup lang="ts">
import { computed, ref } from "vue";
import { settle } from "./yuma";

const percent = ref(20);
const carry = ref(false);
const rounds = ref(1);
const penalty = ref(1);
function reset() {
  percent.value = 20;
  carry.value = false;
  rounds.value = 1;
  penalty.value = 1;
}
const result = computed(() => settle(percent.value, carry.value, rounds.value, penalty.value));
const baseline = settle(20, false, 1, 1);
const rows = [
  { key: "incentive", title: "矿工奖励", names: "AB" },
  { key: "classic", title: "Yuma 2 的验证者分红", names: "甲乙丙" },
  { key: "modern", title: "Yuma 3 的验证者分红", names: "甲乙丙" },
] as const;
</script>

<template>
  <figure id="yuma-lab" class="diagram">
    <label for="stake-c"
      >丙的有效质押占比　<output id="stake-value" for="stake-c">{{ percent }}%</output></label
    >
    <input id="stake-c" v-model.number="percent" v-fill type="range" min="1" max="69" />
    <div class="presets compact">
      <button
        v-for="n in [20, 49, 50, 51]"
        :key="n"
        type="button"
        :aria-pressed="percent === n"
        @click="percent = n"
      >
        {{ n }}%
      </button>
    </div>
    <label><input v-model="carry" type="checkbox" /> 带入历史（原质押 50 / 30 / 20）</label>
    <label v-if="carry" class="lab-round">
      移动后第 {{ rounds }} 轮
      <input v-model.number="rounds" v-fill type="range" min="1" max="50" />
    </label>
    <fieldset>
      <legend>超额评分的扣除比例 β</legend>
      <div class="presets compact">
        <button
          v-for="b in [0, 0.5, 1]"
          :key="b"
          type="button"
          :aria-pressed="penalty === b"
          @click="penalty = b"
        >
          {{ b * 100 }}%
        </button>
      </div>
    </fieldset>
    <div aria-live="polite" aria-atomic="true">
      <p>
        质押比 {{ 70 - percent }} / 30 / {{ percent }}　共识上限 A {{ result.capA }}、B
        {{ result.capB }}
      </p>
      <div v-for="row in rows" :key="row.key">
        <b>{{ row.title }}</b>
        <div class="segments" aria-hidden="true">
          <i v-for="(value, i) in result[row.key]" :key="i" :style="{ flex: value }" />
        </div>
        <div class="legend">
          <span v-for="(value, i) in result[row.key]" :key="i"
            >{{ row.names[i] }} {{ (100 * value).toFixed(2) }}%</span
          >
        </div>
      </div>
    </div>
    <button type="button" @click="reset">恢复三人示例</button>
    <details>
      <summary>与最初的质押比例对比</summary>
      <p>
        对照三人基准（50 / 30 / 20，无历史，β = 100%）：矿工 A 份额从
        {{ (100 * baseline.incentive[0]).toFixed(2) }}% 变为
        {{ (100 * result.incentive[0]).toFixed(2) }}%；丙的分红在 Yuma 2 下从
        {{ (100 * baseline.classic[2]).toFixed(2) }}% 变为
        {{ (100 * result.classic[2]).toFixed(2) }}%，在 Yuma 3 下从
        {{ (100 * baseline.modern[2]).toFixed(2) }}% 变为
        {{ (100 * result.modern[2]).toFixed(2) }}%。
      </p>
    </details>
    <figcaption>
      教学试算，固定更新率 10%，忽略定点取整。每行合计约 100%。β 同时用于旧记录与新票，只影响分红。
    </figcaption>
  </figure>
</template>
