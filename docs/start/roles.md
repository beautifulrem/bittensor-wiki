# 角色

> **状态**：现行  
> **核对**：v602，2026-12-24  
> **相关**：[UID 注册与淘汰](../mechanisms/uid-registration.md)、[质押与兑换池](../mechanisms/staking.md)、[按角色汇总的教训](../lessons/index.md)

链上有四种常见身份：矿工、子网验证者、子网主、质押者。一个人可以同时担任几种。每种身份都由一对密钥表示：coldkey 管钱，hotkey 管日常操作。

| | 矿工 | 子网验证者 | 子网主 | 质押者 |
|---|---|---|---|---|
| 做什么 | 按子网规则交付成果 | 评测矿工，提交权重 | 设计规则，维护代码，设定参数 | 把 TAO 换成 alpha 或存入根网 |
| 进场花费 | 一次注册费，默认最低 0.0005 TAO（各子网可改，高的约 1 TAO），按需求浮动 | 注册费，普通 Yuma 验证者还要达到质押门槛并取得许可 | 锁定金，按[注册时的报价](../mechanisms/subnet-lifecycle.md#锁定金)支付，新注册不退 | 最低 0.002 TAO |
| 收入 | alpha，默认占子网发放的 41% | 分红，默认从 41% 里先扣根网部分 | 默认 18% | 分红扣除验证者抽成 |
| 主要风险 | 被淘汰、规则改动、alpha 下跌 | 掉出许可名单会清空 bonds | 子网价格垫底被注销、被接管 | alpha 价格、滑点、子网注销 |
| 怎么离场 | 停机即可，alpha 随时可换 | 同左；提名人随时可撤 | 可转让，注销时不退锁定金（约 2025 年 10 月以前注册的旧子网例外，可退一部分） | 无解锁期，立即到账 |

<figure class="diagram objects">
  <strong>四种角色的分工</strong>
  <div>
    <span><i data-art="pen" aria-hidden="true"></i><b>子网主</b>制定规则</span>
    <span><i data-art="chip" aria-hidden="true"></i><b>矿工</b>交付成果</span>
    <span><i data-art="check" aria-hidden="true"></i><b>验证者</b>评测并打分</span>
    <span><i data-art="tau" aria-hidden="true"></i><b>质押者</b>选择质押对象</span>
  </div>
  <figcaption>同一人可以承担多种角色，例如一边提供算力，一边把 TAO 质押给验证者。</figcaption>
</figure>

## 矿工

矿工先在目标子网注册一个 hotkey，拿到一个 UID。默认每个子网有 256 个席位，满员后新注册者会挤掉排名最低且过了免疫期的人。新子网默认给新人 5,000 块（约 17 小时）保护，各子网可改。

不要假设注册了就有收入。2026 年 12 月 24 日前后的一次全网统计显示，142 个子网里有 29 个把矿工奖励全部发给子网主自己的 UID，另有 24 个最多只付给一个外部地址；付给十个以上外部地址的只有 43 个。[^survey] 注册前应当看这几项：过去几天有多少外部 coldkey 拿到奖励、头名占比多少、规则最近改过几次。

**为什么收不到奖励**：常见原因有四个。验证者还没评到这个 UID；提交揭示有一个 tempo 以上的延迟；子网是赢家通吃，只有第一名有份；子网把奖励导向了子网主的 UID。先用 `btcli query metagraph --netuid <n>` 看自己的 incentive 是否为零，再看验证者的权重里有没有自己。

## 子网验证者

验证者需要许可（permit）才能给别人打分。链在每个 epoch 按质押权重取前 K 名发许可，主网另有约 1,000 的最低质押权重。官方指南说，想有像样的收益，社区经验是 2 万 TAO 当量以上。[^validating]

质押权重不等于 TAO 数量。它等于该子网上的 alpha 加上根网 TAO 乘以 0.18。

失去许可会立刻删除 bonds，拿回许可后要从零积累。超过约 5,000 块不提交权重，会被当成不活跃，质押暂时不计入共识。

小验证者可以向大验证者要一个 childkey 委托，借用对方的质押权重。官方建议新子网主也走这条路：找一位有声誉的验证者为自己的子网运行验证。

## 子网主

子网主拿到的是一个 netuid、一个初始兑换池和一组可调参数。规则、验证者代码、矿工文档、网站都要自己写。完整流程见 [子网生命周期](../mechanisms/subnet-lifecycle.md)，成本估算见 [新子网的账](../analysis/new-subnet-economics.md)。

子网主可以自己定发放比例，也可以把给矿工的部分导向自己的 UID，这部分默认会被销毁。满一年以后，所有权可能被别人用 [信念锁](../mechanisms/conviction.md) 拿走。

## 质押者

质押者有两条路。把 TAO 存进根网，本金保持 TAO 计价，收益进入所选验证者的篮子；把 TAO 换成某个子网的 alpha，收益率通常更高，本金跟着 alpha 价格走。两者对比见 [根网与篮子](../mechanisms/root.md)。

官方文档里有时出现 slashing 一词，指的是验证者损失 bonds 和分红。质押者的本金不会因为验证者作恶而被扣。

## 其他身份

- **根网验证者**：在 netuid 0 注册，管理一篮子 alpha，见 [根网与篮子](../mechanisms/root.md)。
- **Gamma 服务商和买家**：用美元计价的积分买卖子网服务，见 [Gamma](../mechanisms/gamma.md)。
- **授权出块节点**：名单由管理密钥决定，外人无法申请。

[^survey]: 链上：基于区块 9,786,638 前后主网 metagraph 的统计，只看机制 0，所以会漏掉经机制 1 付款的子网。
[^validating]: 官方：[Validating](https://www.bittensor.com/docs/guides/validating)。
