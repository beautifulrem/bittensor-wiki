<script setup lang="ts">
import { computed, nextTick, ref } from "vue";

type Side = "B" | "C" | "none";
const example = (): Side[] => Array.from({ length: 12 }, (_, i) => (i < 6 ? "B" : i < 9 ? "C" : "none"));
const votes = ref(example());
const picks = [
  { name: "例题 6 + 3", votes: example() },
  { name: "C 走掉一票", votes: example().map((side, i) => (i === 8 ? "none" : side)) },
  { name: "9 票都投 B", votes: example().map((side) => (side === "C" ? "B" : side)) },
];
const sums = computed(() => ({ A: count("B") + count("C"), B: count("B"), C: count("C") }));
const enough = (n: number) => n * 3 > votes.value.length * 2; // 严格超过三分之二

const rows: { side: Side; name: string }[] = [
  { side: "B", name: "子块 B" },
  { side: "C", name: "子块 C" },
  { side: "none", name: "没投" },
];
const list = (side: Side) => votes.value.flatMap((vote, i) => (vote === side ? [i] : []));

// 票可以直接拖到另一行，也可以点一下换到下一行，或用上下键
const field = ref<HTMLElement>();
const held = ref<{ id: number; x: number; y: number; dx: number; dy: number }>();
const over = ref<Side>();
const landing = computed(() => (held.value && over.value !== votes.value[held.value.id] ? over.value : undefined));
// 手里的票停在哪一行，就先按投到那里算
const count = (side: Side) => votes.value.filter((vote, i) => (landing.value && held.value!.id === i ? landing.value : vote) === side).length;
function grab(event: PointerEvent, id: number) {
  if (event.button) return;
  (event.currentTarget as Element).setPointerCapture(event.pointerId);
  held.value = { id, x: event.clientX, y: event.clientY, dx: 0, dy: 0 };
}
function pull(event: PointerEvent) {
  if (!held.value) return;
  held.value.dx = event.clientX - held.value.x;
  held.value.dy = event.clientY - held.value.y;
  over.value = [...field.value!.querySelectorAll<HTMLElement>("[data-side]")].find((row) => {
    const { top, bottom } = row.getBoundingClientRect();
    return event.clientY >= top && event.clientY < bottom;
  })?.dataset.side as Side | undefined;
}
function drop(event: PointerEvent) {
  if (!held.value) return;
  const { id, dx, dy } = held.value;
  if (event.type === "pointerup") {
    if (Math.hypot(dx, dy) < 6) step(id, 1);
    else if (over.value) move(id, over.value);
  }
  held.value = over.value = undefined;
}
// 够数的一支是蓝色，没投的是虚线
const look = (side: Side) => ({ blue: side !== "none" && enough(count(side)), empty: side === "none" });
function step(id: number, by: number) {
  const at = rows.findIndex(({ side }) => side === votes.value[id]);
  move(id, rows[(at + by + 3) % 3].side);
}
// 换行后从原来的位置滑过去
async function change(next: Side[]) {
  const all = () => [...field.value!.querySelectorAll<HTMLElement>("[data-vote]")];
  const place = (el: HTMLElement) => [el.dataset.vote!, el.getBoundingClientRect()] as const;
  const before = new Map(all().map(place));
  votes.value = next;
  await nextTick();
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  for (const el of all()) {
    const [id, now] = place(el);
    const old = before.get(id);
    const [x, y] = old ? [old.left - now.left, old.top - now.top] : [0, 60];
    if (x || y) el.animate([{ translate: `${x}px ${y}px` }, { translate: "0 0" }], { duration: 260, easing: "cubic-bezier(.23, 1, .32, 1)" });
  }
}
function move(id: number, side: Side) {
  change(votes.value.map((vote, i) => (i === id ? side : vote)));
}
async function key(event: KeyboardEvent, id: number) {
  const by = { ArrowDown: 1, ArrowUp: -1, Enter: 1, " ": 1 }[event.key];
  if (!by) return;
  event.preventDefault();
  step(id, by);
  await nextTick();
  field.value!.querySelector<HTMLElement>(`[data-vote="${id}"]`)?.focus();
}
</script>

<template>
  <figure class="lab">
    <strong>票分在两支上，哪一块能定下来？</strong>
    <p class="result" aria-live="polite">
      <template v-if="enough(sums.A)">A 有 {{ sums.A }} 票，<b>{{ enough(sums.B) ? "A 和 B 都够了" : enough(sums.C) ? "A 和 C 都够了" : "只有 A 够了" }}</b></template>
      <template v-else>A 只有 {{ sums.A }} 票，还差 {{ 9 - sums.A }} 票</template>
      <small>投给 B 或 C 的票都算支持它们的父块 A，{{ `${sums.B}\u00a0+\u00a0${sums.C}\u00a0=\u00a0${sums.A}` }}。{{ enough(sums.A) ? "要严格超过 8 票。" : "没超过 8 票，终局停住。" }}</small>
    </p>
    <div ref="field" class="field">
      <div class="row">
        <span class="block" :class="{ blue: enough(sums.A) }">父块 A<b>{{ sums.A }}</b></span>
        <div class="track">
          <i v-for="i in sums.A" :key="i" class="cube" :class="{ blue: enough(sums.A) }"></i>
        </div>
      </div>
      <div v-for="{ side, name } in rows" :key="side" class="row" :class="[side, { over: landing === side }]" :data-side="side">
        <span class="block" :class="{ blue: side !== 'none' && enough(count(side)) }">{{ name }}<b>{{ count(side) }}</b></span>
        <div class="track">
          <span
            v-for="id in list(side)"
            :key="id"
            class="vote"
            :class="{ held: held?.id === id }"
            :style="held?.id === id ? { translate: `${held.dx}px ${held.dy}px` } : undefined"
            role="button"
            tabindex="0"
            :data-vote="id"
            :aria-label="`第 ${id + 1} 票，${side === 'none' ? '没投' : '投给 ' + side}。按上下键改投`"
            @pointerdown.prevent="grab($event, id)"
            @pointermove="pull"
            @pointerup="drop"
            @pointercancel="drop"
            @keydown="key($event, id)"
          >
            <i class="cube" :class="look(held?.id === id ? (over ?? side) : side)"></i>
          </span>
          <i v-if="landing === side" class="cube empty"></i>
        </div>
      </div>
      <span class="line">超过 8 票</span>
    </div>
    <div class="choices" role="group" aria-label="换一种投法">
      <button v-for="pick in picks" :key="pick.name" type="button" :aria-pressed="votes.join() === pick.votes.join()" @click="change(pick.votes)">
        {{ pick.name }}
      </button>
    </div>
    <figcaption>一块是一票，拖到别的行就改投，点一下也行。A 那行是 B、C 两行的票合起来，没有另外的票。</figcaption>
  </figure>
</template>

<style scoped>
.field {
  --name: 118px;
  --unit: calc((100% - var(--name) - 10px) / 12);
  --cut: 9px; /* 积木的厚度 */
  position: relative;
  margin: 40px 0 16px;
  user-select: none;
}
.row {
  display: grid;
  grid-template-columns: var(--name) 1fr;
  align-items: end;
  height: 66px;
}
.row.over {
  background: color-mix(in srgb, var(--blue) 14%, transparent);
}
.track {
  position: relative;
  display: grid;
  grid-template-columns: repeat(12, 1fr);
  margin-right: 10px;
  height: 46px;
  border-bottom: 1.5px solid var(--ink);
}
/* 名字这一格也是积木，左边的竖线把父块和两个子块连起来 */
.block {
  position: relative;
  display: flex;
  justify-content: space-between;
  align-items: center;
  height: 46px;
  margin-right: 18px;
  padding-right: 4px;
  font-weight: 600;
}
.block b {
  font-size: 22px;
}
.block.blue {
  color: var(--blue);
}
.row.B .block,
.row.C .block {
  padding-left: 22px;
}
.row.B .block::before,
.row.C .block::before {
  content: "";
  position: absolute;
  left: 6px;
  bottom: 22px;
  width: 11px;
  height: 66px;
  border: solid var(--ink);
  border-width: 0 0 3px 3px;
}
.row.B .block::before {
  height: 34px;
}
.cube {
  --face: var(--ink);
  position: relative;
  margin-right: calc(var(--cut) + 2px);
  height: 37px;
  align-self: end;
  background: var(--face);
}
.cube::before,
.cube::after {
  content: "";
  position: absolute;
  background: color-mix(in srgb, var(--face) 72%, var(--paper));
}
.cube::before {
  inset: calc(-1 * var(--cut)) 0 100%;
  transform: skewX(-45deg);
  transform-origin: 0 100%;
}
.cube::after {
  inset: 0 calc(-1 * var(--cut)) 0 100%;
  transform: skewY(-45deg);
  transform-origin: 0 0;
  background: color-mix(in srgb, var(--face) 84%, var(--paper));
}
.cube.blue {
  --face: var(--blue);
}
.cube.empty {
  background: none;
  border: 1.5px dashed var(--ink);
}
.cube.empty::before,
.cube.empty::after {
  display: none;
}
/* 整格都能按住，比画出来的积木大。在票上滑是改投，别处才翻页。 */
.vote {
  display: grid;
  cursor: grab;
  touch-action: none;
}
.vote.held {
  z-index: 2;
  cursor: grabbing;
}
.vote .cube {
  transition: scale 0.12s var(--ease-out);
}
.vote.held .cube {
  scale: 1.08;
  outline: 2px solid var(--behind);
}
.line {
  position: absolute;
  top: -26px;
  bottom: 66px;
  left: calc(var(--name) + var(--unit) * 8 - 2.5px);
  padding-left: 8px;
  border-left: 3px dashed var(--ink);
  color: var(--ink);
  font-size: 14px;
  font-weight: 600;
  line-height: 1.2;
  pointer-events: none;
}
@media (hover: hover) {
  .vote:not(.held):hover .cube {
    translate: 0 -5px;
  }
}
/* 手机上名字放到格子上面，票才够宽 */
@media (max-width: 720px) {
  .field {
    --name: 0px;
    --cut: 6px;
  }
  .row {
    grid-template-columns: 1fr;
    height: 72px;
  }
  .row:nth-child(n) .block {
    justify-content: flex-start;
    gap: 8px;
    height: 24px;
    padding: 0;
    font-size: 14px;
  }
  .block b {
    font-size: 16px;
  }
  .row .block::before {
    display: none;
  }
  .line {
    top: -14px;
    bottom: 72px;
  }
}
</style>
