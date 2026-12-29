import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import test from "node:test";
import { minutes, sequences, unfold } from "../docs/.vitepress/theme/incidents.ts";
import record from "../docs/.vitepress/theme/record.data.ts";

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

test("经过图里的每个时刻都写在那一页的表里，或是所画范围的一端", () => {
  const { steps } = record.load(readdirSync("docs/events").map((file) => "docs/events/" + file));
  const reckoned = ["2026-07-oro-theft 07-13 20:27"]; // 表里写的是 10:27 起持续 10 小时
  for (const [name, { spans, views, start }] of Object.entries(sequences)) {
    const at = (text: string) => minutes(text, name.slice(0, 4));
    const known = [...steps[name].map((step) => step.at), ...views.flatMap(({ from, to }) => [at(from), at(to)])];
    for (const time of [start, ...spans.flatMap(({ from, to = from }) => [from, to])])
      assert.ok(known.includes(at(time)) || reckoned.includes(`${name} ${time}`), `${name} ${time}`);
  }
});

test("每一段时间从头到尾都有一句话，还没发生的事不提前说", () => {
  for (const name of Object.keys(sequences)) {
    const { views, spans, say } = unfold(name);
    for (const view of views) {
      const edges = [view.from, view.to, ...spans.flatMap(({ from, to }) => [from, to || from])].sort((a, b) => a - b);
      const samples = edges.flatMap((t, i) => [t, (t + (edges[i + 1] ?? t)) / 2]).filter((t) => view.from <= t && t <= view.to);
      for (const at of samples) assert.ok(say(at, view), `${name} ${view.name} ${at}`);
    }
  }
  const { time, views, say } = unfold("2026-07-oro-theft");
  assert.match(say(views[0].from, views[0]), /潜伏/);
  assert.match(say(time("07-13 15:27"), views[1]), /卖了 \*5 小时\*/);
  assert.match(say(time("07-18"), views[0]), /报告还没公开/);
  assert.match(say(views[0].to, views[0]), /报告已经公开/);
  const covenant = unfold("2026-04-covenant-exit");
  assert.match(covenant.say(covenant.time("08-14"), covenant.views[0]), /127 天/);
});
