<script setup lang="ts">
import { computed, ref } from "vue";
import Blocks from "./Blocks.vue";
import { swap, withdraw } from "./economy";
import { useSpring } from "./motion";
import { useNarrow } from "./narrow";
import type { Handle, Mark, Solid } from "./solids";

const LEAST = 10;
const MOST = 100;
const chosen = ref(20);
const take = ref(10);
const fee = ref(false);
const exactSharePool = ref(false);
const narrow = useNarrow();

const settle = (tao: number) =>
  withdraw(tao, take.value / 100, fee.value, { entryFee: fee.value, exactSharePool: exactSharePool.value });
const sold = computed(() => settle(MOST).alpha - settle(MOST).fee);
// 换回正好 1 TAO 的池深。拖到最近的整数时停在这里。
const even = computed(() => sold.value / (sold.value - 10));
const depth = computed(() => (Math.abs(chosen.value - even.value) < 0.5 ? even.value : chosen.value));
const position = computed(() => settle(depth.value));
const gain = computed(() => position.value.tao - 1);
const size = computed(() => `${+depth.value.toFixed(1)} TAO`);

// 后排一根柱子是卖出的一枚 alpha，高是它的成交价。前排长条是池子。
const LEFT = -3.2;
const ONE = 0.37; // 一枚 alpha 的宽
const PRICE = 20; // 0.1 TAO 画成 2
const BACK = -0.55;
const FRONT = 0.95;
const along = 0.064; // 池里 1 TAO 的长度
const deep = useSpring(() => [depth.value], 800);
const drawn = useSpring(() => [sold.value], 420);
const scene = computed(() => {
  const [[tao], [alpha]] = [deep.value, drawn.value];
  const got = (n: number) => swap(n, tao * 10, tao, 0.5);
  const prices = Array.from({ length: 11 }, (_, i) => {
    const to = Math.min(alpha, i + 1);
    return { from: i, wide: to - i, price: (got(to) - got(i)) / (to - i) };
  });
  return { tao, alpha, prices, won: alpha * 0.1 - 1, lost: alpha * 0.1 - got(alpha) };
});
const solids = computed(() => {
  const { tao, alpha, prices, won, lost } = scene.value;
  const list: Solid[] = [];
  prices.forEach(({ from, wide, price }, i) => {
    const place = { x: LEFT + (from + wide / 2) * ONE, w: wide * ONE - 0.03 };
    list.push({ key: i + " got", ...place, z: BACK, d: 0.9, h: price * PRICE, blue: 1 });
    // 现价那么高的一道薄墙立在后面，露出来的就是少卖的
    list.push({ key: i + " cut", ...place, z: BACK - 0.52, d: 0.1, h: 0.1 * PRICE, tone: 1 });
  });
  const bar = { z: BACK, w: 0.72, d: 0.9 };
  list.push({ key: "won", x: 1.6, ...bar, h: won * PRICE, blue: 1 }, { key: "lost", x: 2.76, ...bar, h: lost * PRICE, tone: 1 });
  const trade = alpha * 0.1 * along;
  const lane = { z: FRONT, d: 0.5 };
  list.push(
    { key: "lane", x: LEFT + (MOST * along + trade) / 2, ...lane, w: MOST * along + trade, h: 0.02, tone: 0.5 },
    { key: "pool", x: LEFT + (tao * along) / 2, ...lane, w: tao * along - 0.02, h: 0.4, tone: 0.5 },
    { key: "sale", x: LEFT + tao * along + trade / 2, ...lane, w: trade, h: 0.4 },
    { key: "even", x: LEFT + even.value * along, z: FRONT + 0.36, w: 0.05, d: 0.16, h: 0.4, blue: 1 },
  );
  return list;
});
const lit = ref<string>();
const marks = computed((): Mark[] => {
  const { prices, won, lost } = scene.value;
  const pointed = parseInt(lit.value ?? ""); // 指着哪根柱子就念哪根，平时念第 10 枚
  const nth = pointed < 10 ? pointed : 9;
  const top = 0.1 * PRICE;
  return [
    { key: "spot", at: [LEFT + ONE, top, BACK - 0.45], text: nth > 4 ? "现价 0.100" : "" },
    { key: "nth", at: [LEFT + Math.min(nth + 0.5, 7.6) * ONE, top, BACK - 0.45], text: `第 ${nth + 1} 枚 ${prices[nth].price.toFixed(3)}`, blue: true },
    { key: "won", at: [1.6, won * PRICE, BACK - 0.45], text: "分红", note: (position.value.spot - 1).toFixed(3) },
    { key: "lost", at: [2.76, lost * PRICE, BACK - 0.45], text: "滑点", note: (position.value.spot - position.value.tao).toFixed(3) },
    { key: "even", at: [LEFT + even.value * along, 0, FRONT + 0.45], text: "刚好回本", note: even.value.toFixed(1) + " TAO", side: "bottom", blue: true },
    { key: "pool", at: [LEFT + Math.min(84, Math.max(narrow.value ? 74 : 45, scene.value.tao)) * along, 0, FRONT + 0.3], text: "池子", note: `${size.value}，${Math.round(depth.value * 10).toLocaleString()} alpha`, side: "bottom" },
  ];
});
const handles = computed((): Handle[] => [
  {
    key: "depth",
    at: [LEFT + scene.value.tao * along - 0.3, 0.42, FRONT],
    along: [along, 0, 0],
    value: depth.value,
    min: LEAST,
    max: MOST,
    step: 1,
    name: "池里的 TAO 储备",
    text: `${size.value}，换回 ${position.value.tao.toFixed(3)} TAO`,
  },
]);
</script>

<template>
  <figure class="lab">
    <strong>卖出 {{ position.alpha.toFixed(2) }} 枚，能拿回投入的 1 TAO 吗？</strong>
    <p class="result">
      换回 <b>{{ position.tao.toFixed(3) }} TAO</b>，<template v-if="Math.abs(gain) < 1e-9">刚好回本</template
      ><template v-else>{{ gain > 0 ? "赚" : "亏" }} {{ Math.abs(gain).toFixed(3) }}</template>
      <small>
        按现价值 {{ position.spot.toFixed(3) }}。越往后卖的越便宜，斜线是差的
        {{ (position.spot - position.tao).toFixed(3) }}，{{ gain < -1e-9 ? "比分红还多" : gain < 1e-9 ? "和分红一样多" : "比分红少" }}。
      </small>
    </p>
    <Blocks
      v-model:lit="lit"
      :solids="solids"
      :marks="marks"
      :handles="handles"
      :stage="[6.5, 2, 2.4]"
      :yaw="-0.3"
      :pitch="0.34"
      :pad="[16, 22, 48]"
      alt="后排每根柱子是卖出的一枚 alpha，蓝色是成交价，斜线是比现价少的部分。右边两根比较分红和滑点。前排长条是池子，越长越深。"
      @drag="(_, value) => (chosen = value)"
    />
    <label class="dial">
      <span>池里的 TAO</span>
      <input v-model.number="chosen" v-fill type="range" :min="LEAST" :max="MOST" step="1" :aria-valuetext="size" />
      <output>{{ size }}</output>
    </label>
    <label class="dial">
      <span>验证者抽成</span>
      <input v-model.number="take" v-fill type="range" min="0" max="18" :aria-valuetext="`${take}%`" />
      <output>{{ take }}%</output>
    </label>
    <details>
      <summary>逐步算一遍，或加上费用</summary>
      <label><input v-model="exactSharePool" type="checkbox" /> 按 v602 份额池顺序结算：先给验证者铸抽成的新份额，再摊余下分红</label>
      <label><input v-model="fee" type="checkbox" /> 进出两步都扣兑换费（33 / 65,535）</label>
      <p>
        入场换得 {{ position.initial.toFixed(5) }} 枚。验证者毛分红 50 枚，抽走
        {{ position.validatorTakeAlpha.toFixed(2) }}，余下 {{ position.nominatorAlpha.toFixed(2) }} 按
        {{ position.shareDenominator.toFixed(2) }} 份分摊，小林得 {{ position.reward.toFixed(5) }}，合计
        {{ position.alpha.toFixed(5) }} 枚。
      </p>
      <p>
        退出扣费 {{ position.fee.toFixed(5) }} 枚，送入池中 {{ sold.toFixed(5) }} 枚。换回
        {{ +depth.toFixed(2) }} × {{ sold.toFixed(3) }} ÷（{{ +(depth * 10).toFixed(1) }} + {{ sold.toFixed(3) }}）=
        {{ position.tao.toFixed(5) }} TAO。
      </p>
    </details>
    <figcaption>
      验证者的份额池结算前有 1,000 枚 alpha。两边等权，退出前现价固定为 0.1，只算一次完整退出，不含网络费和取整。
    </figcaption>
  </figure>
</template>

<style scoped>
.vp-doc figure.lab {
  --tall-phone: 236px;
}
</style>
