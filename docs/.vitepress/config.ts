import { defineConfig } from "vitepress";
import footnote from "markdown-it-footnote";
import { prose } from "./prose.ts";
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
    codeCopyButtonTitle: "复制",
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
      prose(md);
      // 仅处理文章标题后的资料栏。保留原 Markdown 的引用和链接解析。
      md.core.ruler.before("inline", "wiki-intro", ({ tokens, Token }) => {
        const start =
          tokens.findIndex((t) => t.type === "heading_close" && t.tag === "h1" && t.level === 0) +
          1;
        if (!start || tokens[start]?.type !== "blockquote_open") return;
        const end = tokens.findIndex(
          (t, i) => i > start && t.type === "blockquote_close" && t.level === 0,
        );
        const fields = tokens.slice(start + 1, end).filter((t) => t.type === "inline");
        if (!/^\*\*(状态|类型|证据|核对|适用)\*\*：/.test(fields[0]?.content ?? "")) return;

        const html = (content: string) => Object.assign(new Token("html_block", "", 0), { content });
        const facts = fields
          .flatMap((field) => field.content.split("\n"))
          .flatMap((line) => {
            const [, name, content] = line.match(/^\*\*(.+?)\*\*：(.*?)\s*(?:<br\s*\/?>)?\s*$/)!;
            const value = Object.assign(new Token("inline", "", 0), { content, children: [] });
            return [html(`<div><dt>${name}</dt><dd>`), value, html("</dd></div>")];
          });
        const lead = tokens[end + 1]?.type === "paragraph_open" ? tokens.slice(end + 1, end + 4) : [];
        lead[0]?.attrSet("class", "article-lead");
        tokens.splice(
          start,
          end + 1 - start + lead.length,
          ...lead,
          html('<aside class="article-meta" aria-label="本文资料"><dl>'),
          ...facts,
          html("</dl></aside>\n"),
        );
      });
      md.renderer.rules.footnote_anchor_name = (tokens, i) => {
        const { label, id } = tokens[i].meta;
        return label == null ? String(id + 1) : ":" + md.utils.escapeHtml(label);
      };
      md.renderer.rules.footnote_caption = (tokens, i) => String(tokens[i].meta.id + 1);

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
      { text: "阅读指南", link: "/guide/" },
      { text: "交互试算", link: "/lab/" },
      { text: "子网研究", link: "/subnets/overview/", activeMatch: "^/subnets/" },
      { text: "历史事件", link: "/events/", activeMatch: "^/events/" },
      { text: "参数速查", link: "/mechanisms/parameters/" },
      { text: "全部目录", link: "/directory/" },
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
