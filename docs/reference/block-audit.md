# 用一个区块核对发行与去向

> **状态**：历史快照，所有金额均为链上读数或按读数计算
> **核对**：Finney 区块 9,805,628，2026-12-26 07:59:48 UTC，运行时 v602
> **相关**：[发行与减半](../mechanisms/issuance.md)、[子网份额](../mechanisms/subnet-share.md)、[兑换池](../mechanisms/alpha-pool.md)、[参数速查](../mechanisms/parameters.md)

只读一个价格，很难知道一个子网实际得到了什么。以 SN51 为例，把这一块的发行、协议买入和新增储备放到同一张账上。以下全部按整数 rao 相加，最后才换成 TAO。

## 先核发行量

`SubtensorModule.TotalIssuance` 从区块 9,805,627 到下一块增加 500,000,000 rao，即 0.5 TAO。同时把余额模块发行量、累计销毁和历史差额相加，恰好等于子网模块的发行计数。这是[两本账](../mechanisms/issuance.md#同名的两本账)的一次实际核对。

发行计数的变化是**净变化**。这个区块采用 Burn，计数增量与发行公式相符。换到有回收的时期，只看相邻两块之差会漏掉被扣回去的部分。

## 再把两条路径分开

| 项目 | 所有非根子网合计 | 其中 SN51 |
|---|---:|---:|
| 新增到定价储备的 TAO，`SubnetTaoInEmission` | 209,393,681 | 16,095,268 |
| 协议买入已支付的 TAO，`SubnetExcessTao` | 290,606,230 | 52,652,372 |
| 两项之和 | 499,999,911 | 68,747,640 |

<figure class="diagram">
  <strong>本块进入池子的 TAO，按两条路径分</strong>
  <div class="slabs">
    <span class="rest" style="flex-grow: 41.88"><i>配池<b>41.88%</b></i></span>
    <span class="paid" style="flex-grow: 58.12"><i>协议买入<b>58.12%</b></i></span>
  </div>
  <figcaption>分母为上表两项之和。SN51 的占比另算，其中约 76.59% 走了协议买入。</figcaption>
</figure>

这两列里的“协议买入”是链用本块分到的 TAO 到池里购买 alpha。它和用户购买 GPU 时间是两种活动。不能把 SN51 这一块的 0.06874764 TAO 算成服务器租金，也不能据此推断它下一块会收到同样的数量。

## 还差 89 rao

用发行计数增量减去两个字段之和，得到 `500,000,000 − 499,999,911 = 89`。核对这种差额时先看三件事。

1. **编号集合。** 本例从 `NetworksAdded` 读取实际存在的非根子网，不能用名额上限代替子网数。跨越注册或注销块时，前后要分别取集合。
2. **暂存余额。** 权重越界的新增储备可能延后入池。本例同一批编号在前后两块的 `Swap.BalancerTaoReservoir` 合计都为零，可以排除这批编号的 TAO 暂存余额净变化。
3. **实际执行。** 代码把分数金额转成整数，买入按实际支付量入账，剩余的发行额度按移除模式处理。仅凭上表不能把 89 rao 逐笔归因，也不能把全块的销毁量都归到这笔差额。[^ledger]

## 用公开节点复算

将下面的代码保存为 `audit.py`，执行 `uv run --no-project --with bittensor==11.3.17 python audit.py`。不需要钱包。归档节点保留旧状态，普通轻节点可能已经查不到这两个块。

```python
import asyncio
import bittensor as bt

async def audit():
    block = 9_805_628
    s = bt.storage.SubtensorModule
    async with bt.Client(network="archive") as client:
        current = await client.at(block)
        before = await client.at(block - 1)
        print(await current.query(bt.storage.System.LastRuntimeUpgrade))
        issued = await current.query(s.TotalIssuance)
        earlier = await before.query(s.TotalIssuance)
        print("发行计数增量", issued - earlier)
        balance = await current.query(bt.storage.Balances.TotalIssuance)
        burned = await current.query(s.TotalTaoBurned)
        gap = await current.query(s.IssuanceAccountingGap)
        print("对账差额", issued - balance - burned - gap)

        networks = await current.query_map(s.NetworksAdded)
        ids = sorted(n for n, exists in networks if exists and n)
        for field, height in [
            (s.SubnetTaoInEmission, block),
            (s.SubnetExcessTao, block),
            (bt.storage.Swap.BalancerTaoReservoir, block - 1),
            (bt.storage.Swap.BalancerTaoReservoir, block),
        ]:
            amounts = []
            for start in range(0, len(ids), 48):
                keys = [[n] for n in ids[start:start + 48]]
                batch = await client.query_batch(field, keys, block=height)
                amounts.extend(batch)
                await asyncio.sleep(1)
            total = sum(v or 0 for v in amounts)
            print(height, total, dict(zip(ids, amounts))[51])

asyncio.run(audit())
```

前两项数值输出应为 500000000 和 0。之后四行依次是本块配池、本块协议买入、上块暂存余额、本块暂存余额。每行三列是区块号、全部合计和 SN51。网络请求按批次分开，但每次都指定高度，不会把几次查询期间的新块混进来。

[^ledger]: 源码：[v602 买入并记实际成交](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/run_coinbase.rs#L180-L213)、[再调整流动性](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/run_coinbase.rs#L240-L270)、[v602 `adjust_protocol_liquidity`](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/swap/src/pallet/impls.rs#L111-L184)、[储备和实际买入的入账口径](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/run_coinbase.rs#L272-L306)。官方：[SDK 快照读取](https://www.bittensor.com/docs/concepts/client)。脚本使用核对时的 Python SDK 11.3.17，字段和计量以该高度为准。
