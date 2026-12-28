import { onContentUpdated } from "vitepress";
import { onMounted, onUnmounted, ref, shallowRef } from "vue";

// 读到哪里：本页各节、屏幕里正露出的几节、滚过的比例。桌面目录、手机顶栏和进度条共用。
export const headings = shallowRef<{ el: Element; link: string; title: string; deep: boolean }[]>([]);
export const seen = shallowRef([-1, -1]); // 露出的第一节和最后一节，-1 是还没到第一节
export const read = ref(0); // 0 到 36 格，一格 10 个区块，读完正好一个 tempo
export const loading = ref(false);

const words = (el: Element) => {
  const copy = el.cloneNode(true) as Element;
  copy.querySelectorAll(".header-anchor, .footnote-ref").forEach((extra) => extra.remove());
  return copy.textContent!.trim();
};

export function trackReading() {
  let frame = 0;
  function look() {
    frame = 0;
    const room = document.documentElement.scrollHeight - innerHeight;
    read.value = room > 0 ? Math.round((scrollY / room) * 36) : 0;
    const tops = headings.value.map(({ el }) => el.getBoundingClientRect().top);
    const first = tops.filter((top) => top < 140).length - 1;
    const last = tops.filter((top) => top < innerHeight - 80).length - 1;
    if (first !== seen.value[0] || last !== seen.value[1]) seen.value = [first, last];
  }
  const later = () => (frame ||= requestAnimationFrame(look));
  onContentUpdated(() => {
    headings.value = [...document.querySelectorAll(".VPDoc .vp-doc :is(h2, h3)[id]")].map((el) => ({
      el,
      link: "#" + el.id,
      title: words(el),
      deep: el.tagName === "H3",
    }));
    later();
  });
  onMounted(() => {
    addEventListener("scroll", later, { passive: true });
    addEventListener("resize", later);
  });
  onUnmounted(() => {
    removeEventListener("scroll", later);
    removeEventListener("resize", later);
    cancelAnimationFrame(frame);
  });
}
