import type { Router } from "vitepress";
import { nextTick } from "vue";
import { articles } from "./place";
import { loading } from "./reading";

export const EASE = "cubic-bezier(.23, 1, .32, 1)";
const order = (path: string) => articles.findIndex(({ link }) => link === path);
const mark = () => document.querySelector(".VPNavBarMenuLink.active");

// 页内跳转前记下读到哪里，后退时才回得去。路由也在捕获阶段接管链接，所以要赶在它之前登记。
if (!import.meta.env.SSR)
  addEventListener(
    "click",
    ({ target }) => {
      const link = (target as Element).closest<HTMLAnchorElement>("a[href]");
      if (link?.pathname === location.pathname && link.hash !== location.hash) history.replaceState({ scrollPosition: scrollY }, "");
    },
    true,
  );

// 在页内换一项时画面不动。路由会在下一帧滚到地址里的锚点，紧跟着滚回来。
export function stay() {
  const top = scrollY;
  requestAnimationFrame(() => scrollTo(0, top));
}

// 换页时新文章直接接管页面，边进场边能点。往后翻从下方进来，往前翻从上方进来。
export function smoothTravel(router: Router) {
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  let from = ""; // 首次打开时为空，不播动画
  let swiped = false; // 手势后退时浏览器已经播过动画
  let slow = 0;
  let old: DOMRect | undefined;
  addEventListener("popstate", (event) => (swiped = event.hasUAVisualTransition), true);

  router.onBeforePageLoad = (to) => {
    clearTimeout(slow);
    if (new URL(to, location.href).pathname !== router.route.path)
      slow = window.setTimeout(() => (loading.value = true), 150);
  };
  router.onAfterPageLoad = () => {
    from = router.route.component ? router.route.path : "";
    old = mark()?.getBoundingClientRect();
  };
  router.onAfterRouteChange = async () => {
    clearTimeout(slow);
    loading.value = false;
    await nextTick();
    const to = router.route.path;
    const skip = swiped || still.matches || !from || from === to;
    swiped = false;
    if (skip) return;
    const rise = order(to) < order(from) ? -12 : 12;
    document
      .querySelector(".VPDoc .content-container, .VPHome, .missing")
      ?.animate([{ opacity: 0, translate: `0 ${rise}px` }, { opacity: 1, translate: "0 0" }], { duration: 220, easing: EASE });
    const now = mark()?.getBoundingClientRect();
    if (!old?.width || !now?.width || old.left === now.left) return;
    mark()!.animate(
      [{ translate: `${old.left - now.left}px`, scale: `${old.width / now.width} 1` }, { translate: "0", scale: "1 1" }],
      { duration: 240, easing: EASE, pseudoElement: "::after" },
    );
  };
}
