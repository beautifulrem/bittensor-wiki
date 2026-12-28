<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from "vue";
import { sections } from "../sections";
import { dragWithin, useSpring } from "./motion";

const START = 2021;
const items = sections
  .find((group) => group.text === "事件")!
  .items.filter((item) => /^\d{4}-\d{2}/.test(item.text));
const YEARS = parseInt(items.at(-1)!.text) - START + 1;
const events = items
  .map(({ text, link }) => {
    const [year, month] = text.slice(0, 7).split("-").map(Number);
    return { title: text.slice(8), link, date: `${year} 年 ${month} 月`, month: (year - START) * 12 + month - 1 };
  })
  // 同一个月有几件事时，在月内按次序错开。
  .map((event, i, all) => {
    const same = all.filter((other) => other.month === event.month);
    return { ...event, at: (event.month + (same.indexOf(event) + 0.5) / same.length) / (YEARS * 12) };
  });

const time = ref(events[4].at);
const spring = useSpring(() => [time.value]);

// 时间换算成事件序号，中间按比例过渡，所以纸带会跟着手指连续走。
function position(at: number) {
  const next = events.findIndex((event) => event.at >= at);
  if (next === 0) return 0;
  if (next < 0) return events.length - 1;
  const [a, b] = [events[next - 1].at, events[next].at];
  return next - 1 + (at - a) / (b - a);
}
const reel = computed(() => position(spring.value[0]));
const active = computed(() => Math.round(position(time.value)));
const pick = (i: number) => (time.value = events[i].at);
const drag = dragWithin((x) => (time.value = x));

const tape = ref<HTMLElement>();
const card = ref(340);
let observer: ResizeObserver | undefined;
onMounted(() => {
  observer = new ResizeObserver(() => {
    card.value = (tape.value!.firstElementChild as HTMLElement).offsetWidth;
  });
  observer.observe(tape.value!);
});
onUnmounted(() => observer?.disconnect());
</script>

<template>
  <section class="events">
    <h2>这条链出过的事</h2>
    <div class="window">
      <div ref="tape" class="tape" :style="{ transform: `translateX(${-reel * card}px)` }">
        <a
          v-for="(event, i) in events"
          :key="event.link"
          :href="event.link"
          :class="{ active: i === active }"
          @focus="pick(i)"
        >
          <time>{{ event.date }}</time>
          {{ event.title }}
        </a>
      </div>
    </div>
    <div class="ruler" @pointerdown="drag.pointerdown" @pointermove="drag.pointermove" @pointerup="pick(active)">
      <i
        v-for="(event, i) in events"
        :key="event.link"
        :class="{ active: i === active }"
        :style="{ left: event.at * 100 + '%' }"
      />
      <span v-for="n in YEARS" :key="n" :style="{ left: ((n - 1) / YEARS) * 100 + '%' }">{{
        START + n - 1
      }}</span>
      <b :style="{ left: spring[0] * 100 + '%' }"></b>
    </div>
    <p>
      拖动刻度尺回看。<a href="/events/">事件总表</a>另列了没有单独成页的事。
    </p>
  </section>
</template>

<style scoped>
.window {
  overflow: clip; /* 不能用 hidden，键盘聚焦时浏览器会再滚一次 */
  margin-inline: calc(50% - 50vw);
  padding-left: calc(50vw - 50%);
}
.tape {
  display: flex;
  will-change: transform;
}
.vp-doc .tape a {
  flex: none;
  width: clamp(250px, 27vw, 380px);
  padding: 8px 28px 26px 0;
  font: 600 clamp(22px, 2.1vw, 30px) / 1.35 var(--vp-font-family-base);
  color: var(--ink);
  text-decoration: none;
  text-wrap: balance;
  opacity: 0.42;
  transition: opacity 0.2s ease;
}
.vp-doc .tape a.active {
  opacity: 1;
}
.vp-doc .tape a:hover {
  opacity: 1;
  color: var(--blue);
}
time {
  display: block;
  margin-bottom: 8px;
  font: 500 15px/1.4 var(--vp-font-family-base);
}
.ruler {
  position: relative;
  height: 92px;
  cursor: grab;
  touch-action: pan-y;
  user-select: none;
  background:
    linear-gradient(90deg, var(--ink) 1.5px, transparent 0) 0 34px / calc(100% / 6) 22px repeat-x,
    linear-gradient(90deg, color-mix(in srgb, var(--ink) 45%, transparent) 1px, transparent 0) 0 34px /
      calc(100% / 72) 11px repeat-x,
    linear-gradient(var(--ink), var(--ink)) 0 33px / 100% 1.5px no-repeat;
}
.ruler:active {
  cursor: grabbing;
}
.ruler span {
  position: absolute;
  top: 60px;
  font-size: 14px;
  font-variant-numeric: tabular-nums;
}
.ruler i {
  position: absolute;
  top: 12px;
  width: clamp(2px, 0.3vw, 4px);
  height: 22px;
  translate: -50%;
  background: var(--ink);
  transform-origin: bottom;
  transition: scale 0.2s var(--ease-out);
}
.ruler i.active {
  background: var(--blue);
  scale: 1.4 1.5;
}
.ruler b {
  position: absolute;
  top: 26px;
  width: 12px;
  height: 30px;
  margin-left: -6px;
  background: var(--blue);
}
</style>
