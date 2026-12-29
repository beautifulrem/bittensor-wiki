// 全站的积木都由这里画，用的是 WebGL2。首页的沙盘里每个子网是一块积木，按激励切开。
// 场景可以看成一张高度图：先从正上方画一遍高度，再用它的多级缩小图算遮蔽和软阴影。

export interface Piece {
  uid: number;
  share: number; // 占本子网激励的比例
  owned: boolean | number; // 归子网主名下，会被销毁或回收。填 0 到 1 的数时，中间值是灰色
  x: number;
  z: number;
  w: number;
  d: number;
}

// 把边长为 1 的正方形按份额切开，每一刀都尽量切得接近正方形。
export function cut(paid: number[][], owned: number[]): Piece[] {
  const total = paid.reduce((n, [, share]) => n + share, 0);
  const rest = paid
    .map(([uid, share]) => ({ uid, share: share / total, owned: owned.includes(uid) }))
    .sort((a, b) => Number(a.owned) - Number(b.owned) || b.share - a.share);
  const pieces: Piece[] = [];
  let [x, z, w, d] = [0, 0, 1, 1];
  while (rest.length) {
    const side = Math.min(w, d);
    const worst = (areas: number[]) => {
      const sum = areas.reduce((a, b) => a + b, 0);
      const long = (side / sum) ** 2;
      return Math.max(Math.max(...areas) * long, 1 / (Math.min(...areas) * long));
    };
    const strip = [rest.shift()!];
    while (rest.length) {
      const areas = strip.map((piece) => piece.share);
      if (worst([...areas, rest[0].share]) > worst(areas)) break;
      strip.push(rest.shift()!);
    }
    const thick = strip.reduce((n, piece) => n + piece.share, 0) / side;
    let along = 0;
    for (const piece of strip) {
      const long = piece.share / thick;
      pieces.push(
        w >= d
          ? { ...piece, x, z: z + along, w: thick, d: long }
          : { ...piece, x: x + along, z, w: long, d: thick },
      );
      along += long;
    }
    if (w >= d) [x, w] = [x + thick, w - thick];
    else [z, d] = [z + thick, d - thick];
  }
  return pieces;
}

export interface Block {
  x: number;
  z: number;
  height: number;
  base?: number; // 底面离地多高
  spread: number; // 0 合拢，1 切块散开
  tint: number; // 0 原色，1 选中的蓝
  loose?: boolean; // 正在半空中移动，不投影子
}
export interface View {
  yaw: number;
  pitch: number;
  distance: number;
  x: number;
  y: number;
  z: number;
  reach: number; // 离镜头中心多远开始淡出
}
export type Vector = [number, number, number];

export const SIZE = 0.88; // 积木边长，格子边长为 1
const SPREAD = 0.34;
export const LENS = 2.3; // 焦距，以画面高度为 1，相当于约 25 度的长焦
const MARGIN = 3;
const TALLEST = 4;

// CLOSE 是 1 时画文章里的近景：积木少而大，影子和斜线画得更细；首页的沙盘是 0。
const shared = `precision highp float;
precision highp sampler2D;
uniform sampler2D blocks;
uniform vec2 board;
uniform float hovered, lifted, raise;
`;

const boxes = `${shared}
layout(location = 0) in vec3 corner;
layout(location = 1) in vec3 face;
layout(location = 2) in vec4 rect;
layout(location = 3) in vec3 info; // 子网序号、是否归子网主、切块序号
uniform mat4 camera;
uniform bool above;
invariant gl_Position;
centroid out vec3 at, local;
out vec3 half_, normal;
flat out vec3 look; // 蓝色程度、是否归子网主、是否指着
void main() {
  int n = int(info.x);
  vec4 block = texelFetch(blocks, ivec2(n, 0), 0);
  float spread = block.w;
  vec3 more = texelFetch(blocks, ivec2(n, 1), 0).xyz;
  float on = info.z == hovered ? lifted : 0.0;
  vec2 size = rect.zw * ${SIZE};
  vec2 gap = min(vec2(0.009 + 0.012 * spread), size * 0.22);
  vec2 middle = (rect.xy + rect.zw * 0.5 - 0.5) * ${SIZE} * (1.0 + ${SPREAD} * spread);
  vec3 full = vec3(size.x - gap.x, block.z + raise * on, size.y - gap.y);
  half_ = full * 0.5;
  local = corner * half_;
  normal = face;
  at = vec3(block.x + middle.x, more.y + half_.y, block.y + middle.y) + local;
  look = vec3(more.x, info.y, on);
  gl_Position = above
    ? vec4(at.xz / board, 1.0 - 2.0 * at.y / ${TALLEST}.0, 1.0)
    : camera * vec4(at, 1.0);
  if (full.y < 0.004 || above && more.z > 0.5) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
}`;

const heights = `${shared}
centroid in vec3 at;
out vec4 color;
void main() { color = vec4(at.y / ${TALLEST}.0); }`;

const lighting = `
uniform sampler2D relief;
uniform vec3 eye, sun, lamp, ink, paper, blue;
uniform float dark, texels, reach, stripes;
uniform vec2 focus;
float fade(vec2 p) { return 1.0 - smoothstep(reach * 0.62, reach, distance(p, focus)); }
float heightAt(vec2 p, float wide) {
  return textureLod(relief, p / board * 0.5 + 0.5, log2(max(wide * texels, 1.0))).r * ${TALLEST}.0;
}
// 朝太阳走，离得越远看得越宽，所以影子贴着物体时锐利，远处变软。近景每步不超过看的宽度，窄的积木也不会漏掉。
float sunlight(vec3 p) {
  float lit = 1.0, t = 0.03;
  // 每个像素错开起点，影子的边才不会跟着步子起伏
  if (CLOSE == 1) t *= 1.0 + 0.17 * fract(52.98 * fract(dot(gl_FragCoord.xy, vec2(0.0671, 0.00584))));
  for (int i = 0; i < 16 + 16 * CLOSE; i++) {
    vec3 q = p + sun * t;
    if (q.y > ${TALLEST}.0) break;
    float wide = 0.2 * t;
    lit = min(lit, smoothstep(-1.0, 1.0, (q.y - heightAt(q.xz, wide)) / wide));
    t *= CLOSE == 1 ? 1.17 : 1.36;
  }
  return lit;
}
// 四周的高度挡住多少天空。
float sky(vec3 p, vec3 n) {
  float open = 0.0, total = 0.0;
  for (int i = 0; i < 8; i++) {
    float a = (float(i) + 0.5) * 0.7853982;
    vec2 way = vec2(cos(a), sin(a));
    float weight = n.y > 0.5 ? 1.0 : max(dot(way, n.xz), 0.0);
    if (weight <= 0.0) continue;
    float rise = 0.0;
    for (float r = 0.05; r < 1.7; r *= 2.1)
      rise = max(rise, (heightAt(p.xz + way * r, r * 0.5) - p.y) / r);
    open += weight * (1.0 - rise / sqrt(1.0 + rise * rise));
    total += weight;
  }
  return open / total;
}
`;

const surfaces = `${shared}
${lighting}
centroid in vec3 at, local;
in vec3 half_, normal;
flat in vec3 look;
out vec4 color;
// 摄影棚：头顶斜挂两条长灯带，倒影随镜头在积木之间滑动。近景的面大，灯带要宽而淡，不然黑面上会切出一块灰。
float studio(vec3 r) {
  if (r.y < 0.02) return 0.0;
  vec2 hit = at.xz - focus + r.xz * (9.0 - at.y) / r.y;
  float across = hit.x * 0.8 + hit.y * 0.6;
  if (CLOSE == 1) return 0.25 + 0.6 * exp(-0.03 * (across + 7.0) * (across + 7.0)) * smoothstep(0.02, 0.3, r.y);
  float strips = 1.7 - smoothstep(1.7, 2.6, abs(across + 9.0)) - 0.7 * smoothstep(0.8, 1.5, abs(across + 2.5));
  return 0.25 + 2.2 * strips * smoothstep(0.02, 0.3, r.y);
}
void main() {
  // 棱边倒角：靠近棱时让法线转向相邻的面。
  float wide = min(0.03, 0.3 * min(half_.x, half_.z));
  vec3 near = clamp(1.0 - (half_ - abs(local)) / wide, 0.0, 1.0) * (1.0 - abs(normal));
  if (local.y < 0.0) near.y = 0.0;
  float fine = smoothstep(1.2, 3.2, wide / max(length(fwidth(local)), 1e-5)); // 倒角不足一两个像素时不画，免得闪
  vec3 n = normalize(normal + sign(local) * near * near * fine);

  vec3 v = normalize(eye - at);
  vec3 from = at + normal * 0.012;
  float lit = sunlight(from) * max(dot(n, sun), 0.0);
  float open = max(sky(from, normal), 0.14); // 被压在下面的积木也看得出颜色
  float bounce = (1.0 - n.y) * 0.5 * open;

  float tone = look.y + 1.1 * dark * look.y * (1.0 - look.y); // 深色页面上灰的再暗一档，才能和白的分开
  vec3 dye = mix(ink, blue, look.x);
  vec3 base = mix(dye, paper * mix(0.8, 1.0, dark), tone); // 白积木略暗，才能和白底分开
  if (look.y > 0.5) {
    float line = (at.x + at.y + at.z) * stripes;
    float soft = fwidth(line);
    float stripe = smoothstep(0.5 - soft, 0.5, abs(fract(line) - 0.5) + 0.12);
    base = mix(base, dye, (CLOSE == 1 ? 0.92 : 0.75) * mix(stripe, 0.35, clamp(soft - 0.2, 0.0, 1.0))); // 细到分不清时取平均的灰
  }
  base = mix(base, vec3(1.0), (CLOSE == 1 ? 0.06 : 0.14) * look.z);

  vec3 r = reflect(-v, n);
  float rim = pow(1.0 - max(dot(n, v), 0.0), 5.0);
  vec3 toLamp = lamp - at;
  float shine = pow(max(dot(normalize(toLamp), r), 0.0), 26.0) / (1.0 + 0.25 * dot(toLamp, toLamp));
  float gloss = 0.045 + 0.5 * rim;
  vec3 light = base * (mix(1.75, 0.95, dark) * lit + open * mix(0.62, 0.3, dark) * (0.55 + 0.45 * n.y) + mix(0.34, 0.65 * float(CLOSE), dark) * bounce);
  light += (gloss * studio(r) * (0.35 + 0.65 * open) + 0.5 * shine) * mix(1.0, 0.5, dark);
  light = light / (1.0 + 0.18 * light);
  float seen = fade(at.xz);
  color = vec4(pow(light, vec3(1.0 / 2.2)) * seen, seen);
}`;

const ground = `${shared}
layout(location = 0) in vec3 corner;
uniform mat4 camera;
out vec3 at;
void main() {
  at = vec3(corner.x * board.x, 0.0, corner.y * board.y);
  gl_Position = camera * vec4(at, 1.0);
}`;

// 地面透明，只留下影子，这样和网页的底色连成一片。
const shade = `${shared}
${lighting}
in vec3 at;
out vec4 color;
void main() {
  vec3 p = at + vec3(0.0, 0.004, 0.0);
  float gone = 1.0 - 0.52 * sunlight(p) - 0.48 * sky(p, vec3(0.0, 1.0, 0.0));
  vec2 edge = 1.0 - smoothstep(board - 1.6, board, abs(at.xz));
  color = vec4(0.0, 0.0, 0.0, gone * mix(0.62, 0.8, dark) * edge.x * edge.y * fade(at.xz));
}`;

// 六个面，每个面两个三角形
const cube = [0, 1, 2].flatMap((axis) =>
  [-1, 1].flatMap((side) =>
    [-1, -1, 1, -1, 1, 1, -1, -1, 1, 1, -1, 1]
      .reduce<number[][]>((all, n, i, flat) => (i % 2 ? all : [...all, [n, flat[i + 1]]]), [])
      .flatMap(([a, b]) => {
        const corner = [0, 0, 0];
        a *= side; // 六个面都从外侧看逆时针，背面才能剔除
        const face = [0, 0, 0];
        corner[axis] = face[axis] = side;
        corner[(axis + 1) % 3] = a;
        corner[(axis + 2) % 3] = b;
        return [...corner, ...face];
      }),
  ),
);

const minus = (a: Vector, b: Vector): Vector => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a: Vector, b: Vector) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = (a: Vector): Vector => a.map((n) => n / Math.hypot(...a)) as Vector;
const cross = (a: Vector, b: Vector): Vector => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];

// 镜头：给出三条轴，画图、投影和拾取共用。
export function aim({ yaw, pitch, distance, x, y, z }: View) {
  const back: Vector = [
    Math.sin(yaw) * Math.cos(pitch),
    Math.sin(pitch),
    Math.cos(yaw) * Math.cos(pitch),
  ];
  const right = unit(cross([0, 1, 0], back));
  const eye: Vector = [x + back[0] * distance, y + back[1] * distance, z + back[2] * distance];
  return { eye, back, right, up: cross(back, right) };
}

// 从页面的颜色变量取线性颜色。
export function palette(element: Element, dark: boolean) {
  const style = getComputedStyle(element);
  const color = (name: string) => {
    const hex = style.getPropertyValue(name).trim().slice(1);
    const digits = hex.length === 3 ? hex.replace(/./g, "$&$&") : hex;
    return [0, 2, 4].map((i) => (parseInt(digits.slice(i, i + 2), 16) / 255) ** 2.2) as Vector;
  };
  return { ink: color("--ink"), paper: color("--paper"), blue: color("--blue"), dark };
}

export function createBoard(canvas: HTMLCanvasElement, columns: number, rows: number, close = 0) {
  const gl = canvas.getContext("webgl2", {
    antialias: true,
    powerPreference: "high-performance",
  });
  if (!gl) return;
  // 没有显卡时浏览器会用 CPU 模拟，整页都会卡住，不如不画。
  const driver = gl.getExtension("WEBGL_debug_renderer_info");
  const card = gl.getParameter(driver ? driver.UNMASKED_RENDERER_WEBGL : gl.RENDERER);
  if (/swiftshader|llvmpipe|softpipe|basic render/i.test(card)) return;
  const board = [columns / 2 + MARGIN, rows / 2 + MARGIN];
  const texels = Math.min(96, 4096 / board[0] / 2);
  const relief = [Math.round(board[0] * 2 * texels), Math.round(board[1] * 2 * texels)];

  function program(vertex: string, fragment: string) {
    const made = gl!.createProgram()!;
    for (const [type, source] of [
      [gl!.VERTEX_SHADER, vertex],
      [gl!.FRAGMENT_SHADER, fragment],
    ] as const) {
      const shader = gl!.createShader(type)!;
      gl!.shaderSource(shader, `#version 300 es\n#define CLOSE ${close}\n` + source);
      gl!.compileShader(shader);
      gl!.attachShader(made, shader);
    }
    gl!.linkProgram(made);
    if (!gl!.getProgramParameter(made, gl!.LINK_STATUS)) {
      throw new Error(gl!.getProgramInfoLog(made) || "WebGL 程序链接失败");
    }
    const places = new Map<string, WebGLUniformLocation | null>();
    return {
      use: () => gl!.useProgram(made),
      at(name: string) {
        if (!places.has(name)) places.set(name, gl!.getUniformLocation(made, name));
        return places.get(name)!;
      },
    };
  }
  const passes = {
    relief: program(boxes, heights),
    boxes: program(boxes, surfaces),
    ground: program(ground, shade),
  };

  const vertices = gl.createVertexArray();
  gl.bindVertexArray(vertices);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(cube), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0);
  gl.enableVertexAttribArray(1);
  gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 24, 12);
  const instances = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, instances);
  gl.enableVertexAttribArray(2);
  gl.vertexAttribPointer(2, 4, gl.FLOAT, false, 28, 0);
  gl.vertexAttribDivisor(2, 1);
  gl.enableVertexAttribArray(3);
  gl.vertexAttribPointer(3, 3, gl.FLOAT, false, 28, 16);
  gl.vertexAttribDivisor(3, 1);
  let count = 0;

  const flat = gl.createVertexArray();
  gl.bindVertexArray(flat);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 0, 1, -1, 0, -1, 1, 0, 1, 1, 0]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);

  function texture(slot: number, min: number, mag: number) {
    const made = gl!.createTexture();
    gl!.activeTexture(gl!.TEXTURE0 + slot);
    gl!.bindTexture(gl!.TEXTURE_2D, made);
    gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_MIN_FILTER, min);
    gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_MAG_FILTER, mag);
    gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_WRAP_S, gl!.CLAMP_TO_EDGE);
    gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_WRAP_T, gl!.CLAMP_TO_EDGE);
    return made;
  }
  texture(0, gl.NEAREST, gl.NEAREST);
  const map = texture(1, gl.LINEAR_MIPMAP_LINEAR, gl.LINEAR);
  const levels = Math.floor(Math.log2(Math.max(...relief))) + 1;
  gl.texStorage2D(gl.TEXTURE_2D, levels, gl.RGBA8, relief[0], relief[1]);
  const target = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, target);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, map, 0);
  gl.bindRenderbuffer(gl.RENDERBUFFER, gl.createRenderbuffer());
  gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, relief[0], relief[1]);
  gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, gl.getParameter(gl.RENDERBUFFER_BINDING));
  gl.enable(gl.DEPTH_TEST);
  gl.depthFunc(gl.LEQUAL);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

  return {
    fill(pieces: Piece[][]) {
      let id = 0;
      const data = pieces.flatMap((list, n) =>
        list.flatMap((p) => [p.x, p.z, p.w, p.d, n, Number(p.owned), id++]),
      );
      count = id;
      gl.bindBuffer(gl.ARRAY_BUFFER, instances);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.DYNAMIC_DRAW);
    },

    draw(
      list: Block[],
      view: View,
      style: { ink: Vector; paper: Vector; blue: Vector; dark: boolean; lamp: Vector; stripes?: number },
      hovered: number,
      lifted: number,
      raise = 0.16,
      [across, down] = [canvas.width, canvas.height],
    ) {
      const state = new Float32Array(list.length * 8);
      list.forEach((block, n) => {
        state.set([block.x, block.z, block.height, block.spread], n * 4);
        state.set([block.tint, block.base ?? 0, Number(block.loose ?? false)], (list.length + n) * 4);
      });
      gl.activeTexture(gl.TEXTURE0);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, list.length, 2, 0, gl.RGBA, gl.FLOAT, state);

      const { eye, back, right, up } = aim(view);
      const wide = across / down;
      const [near, far] = [view.distance * 0.2, view.distance * 3];
      const lens = (axis: Vector, scale: number) => [...axis.map((n) => n * scale), -dot(axis, eye) * scale];
      const [a, b, c] = [lens(right, (2 * LENS) / wide), lens(up, 2 * LENS), lens(back, 1)];
      const deep = -(far + near) / (far - near);
      const camera = [0, 1, 2, 3].flatMap((i) => [
        a[i],
        b[i],
        deep * c[i] + (i === 3 ? (-2 * far * near) / (far - near) : 0),
        -c[i],
      ]);

      for (const [name, pass] of Object.entries(passes)) {
        pass.use();
        gl.uniform1i(pass.at("blocks"), 0);
        gl.uniform2f(pass.at("board"), board[0], board[1]);
        gl.uniform1f(pass.at("hovered"), hovered);
        gl.uniform1f(pass.at("lifted"), lifted);
        gl.uniform1f(pass.at("raise"), raise);
        gl.uniform1i(pass.at("above"), Number(name === "relief"));
        gl.uniformMatrix4fv(pass.at("camera"), false, camera);
        if (name === "relief") {
          gl.bindFramebuffer(gl.FRAMEBUFFER, target);
          gl.viewport(0, 0, relief[0], relief[1]);
        } else {
          if (name === "ground") gl.disable(gl.CULL_FACE);
          gl.uniform1i(pass.at("relief"), 1);
          gl.uniform1f(pass.at("texels"), texels);
          gl.uniform1f(pass.at("dark"), Number(style.dark));
          gl.uniform1f(pass.at("reach"), view.reach);
          gl.uniform1f(pass.at("stripes"), style.stripes ?? 16); // 每单位长度几条斜线
          gl.uniform2f(pass.at("focus"), view.x, view.z);
          gl.uniform3fv(pass.at("eye"), eye);
          gl.uniform3fv(pass.at("sun"), unit([-0.62, 0.95, 0.28]));
          for (const key of ["ink", "paper", "blue", "lamp"] as const) gl.uniform3fv(pass.at(key), style[key]);
        }
        if (name === "ground") {
          gl.enable(gl.BLEND);
          gl.bindVertexArray(flat);
          gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
          gl.disable(gl.BLEND);
          continue;
        }
        gl.clear(name === "relief" ? gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT : gl.COLOR_BUFFER_BIT);
        gl.bindVertexArray(vertices);
        gl.drawArraysInstanced(gl.TRIANGLES, 0, 36, count);
        if (name === "relief") {
          gl.activeTexture(gl.TEXTURE1);
          gl.generateMipmap(gl.TEXTURE_2D);
          gl.bindFramebuffer(gl.FRAMEBUFFER, null);
          gl.viewport(0, 0, across, down);
          // 先只写深度，之后光照只算看得见的像素
          gl.uniform1i(pass.at("above"), 0);
          gl.enable(gl.CULL_FACE); // 俯视图左右是镜像的，只在镜头里剔除背面
          gl.colorMask(false, false, false, false);
          gl.clear(gl.DEPTH_BUFFER_BIT);
          gl.drawArraysInstanced(gl.TRIANGLES, 0, 36, count);
          gl.colorMask(true, true, true, true);
        }
      }
    },
  };
}

// 世界坐标落在画布的哪个位置，左上角为 0，右下角为 1。
export function project(view: View, wide: number, point: Vector) {
  const { eye, back, right, up } = aim(view);
  const from = minus(point, eye);
  const depth = -dot(from, back);
  return {
    x: 0.5 + (dot(from, right) * LENS) / wide / depth,
    y: 0.5 - (dot(from, up) * LENS) / depth,
  };
}

// 从镜头穿过画面上一点的射线，以及它碰到一个长方体的远近。
export function cast(view: View, wide: number, x: number, y: number) {
  const { eye, back, right, up } = aim(view);
  const [sx, sy] = [((x - 0.5) * wide) / LENS, (0.5 - y) / LENS];
  const ray = eye.map((_, i) => right[i] * sx + up[i] * sy - back[i]) as Vector;
  const hit = (cx: number, cz: number, w: number, d: number, top: number, base = 0) => {
    let [enter, leave] = [0, Infinity];
    for (const [i, low, high] of [
      [0, cx - w / 2, cx + w / 2],
      [1, base, top],
      [2, cz - d / 2, cz + d / 2],
    ]) {
      const [a, b] = [(low - eye[i]) / ray[i], (high - eye[i]) / ray[i]];
      enter = Math.max(enter, Math.min(a, b));
      leave = Math.min(leave, Math.max(a, b));
    }
    return enter < leave ? enter : Infinity;
  };
  return { eye, ray, hit };
}

// 指针碰到的第一块积木和切块；没碰到时只给出它落在地面的位置。
export function pick(view: View, wide: number, x: number, y: number, blocks: Block[], pieces: Piece[][]) {
  const { eye, ray, hit } = cast(view, wide, x, y);
  let near = -eye[1] / ray[1];
  const found: { block?: number; piece?: number } = {};
  blocks.forEach(({ x: cx, z: cz, height, spread }, n) => {
    const room = 1 + SPREAD * spread;
    if (hit(cx, cz, SIZE * room, SIZE * room, height) >= near) return;
    pieces[n].forEach((p, i) => {
      const at = (start: number, long: number) => (start + long / 2 - 0.5) * SIZE * room;
      const t = hit(cx + at(p.x, p.w), cz + at(p.z, p.d), p.w * SIZE, p.d * SIZE, height);
      if (t >= near) return;
      near = t;
      found.block = n;
      found.piece = i;
    });
  });
  return { ...found, x: eye[0] + ray[0] * near, z: eye[2] + ray[2] * near };
}
