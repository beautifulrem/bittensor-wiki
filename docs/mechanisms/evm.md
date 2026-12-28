# EVM

> **状态**：现行（v1.1.9 起，2024-11-25）  
> **核对**：v602，主网 9,805,628、测试网 8,743,980（2026-12-26）<br>
> **相关**：[EVM 委托调用漏洞](../events/2026-08-evm-delegatecall.md)、[钱包、代理与后量子](wallets.md)

subtensor 自带以太坊虚拟机。Solidity 合约、MetaMask、Hardhat 都能用，合约在 Bittensor 链上执行，燃料费用 TAO 付。

| 网络 | RPC | Chain ID |
|---|---|---:|
| 主网 | `https://lite.chain.opentensor.ai` | 964 |
| 测试网 | `https://test.chain.opentensor.ai` | 945 |
| 本地网 | `http://127.0.0.1:9944` | 创世时 42 |

## 两套地址

原生账户是 ss58（5 开头），EVM 账户是 0x 开头的 20 字节地址。每个 0x 地址在原生侧有一个**镜像账户**，由 `blake2_256("evm:" ++ 地址)` 算出。向 0x 地址充值，其实是给它的镜像转 TAO。

```bash
btcli evm key new -w <wallet>
btcli evm fund --amount-tao 1 -w <wallet>
btcli evm balance -w <wallet>
```

## 小数位

原生 TAO 有 9 位小数，EVM 侧用 18 位。从 EVM 最小单位折算到原生单位时，整数除以 10⁹ 一次。收到的数若已经按 rao 记账，无须再除。读哪个字段由接口决定。

### 同一笔 0.25 TAO 的两种写法

v3.3.0-361 已有两套质押接口。v602 仍保留 V1 供已有合约使用，新调用使用 V2。两者都把**直接调用方的镜像**当作 coldkey。用户直接调用，质押归用户镜像。合约发起调用，扣合约镜像的余额，仓位也归它，传入的 hotkey 指定验证者。[^caller]

| 操作 | 读哪个数 | 数值 |
|---|---|---|
| V1 加仓 0.25 TAO | 调用附带的价值 | 250,000,000,000,000,000 个 EVM 最小单位 |
| V2 加仓 0.25 TAO | `amount_rao` | 250,000,000 rao |
| V2 撤出 2.5 枚子网 alpha | `amount_alpha` | 2,500,000,000 个 alpha 最小单位 |

最后一行指定的是卖出数量。能换回多少 TAO 要看池子。V2 的 `addStake` 也不直接返回成交数量，查询持仓时按 hotkey、coldkey、子网编号的顺序读 `getStake`。[^units]

### 小数尾数在哪一步消失

只看 v602 运行时的余额转换器。把 EVM 最小单位数写成 `十亿 × 商 + 余数`，原生侧只取商，再检查它能否放进无符号 64 位整数。反向转换乘十亿，无法复原余数。[^precision]

| EVM 侧输入 | 原生读数 | 再换回 EVM 最小单位 |
|---|---:|---:|
| 999,999,999 | 0 rao | 0 |
| 1,000,000,000 | 1 rao | 1,000,000,000 |
| 1,000,000,000,123,456,789 | 1,000,000,000 rao | 1,000,000,000,000,000,000 |
| `(2⁶⁴) × 10⁹` | 超出范围，转换失败 | 没有结果 |

<figure class="diagram">
  <strong>第三行的末九位去了哪里？</strong>
  <b>EVM 输入</b>
  <div class="slabs">
    <span class="said" style="flex-grow: 10"><i>1,000,000,000</i></span>
    <span class="cut" style="flex-grow: 9"><i><span>123,456,789</span></i></span>
  </div>
  <b>换成 rao 再换回来</b>
  <div class="slabs">
    <span class="paid" style="flex-grow: 10"><i>1,000,000,000</i></span>
    <span class="empty" style="flex-grow: 9"><i>000,000,000</i></span>
  </div>
  <figcaption>上下是同一个单位。十亿个最小单位才凑成 1 rao，斜线上的末九位是余数，换算时丢掉，无法从商里复原。宽度按位数。</figcaption>
</figure>

第一行和最后一行尤其容易混淆。前者能表示，转换结果就是零。后者连结果都没有。具体交易是否接受零金额，仍要检查所调接口。这里也不能把第三行舍去的 123,456,789 个 EVM 最小单位记作手续费。

先相加再转换也可能改变结果。例如两笔各 600,000,000，分别转换都是零，合并转换却是 1 rao。逐笔核对原生事件时，先按每次实际调用的单位和转换位置处理，再合计。上表不适用于已经直接传 rao 的 V2 参数。

[^precision]: 源码：[v602 双向余额转换](https://github.com/RaoFoundation/subtensor/blob/v602/runtime/src/lib.rs#L1845-L1890)、[最大值、越界与尾数截断测试](https://github.com/RaoFoundation/subtensor/blob/v602/runtime/src/lib.rs#L3941-L3979)。

### 限价的分母

买入时若每枚 alpha 最多付 0.12 TAO，限价是 120,000,000 rao。跨网移动时若每枚来源 alpha 至少换 1.2 枚目标 alpha，限价填 1,200,000,000，表示两种 alpha 的数量比。v602 的 `moveStakeLimit` 移动已有质押，不能随调用附带资金。见[跨池算例](staking.md#跨两个兑换池时看哪个价格)。[^limit]

## 预编译

链上功能以固定地址的合约形式开放给 Solidity：

| 名称 | 地址 | 用途 |
|---|---|---|
| balance-transfer | `0x800` | 向 ss58 地址转 TAO |
| metagraph | `0x802` | 读子网和矿工状态 |
| subnet | `0x803` | 注册子网、改参数 |
| neuron | `0x804` | 权重、注册、发布端点 |
| staking-v2 | `0x805` | 质押相关，旧的 `0x801` 保留兼容 |
| alpha | `0x808` | alpha 价格和池子 |
| crowdloan、leasing | `0x809`、`0x80a` | 众筹和租约 |
| proxy | `0x80b` | 代理 |
| gamma | `0x814` | Gamma 积分，v498 起 |

v602 的官方部署指南建议 Solidity 0.8.24 或更低，目标 Cancun。新建本地网初始 Chain ID 为 42，部署另受白名单限制。[^net]

## 安全教训

2026-08-29（运行时 452）之前，预编译会接受 `DELEGATECALL` 和 `CALLCODE`。恶意合约可以借此以调用者身份执行质押、转账等操作，用户只要与它交互一次就可能被清空。修复后，能代表调用者操作的预编译拒绝这两类调用，纯计算和只读预编译仍然允许。自己写的预编译包装合约应当按同样思路检查：谁是真正的调用者。详见 [事件页](../events/2026-08-evm-delegatecall.md)。

## 来源

- 官方：[EVM](https://www.bittensor.com/docs/guides/evm)
- 源码：[`precompiles/`](https://github.com/RaoFoundation/subtensor/tree/v602/precompiles)
- 链上：主网和测试网 `EVMChainId.ChainId` 分别为 964、945。

[^caller]: 源码：[v3.3.0-361 V1](https://github.com/RaoFoundation/subtensor/blob/v3.3.0-361/precompiles/src/staking.rs#L453-L464)、[同版 V2](https://github.com/RaoFoundation/subtensor/blob/v3.3.0-361/precompiles/src/staking.rs#L84-L98)。官方：[v602 兼容说明](https://github.com/RaoFoundation/subtensor/blob/v602/docs/guides/evm/precompiles/staking-v1.mdx#L11-L14)、[持仓归属](https://github.com/RaoFoundation/subtensor/blob/v602/docs/guides/evm/stake-from-evm.mdx#L12-L17)。
[^units]: 源码：[v602 V1 附带金额](https://github.com/RaoFoundation/subtensor/blob/v602/precompiles/src/staking.rs#L2075-L2095)、[V2 输入与返回值](https://github.com/RaoFoundation/subtensor/blob/v602/precompiles/src/staking.rs#L246-L285)、[持仓读数](https://github.com/RaoFoundation/subtensor/blob/v602/precompiles/src/staking.rs#L426-L446)。官方：[合约换算](https://github.com/RaoFoundation/subtensor/blob/v602/docs/guides/evm/stake-from-evm.mdx#L116-L117)、[原生单位与查询](https://github.com/RaoFoundation/subtensor/blob/v602/docs/guides/evm/precompiles/staking-v2.mdx#L35-L48)。
[^limit]: 官方：[v602 限价单位与可付性](https://github.com/RaoFoundation/subtensor/blob/v602/docs/guides/evm/precompiles/staking-v2.mdx#L18-L41)。
[^net]: 官方：[v602 网络与本地初始条件](https://github.com/RaoFoundation/subtensor/blob/v602/docs/guides/evm/index.mdx#L295-L306)、[编译设置](https://github.com/RaoFoundation/subtensor/blob/v602/docs/guides/evm/deploy-a-contract.mdx#L19-L24)。
