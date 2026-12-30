# 单区块发行与注资对账

> **状态**：历史快照，所有金额均为链上读数或按读数精确复算<br>
> **核对**：Finney 主网区块 9,805,628（2026-12-26 07:59:48 UTC，运行时 `v602`）<br>
> **相关**：[发行与减半](../mechanisms/issuance.md)、[子网份额](../mechanisms/subnet-share.md)、[alpha 与兑换池](../mechanisms/alpha-pool.md)、[参数速查](../mechanisms/parameters.md)

Finney 主网区块 `9,805,628`（2026 年 12 月 26 日，运行时 `v602`）单块新增发行计数 `500,000,000 rao`（`0.5 TAO`），全网非根子网实收配池注资 `209,393,681 rao` 与协议自动买入 `290,606,230 rao`，定点取整尾差为 `89 rao`。该高度排放份额第一的 [SN51 Lium](../subnets/lium.md) 共分得 `68,747,640 rao`（约 `0.0687 TAO`），其中 `76.59%` 经由协议自动买入路径入账。

## 总发行增量与双账本恒等式

`SubtensorModule.TotalIssuance` 从区块 `9,805,627` 到 `9,805,628` 净增 `500,000,000 rao`，即 `0.5 TAO`。同一高度下，将余额模块总发行量（`Balances.TotalIssuance`）、子网模块累计销毁量（`TotalTaoBurned`）与历史记账差额（`IssuanceAccountingGap`）三项相加，结果精确等于 `SubtensorModule.TotalIssuance`。这组读数直接验证了 [两本发行账](../mechanisms/issuance.md#子网模块与余额模块的双发行账本) 的恒等关系。

`TotalIssuance` 的相邻块差值反映**净增量**。区块 `9,805,628` 处于 `Burn` 模式，净增量与出块铸币公式一致；若换到启用 `Recycle`（回收抵扣发行计数）的历史区段，仅把相邻两块的 `TotalIssuance` 相减会漏掉当块回收冲抵的数额。

## 配池注资与协议买入拆分

| 链上入账字段 | 全网非根子网合计（rao） | 其中 SN51（rao） |
|---|---:|---:|
| 直接注入定价储备的 TAO（`SubnetTaoInEmission`） | 209,393,681 | 16,095,268 |
| 协议买入 alpha 实付的 TAO（`SubnetExcessTao`） | 290,606,230 | 52,652,372 |
| 两项合计 | 499,999,911 | 68,747,640 |

<figure class="diagram">
  <strong>区块 9,805,628 非根子网 TAO 的配池与买入占比</strong>
  <div class="slabs">
    <span class="rest" style="flex-grow: 41.88"><i>配池<b>41.88%</b></i></span>
    <span class="paid" style="flex-grow: 58.12"><i>协议买入<b>58.12%</b></i></span>
  </div>
  <figcaption>分母为全网 <code>SubnetTaoInEmission</code> 与 <code>SubnetExcessTao</code> 两项之和（499,999,911 rao）；单看 SN51，本块分到的 TAO 中约 76.59% 走协议买入。</figcaption>
</figure>

“协议买入”（`SubnetExcessTao`）是底层链拿该块分给子网的超额 TAO，自动到该子网兑换池内买入 alpha 并拨入参与者奖励池，与外部客户支付的算力租用收入分属两套独立账目。不能把 SN51 在这一块收到的 `0.06874764 TAO` 当作机房营业收入，也不能假定后续区块的配池与买入比例固定不变。

## 89 rao 取整尾差的排查边界

拿全网发行计数增量减去非根子网两项字段之和，得到 `500,000,000 − 499,999,911 = 89 rao`。排查这类百 rao 量级的尾差时，依次检查三处边界：

1. 核对活跃编号集合：脚本从 `NetworksAdded` 动态读取该块真实存在的非根子网列表，不能直接拿名额上限 `160` 代替；若对账区间恰好跨过新子网注册或旧子网淘汰块，前后两块须分别取集合。
2. 核对池外暂存储备：池权重触及边界时，新增配池资金可能暂存在 `Swap.BalancerTaoReservoir` 延后入池。实测该块与上一块同一批编号的 `BalancerTaoReservoir` 合计均为 `0`，可排除暂存池净变动。
3. 核对定点取整与实付差额：`run_coinbase` 将定点小数折算为整数 `rao` 分配，协议买入按兑换池实际扣款额记入 `SubnetExcessTao`，未用尽的零头按当期移除模式（销毁）处理。仅凭汇总存储项无法把 `89 rao` 逐网拆分到具体哪一步截断，也不能把同块发生的用户交易费或其它销毁混入这笔尾差。[^ledger]

## 公开归档节点复算脚本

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
