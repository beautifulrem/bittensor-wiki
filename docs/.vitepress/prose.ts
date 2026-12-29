import type { MarkdownRenderer } from "vitepress";

// 只有数字、算符和单位的片段是数量，不是代码。
const amount = String.raw`(?:TAO|alpha|rao|USDC|mod|[\d\s.,…%$+−×÷·=≈≠<>≤≥()/∶:⁰¹²³⁴-⁹⁻-])*`;
const isAmount = new RegExp(`^(?=.*\\d)${amount}$`);
const result = new RegExp(`((?:^|[=≈→])[^=≈→\\p{L}]*)([=≈]\\s*(?=\\S*\\d)${amount})$`, "u");
// 日期，以及数字和它的单位
const whole = /\b(?:\d{4}-)?\d{2}-\d{2}\b|\b\d{4}-\d{2}\b|\b\d[\d,.]{0,12} (?:TAO|alpha|rao|bps|GB|TB|tempo|小时|分钟|个月|[秒天日年月块枚票个倍人])/g;

// 估算宽度，单位是一个汉字。
const width = (text: string) =>
  [...text].reduce((sum, char) => sum + (/[\u2e80-\uffef]/.test(char) ? 1 : 0.56), 0);

// 长标识符可以断开的地方：下划线等符号之后，或驼峰的词界。
const seam = /[_./:](?=[A-Za-z])|(?<=\w)-(?=[A-Za-z])|[a-z\d](?=[A-Z])/g;

// 手机上一行表格放得下 24 个汉字。
const PHONE = 24;

export function prose(md: MarkdownRenderer) {
  // 表格：短标签和数字不折行。手机上放不下时，文字多的改成逐行堆叠，
  // 其余的把首列提到各行上方，好让数字仍然上下对齐，再不行才横向滚动。
  md.core.ruler.push("wiki-table", ({ tokens }) => {
    tokens.forEach((table, start) => {
      if (table.type !== "table_open") return;
      const end = tokens.findIndex((token, i) => i > start && token.type === "table_close");
      const inside = tokens.slice(start, end);
      const cells = inside.flatMap((token, i) => {
        if (token.type !== "th_open" && token.type !== "td_open") return [];
        const children = inside[i + 1].children!;
        for (const child of children) child.meta = { ...child.meta, cell: true };
        const text = children.map((child) => child.content).join("");
        const letters = text.replace(/\P{L}/gu, "").length;
        const size = width(text);
        const tight = size <= 5 || (/\d/.test(text) && letters <= 5 && size <= 8);
        if (tight) token.attrJoin("class", "tight");
        // 最窄能到多少：不折行的取全宽，其余取最长的一串西文或数量，文字至少留 6 个字。
        const words = [...(text.match(whole) ?? []), ...(text.replace(seam, "$& ").match(/[!-~]+/g) ?? [])];
        const floor = tight ? size : Math.min(size, token.tag === "th" ? 3 : 6);
        return [{ token, text, size, need: Math.max(floor, ...words.map(width)) }];
      });
      const head = cells.filter(({ token }) => token.tag === "th");
      const columns = head.map((_, column) => cells.filter((_, n) => n % head.length === column));
      const sum = (sizes: number[]) => sizes.reduce((a, b) => a + b + 0.9, -0.9);
      const need = columns.map((column) => Math.max(...column.map((cell) => cell.need)));
      const average = columns.map(
        ([, ...body]) => body.reduce((total, cell) => total + cell.size, 0) / body.length,
      );
      // 提走首列以后，平均一行的字数。超过一行半的宽度，竖着排才好读。
      const wordy = head.length > 3 && sum(average.slice(1)) > PHONE * 1.6;
      const lifts = sum(need.slice(1)) <= PHONE && columns[0].every((cell) => cell.size <= PHONE);
      if (!wordy && sum(need) <= PHONE) return;
      const short = cells.every(({ token, size }) => token.tag === "th" || size <= 12);
      const layout = wordy ? "stack" : lifts ? "lift" : short ? "wide" : "stack";
      table.attrSet("class", layout);
      if (layout !== "stack") return;
      cells.slice(head.length).forEach(({ token }, n) => {
        const label = head[n % head.length].text.replace(seam, "$&\u200b");
        if (n % head.length) token.attrSet("data-label", label);
      });
    });
  });
  md.renderer.rules.table_open = (tokens, i) =>
    `<div class="table ${tokens[i].attrGet("class") ?? ""}"><table>\n`;
  md.renderer.rules.table_close = () => "</table></div>\n";

  // 日期和“60 天”不断开，“= 5”和“约 5”不拆成两行。
  const keep = (html: string) => html.replace(/([=≈约]) (?=[\d+−-])/g, "$1\u00a0");
  const renderText = md.renderer.rules.text!;
  md.renderer.rules.text = (...args) =>
    keep(renderText(...args).replace(whole, '<span class="tight">$&</span>'));

  // 长标识符只在词界断开，短的整段换行。
  const renderCode = md.renderer.rules.code_inline!;
  md.renderer.rules.code_inline = (tokens, i, ...rest) => {
    const { content, meta } = tokens[i];
    if (isAmount.test(content)) {
      const tight = content.length <= (meta?.cell ? 18 : 24) ? " tight" : "";
      return `<span class="amount${tight}">${keep(md.utils.escapeHtml(content))}</span>`;
    }
    if (content.length <= (meta?.cell ? 10 : 22)) tokens[i].attrJoin("class", "tight");
    const html = renderCode(tokens, i, ...rest);
    if (tokens[i].attrGet("class")) return html;
    // 命令选项的两条短横不和后面的词分开。
    return html.replace(/>(.*)</s, (_, code: string) => {
      const parts = code.replace(seam, "$&<wbr>");
      return `>${parts.replace(/(?<!\S)--\w+/g, '<span class="tight">$&</span>')}<`;
    });
  };

  // 算式最后一步的数是结果，用蓝色。
  const renderFence = md.renderer.rules.fence!;
  md.renderer.rules.fence = (tokens, i, ...rest) => {
    const html = renderFence(tokens, i, ...rest);
    if (tokens[i].info !== "text") return html;
    return html.replace(/(<span class="line"><span>)(.*?)(?=<\/span>)/g, (_, open, line) =>
      open + line.replace(result, "$1<b>$2</b>"),
    );
  };
}
