const KEY = "wiki-opened";

// 打开过的文章，最新的在前，只记在这台设备上。浏览器禁止存储时当作都没打开过。
export function opened(): string[] {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? "[]");
  } catch {
    return [];
  }
}
export function remember(path: string) {
  try {
    localStorage.setItem(KEY, JSON.stringify([path, ...opened().filter((other) => other !== path)]));
  } catch {}
}
