// 从公开节点订阅主网：新区块，以及哪个子网刚完成结算。只读，不需要钱包。

const NODE = "wss://entrypoint-finney.opentensor.ai:443";
// 存储键前缀：SubtensorModule 加存储项名，两段都是 twox128
const PALLET = "0x658faa385070e074c85bf6b568cf0555";
const SETTLED = PALLET + "90a5927434316ff88c68f65cd390bb70"; // LastMechansimStepBlock
const INCENTIVE = PALLET + "89c69c2c416b8105d37501394f4de849"; // Incentive

const bytes = (hex: string) => Uint8Array.from(hex.slice(2).match(/../g) ?? [], (pair) => parseInt(pair, 16));
const key = (prefix: string, netuid: number) =>
  prefix + [netuid & 255, netuid >> 8].map((n) => n.toString(16).padStart(2, "0")).join("");

// SCALE 编码的 Vec<u16>：开头是紧凑整数写的长度，后面每个数占两个字节
export function shares(hex: string) {
  const data = bytes(hex);
  const skip = [1, 2, 4][data[0] & 3];
  const view = new DataView(data.buffer, skip);
  return Array.from({ length: view.byteLength / 2 }, (_, i) => view.getUint16(i * 2, true));
}

interface Handlers {
  block(height: number): void;
  settled(netuid: number, incentive: number[]): void;
  closed(): void;
}

export function follow(netuids: number[], handlers: Handlers) {
  const socket = new WebSocket(NODE);
  const waiting = new Map<number, (result: any) => void>();
  let id = 0;
  let first = true;
  function ask(method: string, params: unknown[]) {
    socket.send(JSON.stringify({ jsonrpc: "2.0", id: ++id, method, params }));
    return new Promise<any>((resolve) => waiting.set(id, resolve));
  }
  socket.onopen = () => {
    ask("chain_subscribeNewHeads", []);
    ask("state_subscribeStorage", [netuids.map((netuid) => key(SETTLED, netuid))]);
  };
  socket.onclose = handlers.closed;
  socket.onmessage = async ({ data }) => {
    const { id, result, method, params } = JSON.parse(data);
    if (id) {
      waiting.get(id)?.(result);
      waiting.delete(id);
    } else if (method === "chain_newHead") {
      handlers.block(parseInt(params.result.number, 16));
    } else if (first) {
      first = false; // 第一条推送是各子网的现状，不是新的结算
    } else {
      for (const [changed] of params.result.changes) {
        const [low, high] = bytes("0x" + changed.slice(-4));
        const netuid = low + high * 256;
        const value = await ask("state_getStorage", [key(INCENTIVE, netuid), params.result.block]);
        if (value) handlers.settled(netuid, shares(value));
      }
    }
  };
  return () => {
    socket.onclose = null;
    socket.close();
  };
}
