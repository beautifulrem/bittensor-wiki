import { h } from "vue";
import { useData, type Theme } from "vitepress";
import DefaultTheme from "vitepress/theme";
import { sections } from "../sections";
import "../../assets/wiki.css";
import "../../assets/diagrams.css";
import "../../assets/home.css";

export default {
  extends: DefaultTheme,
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
