import { onMounted, onUnmounted, ref, shallowRef, watch } from "vue";

export const printing = ref(false); // 打印时没有下一帧，弹簧和图都要当场画好

// 弹簧跟随一组目标值。中途改目标时保留当前位置和速度，所以拖到一半可以随时反向。
export function useSpring(target: () => number[], stiffness = 190) {
  const damping = 1.81 * Math.sqrt(stiffness); // 略低于临界阻尼，收尾时轻微过冲
  const value = shallowRef(target());
  let speed = value.value.map(() => 0);
  let frame = 0;
  let last = 0;

  function step(now: number) {
    const goal = target();
    const dt = Math.min(now - last, 32) / 1000 / 4;
    last = now;
    const next = [...value.value];
    let moving = false;
    for (let i = 0; i < goal.length; i++) {
      for (let n = 0; n < 4; n++) {
        speed[i] += (stiffness * (goal[i] - next[i]) - damping * speed[i]) * dt;
        next[i] += speed[i] * dt;
      }
      const scale = Math.max(1, Math.abs(goal[i])) * 1e-4;
      if (Math.abs(goal[i] - next[i]) > scale || Math.abs(speed[i]) > scale * 10) moving = true;
    }
    value.value = moving ? next : goal;
    if (!moving) speed = goal.map(() => 0);
    frame = moving ? requestAnimationFrame(step) : 0;
  }

  onMounted(() => {
    const still = matchMedia("(prefers-reduced-motion: reduce)");
    watch([target, printing], ([goal]) => {
      if (still.matches || printing.value || goal.length !== value.value.length) {
        cancelAnimationFrame(frame);
        frame = 0;
        speed = goal.map(() => 0);
        value.value = goal;
      } else if (!frame) {
        last = performance.now();
        frame = requestAnimationFrame(step);
      }
    }, { immediate: true }); // 挂载之前目标可能已经变了
  });
  onUnmounted(() => cancelAnimationFrame(frame));
  return value;
}

// 滑杆的键盘：方向键走一步，翻页键走十步。别的键不管
export function keyTo(event: KeyboardEvent, { value, min, max, step }: Record<"value" | "min" | "max" | "step", number>) {
  const by = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 10, PageDown: -10 }[event.key];
  const to = event.key === "Home" ? min : event.key === "End" ? max : by && value + by * step;
  if (to !== undefined) event.preventDefault();
  return to;
}

// 按住元素拖动，回报指针在元素内的相对位置（0 到 1）。整组事件用 v-on 绑到元素上。
// 触屏要横着滑出几像素才算拖动，免得上下翻页时误改；轻点则直接跳到那里。
export function dragWithin(move: (x: number, y: number) => void) {
  let from: number | undefined;
  function report(event: PointerEvent) {
    const box = (event.currentTarget as Element).getBoundingClientRect();
    const clamp = (n: number) => Math.min(1, Math.max(0, n));
    move(clamp((event.clientX - box.left) / box.width), clamp((event.clientY - box.top) / box.height));
  }
  function hold(event: PointerEvent) {
    (event.currentTarget as Element).setPointerCapture(event.pointerId);
    from = undefined;
    report(event);
  }
  return {
    pointerdown(event: PointerEvent) {
      if (event.button) return;
      if (event.pointerType === "touch") from = event.clientX;
      else hold(event);
    },
    pointermove(event: PointerEvent) {
      if (from !== undefined) {
        if (Math.abs(event.clientX - from) > 6) hold(event);
      } else if ((event.currentTarget as Element).hasPointerCapture(event.pointerId)) report(event);
    },
    pointerup(event: PointerEvent) {
      if (from !== undefined) report(event);
      from = undefined;
    },
    pointercancel() {
      from = undefined;
    },
  };
}
