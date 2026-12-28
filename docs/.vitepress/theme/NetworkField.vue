<script setup lang="ts">
import { onMounted, onUnmounted, ref, watch } from "vue";

const canvas = ref<HTMLCanvasElement>();
const paused = ref(true);
let stop: (() => void) | undefined;

onMounted(() => {
  const surface = canvas.value!;
  const ctx = surface.getContext("2d");
  if (!ctx) return;

  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  let visible = false;
  let frame = 0;
  let previous = 0;
  let time = 0;
  let aim = 0;
  let tilt = 0;

  // Project a bundle of winding filaments. Dots on the far side recede into the paper.
  const draw = () => {
    const { width, height } = surface;
    ctx.clearRect(0, 0, width, height);
    const scale = Math.min(width / 3.7, height / 3.72);
    ctx.setTransform(scale * 1.12, 0, 0, scale, width * 0.5, height * 0.49);
    const tau = 2 * Math.PI;
    const small = surface.clientWidth < 520;
    const steps = small ? 184 : 292;
    const strands = small ? 76 : 116;
    const angle = 0.74 + tilt + 0.08 * Math.sin(time);
    const sin = Math.sin(angle);
    const cos = Math.cos(angle);
    const size = (small ? 1.03 : 1.22) / Math.min(185, scale);
    ctx.fillStyle = "#073dff";
    for (let i = 0; i < steps; i++) {
      const u = ((i + ((time * 8) % 1)) / steps) * tau;
      const x = Math.cos(u);
      const y = Math.sin(u);
      const wave = Math.sin(2 * u + time * 0.44 + 0.6);
      const radius = 1.01 + 0.1 * Math.cos(3 * u - time);
      const twist = 3 * u + 0.54 * Math.sin(2 * u + time) + time;
      for (let j = 0; j < strands; j++) {
        const v = (tau * j) / strands;
        const strand = twist + v;
        const spread = 0.38 + 0.09 * Math.sin(3 * v + u);
        const r = radius + spread * Math.cos(strand);
        const z = spread * Math.sin(strand) + 0.51 * wave;
        const depth = (y * r * sin + z * cos + 1.8) / 3.6;
        const py = y * r * cos - z * sin;
        const dot = size * (0.56 + depth * 1.38);
        ctx.globalAlpha = 0.13 + depth * depth;
        ctx.fillRect(x * r + 0.22 * py, py - 0.21 * x * r, dot, dot);
      }
    }
    ctx.resetTransform();
  };

  function tick(now: number) {
    if (now - previous >= 32) {
      time += Math.min(60, now - previous) * 0.00035;
      previous = now;
      tilt += (aim - tilt) * 0.08;
      draw();
    }
    frame = requestAnimationFrame(tick);
  }

  function sync() {
    cancelAnimationFrame(frame);
    if (visible && !paused.value && !document.hidden) frame = requestAnimationFrame(tick);
  }

  function preference() {
    paused.value = motion.matches;
    sync();
  }

  function pointer(event: PointerEvent) {
    aim = event.type === "pointerleave" ? 0 : (event.offsetY / surface.clientHeight - 0.5) * 0.6;
  }

  const resize = new ResizeObserver(() => {
    const ratio = Math.min(devicePixelRatio, 2);
    surface.width = surface.clientWidth * ratio;
    surface.height = surface.clientHeight * ratio;
    draw();
  });
  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    sync();
  });
  preference();
  resize.observe(surface);
  observer.observe(surface);
  motion.addEventListener("change", preference);
  document.addEventListener("visibilitychange", sync);
  surface.addEventListener("pointermove", pointer);
  surface.addEventListener("pointerleave", pointer);
  watch(paused, sync);
  stop = () => {
    cancelAnimationFrame(frame);
    resize.disconnect();
    observer.disconnect();
    motion.removeEventListener("change", preference);
    document.removeEventListener("visibilitychange", sync);
    surface.removeEventListener("pointermove", pointer);
    surface.removeEventListener("pointerleave", pointer);
  };
});

onUnmounted(() => stop?.());
</script>

<template>
  <div class="network-field">
    <canvas ref="canvas" aria-hidden="true" />
    <button type="button" :aria-label="paused ? '播放动画' : '暂停动画'" @click="paused = !paused">
      <svg viewBox="0 0 16 16" width="14" height="14" fill="currentColor" aria-hidden="true">
        <path :d="paused ? 'M4 2L14 8L4 14Z' : 'M4 2H7V14H4ZM10 2H13V14H10Z'" />
      </svg>
    </button>
  </div>
</template>
