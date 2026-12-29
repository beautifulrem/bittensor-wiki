<script setup lang="ts">
import { useData } from "vitepress";
import { defineAsyncComponent, onMounted, provide, ref, watch, type Component } from "vue";
import Blocks from "./Blocks.vue";
import type { Relay, Solid } from "./solids";
import { stay } from "./travel";

// 小图里的一块：左右、前后、宽、深、高，再加颜色和离地高度。整体缩小，斜线才看得清。
const b = (x: number, z: number, w: number, d: number, h: number, look: Partial<Solid> = {}): Solid => ({
  key: `${x},${z},${look.y}`, x: x * S, z: z * S, w: w * S, d: d * S, h: h * S, ...look, y: (look.y ?? 0) * S,
});
const S = 0.3;
const gray = { tone: 0.5 };
const cut = { tone: 1 };
const blue = { blue: 1 };
const load = {
  pool: () => import("./PoolLab.vue"),
  exit: () => import("./ExitLab.vue"),
  issuance: () => import("./IssuanceLab.vue"),
  allocation: () => import("./AllocationLab.vue"),
  yuma: () => import("./YumaLab.vue"),
  compare: () => import("./YumaComparison.vue"),
  childkey: () => import("./ChildkeyLab.vue"),
  business: () => import("./BusinessLab.vue"),
  sandwich: () => import("./SandwichLab.vue"),
  short: () => import("./ShortLab.vue"),
};
type Id = keyof typeof load;
const labs: { id: Id; name: string; ask: string; solids: Solid[] }[] = [
  {
    id: "pool",
    name: "兑换池",
    ask: "加权池单笔滑点与成交均价",
    solids: [b(-0.6, 0.5, 2.6, 2, 0.7, gray), b(1.4, 0.5, 1.2, 2, 0.7), b(-0.6, -1.1, 2.6, 0.9, 0.7, { ...blue, y: 0.4 })],
  },
  {
    id: "exit",
    name: "退出",
    ask: "解质押滑点与回本临界池深",
    solids: [b(-1, 0, 1.8, 2.4, 2.2, gray), b(1.2, 0, 1.8, 2.4, 0.7, gray), b(1.2, 0, 1.8, 2.4, 0.5, { ...blue, y: 0.72 })],
  },
  {
    id: "issuance",
    name: "减半",
    ask: "销毁与回收下的减半周期",
    solids: [
      b(-1.4, 0, 1.6, 2, 2.4, blue),
      b(-0.3, 0, 0.5, 2, 1.2, blue),
      b(0.45, 0, 0.9, 2, 1.2, gray),
      b(1.6, 0, 1.3, 2, 0.4, gray),
      b(1.6, 0, 1.3, 2, 0.25, { ...cut, y: 0.42 }),
    ],
  },
  {
    id: "allocation",
    name: "份额",
    ask: "未成熟折扣与三次方价格门槛",
    solids: [
      b(-1.4, 0, 1.2, 1.8, 2.3, blue),
      b(0, 0, 1.2, 1.8, 0.9, blue),
      b(0, 0, 1.2, 1.8, 0.8, { ...cut, y: 0.92 }),
      b(1.4, 0, 1.2, 1.8, 0.35, blue),
      b(1.4, 0, 1.2, 1.8, 1, { ...cut, y: 0.37 }),
    ],
  },
  {
    id: "yuma",
    name: "Yuma",
    ask: "半数质押中位数截断与计分",
    solids: [
      b(-1.3, 0, 1.6, 2, 0.7),
      b(0.1, 0, 1, 2, 0.7),
      b(1.2, 0, 1, 2, 0.7),
      b(1.2, 0, 1, 2, 1.6, { ...cut, y: 0.72 }),
    ],
  },
  {
    id: "compare",
    name: "过半",
    ask: "质押跨过 50% 时的首轮分红差",
    solids: [b(-1.6, 0, 1, 2, 0.5, gray), b(-0.55, 0, 1, 2, 0.8, gray), b(0.55, 0, 1, 2, 2, blue), b(1.6, 0, 1, 2, 2.4, gray)],
  },
  {
    id: "childkey",
    name: "委托",
    ask: "父子热钥出借权重与分红抽成",
    solids: [b(-1.1, 0, 1.7, 2, 1.2), b(1.1, 0, 1.7, 2, 0.6, gray), b(1.1, 0, 1.7, 2, 1.2, { y: 0.63 })],
  },
  {
    id: "business",
    name: "经营",
    ask: "不同排名下的外部订单平衡线",
    solids: [b(-1.1, 0, 1.6, 2, 2.2), b(1.1, 0, 1.6, 2, 1.1, blue), b(1.1, 0, 1.6, 2, 1, { ...cut, y: 1.12 })],
  },
  {
    id: "sandwich",
    name: "抢跑",
    ask: "同区块抢先买入的滑点损耗",
    solids: [
      b(-1.5, 0, 1, 2, 1.6),
      b(0, 0, 1.4, 2, 1.3, blue),
      b(0, 0, 1.4, 2, 0.7, { ...cut, y: 1.32 }),
      b(1.5, 0, 1, 2, 1.6),
      b(1.5, 0, 1, 2, 0.5, { ...blue, y: 1.62 }),
    ],
  },
  {
    id: "short",
    name: "做空",
    ask: "借入卖空七天后的利息与损益",
    solids: [b(-0.4, -0.65, 3.2, 1, 1.1, gray), b(-0.8, 0.65, 2.4, 1, 1.1), b(0.8, 0.65, 0.76, 1, 1.1, blue)],
  },
];
const views = Object.fromEntries(
  Object.entries(load).map(([id, get]) => [id, defineAsyncComponent(get as () => Promise<Component>)]),
);

provide<Relay>("relay", {});
const { hash } = useData();
const wanted = ref<Id>("pool"); // 列表里选中的
const shown = ref<Id>("pool"); // 已经载入、摆在台上的
const near = ref<Id>();
const place = (id: Id) => labs.findIndex((lab) => lab.id === id);
const way = ref(0); // 往下换是 1，往上换是 -1，还没换过是 0
const list = ref<HTMLElement>();
async function open() {
  const id = hash.value.slice(1) as Id;
  wanted.value = id in load ? id : "pool";
  const link = list.value!.children[place(wanted.value)] as HTMLElement;
  list.value!.scrollTo({ left: link.offsetLeft - (list.value!.clientWidth - link.clientWidth) / 2 });
  await load[wanted.value]();
  way.value = Math.sign(place(wanted.value) - place(shown.value)) || way.value;
  shown.value = wanted.value;
}
onMounted(() => watch(hash, open, { immediate: true }));
function step(event: KeyboardEvent) {
  const at = place(wanted.value);
  const to = {
    ArrowDown: at + 1,
    ArrowRight: at + 1,
    ArrowUp: at - 1,
    ArrowLeft: at - 1,
    Home: 0,
    End: labs.length - 1,
  }[event.key];
  if (to === undefined || !labs[to]) return;
  event.preventDefault();
  stay();
  location.replace("#" + labs[to].id); // 浏览器跳到锚点时会丢掉焦点，所以后聚焦
  (list.value!.children[to] as HTMLElement).focus();
}
</script>

<template>
  <main class="bench VPDoc">
    <i v-for="{ id } in labs" :id="id" :key="id" class="spot" />
    <div class="vp-doc">
      <slot name="heading" />
      <nav ref="list" aria-label="选择计算器" @keydown="step">
        <a
          v-for="lab in labs"
          :key="lab.id"
          :href="'#' + lab.id"
          :aria-current="wanted === lab.id || undefined"
          @pointerenter="(near = lab.id), load[lab.id]()"
          @pointerleave="near = undefined"
          @focus="load[lab.id]"
          @click="stay"
        >
          <Blocks
            aria-hidden="true"
            :solids="lab.solids"
            :stage="[4.2 * S, 2 * S, 2.4 * S]"
            :yaw="near === lab.id || wanted === lab.id ? 0.25 : -0.3"
            :pitch="0.55"
            :pad="[11, 6, 9]"
            alt=""
          />
          <b>{{ lab.name }}</b>
          <span>{{ lab.ask }}</span>
        </a>
        <i class="here" :style="{ '--at': place(wanted) }" />
      </nav>
    </div>
    <div class="vp-doc stage" :class="{ turned: way }" :style="{ '--way': way }">
      <div :key="shown" class="try"><slot :name="shown" /></div>
      <component :is="views[shown]" :key="shown" />
    </div>
  </main>
</template>

<style scoped>
.VPDoc.bench {
  display: grid;
  grid-template-columns: 300px minmax(0, 1fr);
  margin-top: 28px;
  padding-top: 0;
}
.VPDoc.bench .vp-doc :deep(h1) {
  margin: 0 0 16px;
  font-size: 40px;
}
nav {
  position: sticky;
  top: calc(var(--vp-nav-height) + 16px);
}
.vp-doc nav a {
  display: grid;
  grid-template: auto auto / 96px 1fr;
  align-content: center;
  column-gap: 8px;
  height: 72px;
  padding: 0 8px 0 4px;
  color: var(--ink);
  line-height: 1.4;
  text-decoration: none;
}
nav .blocks {
  --tall: 72px;
  --tall-phone: 48px;
  grid-row: 1 / 3;
  pointer-events: none;
}
nav b {
  align-self: end;
  font-size: 16px;
  font-weight: 650;
}
nav span {
  color: var(--muted);
  font-size: 13px;
}
/* 选中的一格和右边的计算器连成一片，换的时候底色滑过去 */
.here {
  position: absolute;
  z-index: -1;
  top: 0;
  width: 100%;
  height: 72px;
  background: var(--ground);
  translate: 0 calc(var(--at) * 100%);
}
nav b {
  transition: color 0.2s;
}
@media (prefers-reduced-motion: no-preference) {
  nav {
    scroll-behavior: smooth;
  }
  .here {
    transition: translate 0.4s cubic-bezier(0.23, 1, 0.32, 1);
  }
  /* 积木接着动，字从换过去的方向跟上来 */
  .turned .try,
  .turned :deep(figure.lab > :not(.blocks)) {
    animation: follow 0.35s cubic-bezier(0.23, 1, 0.32, 1);
  }
}
@keyframes follow {
  from {
    opacity: 0;
    translate: 0 calc(var(--way) * 14px);
  }
}
nav a[aria-current] b {
  color: var(--blue);
}
nav a:focus-visible {
  outline-offset: -3px;
}
@media (hover: hover) {
  .vp-doc nav a:not([aria-current]):hover b {
    color: var(--blue);
  }
}
.stage {
  min-height: 800px;
  padding-bottom: 12px;
  background: var(--ground);
}
.VPDoc .stage :deep(figure.lab) {
  margin: 0;
}
/* 控件最少的两个，图画大些，把台面占满 */
.stage :deep(figure.lab[style]) {
  --tall: min(470px, 38vw) !important;
}
/* 先读要做什么，再看结果 */
.try {
  padding: 14px 28px 0;
}
.vp-doc .try :deep(p) {
  margin: 0;
  line-height: 1.6;
}
@media (max-width: 1100px) {
  .VPDoc.bench {
    grid-template-columns: 224px minmax(0, 1fr);
  }
  .vp-doc nav a {
    grid-template-columns: 72px 1fr;
  }
}
@media (max-width: 860px) {
  .VPDoc.bench {
    display: block;
    margin-top: 20px;
  }
  .VPDoc.bench .vp-doc :deep(h1) {
    margin-bottom: 8px;
    font-size: 32px;
  }
  /* 窄屏上清单变成一条横向滑动的带子 */
  nav {
    z-index: 2;
    top: 0;
    display: flex;
    overflow-x: auto;
    margin-inline: -24px;
    padding-inline: 24px;
    background: var(--paper);
    scrollbar-width: none;
  }
  .vp-doc nav a {
    flex: none;
    display: block;
    width: 78px;
    height: auto;
    padding: 0 0 8px;
    font-size: 14px;
    text-align: center;
  }
  nav b {
    font-size: 14px;
  }
  nav span {
    display: none;
  }
  .here {
    left: 24px;
    width: 78px;
    height: 100%;
    translate: calc(var(--at) * 100%) 0;
  }
  .stage {
    min-height: 620px;
    margin-inline: -24px;
  }
}
@media (max-width: 720px) {
  .VPDoc .stage :deep(figure.lab) {
    padding-inline: 24px;
  }
  .try {
    padding: 12px 24px 0;
  }
}
</style>
