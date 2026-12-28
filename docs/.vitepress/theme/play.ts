import { nextTick, onMounted, onUnmounted, ref, type Ref } from "vue";

// 可以播放、暂停和拖动的时间。平时停在终点；第一次滚到眼前时从 from 走到终点，此后只听读者的。
export function usePlay(root: Ref<HTMLElement | undefined>, end: () => number, seconds: number, from = () => 0) {
  const at = ref(end());
  const playing = ref(false);
  let frame = 0;
  let last = 0;

  function step(now: number) {
    at.value = Math.min(end(), at.value + ((now - last) / 1000 / seconds) * end());
    last = now;
    if (at.value < end()) frame = requestAnimationFrame(step);
    else playing.value = false;
  }
  function pause() {
    cancelAnimationFrame(frame);
    playing.value = false;
  }
  function play() {
    if (at.value >= end()) at.value = 0;
    playing.value = true;
    last = performance.now();
    frame = requestAnimationFrame(step);
  }
  function seek(value: number) {
    pause();
    at.value = value;
  }

  let sight: IntersectionObserver | undefined;
  let waiting = false; // 还没被看到
  const finish = () => seek(end());
  onMounted(() => {
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
      waiting = true;
      nextTick(() => (at.value = from())); // 等弹簧都挂上再改，它们才跟得上
    }
    sight = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) pause();
        else if (waiting && entry.intersectionRatio > 0.5) {
          waiting = false;
          play();
        }
      },
      { threshold: [0, 0.55] },
    );
    sight.observe(root.value!);
    addEventListener("beforeprint", finish);
  });
  onUnmounted(() => {
    pause();
    sight?.disconnect();
    removeEventListener("beforeprint", finish);
  });
  return { at, playing, seek, toggle: () => (playing.value ? pause() : play()) };
}
