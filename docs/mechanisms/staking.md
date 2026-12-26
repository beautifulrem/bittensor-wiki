# 质押与兑换池

> **状态**：现行  
> **核对**：v602，区块 9,805,628（2026-12-26）
> **相关**：[alpha 与兑换池](alpha-pool.md)、[根网与篮子](root.md)、[信念锁与易主](conviction.md)、[MEV 防护与限价单](mev-and-orders.md)

质押到子网是一次兑换：TAO 换成 alpha，挂在所选验证者的 hotkey 下。质押到根网（netuid 0）不经过兑换，按面值进出。成功撤出后，换得的 TAO 进入可用余额。能撤多少，还要看占用、限价与根网的等待期参数。

## 费用与限制

| 项目 | 数值 |
|---|---|
| 兑换费 | 本次取样 33/65,535，约 0.05%，从输入一侧扣，付给出块节点 |
| 跨子网移动 | 走两个池子，只收一次兑换费 |
| 同子网换验证者 | 不兑换，无兑换费，无滑点 |
| 质押净输入下限 | 0.002 TAO，毛输入还要覆盖费用 |
| 单笔上限 | 不超过池中 TAO 的 1,000 倍 |
| 验证者抽成 | 0 至 18%，默认 18%；下调随时，上调每 216,000 块一次 |

对小额质押者，抽成和滑点是主要成本。抽成按分红计，与本金无关。

### 10 TAO 里有多少参与定价

v600 可以给各子网单独定兑换费率，v601 又把全网后备值改成可调。有单独设置时用 `Swap.FeeRate`，否则用 `DefaultFeeRateStore`。区块 9,805,628 的后备值为 33，144 个非根子网的费率字段都读到 33。相同的读数不能证明每个子网都手动设过。[^fee]

输入 10 TAO 时，费用约为 `10 × 33 / 65,535 ≈ 0.00504` TAO，约 9.99496 TAO 进入定价。反过来卖 alpha，费用也从输入的 alpha 扣。验证者抽成则发生在分红时。

恰好提交 0.002 TAO 不保证成功。预检要求金额覆盖最低质押和相应费用，模拟成交后还会检查净输入达到下限、输出不为零。允许部分成交也不能绕过这道检查。[^min]

### 根网的等待期

主网取样时 `RootStakeUnlockInterval = 0`，这道时间限制关闭。若设为 100 块，第 1,000 块变动过的同一对 coldkey 和 hotkey，最早第 1,100 块才能过时间检查。领分红再存回根网会重新计时，直接赎回到自由余额则是[另一条路径](root.md#领取)。借贷担保占用的本金另受锁定限制。[^wait]

## 滑点怎么估

池子接近恒定乘积。买入金额占池中 TAO 的 1%，成交均价约高出现价 1%，成交后现价约高出 2%。小池子很容易超过这个比例：2026 年 12 月的一次抽样里，区块 9,791,781 时最小的几个子网池不到 100 TAO。

`btcli` 的质押命令默认带 5% 的价格保护，超过就整笔失败。v447 已能在同一个 hotkey 下限价换子网，v448 又增加了同时更换 hotkey 和子网的限价移动。自己拼交易时要用 `*_limit` 系列，普通的 `add_stake` 没有价格上限。

```bash
btcli query quote-stake --netuid 1 --amount-tao 100 --json   # 先报价
btcli tx add-stake --hotkey <ss58> --netuid 1 --amount-tao 100 --dry-run
btcli query quote-unstake --netuid 1 --amount-alpha 50 --json
```

钱包显示的仓位价值是数量乘以现价，不含滑点和费用。估算退出金额要用 `quote-unstake`。

<figure class="diagram tracks">
  <strong>同一笔质押的两种估值</strong>
  <div><i data-art="files" aria-hidden="true"></i><b>账面估值</b><span>数量 × 现价</span><span>未计滑点</span></div>
  <div><i data-art="pool" aria-hidden="true"></i><b>撤出报价</b><span>模拟兑换</span><span>含滑点和费用</span></div>
  <figcaption>卖出金额相同，池子越浅，成交均价通常越偏离交易前的现价。</figcaption>
</figure>

### 跨两个兑换池时看哪个价格

从甲网把质押转到乙网时，先卖甲网的 alpha，再用所得 TAO 买乙网的 alpha。两边都是动态池时，限价表示每交出 1 枚甲网 alpha 至少想换回多少乙网 alpha。两次兑换只在来源端收一次兑换费。[^move]

假设两个等权池各有 1,000 TAO，甲池有 10,000 枚 alpha，乙池有 12,000 枚。忽略费用和取整，极小一笔的兑换比约为 1∶1.2。若限价设为 1，按 v602 的单步估算，两池 TAO 相等时可移动的输入上限为 `(12,000 / 1 − 10,000) / 2 = 1,000` 枚甲网 alpha。

| 步骤 | 计算 | 得到 |
|---|---|---|
| 在甲池卖 1,000 枚 | 1,000 × 1,000 / 11,000 | 约 90.91 TAO |
| 在乙池买入 | 12,000 × (1,000/11) / (1,000 + 1,000/11) | 1,000 枚乙网 alpha |

申请移动 1,200 枚时，不允许部分成交会整笔失败；允许时把输入截到上限。实际结果还受费用和池子权重影响，多步兑换也可能产生偏差。[^limit]

## MEV 防护与限价单 {#mev-防护}

质押交易在公开交易池等待时可能遭三明治抢跑。`btcli` 默认启用 MEV 防护（`pallet-shield`，v3.3.0 起，使用每块轮换的 ML-KEM-768 后量子公钥加密载体），出块节点在构块时解密并同块执行内层调用。它只隐藏交易池明文、不锁定池价，仍须配合 `*_limit` 价格保护使用；测试网未运行解密端，调用时需加 `--no-mev-shield`。

链上同时提供 `pallet-limit-orders`，支持离线签名或链上 `authorize_order` 授权的限价买单、止盈单、止损单，以及 `v448` 基于单次消费产出记录（`LinkedOutputs`）的多腿联动与止盈/止损互斥，由链下中继单笔或批量净额撮合。中继停机时订单不会自动成交。三级密钥轮换、三明治算例、联动状态转换与批量净额对冲细节见 [MEV 防护与链上限价单](mev-and-orders.md)。

## 父子 hotkey

验证者可以把某个子网上的质押权重按比例借给最多 5 个 childkey，alpha 不移动。常见用途有两个：每个子网用不同的热钥匙，一把泄露只影响一个子网；把权重借给实际运行验证者的人。

- 手动设置替换整组子节点。没有独立的设置频率限制，启用子网代币后要等一段时间，块数取本子网 tempo 和 `PendingChildKeyCooldown` 的较小值。未启用子网代币时立即生效。
- childkey 抽成 0 至 18%，默认 0，上调每 216,000 块一次。
- 新建子网时链尝试自动建立父子关系。已关闭自动委托、有现存子节点或尚待生效的设置时会跳过。[^child]

例如区块 9,805,628 的冷却参数为 7,200 块。已启用代币时，手动设置在周期为 360 的子网上预定等 360 块，在周期为 1,800 的子网上等 1,800 块。自动建立的委托走单独的生效流程。

## 质押者没有的权利

- 不分享子网的营收，除非团队自愿回购或销毁。
- 不能否决子网主改规则。[信念锁](conviction.md) 是唯一的链上制衡，门槛很高。
- 子网注销时按注销规则清算，不保本，见 [子网生命周期](subnet-lifecycle.md#注销)。

## 泄露的质押代理也能亏钱

只有质押权限的代理不能转走余额，但拿到它的人可以反复做高滑点的买卖，让对手盘赚走差价。给质押代理加公告延迟，并监控不是自己发的公告。见 [钱包、代理与后量子](wallets.md)。

## 来源

- 官方：[Staking](https://www.bittensor.com/docs/guides/staking)，[Staking and pools](https://www.bittensor.com/docs/concepts/staking-pools)，[V448 发布页](https://www.bittensor.com/releases/v448-upgrade)
- 源码：[`staking/`](https://github.com/RaoFoundation/subtensor/tree/v602/pallets/subtensor/src/staking)
[^fee]: 源码：[v600 默认值](https://github.com/RaoFoundation/subtensor/blob/v600/pallets/swap/src/pallet/mod.rs#L90-L97)、[v601 后备费率](https://github.com/RaoFoundation/subtensor/blob/v601/pallets/swap/src/pallet/mod.rs#L190-L198)、[v602 初值](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/swap/src/pallet/mod.rs#L90-L100)、[实际取值](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/swap/src/pallet/mod.rs#L192-L198)。官方：[输入侧计费](https://github.com/RaoFoundation/subtensor/blob/v602/docs/concepts/staking-pools.mdx#L62-L79)。
[^min]: 源码：[v602 运行时常量](https://github.com/RaoFoundation/subtensor/blob/v602/runtime/src/lib.rs#L1497-L1498)、[配置绑定](https://github.com/RaoFoundation/subtensor/blob/v602/runtime/src/lib.rs#L1581-L1582)、[最低额](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/lib.rs#L1661-L1665)、[v602 加仓预检](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/staking/stake_utils.rs#L2117-L2145)、[净输入与输出](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/staking/stake_utils.rs#L2176-L2185)。
[^wait]: 源码：[v602 等待期检查](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/staking/stake_utils.rs#L1181-L1202)、[撤出条件](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/staking/stake_utils.rs#L2284-L2296)。官方：[领取后重计](https://github.com/RaoFoundation/subtensor/blob/v602/docs/guides/root-reborn.mdx#L329-L334)。
[^move]: 源码：[v447 同一 hotkey](https://github.com/RaoFoundation/subtensor/blob/v447/pallets/subtensor/src/macros/dispatches.rs#L1516-L1535)、[v448 新增调用](https://github.com/RaoFoundation/subtensor/blob/v448/pallets/subtensor/src/macros/dispatches.rs#L1544-L1566)、[v602 两步结算](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/staking/move_stake.rs#L500-L552)。官方：[v448](https://www.bittensor.com/releases/v448-upgrade)。
[^limit]: 源码：[v602 推导与适用范围](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/staking/move_stake.rs#L572-L596)、[限价缩放与上限](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/staking/move_stake.rs#L664-L699)、[整笔拒绝条件](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/staking/stake_utils.rs#L2488-L2496)。
[^child]: 源码：[v602 频率限制为零](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/utils/rate_limiting.rs#L23-L31)、[v602 手动设置](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/staking/set_children.rs#L564-L584)、[自动设置的例外](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/staking/auto_parent.rs#L5-L34)。官方：[替换整组](https://github.com/RaoFoundation/subtensor/blob/v602/docs/tx/set-children.mdx#L11-L15)。
