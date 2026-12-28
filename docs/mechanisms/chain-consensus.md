# 出块与终局

> **状态**：现行，授权节点出块（PoA）。转 NPoS 是计划，没有日期  
> **核对**：v602 与主网区块 9,805,628（2026-12-26）
> **相关**：[治理与升级](governance.md)、[谁控制这条链](../analysis/decentralisation.md)

subtensor 由一组获准的节点轮流出块，持币者不能申请加入。名单由管理权限修改。

| 层 | 方案 | 做什么 |
|---|---|---|
| 出块 | Aura | 授权节点按 12 秒时隙轮流出块 |
| 终局 | GRANDPA | 超过三分之二投票权同意后不可回滚 |
| 出块签名 | ML-DSA-44（2026-12-17 起） | 抗量子签名 |
| 智能合约 | Frontier EVM，另有 WASM 合约 | 见 [EVM](evm.md) |

主网区块 9,805,628 的 `Aura.Authorities` 有 20 个授权公钥。名单不标运营方。Blockworks 将节点运营归给 Rao Foundation，并把它和负责社群事务的 Opentensor Foundation 列为两个机构。Own Your Mind 则称节点由 Opentensor Foundation 运行。[^nodes]

## 两种进度

区块浏览器里的最新块和已终局块可能不同。前者回答“节点目前接在哪个分支后面”，后者回答“哪些历史已经得到足够终局票的确认”。

### Aura 按时隙排班

设排班名单按甲、乙、丙、丁排列，期间不换人。从位置 0 开始算，时隙 101 的余数为 `101 mod 4 = 1`，轮到乙。即使乙这一班没出块，时隙 102 仍轮到丙。连续两个区块的高度只差 1，时隙号却可能差 2。用“区块数 × 12 秒”估算时长会有偏差。[^slot]

### GRANDPA 的票可以支持祖先

假设某轮总票重为 12，区块 A 有两个竞争的子块 B、C。没有重复投票，有 6 票预提交给 B，3 票给 C，还有 3 票没投。

<figure class="diagram vote-tree">
  <strong>12 票里，哪 9 票也支持了 A？</strong>
  <div class="ancestor">共同祖先 A　<b>6 + 3 = 9 票</b></div>
  <svg viewBox="0 0 300 40" preserveAspectRatio="none" aria-hidden="true">
    <path d="M75 40V20H225V40M150 20V0" fill="none" stroke="currentColor" stroke-width="2"/>
  </svg>
  <div class="branches"><b>子块 B　6 票</b><b>子块 C　3 票</b></div>
  <div class="ballots" aria-hidden="true"><i></i><i></i><i></i></div>
  <div class="legend"><span>投 B 的 6 票</span><span>投 C 的 3 票</span><span>未投的 3 票</span></div>
  <figcaption>一格代表一票。两支都经过 A，只有 A 超过 8 票。不能把 A 的 9 票再加到 B、C 上。</figcaption>
</figure>

这个算例只演示票如何向共同祖先汇集。完整终局还要满足预投票和轮次条件。主网取样时，`Grandpa.Authorities` 有 20 项、总票重为 20。按超过三分之二计算至少要 14 票重。分母来自 GRANDPA 的带权名单，不能直接套用 Aura 名单的长度。[^finality]

### 用两次读数区分漏块和终局滞后

沿用上面的排班。假设观察的是同一条分支，时隙长度 12 秒，以下高度和时隙均为教学数据。把三个计数器并排记录。[^slot]

| 观察 | 最新高度 | 对应 Aura 时隙 | 已终局高度 | 还没终局的块数 |
|---|---:|---:|---:|---:|
| 甲 | 1,000 | 2,000 | 998 | 2 |
| 乙 | 1,001 | 2,002 | 998 | 3 |
| 丙 | 1,002 | 2,003 | 1,002 | 0 |

<figure class="diagram">
  <strong>时隙走了三步，区块高度只走两步</strong>
  <b>时隙</b>
  <div class="slabs">
    <span class="rest" style="flex-grow: 1" data-k="0"><i>2,000</i></span>
    <span class="rest" style="flex-grow: 1" data-k="1"><i>2,001</i></span>
    <span class="rest" style="flex-grow: 1" data-k="2"><i>2,002</i></span>
    <span class="rest" style="flex-grow: 1" data-k="3"><i>2,003</i></span>
  </div>
  <b>区块高度</b>
  <div class="slabs">
    <span class="paid" style="flex-grow: 1" data-k="0"><i>1,000</i></span>
    <span class="empty" style="flex-grow: 1" data-k="1"><i>空位</i></span>
    <span class="paid" style="flex-grow: 1" data-k="2"><i>1,001</i></span>
    <span class="paid" style="flex-grow: 1" data-k="3"><i>1,002</i></span>
  </div>
  <figcaption>上下同一列是同一步。空位那一步没有区块，高度编号仍然连续。</figcaption>
</figure>

甲到乙，时隙起点相差 24 秒，高度只多 1。这条分支没有时隙 2,001 的块。仅凭这一点无法区分节点没提块和提过的块没留在这条分支。终局高度没变是另一项观察。

乙到丙，只多一个区块，已终局高度却前进四格。较新的块得到终局确认后，通往它的祖先也一并确定。两次采样之间发生了几轮投票，要查投票记录，不能把高度差当成轮数。

如果本地重放的时钟对不上，先核对构建。v602 普通构建的时隙为 12,000 毫秒，端到端测试可选 2,000 毫秒，快速运行时为 250 毫秒。相同的 360 个连续时隙，三种构建下分别是 72 分钟、12 分钟、90 秒。这里算的是时隙起点之间的距离，区块时间戳还要逐块查。[^ticks]

[^ticks]: 源码：[v602 构建特性与时隙长度](https://github.com/RaoFoundation/subtensor/blob/v602/common/src/lib.rs#L177-L206)。

## 与子网共识的区别

一名验证者在某个 Yuma 子网里占 60% 有效质押，另一名占 40%。两人给甲、乙矿工的权重分别是 `(0.8, 0.2)` 和 `(0.2, 0.8)`。按默认门槛，上限为 `(0.8, 0.2)`，后一行被削到 `(0.2, 0.2)`。两列加权和为 0.56 和 0.20，矿工奖励约按 73.68% 与 26.32% 分配。

这里的 60% 足以决定两列的上限，但矿工最终份额还受到另一行影响。这个比例既不增加 Aura 班次，也不增加 GRANDPA 票权。见 [Yuma 的计票步骤](yuma.md#步骤)。

## 历史上的共识

| 时期 | 说明 |
|---|---|
| 2021 年 1 月至 5 月 | 第一条网络 Kusanagi，因共识问题停摆，见 [事件页](../events/2021-05-kusanagi-halt.md) |
| 2021 年 11 月起 | Nakamoto 网络 |
| 2022 年至 2023 年 3 月 | 准备做 Polkadot 平行链，2023 年 1 月拍到插槽，最终以独立链上线[^para] |
| 2023-03-20 起 | Finney，独立 Substrate 链，PoA |

不少媒体介绍里写的 PoW、PoS 或 “Proof of Intelligence”，都不描述现在的出块方式。

### 读取升级前后的名单

v499 的 Aura 接口只表达 sr25519 标识。v500 标签加入多种标识的表示方式，主网随 v501 得到相应代码。真正切换还分别取决于 Aura 时隙和 GRANDPA 名单代号。[^pq]

| 取样项目 | 配置的起点 | 区块 9,805,628 的进度 |
|---|---:|---:|
| Aura 时隙 | 149,795,458 | 149,855,999 |
| GRANDPA 名单代号 | 7 | 10 |

两项在该块都越过了启用起点。若授权列表含旧接口无法表示的标识，兼容接口可能返回空列表。此时应核对新版接口与链上存储，不能凭一次空结果断定无人出块。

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
[^slot]: [源码，v602，`roster_author_account`](https://github.com/RaoFoundation/subtensor/blob/v602/runtime/src/lib.rs#L976-L984)、[容量与每时隙限制](https://github.com/RaoFoundation/subtensor/blob/v602/runtime/src/lib.rs#L805-L823)。
[^finality]: [官方，v602，终局条件](https://github.com/RaoFoundation/subtensor/blob/v602/docs/concepts/chain-consensus.mdx#L13-L27)、[源码，权重列表](https://github.com/RaoFoundation/subtensor/blob/v602/runtime/src/lib.rs#L2819-L2830)。原始论文：[GRANDPA，第 2、3 节](https://arxiv.org/abs/2007.01560)。链上：区块 9,805,628，`Grandpa.Authorities`。
[^pq]: [源码，v499](https://github.com/RaoFoundation/subtensor/blob/v499/runtime/src/lib.rs#L65-L69)、[v500，标识](https://github.com/RaoFoundation/subtensor/blob/v500/runtime/src/lib.rs#L85-L90)、[v500，启用条件](https://github.com/RaoFoundation/subtensor/blob/v500/runtime/src/lib.rs#L2360-L2372)、[v602，查询接口](https://github.com/RaoFoundation/subtensor/blob/v602/runtime/src/lib.rs#L2797-L2831)、[源码，v602，旧接口转换](https://github.com/RaoFoundation/subtensor/blob/v602/runtime/src/authority_codec_migration.rs#L68-L90)。链上：同块读 `AdminUtils.PqAuraFromSlot`、`Aura.CurrentSlot`、`AdminUtils.PqGrandpaFromSetId` 与 `Grandpa.CurrentSetId`。
