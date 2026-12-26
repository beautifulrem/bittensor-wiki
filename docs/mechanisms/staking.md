# 质押与兑换池

> **状态**：现行  
> **核对**：v602 与官方文档，2026-12-24  
> **相关**：[alpha 与兑换池](alpha-pool.md)、[根网与篮子](root.md)、[信念锁与易主](conviction.md)

质押到子网是一次兑换：TAO 换成 alpha，挂在所选验证者的 hotkey 下。质押到根网（netuid 0）不经过兑换，按面值进出。两种都没有解锁期，撤出后 TAO 立刻可用。

## 费用与限制

| 项目 | 数值 |
|---|---|
| 兑换费 | 33/65,535，约 0.05%，从输入一侧扣，付给出块节点 |
| 跨子网移动 | 走两个池子，只收一次兑换费 |
| 同子网换验证者 | 不兑换，无兑换费，无滑点 |
| 单次最小额 | 0.002 TAO（文档值） |
| 单笔上限 | 不超过池中 TAO 的 1,000 倍 |
| 验证者抽成 | 0 至 18%，默认 18%；下调随时，上调每 216,000 块一次 |

对小额质押者，抽成和滑点是主要成本。抽成按分红计，与本金无关。

## 滑点怎么估

池子接近恒定乘积。买入金额占池中 TAO 的 1%，成交均价约高出现价 1%，成交后现价约高出 2%。小池子很容易超过这个比例：2026 年 12 月的一次抽样里，区块 9,791,781 时最小的几个子网池不到 100 TAO。

`btcli` 的质押命令默认带 5% 的价格保护，超过就整笔失败。v448 起跨子网移动也有保护。自己拼交易时要用 `*_limit` 系列，普通的 `add_stake` 没有价格上限。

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

## MEV 防护

交易在公开的交易池里等待时，别人能看到并抢在前面买。MEV 防护（v3.3.0 起，2025-12-09）让出块节点先收密文，排好顺序再解密，密钥用后量子算法 ML-KEM-768。`btcli` 的质押命令默认启用。

它只隐藏内容，不保证成交价，所以要和价格保护一起用。官方文档说，小于约 1 TAO 的兑换和根网进出没有必要用。测试网的解密端没有运行，带防护的交易会被接受但不执行，要加 `--no-mev-shield`。

## 限价单

链上支持签名后由他人代为提交的限价单，v448 加入联动订单，一笔成交后可以取消另一笔。订单由链下中继提交，撮合方停机就不会成交。

## 父子 hotkey

验证者可以把某个子网上的质押权重按比例借给最多 5 个 childkey，alpha 不移动。常见用途有两个：每个子网用不同的热钥匙，一把泄露只影响一个子网；把权重借给实际运行验证者的人。

- 改动没有单独的频率限制，生效延迟一个子网 tempo（默认 360 块）。
- childkey 抽成 0 至 18%，默认 0，上调每 216,000 块一次。
- 新子网登记时，根网验证者会自动成为子网主 hotkey 的父节点。不愿意的要事先调用 `set_auto_parent_delegation_enabled(false)`。

最后一条直接关系到新子网：刚开的子网主 hotkey 往往一上来就带着根网借来的权重。

## 质押者没有的权利

- 不分享子网的营收，除非团队自愿回购或销毁。
- 不能否决子网主改规则。[信念锁](conviction.md) 是唯一的链上制衡，门槛很高。
- 子网注销时按注销规则清算，不保本，见 [子网生命周期](subnet-lifecycle.md#注销)。

## 泄露的质押代理也能亏钱

只有质押权限的代理不能转走余额，但拿到它的人可以反复做高滑点的买卖，让对手盘赚走差价。给质押代理加公告延迟，并监控不是自己发的公告。见 [钱包、代理与后量子](wallets.md)。

## 来源

- 官方：[Staking](https://www.bittensor.com/docs/guides/staking)，[Staking and pools](https://www.bittensor.com/docs/concepts/staking-pools)，[V448 发布页](https://www.bittensor.com/releases/v448-upgrade)
- 源码：[`staking/`](https://github.com/RaoFoundation/subtensor/tree/v602/pallets/subtensor/src/staking)
