import { onMounted, onUnmounted, ref } from "vue";

// 手机宽度。有些图在窄屏上要换一种摆法，只改尺寸不够。
export function useNarrow() {
  const narrow = ref(false);
  let query: MediaQueryList;
  const check = () => (narrow.value = query.matches);
  onMounted(() => {
    query = matchMedia("(max-width: 720px)");
    query.addEventListener("change", check);
    check();
  });
  onUnmounted(() => query?.removeEventListener("change", check));
  return narrow;
}
