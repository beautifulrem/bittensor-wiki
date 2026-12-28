import { readFileSync } from "node:fs";
import { join } from "node:path";

export interface Facts {
  block: string; // 首页快照的区块
  checked: string; // 参数核对的区块
  version: string;
  date: string;
}
declare const data: Facts;
export { data };

const [snapshot, parameters] = ["theme/network.json", "../mechanisms/parameters.md"].map((path) =>
  join(import.meta.dirname, path),
);

// 页脚的版本和区块取自快照与参数页，不另外维护一份。
export default {
  watch: [snapshot, parameters],
  load(): Facts {
    const [, checked, version, date] = readFileSync(parameters, "utf8").match(/主网 ([\d,]+).*?(v\d+)（([\d-]{10})/)!;
    const { block } = JSON.parse(readFileSync(snapshot, "utf8"));
    return { block: block.toLocaleString("en-US"), checked, version, date };
  },
};
