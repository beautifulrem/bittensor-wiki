"""读取全网各子网机制 0 的矿工激励，写成首页用的快照。只读，不需要钱包。"""

import asyncio
import json
from pathlib import Path

import bittensor as bt

STORAGE = bt.storage.SubtensorModule
OUTPUT = Path(__file__).parent.parent / "docs/.vitepress/theme/network.json"


async def main():
    async with bt.Client(network="finney") as client:
        limit = asyncio.Semaphore(32)

        async def query(item, *keys):
            async with limit:
                return await client.query(
                    getattr(STORAGE, item), list(keys), block=block
                )

        async def read(netuid):
            incentive, coldkey, *minted = await asyncio.gather(
                query("Incentive", netuid),
                query("SubnetOwner", netuid),
                query("SubnetTaoInEmission", netuid),
                query("SubnetExcessTao", netuid),
            )
            total = sum(incentive)
            if not total:
                return None
            hotkeys = await query("OwnedHotkeys", coldkey)
            uids = await asyncio.gather(
                *(query("Uids", netuid, key) for key in hotkeys)
            )
            return {
                "netuid": netuid,
                "name": names.get(netuid, ""),
                "uids": len(incentive),
                # 每天分到的 TAO，按这个区块的速度折算
                "tao": round(sum(map(int, minted)) * 7200 / 1e9, 2),
                # 归子网主名下的 UID，它们拿到的激励会被销毁或回收
                "owned": sorted(uid for uid in uids if uid is not None),
                # 只存非零项：[UID, 占本子网激励的万分比]
                "paid": [
                    [uid, round(value / total * 10000, 1)]
                    for uid, value in enumerate(incentive)
                    if value
                ],
            }

        # 所有读数取自同一个区块，否则激励和席位归属可能对不上。
        block = await client.block()
        added, names = await asyncio.gather(
            client.query_map(STORAGE.NetworksAdded, block=block),
            client.subnets.subnet_names(),
        )
        netuids = sorted(netuid for netuid, exists in added if exists and netuid)
        rows = await asyncio.gather(*map(read, netuids))
        subnets = [row for row in rows if row]
        snapshot = {"block": block, "total": len(netuids), "subnets": subnets}
        OUTPUT.write_text(
            json.dumps(snapshot, ensure_ascii=False, separators=(",", ":")) + "\n"
        )
        print(f"区块 {block}，{len(netuids)} 个子网，{len(subnets)} 个有激励")


asyncio.run(main())
