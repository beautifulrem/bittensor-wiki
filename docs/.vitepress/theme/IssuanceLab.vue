<script setup lang="ts">
import { computed, ref } from "vue";
import { issuanceSchedule } from "./economy";
import { dragWithin, useSpring } from "./motion";

const SNAPSHOT_ISSUANCE = 11_871_744;
const issuance = ref(SNAPSHOT_ISSUANCE);
const dailyRemoved = ref(400);
const mode = ref<"burn" | "recycle">("burn");

// 每发到剩余量的一半就降一级台阶。
const CAP = 21_000_000;
const W = 640;
const H = 170;
const stairs = Array.from({ length: 5 }, (_, n) => {
  const from = W * (1 - 0.5 ** n);
  return `${n ? "" : "M0 0"}V${H - H * 0.5 ** n}H${from + W * 0.5 ** (n + 1)}`;
}).join("");
const at = useSpring(() => [issuance.value]);
const drag = dragWithin((x) => (issuance.value = Math.round((x * CAP) / 1000) * 1000));

const presets = [
  { label: "首次减半前 1,049.9 万", value: 10_499_000 },
  { label: "主网快照 1,187.17 万", value: SNAPSHOT_ISSUANCE },
  { label: "二次减半线 1,575 万", value: 15_750_000 },
  { label: "三次减半线 1,837.5 万", value: 18_375_000 },
];

const state = computed(() => issuanceSchedule(issuance.value, dailyRemoved.value, mode.value));
const burnCompare = computed(() => issuanceSchedule(issuance.value, dailyRemoved.value, "burn"));
const baseline = issuanceSchedule(SNAPSHOT_ISSUANCE, 400, "burn");

function reset() {
  issuance.value = SNAPSHOT_ISSUANCE;
  dailyRemoved.value = 400;
  mode.value = "burn";
}
</script>

<template>
  <figure class="diagram economy-lab">
    <strong>供应量触发的减半与两本账模拟</strong>
    <label>
      减半判定计数 <code>SubtensorModule.TotalIssuance</code>　{{
        (issuance / 10_000).toFixed(2)
      }}
      万 TAO
      <input v-model.number="issuance" v-fill type="range" min="0" max="20800000" step="1000" />
    </label>
    <div class="presets">
      <button
        v-for="item in presets"
        :key="item.value"
        type="button"
        :aria-pressed="issuance === item.value"
        @click="issuance = item.value"
      >
        {{ item.label }}
      </button>
    </div>
    <label>
      每日移除量（池税、根网注册费等）　{{ dailyRemoved }} TAO / 天
      <input v-model.number="dailyRemoved" v-fill type="range" min="0" max="3600" step="50" />
    </label>
    <fieldset>
      <legend>移除记账模式 <code>RemovalMode</code></legend>
      <div class="presets">
        <button type="button" :aria-pressed="mode === 'burn'" @click="mode = 'burn'">
          Burn 销毁（现行）
        </button>
        <button type="button" :aria-pressed="mode === 'recycle'" @click="mode = 'recycle'">
          Recycle 回收（历史对照）
        </button>
      </div>
    </fieldset>
    <button type="button" @click="reset">恢复主网快照</button>
    <div aria-live="polite">
      <svg :viewBox="`-4 -26 ${W + 8} ${H + 58}`" aria-hidden="true">
        <defs>
          <clipPath id="issued"><rect y="-12" :width="(at[0] / CAP) * W" :height="H + 12" /></clipPath>
        </defs>
        <path :d="`${stairs}V${H}H0Z`" class="ahead" />
        <path :d="`${stairs}V${H}H0Z`" class="issued" clip-path="url(#issued)" />
        <path :d="`M${(at[0] / CAP) * W} -10V${H}`" class="cursor" />
        <text y="-8">每块 1 TAO</text>
        <text :x="W / 2 + 6" :y="H / 2 - 8">0.5</text>
        <text :x="W * 0.75 + 6" :y="H * 0.75 - 8">0.25</text>
        <text :y="H + 26">0</text>
        <text :x="W / 2" :y="H + 26" text-anchor="middle">1,050 万</text>
        <text :x="W" :y="H + 26" text-anchor="end">2,100 万</text>
        <rect
          class="surface"
          y="-12"
          :width="W"
          :height="H + 12"
          @pointerdown="drag.pointerdown"
          @pointermove="drag.pointermove"
        />
      </svg>
      <p>
        左右拖动竖线。深色部分已计入 {{ (issuance / 10_000).toFixed(2) }} 万 TAO，离下一级台阶
        {{ (state.gapToNext / 10_000).toFixed(2) }} 万，再往后还有
        {{ ((state.cap - state.nextThreshold) / 10_000).toFixed(2) }} 万。
      </p>
      <p>
        中间过程：剩余未发比例
        <code>1 − S / 2,100 万 = {{ (state.remainingShare * 100).toFixed(2) }}%</code>，对数项
        <code>log2(...) = {{ state.residual.toFixed(4) }}</code>，向下取整得档位
        <code>n = {{ state.stage }}</code>，当前每块铸造
        <code>{{ state.blockEmission }} TAO</code>（每天毛发 {{ state.dailyGross }} TAO）。
      </p>
      <p>
        两本账每日变化：余额总量 <code>Balances.TotalIssuance</code> 净变
        <code>{{ state.dailyCirculatingNet >= 0 ? "+" : "" }}{{ state.dailyCirculatingNet }}</code>
        TAO / 天；减半计数 <code>SubtensorModule.TotalIssuance</code> 净变
        <code>{{ state.dailyIssuanceAdvance >= 0 ? "+" : "" }}{{ state.dailyIssuanceAdvance }}</code>
        TAO / 天。
      </p>
      <b v-if="state.daysToNext !== null">
        距离下一道减半线（{{ (state.nextThreshold / 10_000).toFixed(1) }} 万 TAO）约需
        {{ state.daysToNext.toFixed(1) }} 天（约 {{ (state.daysToNext / 365.25).toFixed(2) }} 年）；
        <template v-if="mode === 'recycle' && burnCompare.daysToNext !== null">
          与同样移除量下的 Burn 模式（{{ burnCompare.daysToNext.toFixed(1) }} 天）相比，推迟了
          {{ (state.daysToNext - burnCompare.daysToNext).toFixed(1) }} 天。
        </template>
        <template v-else>
          主网快照默认值为 {{ baseline.daysToNext?.toFixed(1) }} 天，Burn 模式下调整移除量不会改变该天数。
        </template>
      </b>
      <b v-else>
        每日回收量不少于每日新发量，减半计数不再上升，永远不会触达下一道减半门槛。
      </b>
    </div>
    <figcaption>
      按每天 7,200 块（12 秒一块）连续推算，忽略出块抖动与 <code>I96F32</code> 定点舍入。档位公式与门槛（1,050 万、1,575 万等）同样适用于单个子网的 alpha，但上方的剩余天数仅针对 TAO（子网 alpha 除参与者槽位外还会额外新铸配池部分，触线更快）。
    </figcaption>
  </figure>
</template>

<style scoped>
svg {
  width: 100%;
}
.ahead {
  fill: var(--line);
}
.issued {
  fill: var(--blue);
}
.cursor {
  stroke: var(--sky);
  stroke-width: 3;
}
text {
  font-size: 15px;
  fill: var(--ink);
}
.surface {
  fill: transparent;
  cursor: ew-resize;
  touch-action: pan-y;
}
</style>
