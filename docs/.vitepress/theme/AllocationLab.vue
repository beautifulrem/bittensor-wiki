<script setup lang="ts">
import { computed, ref } from "vue";
import { allocate } from "./economy";

const price = ref(4);
const immature = ref(50);
const initial = allocate(0.04, 0.5);
const rows = computed(() => allocate(price.value / 100, immature.value / 100));

function reset() {
  price.value = 4;
  immature.value = 50;
}
</script>

<template>
  <figure class="diagram economy-lab">
    <strong>三个子网分 0.5 TAO</strong>
    <label
      >丙的慢线价格　{{ (price / 100).toFixed(2) }} TAO / alpha
      <input v-model.number="price" type="range" min="1" max="8" />
    </label>
    <label
      >丙的未成熟资金占比　{{ immature }}%
      <input v-model.number="immature" type="range" min="0" max="100" step="5" />
    </label>
    <button type="button" @click="reset">恢复三网示例</button>
    <div aria-live="polite">
      <div class="segments" aria-hidden="true">
        <i v-for="(row, i) in rows" :key="i" :style="{ flex: row.tao }" />
      </div>
      <div class="legend">
        <span v-for="(row, i) in rows" :key="i"
          >{{ "甲乙丙"[i] }} {{ row.tao.toFixed(5) }} TAO</span
        >
      </div>
      <p>
        丙的折扣后价格为 {{ rows[2].price.toFixed(4) }} TAO / alpha，门槛保留了其权重的
        {{ (rows[2].passed * 100).toFixed(2) }}%。
      </p>
      <b>丙的预算从 {{ initial[2].tao.toFixed(5) }} 变为 {{ rows[2].tao.toFixed(5) }} TAO。</b>
    </div>
    <figcaption>
      每次变动都假定门槛刚刷新。取第二名，资金流门槛关闭，忽略定点取整。蓝色、深灰和浅蓝依次代表甲、乙、丙。
    </figcaption>
  </figure>
</template>
