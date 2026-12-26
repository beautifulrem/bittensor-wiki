<script setup lang="ts">
import { computed, ref } from "vue";
import { withdraw } from "./economy";

const depth = ref(100);
const take = ref(10);
const fee = ref(false);
const position = computed(() => withdraw(depth.value, take.value / 100, fee.value));
const baseline = withdraw(100, 0.1, false);

function reset() {
  depth.value = 100;
  take.value = 10;
  fee.value = false;
}
</script>

<template>
  <figure class="diagram economy-lab">
    <strong>同样的现价，能换回多少 TAO？</strong>
    <label
      >退出池储备　{{ depth }} TAO · {{ depth * 10 }} alpha
      <input v-model.number="depth" type="range" min="10" max="200" step="10" />
    </label>
    <label
      >验证者抽成　{{ take }}%
      <input v-model.number="take" type="range" min="0" max="18" />
    </label>
    <label><input v-model="fee" type="checkbox" /> 退出时扣兑换费（33 / 65,535）</label>
    <button type="button" @click="reset">恢复小林的例子</button>
    <div aria-live="polite">
      <p>原有 10 + 本轮 {{ position.reward.toFixed(3) }} = {{ position.alpha.toFixed(3) }} alpha</p>
      <p>
        扣 {{ position.fee.toFixed(5) }} alpha 后，参与兑换的数量为
        {{ (position.alpha - position.fee).toFixed(5) }} alpha。
      </p>
      <p>账面 {{ position.spot.toFixed(5) }} TAO · 退出 {{ position.tao.toFixed(5) }} TAO</p>
      <b
        >与投入的 1 TAO 相比，{{ position.tao >= 1 ? "多" : "少" }}
        {{ Math.abs(position.tao - 1).toFixed(5) }} TAO。</b
      >
    </div>
    <figcaption>
      原例换回
      {{ baseline.tao.toFixed(5) }}
      TAO。固定等权、现价和个人份额。只模拟一次完整退出，不计入场费、交易网络费和取整。
    </figcaption>
  </figure>
</template>
