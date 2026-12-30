<script setup lang="ts">
import VoteLab from "../.vitepress/theme/VoteLab.vue"
</script>

# 出块与终局

> **状态**：现行采用授权节点出块（PoA）；切换 NPoS 尚无排期<br>
> **核对**：v602 与主网区块 9,805,628（2026-12-26）<br>
> **相关**：[治理与升级](governance.md)、[链级权限与质押集中度](../analysis/decentralisation.md)

subtensor 底层采用双层链级共识，由授权节点轮转出块（Aura）配合拜占庭容错投票终局（GRANDPA）：出块节点白名单由管理权限（`sudo`）维护，外部持币账户无法通过质押自行申请加入出块队列。

| 共识层级 | 采用方案 | 核心职责 |
|---|---|---|
| 出块 | Aura | 授权节点按 12 秒时隙轮流出块 |
| 终局 | GRANDPA | 超过三分之二投票权同意后不可回滚 |
| 出块签名 | ML-DSA-44（2026-12-17 起） | 抗量子签名 |
| 智能合约 | Frontier EVM（另挂载 `pallet-contracts`） | EVM 开放使用，见 [EVM](evm.md) |

主网区块 9,805,628 的 `Aura.Authorities` 共有 20 个授权公钥，链上名单不记录运营主体。Blockworks 将节点运营归给 Rao Foundation，并把它和负责社群事务的 Opentensor Foundation 列为两个机构；Own Your Mind 则沿用旧名称节点由 Opentensor Foundation 运行（现行仓库与官方文档统称 Rao Foundation）。[^nodes]

## 两种进度

区块浏览器展示的最新区块高度与已终局高度未必相同：最新高度是当前节点追随的最长分支末端，已终局高度则标记已集齐三分之二以上终局投票、不可回滚的最新祖先区块。

### Aura 按时隙排班

设排班名单按甲、乙、丙、丁固定排列（从位置 0 起算），时隙 101 的余数为 `101 mod 4 = 1`，轮到乙出块；即使乙在该时隙漏块，时隙 102 仍顺延轮到丙。因此连续两个区块的高度仅相差 1，对应的时隙号却可能相差 2，直接按“区块数 × 12 秒”折算真实历时会出现偏差。[^slot]

### GRANDPA 的票可以支持祖先

假设某轮总票重为 12，区块 A 有两个竞争的子块 B、C。没有重复投票，有 6 票预提交给 B，3 票给 C，还有 3 票没投。

<VoteLab />

算例仅展示投票向共同祖先收敛的树形规则，实际终局还须满足 GRANDPA 预投票与预提交轮次一致性。主网取样时 `Grandpa.Authorities` 共 20 个席位、总票重为 20，达成严格超三分之二多数至少需要 14 票重（分母取自 GRANDPA 带权授权集，不能直接套用 Aura 出块名单长度）。[^finality]

Aura 出块与 GRANDPA 终局分属两套独立流程：若同时有 7 个及以上 GRANDPA 节点离线（在线票重不足 14），GRANDPA 无法凑够三分之二多数，已终局高度会停滞不前，但其余在线的 Aura 节点仍会按各自分配的时隙继续出块，拉长未终局区块队列；极端故障下需由 `Root`（管理密钥）强制变更 GRANDPA 授权集恢复终局。

<figure class="illustration">
  <strong>Aura 时隙轮转出块与 GRANDPA 祖先终局</strong>
  <span class="plate"><img src="/images/aura-grandpa-finality.webp" alt="上层为 20 个 PoA 授权节点的 Aura 12 秒时隙轮转出块流水线（ML-DSA-44 抗量子签名，离线节点触发空时隙漏块、下一时隙顺延推进最新高度）；下层为独立的 GRANDPA 拜占庭容错投票层（总票重 20，集齐至少 14 票严格超三分之二多数后一次性确认整条祖先链终局，若 7 席及以上离线则终局暂停而出块照常继续）。" width="1536" height="864" loading="lazy" decoding="async" /></span>
  <figcaption>Aura 按固定 12 秒时隙轮转推进最新区块高度，GRANDPA 另行收集严格超三分之二票重（主网至少 <code>14 / 20</code>）一次性确认祖先链终局。</figcaption>
</figure>

### 用两次读数区分漏块和终局滞后

沿用四节点轮转排班，假设观察同一条分支且时隙长度 12 秒，三次观测点（均为教学设定值）的最新高度、时隙号与已终局高度如下：[^slot]

| 观察 | 最新高度 | 对应 Aura 时隙 | 已终局高度 | 待终局区块数 |
|---|---:|---:|---:|---:|
| 甲 | 1,000 | 2,000 | 998 | 2 |
| 乙 | 1,001 | 2,002 | 998 | 3 |
| 丙 | 1,002 | 2,003 | 1,002 | 0 |

<figure class="diagram">
  <strong>四时隙内的漏块（时隙 2,001）与终局高度追平</strong>
  <b>时隙</b>
  <div class="slabs">
    <span class="rest" style="flex-grow: 1" data-k="0"><i>2,000</i></span>
    <span class="rest" style="flex-grow: 1" data-k="1"><i>2,001</i></span>
    <span class="rest" style="flex-grow: 1" data-k="2"><i>2,002</i></span>
    <span class="rest" style="flex-grow: 1" data-k="3"><i>2,003</i></span>
  </div>
  <b>区块高度</b>
  <div class="slabs">
    <span class="said" style="flex-grow: 1" data-k="0"><i>1,000</i></span>
    <span class="empty" style="flex-grow: 1" data-k="1"><i>空位</i></span>
    <span class="said" style="flex-grow: 1" data-k="2"><i>1,001</i></span>
    <span class="said" style="flex-grow: 1" data-k="3"><i>1,002</i></span>
  </div>
  <b>已终局高度</b>
  <div class="slabs">
    <span class="paid" style="flex-grow: 3" data-k="0 1 2"><i>998</i></span>
    <span class="paid" style="flex-grow: 1" data-k="3"><i>1,002</i></span>
  </div>
  <figcaption>上下同一列对应同一时刻，甲、乙、丙分别在第一、三、四列读取链上高度。</figcaption>
</figure>

从采样甲到采样乙，时隙起点推进 24 秒而区块高度仅加 1，表明当前主分支缺失时隙 `2,001` 的区块；仅凭当前分支读数无法区分该时隙是轮值节点未出块，还是所产区块落在了未被采纳的分叉支链上，同时已终局高度暂未推进。

从采样乙到采样丙，出块高度仅增加 1 块，已终局高度却一次推进 4 块：一旦较新的区块取得终局确认，其整条祖先链一并终局；两次采样间隔内的实际投票轮次数须读取 GRANDPA 轮次状态，不能用终局高度差直接代替。

若本地重放时隙与墙钟时间不符，应先核对编译特性：`v602` 标准构建的时隙长度为 `12,000` 毫秒，端到端测试特性可选 `2,000` 毫秒，`fast-runtime` 快速构建则为 `250` 毫秒（同为 360 个连续时隙，三种构建分别耗时 72 分钟、12 分钟与 90 秒；此处度量时隙理论起点间距，单块精确出块时刻仍须逐块读取时间戳）。[^ticks]

[^ticks]: 源码：[v602 构建特性与时隙长度](https://github.com/RaoFoundation/subtensor/blob/v602/common/src/lib.rs#L177-L206)。

## 与子网共识的区别

两席验证者在某个 Yuma 子网里分别占 60% 与 40% 有效质押，给甲、乙矿工提交的权重依次为 `(0.8, 0.2)` 和 `(0.2, 0.8)`。按默认门槛，共识上限为 `(0.8, 0.2)`，后一行被削到 `(0.2, 0.2)`；两列加权和分别为 0.56 和 0.20，矿工奖励约按 73.68% 与 26.32% 分配。

这里的 60% 足以决定两列的上限，但矿工最终份额还受到另一行影响。这个比例既不增加 Aura 班次，也不增加 GRANDPA 票权。见 [Yuma 的计票步骤](yuma.md#步骤)。

## 历史上的共识

| 时期 | 说明 |
|---|---|
| 2021 年 1 月至 5 月 | 第一条网络 Kusanagi，因共识问题停摆，见 [事件页](../events/2021-05-kusanagi-halt.md) |
| 2021 年 11 月起 | Nakamoto 网络 |
| 2022 年至 2023 年 3 月 | 准备做 Polkadot 平行链，2023 年 1 月以 76,148 DOT 拍下第 36 次拍卖插槽，最终放弃接入改走独立链[^para] |
| 2023-03-20 起 | Finney，独立 Substrate 链，PoA |

外部通俗报道常将 Bittensor 底层共识误称为 PoW、PoS 或所谓 “Proof of Intelligence”，均不反映现行 Finney 链的 PoA 出块与 GRANDPA 终局机制。

### 后量子切换前后的名单接口

`v499` 的 Aura 运行时接口仅支持 `sr25519` 公钥标识；`v500` 标签新增多算法公钥枚举并在 `v501` 部署上主网，后量子出块与终局签名何时启用，则分别由 Aura 切换时隙与 GRANDPA 授权集代号控制：[^pq]

| 取样项目 | 配置的起点 | 区块 9,805,628 的进度 |
|---|---:|---:|
| Aura 时隙 | 149,795,458 | 149,855,999 |
| GRANDPA 名单代号 | 7 | 10 |

两项在该块都越过了启用起点。若授权列表含旧接口无法表示的标识，兼容接口可能返回空列表。此时应核对新版接口与链上存储，不能凭一次空结果断定无人出块。

## NPoS 计划

官方文档的说法是“大致在未来一年内”转为提名权益证明，并注明这是估计。2026 年 12 月 Const 公开提及计划在 2027 年引入子网与验证者治理投票。[^votes] 治理投票与底层出块机制分属不同议题；在链上正式切换前，主网仍采用 PoA 授权节点出块。

## 节点部署与公共端点

外部参与者自行部署同步节点可验证区块、广播交易并提供不限速的本地 RPC，但不进入出块名单、也没有出块排放奖励。名单内的 20 个授权出块节点也不分每块 0.5 TAO 的协议新铸排放，自 `v601` 起则收取该块内原生交易费、EVM Gas 费与兑换池输入侧 `33 / 65,535` 兑换费（`fee_to_block_author`）。

| | 轻节点 | 归档节点 |
|---|---|---|
| 磁盘 | 约 128 GB | 3.5 TB 以上，持续增长 |
| 同步 | 几分钟 | 数天 |
| 可查历史状态 | 约最近 300 块 | 全部 |
| 最低配置 | 4 核、16 GB 内存、NVMe | 同左 |

端口：`30333` 对外开放，`9944`（RPC）留在本机。公共节点对每个 IP 限速约每秒一次请求，跑子网验证者应自建轻节点。

```bash
git clone https://github.com/RaoFoundation/subtensor.git
cd subtensor
docker compose up -d mainnet-lite
```

运行时升级由链自动应用，不用重启；节点客户端程序仍要跟着版本更新，太旧会跟不上链。读取当前时隙、授权名单长度与最新终局区块可用 Python SDK 直接查询：

```python
import asyncio, bittensor as bt

async def check_consensus():
    async with bt.Client(network="finney") as client:
        slot = await client.query(bt.storage.Aura.CurrentSlot)
        aura = await client.query(bt.storage.Aura.Authorities)
        grandpa_set = await client.query(bt.storage.Grandpa.CurrentSetId)
        print({"current_slot": slot, "aura_count": len(aura or []), "grandpa_set_id": grandpa_set})

# asyncio.run(check_consensus())
```

公共端点：主网 `wss://entrypoint-finney.opentensor.ai:443`，归档 `wss://archive.chain.opentensor.ai:443`，测试网 `wss://test.finney.opentensor.ai:443`。

## 来源

- 官方：[Chain consensus](https://www.bittensor.com/docs/concepts/chain-consensus)，[Running a node](https://www.bittensor.com/docs/guides/running-a-node)，[Post-quantum security](https://www.bittensor.com/docs/guides/post-quantum)

[^nodes]: 三方：[Blockworks 2026-08-24 披露文件](https://blockworks.com/token-transparency/filing/bittensor/36fb9bbe-f1ed-481c-895d-51d4e00464fb)，[Own Your Mind](https://ownyourmind.ai/projects/bittensor)，2026-12 查阅。官方共识文档没有写数量和运营方。
[^votes]: 三方，单一来源：[Bittensor Daily 2026-12-19](http://www.1t1b.ai/2026-12-19)，社群消息整理。
[^para]: 三方：[parachains.info](https://parachains.info/details/bittensor)，[Messari](https://messari.io/report/state-of-polkadot-q1-2023)。
[^slot]: 源码：[v602 `roster_author_account`](https://github.com/RaoFoundation/subtensor/blob/v602/runtime/src/lib.rs#L976-L984)、[容量与每时隙限制](https://github.com/RaoFoundation/subtensor/blob/v602/runtime/src/lib.rs#L805-L823)。
[^finality]: 官方：[v602 终局条件](https://github.com/RaoFoundation/subtensor/blob/v602/docs/concepts/chain-consensus.mdx#L13-L27)。源码：[权重列表](https://github.com/RaoFoundation/subtensor/blob/v602/runtime/src/lib.rs#L2819-L2830)。原始论文：[GRANDPA，第 2、3 节](https://arxiv.org/abs/2007.01560)。链上：区块 9,805,628，`Grandpa.Authorities`。
[^pq]: 源码：[v499](https://github.com/RaoFoundation/subtensor/blob/v499/runtime/src/lib.rs#L65-L69)、[v500 标识](https://github.com/RaoFoundation/subtensor/blob/v500/runtime/src/lib.rs#L85-L90)、[v500 启用条件](https://github.com/RaoFoundation/subtensor/blob/v500/runtime/src/lib.rs#L2360-L2372)、[v602 查询接口](https://github.com/RaoFoundation/subtensor/blob/v602/runtime/src/lib.rs#L2797-L2831)、[v602 旧接口转换](https://github.com/RaoFoundation/subtensor/blob/v602/runtime/src/authority_codec_migration.rs#L68-L90)。链上：同块读 `AdminUtils.PqAuraFromSlot`、`Aura.CurrentSlot`、`AdminUtils.PqGrandpaFromSetId` 与 `Grandpa.CurrentSetId`。
