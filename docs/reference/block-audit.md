# 用一个区块对账

> **状态**：历史快照，所有金额均为链上读数或按读数精确复算<br>
> **核对**：Finney 主网区块 9,805,628（2026-12-26 07:59:48 UTC，运行时 `v602`）<br>
> **相关**：[发行与减半](../mechanisms/issuance.md)、[子网份额](../mechanisms/subnet-share.md)、[alpha 与兑换池](../mechanisms/alpha-pool.md)、[参数速查](../mechanisms/parameters.md)

单看兑换池边际价格，算不出一个子网在单个区块里实际分到了多少 TAO。本页以排放第一的 [SN51 Lium](../subnets/lium.md) 为样本，把区块 `9,805,628` 的总发行增量、配池注资与协议自动买入放到同一张账表上核平。全篇先按整数 `rao` 逐项相加，最后再折算成 TAO。

## 先核发行量

`SubtensorModule.TotalIssuance` 从区块 `9,805,627` 到 `9,805,628` 净增 `500,000,000 rao`，即 `0.5 TAO`。同一高度下，将余额模块总发行量（`Balances.TotalIssuance`）、子网模块累计销毁量（`TotalTaoBurned`）与历史记账差额（`IssuanceAccountingGap`）三项相加，结果分毫不差地等于 `SubtensorModule.TotalIssuance`。这组读数直接验证了 [两本发行账](../mechanisms/issuance.md#同名的两本账) 的恒等关系。

`TotalIssuance` 的相邻块差值反映**净增量**。区块 `9,805,628` 处于 `Burn` 模式，净增量与出块铸币公式一致；若换到启用 `Recycle`（回收抵扣发行计数）的历史区段，仅把相邻两块的 `TotalIssuance` 相减会漏掉当块回收冲抵的数额。

## 再把两条路径分开

| 链上入账字段 | 全网非根子网合计（rao） | 其中 SN51（rao） |
|---|---:|---:|
| 直接注入定价储备的 TAO（`SubnetTaoInEmission`） | 209,393,681 | 16,095,268 |
| 协议买入 alpha 实付的 TAO（`SubnetExcessTao`） | 290,606,230 | 52,652,372 |
| 两项合计 | 499,999,911 | 68,747,640 |

<figure class="diagram">
  <strong>本块进入池子的 TAO，按两条路径分</strong>
  <div class="slabs">
    <span class="rest" style="flex-grow: 41.88"><i>配池<b>41.88%</b></i></span>
    <span class="paid" style="flex-grow: 58.12"><i>协议买入<b>58.12%</b></i></span>
  </div>
  <figcaption>分母为上表全网两项之和。单看 SN51，本块分到的 TAO 中约 76.59% 走了协议买入路径。</figcaption>
</figure>

表中的“协议买入”是底层链拿该块分给子网的超额 TAO，自动到该子网兑换池内买入 alpha 并拨入参与者奖励池，与外部租户掏钱租用 GPU 完全是两码事。不能把 SN51 在这一块收到的 `0.06874764 TAO` 当作机房营业收入，也不能假定后续区块的配池与买入比例固定不变。

## 还差 89 rao

拿全网发行计数增量减去非根子网两项字段之和，得到 `500,000,000 − 499,999,911 = 89 rao`。排查这类百 rao 量级的尾差时，依次检查三处边界：

1. 核对活跃编号集合：脚本从 `NetworksAdded` 动态读取该块真实存在的非根子网列表，不能直接拿名额上限 `160` 代替；若对账区间恰好跨过新子网注册或旧子网淘汰块，前后两块须分别取集合。
2. 核对池外暂存储备：池权重触及边界时，新增配池资金可能暂存在 `Swap.BalancerTaoReservoir` 延后入池。实测该块与上一块同一批编号的 `BalancerTaoReservoir` 合计均为 `0`，可排除暂存池净变动。
3. 核对定点取整与实付差额：`run_coinbase` 将定点小数折算为整数 `rao` 分配，协议买入按兑换池实际扣款额记入 `SubnetExcessTao`，未用尽的零头按当期移除模式（销毁）处理。仅凭汇总存储项无法把 `89 rao` 逐网拆分到具体哪一步截断，也不能把同块发生的用户交易费或其它销毁混入这笔尾差。[^ledger]

## 用公开归档节点复算

将下述脚本保存为 `audit.py`，执行 `uv run --no-project --with bittensor==11.3.17 python audit.py` 即可免钱包复现全部读数（须连接保留历史状态的 `archive` 归档节点，普通剪枝节点无法查询旧块状态）：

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

脚本前两行数值输出应分别为 `500000000` 和 `0`；随后四行依次对应本块配池注资、本块协议买入、上一块暂存储备和本块暂存储备，每行三个数分别为区块高度、全网非根合计与 SN51 单网读数。网络请求虽按 48 个子网分批发送，但每次调用都显式锁定了 `block=height`，不会混入查询耗时期间新出区块的状态。

[^ledger]: 源码：[v602 协议买入并记录实付成交额](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/run_coinbase.rs#L180-L213)、[配池流动性调整](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/run_coinbase.rs#L240-L270)、[v602 `adjust_protocol_liquidity`](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/swap/src/pallet/impls.rs#L111-L184)、[储备与实付买入入账口径](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/run_coinbase.rs#L272-L306)。官方：[Python SDK 历史高度快照读取](https://www.bittensor.com/docs/concepts/client)。脚本基于核对时使用的 `bittensor==11.3.17`。
