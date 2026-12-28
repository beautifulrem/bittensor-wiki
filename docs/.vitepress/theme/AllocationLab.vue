<script setup lang="ts">
import { computed, ref } from "vue";
import { allocate } from "./economy";

const price = ref(4);
const immature = ref(50);
const freezeBar = ref(false);
const flowGate = ref(false);

const initial = allocate(0.04, 0.5);
const rows = computed(() =>
  allocate(price.value / 100, immature.value / 100, {
    freezeBar: freezeBar.value,
    flowGate: flowGate.value,
  }),
);

function reset() {
  price.value = 4;
  immature.value = 50;
  freezeBar.value = false;
  flowGate.value = false;
}
</script>

<template>
  <figure class="diagram economy-lab">
    <strong>三个子网分 0.5 TAO，每家拿多少？</strong>
    <label
      >丙的慢线价格　{{ (price / 100).toFixed(2) }} TAO / alpha
      <input v-model.number="price" v-fill type="range" min="1" max="8" />
    </label>
    <label
      >丙的未成熟资金占比　{{ immature }}%
      <input v-model.number="immature" v-fill type="range" min="0" max="100" step="5" />
    </label>
    <div class="presets">
      <button
        type="button"
        :aria-pressed="price === 4 && immature === 50"
        @click="
          price = 4;
          immature = 50;
        "
      >
        原例（0.04，50%）
      </button>
      <button
        type="button"
        :aria-pressed="price === 4 && immature === 0"
        @click="
          price = 4;
          immature = 0;
        "
      >
        丙全部成熟（0%）
      </button>
      <button
        type="button"
        :aria-pressed="price === 4 && immature === 100"
        @click="
          price = 4;
          immature = 100;
        "
      >
        丙全部未成熟（100%）
      </button>
    </div>
    <label>
      <input v-model="freezeBar" type="checkbox" />
      冻结价格门槛 <code>θ = 2/7 ≈ 28.57%</code>（模拟两次 360 块刷新之间）
    </label>
    <label>
      <input v-model="flowGate" type="checkbox" />
      模拟开启资金流门槛（v600 待启用逻辑：甲、乙、丙流量排第 3、2、1 名，中点 2、温度 1）
    </label>
    <button type="button" @click="reset">恢复三网示例</button>
    <div aria-live="polite">
      <div class="segments" aria-hidden="true">
        <i v-for="(row, i) in rows" :key="i" :style="{ flex: row.tao }" />
      </div>
      <div class="legend">
        <span v-for="(row, i) in rows" :key="i"
          >{{ "甲乙丙"[i] }} {{ (row.finalShare * 100).toFixed(2) }}%（{{
            row.tao.toFixed(5)
          }}
          TAO）</span
        >
      </div>
      <p>
        中间过程（丙）：折扣后价格 <code>{{ rows[2].price.toFixed(4) }}</code> TAO / alpha，价格占比
        <code>s = {{ (rows[2].share * 100).toFixed(2) }}%</code>，当前门槛
        <code>θ = {{ (rows[2].bar * 100).toFixed(2) }}%</code>，价格门槛保留
        <code>{{ (rows[2].passed * 100).toFixed(2) }}%</code>
        <template v-if="flowGate && rows[2].flowRank > 0">
          ，流量第 {{ rows[2].flowRank }} 名乘数 <code>{{ rows[2].flowMult.toFixed(3) }}</code>
        </template>
        。
      </p>
      <b>
        对照初始场景：丙的份额从 {{ (initial[2].finalShare * 100).toFixed(2) }}%（{{
          initial[2].tao.toFixed(5)
        }}
        TAO）变为 {{ (rows[2].finalShare * 100).toFixed(2) }}%（{{ rows[2].tao.toFixed(5) }} TAO）。
      </b>
    </div>
    <figcaption>
      甲、乙慢线价格固定为 0.08、0.04 且资金全部成熟。默认每次改动都刷新门槛（取第 2 名，主网为第 48 名）；勾选冻结门槛后保留初始 2/7。忽略 <code>U64F64</code> 定点舍入。
    </figcaption>
  </figure>
</template>
