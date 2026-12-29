import { watch } from "vue";
import type { Theme } from "vitepress";
import DefaultTheme from "vitepress/theme-without-fonts";
import "@fontsource-variable/hanken-grotesk/wght.css";
import { figures } from "./figures";
import Layout from "./Layout.vue";
import { remember } from "./opened";
import { smoothTravel } from "./travel";
import "../../assets/wiki.css";
import "../../assets/frame.css";
import "../../assets/diagrams.css";
import "../../assets/labs.css";
import "../../assets/home.css";

// 滑杆已走过的一段要着色，按钮改值时也要跟上。
function fill(el: HTMLInputElement) {
  el.style.setProperty("--at", String((+el.value - +el.min) / (+el.max - +el.min)));
}

// 打印总用浅色。要赶在各张图重画之前换好，所以应用一启动就登记。
function printLight() {
  const { classList } = document.documentElement;
  let dark = false;
  addEventListener("beforeprint", () => {
    dark = classList.contains("dark");
    classList.remove("dark");
  });
  addEventListener("afterprint", () => classList.toggle("dark", dark));
}

export default {
  extends: DefaultTheme,
  Layout,
  setup: figures,
  enhanceApp({ app, router }) {
    app.directive("fill", { mounted: fill, updated: fill });
    if (import.meta.env.SSR) return;
    printLight();
    smoothTravel(router);
    watch(() => router.route.path, remember, { immediate: true });
  },
} satisfies Theme;
