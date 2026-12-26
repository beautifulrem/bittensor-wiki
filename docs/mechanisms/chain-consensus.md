# 出块与终局

> **状态**：现行，授权节点出块（PoA）。转 NPoS 是计划，没有日期  
> **核对**：v602 与官方文档，2026-12-24  
> **相关**：[治理与升级](governance.md)、[谁控制这条链](../analysis/decentralisation.md)

subtensor 由一组获准的节点轮流出块，持币者不能申请加入。名单由管理权限修改。

| 层 | 方案 | 做什么 |
|---|---|---|
| 出块 | Aura | 授权节点按 12 秒时隙轮流出块 |
| 终局 | GRANDPA | 超过三分之二投票权同意后不可回滚 |
| 出块签名 | ML-DSA-44（2026-12-17 起） | 抗量子签名 |
| 智能合约 | Frontier EVM，另有 WASM 合约 | 见 [EVM](evm.md) |

2026-12-26，主网区块 9,805,343 的 `Aura.Authorities` 有 20 个授权公钥。名单不标运营方。Blockworks 将节点运营归给 Rao Foundation，并把它和负责社群事务的 Opentensor Foundation 列为两个机构。Own Your Mind 则称节点由 Opentensor Foundation 运行。[^nodes]

<figure class="diagram objects sequence">
  <strong>一个区块从产生到确定</strong>
  <div>
    <span><i data-art="clock" aria-hidden="true"></i><b>Aura 排班</b>分配出块时隙</span>
    <span><i data-art="layers" aria-hidden="true"></i><b>授权节点</b>提出区块</span>
    <span><i data-art="shield" aria-hidden="true"></i><b>GRANDPA</b>投票确定终局</span>
  </div>
  <figcaption>终局需要超过三分之二的投票权同意。矿工评分由另一套共识处理。</figcaption>
</figure>

## 与子网共识的区别

Yuma 决定矿工和验证者怎么分钱，不参与出块。一个子网里 51% 的质押可以操纵该子网的收入，但不能改写区块。反过来，掌握出块节点的人可以拒绝打包交易。

## 历史上的共识

| 时期 | 说明 |
|---|---|
| 2021 年 1 月至 5 月 | 第一条网络 Kusanagi，因共识问题停摆，见 [事件页](../events/2021-05-kusanagi-halt.md) |
| 2021 年 11 月起 | Nakamoto 网络 |
| 2022 年至 2023 年 3 月 | 准备做 Polkadot 平行链，2023 年 1 月拍到插槽，最终以独立链上线[^para] |
| 2023-03-20 起 | Finney，独立 Substrate 链，PoA |

不少媒体介绍里写的 PoW、PoS 或 “Proof of Intelligence”，都不描述现在的出块方式。

## NPoS 计划

官方文档的说法是“大致在未来一年内”转为提名权益证明，并注明这是估计。2026 年 12 月 Const 公开说过，要在 2027 年让子网和验证者参与投票。[^votes] 这是治理投票的设想，与出块方式是两件事。在链上启用之前，这条链仍是 PoA。

## 自己跑节点

节点能验证区块、转发交易、提供 RPC，没有收益。

| | 轻节点 | 归档节点 |
|---|---|---|
| 磁盘 | 约 128 GB | 3.5 TB 以上，持续增长 |
| 同步 | 几分钟 | 数天 |
| 能查的历史 | 约最近 300 块 | 全部 |
| 最低配置 | 4 核、16 GB 内存、NVMe | 同左 |

端口：30333 对外开放，9944（RPC）留在本机。公共节点对每个 IP 限速约每秒一次请求，跑验证者应当自建轻节点。

```bash
git clone https://github.com/RaoFoundation/subtensor.git && cd subtensor
docker compose up -d mainnet-lite
```

运行时升级由链自动应用，不用重启。节点程序本身仍要跟着版本更新，太旧会跟不上链。

公共端点：主网 `wss://entrypoint-finney.opentensor.ai:443`，归档 `wss://archive.chain.opentensor.ai:443`，测试网 `wss://test.finney.opentensor.ai:443`。

## 来源

- 官方：[Chain consensus](https://www.bittensor.com/docs/concepts/chain-consensus)，[Running a node](https://www.bittensor.com/docs/guides/running-a-node)，[Post-quantum security](https://www.bittensor.com/docs/guides/post-quantum)

[^nodes]: 三方：[Blockworks 2026-08-24 披露文件](https://blockworks.com/token-transparency/filing/bittensor/36fb9bbe-f1ed-481c-895d-51d4e00464fb)，[Own Your Mind](https://ownyourmind.ai/projects/bittensor)，2026-12 查阅。官方共识文档没有写数量和运营方。
[^votes]: 三方，单一来源：[Bittensor Daily 2026-12-19](http://www.1t1b.ai/2026-12-19)，社群消息整理。
[^para]: 三方：[parachains.info](https://parachains.info/details/bittensor)，[Messari](https://messari.io/report/state-of-polkadot-q1-2023)。
