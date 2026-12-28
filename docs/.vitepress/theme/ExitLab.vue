<script setup lang="ts">
import { computed, ref } from "vue";
import { withdraw } from "./economy";
import { dragWithin, useSpring } from "./motion";

const depth = ref(100);
const take = ref(10);
const fee = ref(false);
const exactSharePool = ref(false);

function atDepth(tao: number) {
  return withdraw(tao, take.value / 100, fee.value, {
    entryFee: fee.value,
    exactSharePool: exactSharePool.value,
  });
}
const position = computed(() => atDepth(depth.value));
// 显示 0.93 到 1.06 TAO，纵向每 10 个绘图单位对应 0.01 TAO。
const level = (tao: number) => (1.06 - tao) * 1000;
const curve = computed(() =>
  Array.from({ length: 191 }, (_, i) => i * 2 + "," + level(atDepth(10 + i).tao)).join(" "),
);
const dot = useSpring(() => [depth.value, position.value.tao]);
const drag = dragWithin((x) => (depth.value = Math.round(1 + x * 19) * 10));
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
      >退出池储备　{{ depth }} TAO，{{ depth * 10 }} alpha（现价恒为 0.10 TAO / alpha）
      <input v-model.number="depth" v-fill type="range" min="10" max="200" step="10" />
    </label>
    <div class="presets">
      <button type="button" :aria-pressed="depth === 100" @click="depth = 100">
        深池（100 TAO）
      </button>
      <button type="button" :aria-pressed="depth === 20" @click="depth = 20">浅池（20 TAO）</button>
    </div>
    <label
      >验证者抽成　{{ take }}%
      <input v-model.number="take" v-fill type="range" min="0" max="18" />
    </label>
    <label>
      <input v-model="exactSharePool" type="checkbox" />
      按 v602 份额池顺序结算（先给验证者铸抽成新份额，再把余下分红摊进总池）
    </label>
    <label><input v-model="fee" type="checkbox" /> 进出两步都扣兑换费（33 / 65,535）</label>
    <button type="button" @click="reset">恢复小林的例子</button>
    <div aria-live="polite">
      <strong>同样卖出 {{ position.alpha.toFixed(3) }} 枚 alpha，池子多深才能回本？</strong>
      <svg viewBox="0 0 438 176" aria-hidden="true">
        <g transform="translate(46 12)">
          <rect width="380" height="60" fill="var(--gray)" opacity=".08" />
          <rect y="60" width="380" height="70" fill="var(--sky)" opacity=".08" />
          <path d="M0 60H380" stroke="currentColor" stroke-dasharray="5 3" />
          <polyline :points="curve" fill="none" stroke="var(--blue)" stroke-width="3" />
          <path :d="`M${(dot[0] - 10) * 2} 130V${level(dot[1])}`" stroke="var(--blue)" />
          <circle
            :cx="(dot[0] - 10) * 2"
            :cy="level(dot[1])"
            r="8"
            fill="var(--blue)"
            stroke="var(--vp-c-bg)"
            stroke-width="2"
          />
          <g fill="currentColor" font-size="15">
            <text x="-5" y="6" text-anchor="end">1.06</text>
            <text x="-5" y="65" text-anchor="end">1.00</text>
            <text x="-5" y="130" text-anchor="end">0.93</text>
            <text y="152">10</text>
            <text x="380" y="152" text-anchor="end">200</text>
            <text x="190" y="152" text-anchor="middle">退出池的 TAO 储备</text>
          </g>
          <rect
            class="surface"
            width="380"
            height="130"
            fill="transparent"
            @pointerdown="drag.pointerdown"
            @pointermove="drag.pointermove"
          />
        </g>
      </svg>
      <div>
        拖动圆点换一个池深。现在是 {{ depth }} TAO 下的换出量 {{ position.tao.toFixed(5) }} TAO。虚线是投入的 1
        TAO。
      </div>
      <p>
        入场换得 <code>{{ position.initial.toFixed(5) }}</code> alpha；本轮验证者毛分红 50
        枚中扣抽成 <code>{{ position.validatorTakeAlpha.toFixed(2) }}</code> 枚，余下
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
        账面估值 <code>{{ position.spot.toFixed(5) }}</code> TAO，实际换出
        <code>{{ position.tao.toFixed(5) }}</code> TAO（原例基准为
        <code>{{ baseline.tao.toFixed(5) }}</code> TAO）。
      </p>
      <b
        >与投入的 1 TAO 相比，{{ position.tao >= 1 ? "多" : "少" }}
        {{ Math.abs(position.tao - 1).toFixed(5) }} TAO。</b
      >
    </div>
    <figcaption>
      验证者池结算前总量为 1,000 alpha。固定等权与 0.10
      退出前现价，只模拟单轮完整退出，不含链上交易网络费和整数 rao 舍入。
    </figcaption>
  </figure>
</template>

<style scoped>
.surface {
  cursor: ew-resize;
  touch-action: pan-y;
}
</style>
