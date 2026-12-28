import type { MarkdownRenderer } from "vitepress";

// 只有数字、算符和单位的片段是数量，不是代码。
const amount = String.raw`(?:TAO|alpha|rao|USDC|[\d\s.,…%$+−×÷·=≈≠<>≤≥()/∶:⁰¹²³⁴-⁹⁻-])*`;
const isAmount = new RegExp(`^(?=.*\\d)${amount}$`);
const result = new RegExp(`((?:^|[=≈→])[^=≈→\\p{L}]*)([=≈]\\s*(?=\\S*\\d)${amount})$`, "u");
const day = /\b(?:\d{4}-)?\d{2}-\d{2}\b|\b\d{4}-\d{2}\b/g;

// 估算宽度，单位是一个汉字。
const width = (text: string) =>
  [...text].reduce((sum, char) => sum + (/[\u2e80-\uffef]/.test(char) ? 1 : 0.56), 0);

// 长标识符可以断开的地方：下划线等符号之后，或驼峰的词界。
const seam = /[_./:-](?=[A-Za-z])|[a-z\d](?=[A-Z])/g;

// 手机上一行表格放得下 24 个汉字。
const PHONE = 24;

export function prose(md: MarkdownRenderer) {
  // 表格：短标签和数字不折行；手机上放不下的，文字多的改成逐行堆叠，数字多的横向滚动。
  md.core.ruler.push("wiki-table", ({ tokens }) => {
    let table = tokens[0];
    let row: string[] = [];
    let rows: string[][] = [];
    let cells: typeof tokens = [];
    let need: number[] = [];
    tokens.forEach((token, i) => {
      if (token.type === "table_open") {
        table = token;
        rows = [];
        cells = [];
        need = [];
      } else if (token.type === "tr_open") {
        rows.push((row = []));
      } else if (token.type === "th_open" || token.type === "td_open") {
        const children = tokens[i + 1].children!;
        for (const child of children) child.meta = { ...child.meta, cell: true };
        const text = children.map((child) => child.content).join("");
        const letters = text.replace(/\P{L}/gu, "").length;
        const size = width(text);
        const tight = size <= 5 || (/\d/.test(text) && letters <= 5 && size <= 8);
        if (tight) token.attrJoin("class", "tight");
        // 这一格最窄能到多少：不折行的取全宽，其余取最长的一串西文，文字至少留 6 个字。
        const words = text.replace(seam, "$& ").match(/[!-~]+/g) ?? [];
        need[row.length] = Math.max(
          need[row.length] ?? 0,
          tight ? size : Math.min(size, token.tag === "th" ? 3 : 6),
          ...words.map(width),
        );
        row.push(text);
        cells.push(token);
      } else if (token.type === "table_close") {
        const [head, ...body] = rows;
        const columns = head.map((_, column) => body.map((cells) => width(cells[column] ?? "")));
        const average = columns.map((sizes) => sizes.reduce((a, b) => a + b, 0) / sizes.length);
        const sum = (sizes: number[]) => sizes.reduce((a, b) => a + b + 0.9, -0.9);
        const wordy =
          head.length > 3 && sum(average) > PHONE && Math.max(...average.slice(1)) > 7;
        if (wordy || sum(need) > PHONE * 1.4) {
          table.attrSet("class", "stack");
          cells.forEach((cell, n) => {
            const label = head[n % head.length];
            if (cell.type === "td_open" && n % head.length) cell.attrSet("data-label", label);
          });
        } else if (sum(need) > PHONE) {
          table.attrSet("class", "wide");
        }
      }
    });
  });
  md.renderer.rules.table_open = (tokens, i) =>
    `<div class="table ${tokens[i].attrGet("class") ?? ""}"><table>\n`;
  md.renderer.rules.table_close = () => "</table></div>\n";

  // 日期不从连字符处断开。
  const renderText = md.renderer.rules.text!;
  md.renderer.rules.text = (...args) =>
    renderText(...args).replace(day, '<span class="tight">$&</span>');

  // 长标识符只在词界断开，短的整段换行。
  const renderCode = md.renderer.rules.code_inline!;
  md.renderer.rules.code_inline = (tokens, i, ...rest) => {
    const { content, meta } = tokens[i];
    if (isAmount.test(content)) {
      const tight = content.length <= 18 ? " tight" : "";
      return `<span class="amount${tight}">${md.utils.escapeHtml(content)}</span>`;
    }
    if (content.length <= (meta?.cell ? 10 : 22)) tokens[i].attrJoin("class", "tight");
    const html = renderCode(tokens, i, ...rest);
    if (tokens[i].attrGet("class")) return html;
    return html.replace(
      />(.*)</s,
      (_, code: string) => `>${code.replace(seam, "$&<wbr>")}<`,
    );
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
