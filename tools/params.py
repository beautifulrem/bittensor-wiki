"""从公开节点读取主网和测试网参数，打印对照表。只读，不需要钱包。"""

import asyncio

import bittensor as bt

NETWORKS = ("finney", "test")
SUBTENSOR = [
    "SubnetLimit",
    "NetworkImmunityPeriod",
    "NetworkMinLockCost",
    "NetworkLastLockCost",
    "NetworkLockReductionInterval",
    "NetworkRateLimit",
    "StartCallDelay",
    "TotalNetworks",
    "TotalIssuance",
    "TaoWeight",
    "StakeThreshold",
    "MaxMechanismCount",
    "MaxEpochsPerBlock",
    "SubnetMovingAlpha",
    "EmissionBarRank",
    "EmissionGateExponent",
    "EmissionGateBar",
    "FlowPriceMaturityLambda",
    "FlowMaturityRate",
    "FlowDecayRate",
    "FlowGateEnabled",
    "PoolLiquidityTaxBps",
    "MaturityRate",
    "UnlockRate",
    "SubnetEmissionWeightsRateLimit",
    "BasketTradingEnabled",
    "BasketConcentrationCap",
    "BasketDailyTurnoverCap",
    "BasketLiquidityCap",
    "BasketTradeMaxSlippageBps",
    "GammaEnabled",
    "MaxDelegateTake",
    "TxDelegateTakeRateLimit",
    "AdminFreezeWindow",
    "OwnerHyperparamRateLimit",
]
LENDING = [
    "IsShortingEnabled",
    "IsLongingEnabled",
    "IsBuyLongingEnabled",
    "LendingParamsStore",
    "ShortParamsStore",
    "LongParamsStore",
    "MaxPositionsPerHolderStore",
]


async def read_network(name):
    async with bt.Client(network=name) as client:

        async def read(pallet, item):
            try:
                value = await asyncio.wait_for(client.query(getattr(pallet, item)), 25)
            except (AttributeError, TimeoutError, bt.BittensorError) as error:
                # 某一项改名或删除时，其余照常打印
                return item, f"读取失败：{type(error).__name__}"
            if isinstance(value, dict) and set(value) == {"bits"}:
                # 定点数的小数位因存储项而异，两种都给出
                bits = value["bits"]
                return (
                    item,
                    f"bits={bits} /2^64={bits / 2**64:.6g} /2^32={bits / 2**32:.6g}",
                )
            return item, str(value)

        block = await client.block()
        rows = await asyncio.gather(
            *(read(bt.storage.SubtensorModule, item) for item in SUBTENSOR),
            *(read(bt.storage.Lending, item) for item in LENDING),
        )
        return {"区块": str(block), **dict(rows)}


async def main():
    mainnet, testnet = await asyncio.gather(*map(read_network, NETWORKS))
    for item, value in mainnet.items():
        print(f"{item}\n  主网    {value}\n  测试网  {testnet[item]}")


asyncio.run(main())
