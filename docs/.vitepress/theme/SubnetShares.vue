<script setup lang="ts">
import { computed, ref } from "vue";
import { useSpring } from "./motion";

// 与《头部子网一览》同一快照：主网区块 9,786,638，单位 TAO／天。
const DAILY = 3600;
const subnets = [
  { name: "Lium", id: 51, work: "GPU 出租", tao: 458.4 },
  { name: "Chutes", id: 64, work: "模型推理", tao: 258.9 },
  { name: "Targon", id: 4, work: "机密计算", tao: 221.2 },
  { name: "Affine", id: 120, work: "模型改进", tao: 195.5, link: "/subnets/affine/" },
  { name: "Vanta", id: 8, work: "交易竞赛", tao: 176.8 },
  { name: "engy", id: 53, work: "可验证推理", tao: 125.5 },
  { name: "Autonomy", id: 44, work: "原视频分析，转向智能体", tao: 109.2 },
  { name: "Minos", id: 107, work: "基因分析竞赛", tao: 92.3 },
  { name: "Teutonic", id: 3, work: "模型训练竞赛", tao: 91.3, link: "/subnets/teutonic/" },
  { name: "bitts.io", id: 114, work: "原上下文压缩，现为应用", tao: 73.5 },
  { name: "Hippius", id: 75, work: "存储", tao: 70.1 },
  { name: "Gradients", id: 56, work: "训练与压缩锦标赛", tao: 63.1 },
  { name: "ORO", id: 15, work: "智能体代码竞赛", tao: 49.1, link: "/events/2026-07-oro-theft/" },
  { name: "Ridges", id: 62, work: "智能体代码竞赛", tao: 14.1 },
  { name: "Apex", id: 1, work: "算法竞赛", tao: 8.4 },
];
const rest = DAILY - subnets.reduce((n, subnet) => n + subnet.tao, 0);

const chosen = ref(0);
const lens = ref(0); // 放大镜中心，以子网序号计，可以停在两个子网之间。
const current = computed(() => subnets[chosen.value]);
const sizes = useSpring(() =>
  subnets.map(({ tao }, i) => tao + 330 * Math.exp(-((i - lens.value) ** 2) / 1.6)),
);
const strip = ref<HTMLElement>();

function look(event: PointerEvent) {
  const boxes = [...strip.value!.children].map((el) => el.getBoundingClientRect());
  const i = boxes.findIndex((box) => event.clientX < box.right);
  if (i < 0 || i >= subnets.length) return;
  chosen.value = i;
  lens.value = i + (event.clientX - boxes[i].left) / boxes[i].width - 0.5;
}
function choose(i: number) {
  chosen.value = lens.value = i;
}
</script>

<template>
  <section class="shares">
    <h2>每天新发的 3,600 枚 TAO，进了哪些子网</h2>
    <div ref="strip" class="strip" @pointermove="look">
      <button
        v-for="(subnet, i) in subnets"
        :key="subnet.id"
        type="button"
        :style="{ flexGrow: sizes[i], '--rank': i }"
        :aria-pressed="chosen === i"
        :aria-label="`${subnet.name}，每天 ${subnet.tao} TAO`"
        @focus="choose(i)"
        @click="choose(i)"
      >
        <span>{{ subnet.name }}</span>
      </button>
      <i :style="{ flexGrow: rest }">其余子网 {{ Math.round(rest).toLocaleString() }}</i>
    </div>
    <div class="reading" aria-live="polite">
      <p>
        <b>{{ current.name }}</b> 子网 {{ current.id }}，{{ current.work }}
      </p>
      <p>
        <b>{{ current.tao }}</b> TAO／天，占新发的 {{ ((current.tao / DAILY) * 100).toFixed(1) }}%
      </p>
      <a :href="current.link ?? '/subnets/overview/'">{{
        current.link ? "读 " + current.name + " 的详情" : "看 15 个子网的对比表"
      }}</a>
    </div>
    <small>主网区块 9,786,638 的快照，按这一块的速度折算成一天。发放量不等于客户收入。</small>
  </section>
</template>

<style scoped>
.strip {
  display: flex;
  height: clamp(150px, 17vw, 230px);
  gap: 2px;
  touch-action: pan-y;
}
.strip > * {
  flex-basis: 0;
  min-width: 0;
  overflow: hidden;
}
button {
  container-type: inline-size;
  display: flex;
  align-items: end;
  background: color-mix(in srgb, var(--ink) calc(100% - var(--rank) * 4.4%), var(--paper));
  color: var(--paper);
  transition: background-color 0.15s ease;
}
button[aria-pressed="true"] {
  background: var(--blue);
}
button span {
  padding: 10px;
  font: 600 18px/1.2 var(--vp-font-family-base);
  white-space: nowrap;
  opacity: 0;
  transition: opacity 0.16s ease;
}
@container (min-width: 112px) {
  button span {
    opacity: 1;
  }
}
i {
  padding: 10px;
  display: flex;
  align-items: end;
  justify-content: end;
  text-align: right;
  font-style: normal;
  font-size: 14px;
  line-height: 1.4;
  background: var(--wash);
  color: var(--muted);
}
.reading {
  display: grid;
  grid-template-columns: 1fr 1fr auto;
  align-items: baseline;
  gap: 4px 32px;
  margin: 18px 0 14px;
  font-variant-numeric: tabular-nums;
}
.reading p {
  margin: 0;
}
.reading b {
  margin-right: 8px;
  font: 650 28px/1.3 var(--vp-font-family-base);
}
small {
  color: var(--muted);
  font-size: 14px;
}
@media (max-width: 760px) {
  .reading {
    grid-template-columns: 1fr;
    min-height: 150px;
  }
  .strip {
    margin-inline: -24px;
  }
}
</style>
