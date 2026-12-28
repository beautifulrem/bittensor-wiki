import { h, watch } from "vue";
import { useData, type Theme } from "vitepress";
import DefaultTheme from "vitepress/theme-without-fonts";
import "@fontsource-variable/hanken-grotesk/wght.css";
import { sections } from "../sections";
import { remember } from "./opened";
import "../../assets/wiki.css";
import "../../assets/diagrams.css";
import "../../assets/labs.css";
import "../../assets/home.css";

// 滑杆已走过的一段要着色，按钮改值时也要跟上。
function fill(el: HTMLInputElement) {
  el.style.setProperty("--at", String((+el.value - +el.min) / (+el.max - +el.min)));
}

export default {
  extends: DefaultTheme,
  enhanceApp({ app, router }) {
    app.directive("fill", { mounted: fill, updated: fill });
    if (!import.meta.env.SSR) watch(() => router.route.path, remember, { immediate: true });
  },
  Layout() {
    const { page } = useData();
    return h(DefaultTheme.Layout, null, {
      "doc-before": () => {
        const path = "/" + page.value.relativePath.replace(/index\.md$/, "");
        const group = sections.find(({ items }) => items.some(({ link }) => link === path));
        if (!group) return;
        return h("nav", { class: "chapter", "aria-label": "当前位置" }, [
          h("a", { href: "/directory/" }, "全部目录"),
          h("span", { "aria-hidden": true }, "/"),
          group.text,
        ]);
      },
    });
  },
} satisfies Theme;
