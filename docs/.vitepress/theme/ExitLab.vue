<script setup lang="ts">
import { computed, ref } from "vue";
import { withdraw } from "./economy";

const depth = ref(100);
const take = ref(10);
const fee = ref(false);
const exactSharePool = ref(false);

const position = computed(() =>
  withdraw(depth.value, take.value / 100, fee.value, {
    entryFee: fee.value,
    exactSharePool: exactSharePool.value,
  }),
);
const baseline = withdraw(100, 0.1, false);

function reset() {
  depth.value = 100;
  take.value = 10;
  fee.value = false;
  exactSharePool.value = false;
}
</script>

<template>
  <figure class="diagram economy-lab">
    <strong>同样的现价，能换回多少 TAO？</strong>
    <label
      >退出池储备　{{ depth }} TAO · {{ depth * 10 }} alpha（现价恒为 0.10 TAO / alpha）
      <input v-model.number="depth" type="range" min="10" max="200" step="10" />
    </label>
    <div class="presets">
      <button type="button" :aria-pressed="depth === 100" @click="depth = 100">
        深池（100 TAO）
      </button>
      <button type="button" :aria-pressed="depth === 20" @click="depth = 20">
        浅池（20 TAO）
      </button>
    </div>
    <label
      >验证者抽成　{{ take }}%
      <input v-model.number="take" type="range" min="0" max="18" />
    </label>
    <label>
      <input v-model="exactSharePool" type="checkbox" />
      按 v602 份额池顺序结算（先给验证者铸抽成新份额，再把余下分红摊进总池）
    </label>
    <label><input v-model="fee" type="checkbox" /> 进出两步都扣兑换费（33 / 65,535）</label>
    <button type="button" @click="reset">恢复小林的例子</button>
    <div aria-live="polite">
      <p>
        入场换得 <code>{{ position.initial.toFixed(5) }}</code> alpha；本轮验证者毛分红 50 枚中扣抽成
        <code>{{ position.validatorTakeAlpha.toFixed(2) }}</code> 枚，余下
        <code>{{ position.nominatorAlpha.toFixed(2) }}</code> 枚按分母
        <code>{{ position.shareDenominator.toFixed(2) }}</code> 分摊，小林分得
        <code>+{{ position.reward.toFixed(5) }}</code> alpha，合计
        <code>{{ position.alpha.toFixed(5) }}</code> alpha。
      </p>
      <p>
        退出扣费 <code>{{ position.fee.toFixed(5) }}</code> alpha 后，送入池中兑换的数量为
        <code>{{ (position.alpha - position.fee).toFixed(5) }}</code> alpha。
      </p>
      <p>
        账面估值 <code>{{ position.spot.toFixed(5) }}</code> TAO · 实际换出
        <code>{{ position.tao.toFixed(5) }}</code> TAO（原例基准为
        <code>{{ baseline.tao.toFixed(5) }}</code> TAO）。
      </p>
      <b
        >与投入的 1 TAO 相比，{{ position.tao >= 1 ? "多" : "少" }}
        {{ Math.abs(position.tao - 1).toFixed(5) }} TAO。</b
      >
    </div>
    <figcaption>
      验证者池结算前总量为 1,000 alpha。固定等权与 0.10 退出前现价，只模拟单轮完整退出，不含链上交易网络费和整数 rao 舍入。
    </figcaption>
  </figure>
</template>
