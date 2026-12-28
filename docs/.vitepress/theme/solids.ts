// 文章和计算器里的积木图：一组长方体，加上贴在上面的文字和把手。由 Blocks.vue 显示。
import { aim, cast, createBoard, LENS, project, SIZE, type palette, type Vector, type View } from "./board.ts";

export interface Solid {
  key: string;
  x: number; // 底面中心
  z: number;
  w: number; // 左右
  d: number; // 前后
  h: number;
  y?: number; // 底面离地多高，用来叠放
  tone?: number; // 0 实心，0.5 灰，1 斜线
  blue?: number; // 1 是蓝色
}
export interface Mark {
  key: string;
  at: Vector;
  text: string;
  note?: string; // 第二行，字小一些
  side?: "top" | "bottom" | "left" | "right" | "on"; // 文字在这一点的哪一边，on 是印在积木面上
  blue?: boolean;
  pale?: boolean; // 印在黑色或蓝色积木上时用浅字
}
export interface Handle {
  key: string;
  at: Vector;
  along: Vector; // 数值加 1 时，把手在图里移动多少
  value: number;
  min: number;
  max: number;
  step: number;
  name: string;
  text: string; // 读屏时念出的当前值
}

// 找一个刚好装下整个场地的镜头。场地是地面上居中的长方体，pad 是四边留给文字的比例。
export function fitView(yaw: number, pitch: number, wide: number, [w, h, d]: Vector, pad: Vector): View {
  const view: View = { yaw, pitch, distance: 20, x: 0, y: h / 2, z: 0, reach: 1e3 };
  const corners = [-1, 1].flatMap((x) =>
    [0, h].flatMap((y) => [-1, 1].map((z): Vector => [(x * w) / 2, y, (z * d) / 2])),
  );
  const [side, top, bottom] = pad;
  for (let i = 0; i < 12; i++) {
    const spots = corners.map((corner) => project(view, wide, corner));
    const [left, right] = [Math.min(...spots.map((s) => s.x)), Math.max(...spots.map((s) => s.x))];
    const [high, low] = [Math.min(...spots.map((s) => s.y)), Math.max(...spots.map((s) => s.y))];
    const lens = aim(view);
    const across = (((left + right) / 2 - 0.5) * wide * view.distance) / LENS;
    const down = (((high + low) / 2 - (1 + top - bottom) / 2) * view.distance) / LENS;
    for (const [i, axis] of (["x", "y", "z"] as const).entries())
      view[axis] += lens.right[i] * across - lens.up[i] * down;
    view.distance *= Math.max((right - left) / (1 - 2 * side), (low - high) / (1 - top - bottom));
  }
  return view;
}

// 从远到近排好。两块之间若有一个面隔开，和镜头同侧的那块不会被另一块挡住；叠在一起的，后写的在前。
export function farToNear(eye: Vector, solids: Solid[]) {
  const boxes = solids.map(({ x, z, w, d, h, y = 0 }) => [[x - w / 2, x + w / 2], [y, y + h], [z - d / 2, z + d / 2]]);
  const covers = (a: number, b: number) => {
    let apart = false;
    for (let i = 0; i < 3; i++) {
      const [[low, high], [from, to]] = [boxes[a][i], boxes[b][i]];
      const above = low >= to - 1e-6;
      if (!above && high > from + 1e-6) continue;
      apart = true;
      if (above ? eye[i] <= low : eye[i] >= high) return false;
    }
    return apart || a > b;
  };
  const order: Solid[] = [];
  const seen = new Set<number>();
  const visit = (a: number) => {
    if (seen.has(a)) return;
    seen.add(a);
    for (let b = 0; b < solids.length; b++) if (b !== a && !seen.has(b) && covers(a, b)) visit(b);
    order.push(solids[a]);
  };
  solids.forEach((_, i) => visit(i));
  return order;
}

// 看得见的三个面，用于没有 WebGL 的地方和脚本载入之前。
export function faces(view: View, wide: number, solids: Solid[]) {
  const { eye } = aim(view);
  return farToNear(eye, solids.filter((solid) => solid.h > 0.004))
    .flatMap((solid) => {
      const { x, z, w, d, h, y = 0 } = solid;
      const right = x + (eye[0] > x ? w : -w) / 2;
      const front = z + (eye[2] > z ? d : -d) / 2;
      const [l, r, b, f] = [x - w / 2, x + w / 2, z - d / 2, z + d / 2];
      const sides: [string, Vector[]][] = [
        ["side", [[right, y, b], [right, y, f], [right, y + h, f], [right, y + h, b]]],
        ["front", [[l, y, front], [r, y, front], [r, y + h, front], [l, y + h, front]]],
        ["top", [[l, y + h, b], [r, y + h, b], [r, y + h, f], [l, y + h, f]]],
      ];
      return sides.map(([face, corners]) => ({
        solid,
        face,
        points: corners
          .map((corner) => project(view, wide, corner))
          .map((spot) => `${(spot.x * wide * 100).toFixed(2)},${(spot.y * 100).toFixed(2)}`)
          .join(" "),
      }));
    });
}

// 指针碰到第几块；没碰到时是 -1。同时给出它落在地面的位置，灯光跟着走。
export function touch(view: View, wide: number, x: number, y: number, solids: Solid[]) {
  const { eye, ray, hit } = cast(view, wide, x, y);
  let near = -eye[1] / ray[1];
  let found = -1;
  solids.forEach(({ x, z, w, d, h, y = 0 }, i) => {
    const far = hit(x, z, w, d, y + h, y);
    if (far < near) [near, found] = [far, i];
  });
  return { found, x: eye[0] + ray[0] * near, z: eye[2] + ray[2] * near };
}

// 浏览器只给一页十来个 WebGL 画面，所以全页共用一块离屏画布，画好再复制到各张图。
let shared: { canvas: HTMLCanvasElement; board: ReturnType<typeof createBoard> } | undefined;

// 没有可用的显卡时返回 false。
export function paintSolids(
  target: HTMLCanvasElement,
  solids: Solid[],
  view: View,
  style: ReturnType<typeof palette> & { lamp: Vector },
  lit: number,
  lifted: number,
) {
  if (!shared) {
    const canvas = document.createElement("canvas");
    canvas.addEventListener("webglcontextlost", () => (shared = undefined));
    shared = { canvas, board: createBoard(canvas, 14, 8) };
  }
  const { canvas, board } = shared;
  if (!board) return false;
  const { width, height } = target;
  if (canvas.width < width) canvas.width = width;
  if (canvas.height < height) canvas.height = height;
  board.fill(
    solids.map(({ w, d, tone = 0 }) => [
      { uid: 0, share: 1, owned: tone, x: 0.5 - w / SIZE / 2, z: 0.5 - d / SIZE / 2, w: w / SIZE, d: d / SIZE },
    ]),
  );
  const blocks = solids.map(({ x, z, h, y, blue = 0 }) => ({ x, z, height: h, base: y, spread: 0, tint: blue }));
  board.draw(blocks, view, style, lit, lifted, 0, [width, height]);
  const page = target.getContext("2d")!;
  page.clearRect(0, 0, width, height);
  page.drawImage(canvas, 0, canvas.height - height, width, height, 0, 0, width, height);
  return true;
}
