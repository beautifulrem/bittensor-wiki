import { defineConfig } from "vitepress";
import footnote from "markdown-it-footnote";
import { sections } from "./sections.ts";

function directory(path: string) {
  return path.replace(/(^|\/)index\.md(?=#|$)/, "$1").replace(/\.md(?=#|$)/, "/");
}

export default defineConfig({
  lang: "zh-CN",
  title: "Bittensor 中文 Wiki",
  description: "从一次结算读懂 Bittensor 的评分、分红和子网经济。",
  head: [["link", { rel: "icon", href: "/tau.svg" }]],
  rewrites: (path) => directory(path) + "index.md",
  markdown: {
    anchor: {
      slugify: (title) =>
        title
          .toLowerCase()
          .replace(/[^\p{L}\p{N}_\s-]/gu, "")
          .trim()
          .replace(/[\s-]+/g, "-"),
    },
    config(md) {
      md.use(footnote);
      md.renderer.rules.footnote_anchor_name = (tokens, i) => {
        const { label, id } = tokens[i].meta;
        return label == null ? String(id + 1) : ":" + md.utils.escapeHtml(label);
      };

      // 源文件仍按相对路径互链。非 index 页面发布后多了一层目录。
      const renderLink = md.renderer.rules.link_open!;
      md.renderer.rules.link_open = (tokens, i, options, env, renderer) => {
        const token = tokens[i];
        const href = token.attrGet("href") ?? "";
        if (!/^(?:[a-z]+:|\/)/i.test(href) && /\.md(?:#|$)/.test(href)) {
          const prefix = env.realPath && env.path !== env.realPath ? "../" : "";
          token.attrSet("href", prefix + (directory(href) || "./"));
        }
        return renderLink(tokens, i, options, env, renderer);
      };
    },
  },
  themeConfig: {
    logo: "/tau.svg",
    siteTitle: "Bittensor Wiki",
    socialLinks: [{ icon: "github", link: "https://github.com/beautifulrem/bittensor-wiki" }],
    nav: [
      { text: "入门指南", link: "/start/overview/", activeMatch: "^/start/" },
      { text: "Yuma 共识", link: "/mechanisms/yuma/" },
      { text: "子网研究", link: "/subnets/overview/", activeMatch: "^/subnets/" },
      { text: "历史事件", link: "/events/", activeMatch: "^/events/" },
      { text: "参数速查", link: "/mechanisms/parameters/" },
      { text: "全部目录", link: "/#全部页面" },
    ],
    sidebar: sections.map((group) => ({ ...group, collapsed: true })),
    outline: { label: "本页目录", level: [2, 3] },
    sidebarMenuLabel: "全部章节",
    returnToTopLabel: "返回顶部",
    docFooter: { prev: "上一篇", next: "下一篇" },
    search: {
      provider: "local",
      options: {
        miniSearch: {
          options: {
            tokenize: (text) =>
              Array.from(new Intl.Segmenter("zh", { granularity: "word" }).segment(text))
                .filter((part) => part.isWordLike)
                .map((part) => part.segment),
          },
        },
        translations: {
          button: { buttonText: "搜索文档", buttonAriaLabel: "搜索文档" },
          modal: {
            displayDetails: "显示正文",
            resetButtonTitle: "清空搜索",
            backButtonTitle: "关闭搜索",
            noResultsText: "没有找到相关页面",
            footer: { selectText: "打开", navigateText: "切换", closeText: "关闭" },
          },
        },
      },
    },
  },
});
