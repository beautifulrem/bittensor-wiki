import { onMounted, onUnmounted, ref, type Ref } from "vue";

// 可以播放、暂停和拖动的时间。默认静止在终点，仅在读者主动点击播放或拖动进度时运行。
export function usePlay(root: Ref<HTMLElement | undefined>, end: () => number, seconds: number) {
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
  const finish = () => seek(end());
  onMounted(() => {
    sight = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting && playing.value) pause();
      },
      { threshold: 0 },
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
