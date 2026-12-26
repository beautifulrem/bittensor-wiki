# EVM

> **状态**：现行（v1.1.9 起，2024-11-25）  
> **核对**：v602 与官方文档，2026-12-24  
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

原生 TAO 有 9 位小数，EVM 侧用 18 位。合约把 `msg.value` 交给预编译前要除以 10⁹。预编译的金额参数以 rao 计。单位弄错会差十亿倍。

<figure class="diagram tracks">
  <strong>同一个 1 TAO 的两种整数表示</strong>
  <div><i data-art="cube" aria-hidden="true"></i><b>EVM</b><span>18 位小数</span><span>10¹⁸ 个最小单位</span></div>
  <div><i data-art="layers" aria-hidden="true"></i><b>原生链</b><span>9 位小数</span><span>10⁹ rao</span></div>
  <figcaption>从 EVM 的最小单位换算到 rao，整数值要除以 10⁹。</figcaption>
</figure>

## 预编译

链上功能以固定地址的合约形式开放给 Solidity：

| 名称 | 地址 | 用途 |
|---|---|---|
| balance-transfer | `0x800` | 向 ss58 地址转 TAO |
| metagraph | `0x802` | 读子网和矿工状态 |
| subnet | `0x803` | 注册子网、改参数 |
| neuron | `0x804` | 权重、注册、发布端点 |
| staking-v2 | `0x805` | 质押相关；旧的 `0x801` 已弃用 |
| alpha | `0x808` | alpha 价格和池子 |
| crowdloan、leasing | `0x809`、`0x80a` | 众筹和租约 |
| proxy | `0x80b` | 代理 |
| gamma | `0x814` | Gamma 积分，v498 起 |

合约调用预编译时，合约自己的镜像就是 coldkey，资金要在合约名下。

编译用 Solidity 0.8.24 或更低，目标 Cancun。

## 安全教训

2026-08-29（运行时 452）之前，预编译会接受 `DELEGATECALL` 和 `CALLCODE`。恶意合约可以借此以调用者身份执行质押、转账等操作，用户只要与它交互一次就可能被清空。修复后，能代表调用者操作的预编译拒绝这两类调用，纯计算和只读预编译仍然允许。自己写的预编译包装合约应当按同样思路检查：谁是真正的调用者。详见 [事件页](../events/2026-08-evm-delegatecall.md)。

## 来源

- 官方：[EVM](https://www.bittensor.com/docs/guides/evm)
- 源码：[`precompiles/`](https://github.com/RaoFoundation/subtensor/tree/v602/precompiles)
