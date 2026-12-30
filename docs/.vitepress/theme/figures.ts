import { onContentUpdated } from "vitepress";

// 文章里静态图的共同行为：指到、点到或用方向键走到一份，它就抬起来。图本身不靠脚本也完整。
const PART = ".slabs > span, .bars > div, .columns > span";
const bound = new WeakSet<Element>();

// 给读屏软件念的一行字，整页共用一个。拖动时数字一直在变，停下来才念。
let voice: HTMLElement | undefined;
let pause = 0;
function tell(text: () => string) {
  if (!voice) {
    voice = document.body.appendChild(document.createElement("p"));
    voice.className = "visually-hidden";
    voice.role = "status";
  }
  clearTimeout(pause);
  pause = window.setTimeout(() => {
    const words = text();
    if (voice!.textContent !== words) voice!.textContent = words;
  }, 500);
}

// 计算器的结果变了就念第一行，小字不念。自己会念的除外。
export function follow(lab: unknown) {
  if (!(lab instanceof HTMLElement && lab.matches("figure.lab")) || bound.has(lab)) return;
  bound.add(lab);
  lab.ariaLabel = lab.querySelector("strong")?.textContent ?? "";
  const result = lab.querySelector(".result:not([aria-live])");
  if (!result) return;
  const headline = () =>
    [...result.childNodes]
      .filter((node) => node.nodeName !== "SMALL")
      .map((node) => node.textContent)
      .join("")
      .trim();
  new MutationObserver(() => tell(headline)).observe(result, { subtree: true, childList: true, characterData: true });
}

function light(figure: HTMLElement, part?: HTMLElement) {
  const keys = part?.dataset.k?.split(" ") ?? [];
  for (const el of figure.querySelectorAll<HTMLElement>(PART)) {
    const linked = el.dataset.k?.split(" ").some((key) => keys.includes(key));
    el.classList.toggle("lit", el === part || !!linked);
  }
  for (const el of figure.querySelectorAll<HTMLElement>("[data-tip]")) delete el.dataset.tip;
  for (const bars of figure.querySelectorAll<HTMLElement>(".bars")) bars.style.removeProperty("--at");
  if (part?.matches(".bars > div")) compare(part);
  for (const el of figure.querySelectorAll<HTMLElement>(".slabs > .lit")) share(el);
}

const size = (row: Element) => Number(row.querySelector("i")!.style.getPropertyValue("--size"));

// 从这一条的末端垂一根线，别的条报出是它的几倍。
function compare(row: HTMLElement) {
  const bars = row.parentElement!;
  if (bars.matches(".plain")) return;
  bars.style.setProperty("--at", String(size(row)));
  for (const other of bars.querySelectorAll(":scope > div:not(.lit)")) {
    other.querySelector("b")!.dataset.tip = `${+(size(other) / size(row)).toFixed(2)} 倍`;
  }
}

// 块上写的是数量时，换成它占整条的几成。
function share(part: HTMLElement) {
  const row = part.parentElement!;
  const count = part.querySelector<HTMLElement>("i > b");
  if (!count || row.matches(".loose") || part.textContent!.includes("%")) return;
  const grow = (el: Element) => Number((el as HTMLElement).style.flexGrow || 1);
  const all = [...row.querySelectorAll(":scope > span")].reduce((sum, el) => sum + grow(el), 0);
  count.dataset.tip = `占 ${+((grow(part) / all) * 100).toFixed(1)}%`;
}

function bind(figure: HTMLElement) {
  if (bound.has(figure)) return;
  bound.add(figure);
  const parts = [...figure.querySelectorAll<HTMLElement>(PART)];
  if (!parts.length) return;
  const lit = () => parts.findIndex((el) => el.matches(".lit"));
  const under = (event: MouseEvent) =>
    document.elementFromPoint(event.clientX, event.clientY)?.closest<HTMLElement>(PART) ?? undefined;

  figure.tabIndex = 0;
  figure.role = "group";
  figure.ariaLabel = figure.querySelector("strong")?.textContent ?? "";
  // 手指横着划也能逐个看；上下划是翻页，浏览器会收走这次触摸。
  figure.addEventListener("pointermove", (event) => light(figure, under(event)));
  figure.addEventListener("click", (event) => light(figure, under(event)));
  figure.addEventListener("pointerleave", (event) => event.pointerType === "mouse" && light(figure));
  figure.addEventListener("pointercancel", () => light(figure));
  figure.addEventListener("blur", () => light(figure));
  figure.addEventListener("keydown", (event) => {
    if (event.key === "Escape") light(figure);
    const by = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    if (!by) return;
    event.preventDefault();
    const part = parts[Math.min(parts.length - 1, Math.max(0, lit() + by))];
    light(figure, part);
    const tip = part.querySelector<HTMLElement>("[data-tip]")?.dataset.tip;
    tell(() => [...part.innerText.split("\n"), tip].filter(Boolean).join("，"));
  });
}

export function figures() {
  let zoom: HTMLDialogElement | undefined;
  let zoomTitle: HTMLElement | undefined;
  let zoomImg: HTMLImageElement | undefined;
  let zoomNote: HTMLElement | undefined;

  function openZoom(figure: HTMLElement, img: HTMLImageElement) {
    if (!zoom) {
      zoom = document.body.appendChild(document.createElement("dialog"));
      zoom.className = "illustration-zoom";
      const head = zoom.appendChild(document.createElement("div"));
      head.className = "zoom-head";
      zoomTitle = head.appendChild(document.createElement("strong"));
      const close = head.appendChild(document.createElement("button"));
      close.type = "button";
      close.textContent = "关闭";
      close.addEventListener("click", () => zoom!.close());
      const body = zoom.appendChild(document.createElement("div"));
      body.className = "zoom-body";
      zoomImg = body.appendChild(document.createElement("img"));
      zoomNote = zoom.appendChild(document.createElement("p"));
      zoomNote.className = "zoom-note";
      zoom.addEventListener("click", (event) => {
        if (event.target === zoom) zoom!.close();
      });
    }
    zoomTitle!.textContent = figure.querySelector("strong")?.textContent ?? "";
    zoomImg!.src = img.currentSrc || img.src;
    zoomImg!.alt = img.alt;
    zoomImg!.width = img.naturalWidth || img.width;
    zoomImg!.height = img.naturalHeight || img.height;
    const caption = figure.querySelector("figcaption");
    zoomNote!.innerHTML = caption?.innerHTML ?? "";
    zoomNote!.hidden = !caption;
    if (!zoom.open) zoom.showModal();
  }

  function bindIllustration(figure: HTMLElement) {
    if (bound.has(figure)) return;
    const plate = figure.querySelector<HTMLElement>(".plate");
    const img = plate?.querySelector<HTMLImageElement>("img");
    if (!plate || !img) return;
    bound.add(figure);
    const title = figure.querySelector("strong")?.textContent?.trim();
    plate.tabIndex = 0;
    plate.role = "button";
    plate.ariaLabel = `${title ? title + "，" : ""}放大查看原图`;
    plate.addEventListener("click", () => openZoom(figure, img));
    plate.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        openZoom(figure, img);
      }
    });
  }

  onContentUpdated(() => {
    if (zoom?.open) zoom.close();
    document.querySelectorAll<HTMLElement>(".vp-doc figure.diagram").forEach(bind);
    document.querySelectorAll<HTMLElement>(".vp-doc figure.illustration").forEach(bindIllustration);
  });
}
