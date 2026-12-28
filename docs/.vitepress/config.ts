import { join } from "node:path";
import { defineConfig } from "vitepress";
import footnote from "markdown-it-footnote";
import { directory } from "./articles.ts";
import { markTerms, readTerms } from "./glossary.ts";
import { sections } from "./sections.ts";

const terms = readTerms(join(import.meta.dirname, ".."));

export default defineConfig({
  lang: "zh-CN",
  title: "Bittensor 中文 Wiki",
  description: "从一次结算读懂 Bittensor 的评分、分红和子网经济。",
  head: [["link", { rel: "icon", href: "/tau.svg" }]],
  rewrites: (path) => directory(path) + "index.md",
  vite: {
    resolve: {
      alias: Object.entries({
        VPLocalNav: "LocalNav",
        VPDocAsideOutline: "Outline",
        VPSidebarGroup: "SidebarTree",
      }).map(([stock, own]) => ({
        find: new RegExp(`^.*/${stock}\\.vue$`),
        replacement: join(import.meta.dirname, `theme/${own}.vue`),
      })),
    },
    plugins: [
      {
        name: "wiki-labels", // 默认主题里写死的英文读屏名称
        enforce: "pre",
        transform(code, id) {
          if (!/theme-default\/components\/VP\w+\.vue$/.test(id)) return;
          return Object.entries({
            "Main Navigation": "主导航",
            "Sidebar Navigation": "章节目录",
            "mobile navigation": "打开菜单",
            "extra navigation": "更多",
            ">Pager<": ">上一篇和下一篇<",
          }).reduce((text, [english, chinese]) => text.replace(english, chinese), code);
        },
      },
    ],
  },
  markdown: {
    codeCopyButtonTitle: "复制代码",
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
      markTerms(md, terms);
      // 仅处理文章标题后的资料栏。保留原 Markdown 的引用和链接解析。
      md.core.ruler.before("inline", "wiki-intro", ({ tokens }) => {
        const start =
          tokens.findIndex((t) => t.type === "heading_close" && t.tag === "h1" && t.level === 0) +
          1;
        if (!start || tokens[start]?.type !== "blockquote_open") return;
        const end = tokens.findIndex(
          (t, i) => i > start && t.type === "blockquote_close" && t.level === 0,
        );
        const fields = tokens.slice(start + 1, end).filter((t) => t.type === "inline");
        if (!/^\*\*(状态|类型|证据|核对|适用)\*\*：/.test(fields[0]?.content ?? "")) return;

        tokens[start].tag = tokens[end].tag = "aside";
        tokens[start].attrSet("class", "article-meta");
        tokens[start].attrSet("aria-label", "本文资料");
        for (const field of fields) {
          field.content = field.content.replace(/(?:<br\s*\/?>)?\n/g, "  \n");
        }
        if (tokens[end + 1]?.type === "paragraph_open") {
          const lead = tokens.splice(end + 1, 3);
          lead[0].attrSet("class", "article-lead");
          tokens.splice(start, 0, ...lead);
        }
      });
      md.renderer.rules.footnote_anchor_name = (tokens, i) => {
        const { label, id } = tokens[i].meta;
        return label == null ? String(id + 1) : ":" + md.utils.escapeHtml(label);
      };

      // 源文件仍按相对路径互链。非 index 页面发布后多了一层目录。
      const renderLink = md.renderer.rules.link_open!;
      md.renderer.rules.link_open = (tokens, i, options, env, renderer) => {
        const token = tokens[i];
        const href = token.attrGet("href") ?? "";
        const label = token.attrGet("aria-label")?.match(/^Permalink to "(.*)"$/s);
        if (label) token.attrSet("aria-label", `本节链接：${label[1]}`);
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
    socialLinks: [{ icon: "github", link: "https://github.com/beautifulrem/bittensor-wiki", ariaLabel: "GitHub 仓库" }],
    nav: [
      { text: "阅读指南", link: "/guide/" },
      { text: "交互试算", link: "/lab/" },
      { text: "子网研究", link: "/subnets/overview/", activeMatch: "^/subnets/" },
      { text: "历史事件", link: "/events/", activeMatch: "^/events/" },
      { text: "参数速查", link: "/mechanisms/parameters/" },
      {
        text: "全部目录",
        link: "/directory/",
        activeMatch: "^/(directory|start|history|analysis|lessons|reference|mechanisms/(?!parameters/))",
      },
    ],
    sidebar: sections,
    docFooter: { prev: "上一篇", next: "下一篇" },
    darkModeSwitchLabel: "深色模式",
    darkModeSwitchTitle: "切换到深色",
    lightModeSwitchTitle: "切换到浅色",
    skipToContentLabel: "跳到正文",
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
