<script setup lang="ts">
import RaoLab from "../.vitepress/theme/RaoLab.vue"
</script>

# EVM

> **状态**：现行（v1.1.9 起，2024-11-25）<br>
> **核对**：v602，主网 9,805,628、测试网 8,743,980（2026-12-26）<br>
> **相关**：[EVM 委托调用漏洞](../events/2026-08-evm-delegatecall.md)、[钱包、代理与后量子](wallets.md)

subtensor 通过 Frontier 模块内置以太坊虚拟机（EVM）。Solidity 合约与以太坊工具链可直接部署或调用链上状态，Gas 费以 TAO 结算；同时通过 21 个固定地址的专属预编译合约读写原生质押、兑换池、子网参数与 Gamma 积分。

| 网络 | EVM JSON-RPC | Chain ID | 备注 |
|---|---|---:|---|
| 主网 Finney | `https://lite.chain.opentensor.ai` | 964 | `0x03C4`，希腊字母 `τ` 的 Unicode 码位 |
| 测试网 | `https://test.chain.opentensor.ai` | 945 | `0x03B1`，希腊字母 `α` 的 Unicode 码位 |
| 本地开发网 | `http://127.0.0.1:9944` | 42（或脚本设为 945） | `btcli evm setup-localnet` 默认改设为 945 |

## 两套地址与双向资金进出

原生账户使用 32 字节公钥编码的 `SS58` 地址（`5` 开头），EVM 账户使用 `0x` 开头的 20 字节 `H160` 地址。任何未在 `pallet-hashed-accounts` 登记后量子保护别名的 `H160` 地址，在原生侧都对应一个确定性、单向派生的**镜像账户**（SS58 mirror），计算式为 `blake2_256("evm:" ++ h160_bytes)`。[^mapping]

向 `0x` 地址充值，底层是把原生 TAO 转入它的镜像账户。镜像账户也是普通 Substrate 账户，首次转入时会锁定 `500 rao` 作为存在性押金（Existential Deposit），这 `500 rao` 在 EVM JSON-RPC 余额查询中不可见（例如首次充入 `1 TAO`，EVM 侧显示可用余额 `0.999999500 TAO`）。

```bash
btcli evm key new -w <wallet>
btcli evm fund --amount-tao 1 -w <wallet>
btcli evm balance -w <wallet>
```

镜像账户没有对应的 `sr25519` 私钥，不能直接当成普通 `SS58` 钱包签名发交易。把资产从 EVM 侧取回原生 `SS58` 账户分两条完全不同的路径，取决于转入时选的是哪类 `0x` 地址：[^withdraw]

1. 持有该 `0x` 地址的 EVM 私钥（如 MetaMask 账户或 `btcli evm key new` 生成的密钥）：由 EVM 私钥签发 EVM 交易，调用 `0x800`（`BalanceTransfer`）预编译的 `transfer(bytes32 data)` 并附带 `msg.value`，把资金从该 `0x` 的镜像账户划转到目标 `SS58` 公钥（对应 `btcli evm send-to-ss58`）。
2. 无 EVM 私钥的截断充值地址（`btcli evm deposit-address`）：取原生 `coldkey` 32 字节公钥的**前 20 字节**作为 `H160` 收款地址（`address == who[0..20]`）。外部钱包向该 `0x` 转入 TAO 后，由 `coldkey` 直接提交原生交易 `EVM.withdraw(address, value)`（对应 `btcli evm claim-deposit`）取回。链上 `EnsureWithdrawAddressTruncatedNonZero` 会强制核验签名者公钥前 20 字节等于该 `H160`（若该地址已登记在 `EvmAliases`，则仅允许绑定所有者提取残留余额）。

若矿工或验证者需要把一个 EVM 地址与自己在某子网的 `hotkey` 关联，需先读取当前区块高度 `block_number`，用 EVM 私钥对 `hotkey_pubkey (32B) ++ keccak256(SCALE_u64(block_number))` 生成 EIP-191 签名，再由 `hotkey` 提交原生交易 `associate_evm_key`（`btcli evm associate --netuid <n>`）。

<figure class="illustration">
  <strong>原生账户单向镜像与预编译跨层网关</strong>
  <span class="plate"><img src="/images/evm-precompile-bridge.webp" alt="左侧为 Substrate 原生层（9 位小数 rao 的 SS58 账户与质押、兑换池、子网参数、Gamma 原生模块），右侧为 Frontier EVM 层（18 位小数 wei 的 H160 账户与 Solidity 合约）；中间上路标注 H160 向 SS58 的单向 blake2_256 镜像派生，以及原生转账充值、0x800 预编译或截断公钥 EVM.withdraw 取回的双向资金通道；中间下路为带 v452 调用帧校验的 21 个专属预编译网关（0x800–0x814）。" width="1536" height="864" loading="lazy" decoding="async" /></span>
  <figcaption><code>H160</code> 地址单向派生 <code>blake2_256</code> 原生镜像账户，资金回流原生 <code>SS58</code> 则分别走 <code>0x800</code> 预编译或截断公钥 <code>EVM.withdraw</code>；有状态预编译在入口执行 <code>v452</code> 调用帧校验以拦截跨帧 <code>DELEGATECALL</code>。</figcaption>
</figure>

## 小数位与 Gas 计费

原生 TAO 使用 9 位小数（`1 TAO = 10⁹ rao`），EVM 侧遵循以太坊的 18 位小数（`1 TAO = 10¹⁸ wei`），因此 **`1 rao = 10⁹ wei = 1 gwei`**。从 EVM 最小单位折算到原生单位时整数除以 `10⁹`；预编译函数参数若已声明按 `rao` 传参，则直接填 `rao` 整数，合约转发 `msg.value` 时需先除以 `10⁹`。

单块 EVM Gas 上限（`BLOCK_GAS_LIMIT`）为 `75,000,000`。基础费率由 `pallet-base-fee` 动态调节：`DefaultBaseFeePerGas` 自运行时 `467` 起设为 `10 gwei`（即每单位 Gas `10 rao`），理想区块填充率阈值设为 `50%`、弹性系数 `12.5%`，空闲区块的基础费率稳定在约 `5 gwei`（`5 rao / gas`）。自 `v601` 起，EVM 交易手续费与原生交易相同，统一付给当块授权出块节点（无法支付时按全局移除模式销毁）。[^gas]

### 同一笔 0.25 TAO 的两种写法

`v3.3.0-361` 起并存两套质押预编译：`v602` 保留 `0x801`（V1）兼容旧合约，新合约应使用 `0x805`（V2）。两套接口都把**直接调用方的镜像账户**当作 `coldkey`：EOA 用户直调时仓位记在用户镜像名下；智能合约调预编译时扣合约镜像的余额，质押仓位也归合约镜像，参数中的 `hotkey` 仅指定目标验证者。[^caller]

| 调用操作 | 金额读取位置 | 传参数值 |
|---|---|---|
| V1 加仓 0.25 TAO | 调用附带的 `msg.value` | `250,000,000,000,000,000` wei |
| V2 加仓 0.25 TAO | 参数 `amount_rao` | `250,000,000` rao |
| V2 撤出 2.5 枚子网 alpha | 参数 `amount_alpha` | `2,500,000,000` 个 alpha 最小单位 |

最后一行指定的是卖出 alpha 的数量，能换回多少 TAO 取决于兑换池深度与权重。V2 的 `addStake` 不直接返回成交 alpha 数量，查询持仓需按 `(hotkey, coldkey, netuid)` 顺序调用 `getStake`。[^units]

### 余额换算与尾数截断

运行时余额转换器把 EVM 最小单位拆成 `10⁹ × 商 + 余数`：转入原生侧只取商，并检查商能否装入 `u64`；从原生侧转回 EVM 时乘 `10⁹`，已舍去的余数无法复原。[^precision]

| EVM 侧输入（wei） | 原生读数（rao） | 再换回 EVM 侧（wei） |
|---|---:|---:|
| 999,999,999 | 0 | 0 |
| 1,000,000,000 | 1 | 1,000,000,000 |
| 1,000,000,000,123,456,789 | 1,000,000,000 | 1,000,000,000,000,000,000 |
| `(2⁶⁴) × 10⁹` | 超出 `u64` 范围，转换失败 | 无结果 |

<RaoLab />

第一行与最后一行结果不同：第一行合法转换为 `0 rao`（目标交易是否允许零金额另由具体接口校验），最后一行超出 `u64` 上限直接溢出报错。第三行截掉的 `123,456,789 wei` 是整数除法尾差，不能记作手续费。

先累加还是先换算也会改变结果：两笔各 `600,000,000 wei` 单独转换均为 `0 rao`，合并后再转换则是 `1 rao`。逐笔核对原生事件时须按实际调用发生换算的位置处理。已直接以 `rao` 传参的 V2 接口不经过这层除法。

### 限价的分母

买入时若每枚 alpha 最多付 `0.12 TAO`，限价参数填 `120,000,000`（rao）。跨子网移动质押时若每枚来源 alpha 至少换 `1.2` 枚目标 alpha，限价填 `1,200,000,000`，代表两种 alpha 的数量比。`v602` 的 `moveStakeLimit` 只移动已有质押，不接受随调用附带 `msg.value`，详见 [跨池算例](staking.md#跨池移仓的双腿限价与单次计费)。[^limit]

## 预编译合约

`v602` 共注册 41 个预编译地址，包含 20 个标准/密码学预编译与 21 个 subtensor 专属预编译（`0x800` 至 `0x814`）。标准预编译区中，**`0x06` 被 Frontier 的 `Dispatch`（SCALE 编码 `RuntimeCall` 转发器）占用**，以太坊原本设于 `0x06` 的椭圆曲线点加 `Bn128Add` 顺延移至 **`0x09`**；此外 `0x0b` 至 `0x11` 自 `v473` 起提供 7 个 EIP-2537 `BLS12-381` 预编译，`0x402` 与 `0x403` 分别提供 `Ed25519Verify` 与 `Sr25519Verify`。[^precompiles]

| 地址 | 接口与模块 | 权限类别 | 用途 |
|---|---|---|---|
| `0x800` | `ISubtensorBalanceTransfer` | 有状态签名 | 从调用方镜像向任意 `SS58` 公钥转出 TAO（读 `msg.value`） |
| `0x801` | `IStaking`（V1） | 有状态签名 | 旧版质押接口（已弃用，保留兼容） |
| `0x802` | `IMetagraph` | 只读 | 读取子网与席位 metagraph 状态 |
| `0x803` | `ISubnet` | 有状态签名 | 注册子网、修改子网主超参数 |
| `0x804` | `INeuron` | 有状态签名 | 提交/揭示权重、注册席位、登记 `axon` 端点 |
| `0x805` | `IStaking`（V2） | 有状态签名 | 增减、跨网移动与转移质押（金额按 `rao` 计） |
| `0x806` | `IUidLookup` | 只读 | 查询已绑定 EVM 地址在指定子网上的 UID |
| `0x807` | `StorageQuery`（无 ABI） | 只读 | 读取白名单前缀下的原始 Substrate 存储键值（计划弃用） |
| `0x808` | `IAlpha` | 有状态签名 | 查询 alpha 现价与兑换池储备、模拟兑换报价、销毁 alpha |
| `0x809`、`0x80a` | `ICrowdloan`、`ILeasing` | 有状态签名 | 众筹与子网租约管理 |
| `0x80b` | `IProxy` | 有状态签名 | 增删代理关系与发起代理调用 |
| `0x80c` | `IAddressMapping` | 只读 | 在链上计算任意 `H160` 对应的 32 字节 `SS58` 镜像公钥 |
| `0x80d` | `IVotingPower` | 有状态签名 | 查询与管理子网验证者投票权重 |
| `0x80e` | `IBalance` | 纳入签名防护 | 查询 `SS58` 账户自由 TAO 余额及相关操作 |
| `0x80f`–`0x813` | `IScheduler`、`IDrand`、`ITimestamp`、`IRuntimeConfiguration`、`IPrecompileRegistry` | 只读 | 读取调度器、Drand 脉冲、链上时间戳、费用常量与预编译注册状态 |
| `0x814` | `IGamma` | 有状态签名 | Gamma 服务积分转移与存款操作（`v498` 新增） |

官方合约部署指南建议，Solidity 编译器取 `0.8.24` 或更低版本、EVM 目标设为 `Cancun`（本地开发网另可配置部署白名单开关）。[^net]

## 委托调用防护

2026-08-29（运行时 `452`，PR #3130）之前，`0x06`（`Dispatch`）及全部标为“有状态签名”的预编译地址均未拦截 `DELEGATECALL` 与 `CALLCODE` 跨帧调用。其中 `DELEGATECALL` 保留上一层调用帧的 `context.caller`，恶意合约只需诱导用户发一笔普通零金额交互（或通过代币回调获得约 `6,000 gas`），就能冒用调用者镜像身份转走 TAO、移动质押或写入持久化 `Proxy` 代理。

修复后，预编译入口在命中已注册地址时先检查 `accepts_foreign_frame` 白名单：只有无状态密码学预编译和标为“只读”的查询预编译允许跨帧调用；所有会以调用方身份派发链上交易的预编译一旦发现 `code_address != context.address`，立即回滚并报错 `"Cannot be called with DELEGATECALL or CALLCODE"`。开发者编写包装预编译的代理合约时，必须显式用 `CALL` 并自行校验外层调用者权限。完整时间线见 [2026-08 EVM 委托调用漏洞](../events/2026-08-evm-delegatecall.md)。

## 来源

- 官方：[EVM 指南](https://www.bittensor.com/docs/guides/evm)、[预编译索引](https://www.bittensor.com/docs/guides/evm/precompiles)
- 源码：[`precompiles/src/lib.rs`](https://github.com/RaoFoundation/subtensor/blob/v602/precompiles/src/lib.rs)、[`runtime/src/evm_origin.rs`](https://github.com/RaoFoundation/subtensor/blob/v602/runtime/src/evm_origin.rs)
- 链上：主网和测试网 `EVMChainId.ChainId` 分别为 `964`、`945`。

[^mapping]: 源码：[v602 `evm_origin.rs` 地址映射与 `EvmAliases` 优先查找](https://github.com/RaoFoundation/subtensor/blob/v602/runtime/src/evm_origin.rs)。官方：[EVM 充值与 500 rao 存在性押金说明](https://www.bittensor.com/docs/guides/evm#3-fund-the-key-from-your-coldkey)。
[^withdraw]: 源码：[v602 `EnsureWithdrawAddressTruncatedNonZero` 校验](https://github.com/RaoFoundation/subtensor/blob/v602/runtime/src/evm_origin.rs)。官方：[Money flows 与 `associate_evm_key`](https://www.bittensor.com/docs/guides/evm#money-flows)。
[^gas]: 源码：[v602 `BLOCK_GAS_LIMIT`、`DefaultBaseFeePerGas` 与 `SubtensorEvmFeeHandler`](https://github.com/RaoFoundation/subtensor/blob/v602/runtime/src/lib.rs#L1795-L1940)、[PR #3183 下调默认 BaseFee 至 10 gwei](https://github.com/RaoFoundation/subtensor/pull/3183)。官方：[V601 手续费归属出块节点](https://www.bittensor.com/releases/v601-upgrade)。
[^caller]: 源码：[v3.3.0-361 V1](https://github.com/RaoFoundation/subtensor/blob/v3.3.0-361/precompiles/src/staking.rs#L453-L464)、[同版 V2](https://github.com/RaoFoundation/subtensor/blob/v3.3.0-361/precompiles/src/staking.rs#L84-L98)。官方：[v602 兼容说明](https://github.com/RaoFoundation/subtensor/blob/v602/docs/guides/evm/precompiles/staking-v1.mdx#L11-L14)、[持仓归属](https://github.com/RaoFoundation/subtensor/blob/v602/docs/guides/evm/stake-from-evm.mdx#L12-L17)。
[^units]: 源码：[v602 V1 附带金额](https://github.com/RaoFoundation/subtensor/blob/v602/precompiles/src/staking.rs#L2075-L2095)、[V2 输入与返回值](https://github.com/RaoFoundation/subtensor/blob/v602/precompiles/src/staking.rs#L246-L285)、[持仓读数](https://github.com/RaoFoundation/subtensor/blob/v602/precompiles/src/staking.rs#L426-L446)。官方：[合约换算](https://github.com/RaoFoundation/subtensor/blob/v602/docs/guides/evm/stake-from-evm.mdx#L116-L117)、[原生单位与查询](https://github.com/RaoFoundation/subtensor/blob/v602/docs/guides/evm/precompiles/staking-v2.mdx#L35-L48)。
[^precision]: 源码：[v602 双向余额转换](https://github.com/RaoFoundation/subtensor/blob/v602/runtime/src/lib.rs#L1845-L1890)、[最大值、越界与尾数截断测试](https://github.com/RaoFoundation/subtensor/blob/v602/runtime/src/lib.rs#L3941-L3979)。
[^limit]: 官方：[v602 限价单位与可付性](https://github.com/RaoFoundation/subtensor/blob/v602/docs/guides/evm/precompiles/staking-v2.mdx#L18-L41)。
[^precompiles]: 源码：[v602 `Precompiles::used_addresses` 全部 41 个地址与 `accepts_foreign_frame`](https://github.com/RaoFoundation/subtensor/blob/v602/precompiles/src/lib.rs)、[PR #3130](https://github.com/RaoFoundation/subtensor/pull/3130)。
[^net]: 官方：[v602 网络与本地初始条件](https://github.com/RaoFoundation/subtensor/blob/v602/docs/guides/evm/index.mdx#L295-L306)、[编译设置](https://github.com/RaoFoundation/subtensor/blob/v602/docs/guides/evm/deploy-a-contract.mdx#L19-L24)。
