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
  loose?: boolean; // 同 Block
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
  stops?: Vector[]; // 走曲线或间隔不均匀时，从最小值起每一步所在的位置
  value: number;
  min: number;
  max: number;
  step: number;
  name: string;
  text: string; // 读屏时念出的当前值
}

// 一张图撤下时的样子，留给接替它的那张。
export interface Relay {
  last?: { solids: Solid[]; view: View; height: number; middle: number };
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

// 先画被挡住的。两块之间总能隔一个平面，和镜头不在同一侧的那块挡不住另一块，可以先画。
function sort(solids: Solid[], eye: Vector) {
  const low = [solids.map(({ x, w }) => x - w / 2), solids.map(({ y = 0 }) => y), solids.map(({ z, d }) => z - d / 2)];
  const high = [solids.map(({ x, w }) => x + w / 2), solids.map(({ y = 0, h }) => y + h), solids.map(({ z, d }) => z + d / 2)];
  function first(a: number, b: number) {
    for (let i = 0; i < 3; i++) {
      if (high[i][a] <= low[i][b] + 1e-3 && eye[i] >= high[i][a]) return true;
      if (low[i][a] >= high[i][b] - 1e-3 && eye[i] <= low[i][a]) return true;
    }
    return false;
  }
  const done = new Set<number>();
  const order: Solid[] = [];
  function visit(b: number) {
    if (done.has(b)) return;
    done.add(b);
    for (let a = 0; a < solids.length; a++) if (!done.has(a) && first(a, b) && !first(b, a)) visit(a);
    order.push(solids[b]);
  }
  solids.forEach((_, i) => visit(i));
  return order;
}

// 看得见的三个面，按先后排好，用于没有 WebGL 的地方和脚本载入之前。
export function faces(view: View, wide: number, solids: Solid[]) {
  const { eye } = aim(view);
  const shown = solids.filter((solid) => solid.h > 0.004);
  return sort(shown, eye)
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

// 从一组积木变到另一组。同色的才互相变，大的对大的：一块可以切成几块，几块也可以并成一块。
// 对面没有这种颜色时，从原地长出或缩回地面。前面几块的次序和新的一组相同。
export function blend(old: Solid[], next: Solid[], part: number): Solid[] {
  const look = ({ tone = 0, blue = 0 }: Solid) => (tone > 0.5 ? "cut" : blue > 0.5 ? "blue" : tone > 0.2 ? "gray" : "ink");
  const sorted = (list: Solid[]) => {
    const kinds: Record<string, Solid[]> = {};
    for (const solid of [...list].sort((a, b) => b.w * b.d * b.h - a.w * a.d * a.h)) (kinds[look(solid)] ??= []).push(solid);
    return kinds;
  };
  const [from, to] = [sorted(old), sorted(next)];
  const twin = (solid: Solid, own: typeof from, other: typeof from) => {
    const there = other[look(solid)];
    return there ? there[own[look(solid)].indexOf(solid) % there.length] : { ...solid, h: 0 };
  };
  const mix = (a: Solid, b: Solid, look: Solid): Solid => {
    const between = (from = 0, to = 0) => from + (to - from) * part;
    const size = (from?: number, to?: number) => Math.max(0, between(from, to));
    return { ...look, x: between(a.x, b.x), z: between(a.z, b.z), y: size(a.y, b.y), w: size(a.w, b.w), d: size(a.d, b.d), h: size(a.h, b.h) };
  };
  const spare = Object.entries(from).flatMap(([kind, list]) => list.slice(to[kind]?.length ?? 0));
  return [...next.map((solid) => mix(twin(solid, to, from), solid, solid)), ...spare.map((solid) => mix(solid, twin(solid, from, to), solid))];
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
  style: ReturnType<typeof palette> & { lamp: Vector; stripes: number },
  lit: number,
  lifted: number,
) {
  if (!shared) {
    const canvas = document.createElement("canvas");
    canvas.addEventListener("webglcontextlost", () => (shared = undefined));
    shared = { canvas, board: createBoard(canvas, 14, 8, 1) };
  }
  const { canvas, board } = shared;
  if (!board) return false;
  const { width, height } = target;
  if (canvas.width < width) canvas.width = width;
  if (canvas.height < height) canvas.height = height;
  // 蓝色盖过灰色，斜线照留
  board.fill(
    solids.map(({ w, d, tone = 0, blue = 0 }) => [
      { uid: 0, share: 1, owned: tone < 1 ? tone * (1 - blue) : tone, x: 0.5 - w / SIZE / 2, z: 0.5 - d / SIZE / 2, w: w / SIZE, d: d / SIZE },
    ]),
  );
  const blocks = solids.map(({ x, z, h, y, blue = 0, loose }) => ({ x, z, height: h, base: y, spread: 0, tint: blue, loose }));
  const pale = solids[lit]?.blue ? -1 : lit; // 蓝色本身就是选中，不再提亮
  board.draw(blocks, view, style, pale, lifted, 0, [width, height]);
  const page = target.getContext("2d")!;
  page.clearRect(0, 0, width, height);
  page.drawImage(canvas, 0, canvas.height - height, width, height, 0, 0, width, height);
  return true;
}
