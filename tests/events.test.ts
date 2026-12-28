import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import test from "node:test";
import { minutes, sequences } from "../docs/.vitepress/theme/incidents.ts";

test("表格里的几种时间写法都换算成分钟", () => {
  const at = (text: string) => Date.parse(text + "Z") / 60000;
  assert.equal(minutes("07-02 23:22:36", "2024"), at("2024-07-02T23:22:36"));
  assert.equal(minutes("09-14 14:35 前后", "2026"), at("2026-09-14T14:35"));
  assert.equal(minutes("2021-11-02", "2026"), at("2021-11-02T00:00"));
  assert.equal(minutes("2021-05 中旬", "2021"), at("2021-05-15T00:00"));
  assert.equal(minutes("当天", "2026"), undefined);
});

test("每张经过图都有对应的页面，同一道上的时段不重叠", () => {
  const pages = readdirSync("docs/events").filter((file) => readFileSync("docs/events/" + file, "utf8").includes("<Sequence>"));
  assert.deepEqual(pages.map((file) => file.replace(".md", "")), Object.keys(sequences).sort());
  for (const [name, { spans, views }] of Object.entries(sequences)) {
    const year = name.slice(0, 4);
    for (const { from, to } of [...spans, ...views]) assert.ok(minutes(from, year)! < (to ? minutes(to, year)! : Infinity), `${name} ${from}`);
    spans.forEach((span, i) => {
      const next = spans.slice(i + 1).find((other) => other.lane === span.lane);
      if (next) assert.ok(minutes(span.to ?? span.from, year)! <= minutes(next.from, year)!, `${name} ${span.text}`);
    });
  }
});
