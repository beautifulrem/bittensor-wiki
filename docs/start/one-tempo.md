<script setup lang="ts">
import TempoLab from "../.vitepress/theme/TempoLab.vue"
</script>

# 单轮 tempo 的记账与结算

> **状态**：现行<br>
> **核对**：v602，主网区块 9,805,628（2026-12-26）<br>
> **相关**：[子网份额](../mechanisms/subnet-share.md)、[子网内部拆分](../mechanisms/emission-split.md)、[Yuma 共识](../mechanisms/yuma.md)

矿工节点在链下持续提供算力服务，但链上代币激励并不逐块直接划入个人账户：subtensor 每产出一个区块先向各子网的待发账户累加预算，待到达结算周期末再依据权重矩阵一次性分账。两次自动结算之间的区块间隔参数称为 **tempo**，单次到期结算过程称为 **epoch**；主网子网的默认 `tempo` 为 360 块，按每块 12 秒折算约 72 分钟一轮。

<TempoLab />

## 逐块记账与队列推进

设某子网上一次成功结算落在区块 1,080，下一次正常到期高度即为 1,440：本轮累计覆盖区块 1,081 至 1,440（含首尾共 360 块），且运行时在区块 1,440 内遵循“先记入当块预算、后提取总账结算”的顺序：

1. 区块初始化时计算全网当块 [TAO 新发行量](../mechanisms/issuance.md)，并扫描尝试揭示已达目标轮次的加密权重（若某子网预计因当块结算名额已满而顺延，则本块一并跳过其自动揭示）。
2. 按各子网 [竞争份额](../mechanisms/subnet-share.md) 切分当块新铸 TAO：设当块全网发行 0.5 TAO、该子网占 2%，即分到 0.01 TAO，全额用于 [兑换池双边注资或协议买入](../mechanisms/alpha-pool.md)，不进入矿工奖励池。
3. 按该子网自身的累计发行档位铸造参与者侧 alpha（设每块铸 1 枚），先按 [拆分向量](../mechanisms/emission-split.md) 扣除直接销毁与回收份额，再将其余槽位累加至各待发暂存项。
4. 遍历所有非根子网是否到达结算高度；即便某子网在到期当块已无新增铸币，此前累积在待发池中的余额仍会触发结算划拨。
5. 完成当块到期子网结算后，推进根网篮子待入账队列（每块轮转一位验证者）与兑换池池税扣减，最后更新平滑价格慢线、快线及根比例。[^block]

## 到期结算块的执行顺序

验证者在链下按子网自定义频率抽测 GPU 在线率与吞吐率；若子网开启了 [提交揭示（commit-reveal）](../mechanisms/commit-reveal.md)，到期结算读取的是若干轮前封存的那批评分：例如子网刚走完第 12 轮、即将在当块执行第 13 轮结算且揭示延迟设为 2 轮时，链从各子机制各自的队列中调取标记为第 11 轮的已揭示权重。

排到目标子网执行 epoch 时，运行时先校验是否存在同一 `hotkey` 重复占据多个 UID 的异常状态；校验通过后一次性取出待发池余额，顺次检查是否满足 [信念锁易主条件](../mechanisms/conviction.md)，再按各机制权重矩阵核算奖励（若当轮恰好完成链上易主，子网主分成即刻划归新任所有者）。[^sequence] 在 [Yuma](../mechanisms/yuma.md) 子网中，当轮共识计分沿用上一轮写定的验证者许可名单，新的许可名单在各子机制结算完毕后按最新质押权重重算写回；当块新晋取得许可的普通验证者不会向刚刚结束的这一轮补投权重。

## 单轮 360 枚预算的完整核算 {#数字走一遍}

设该子网在 360 块内逐块正常记账，未启用直接销毁、回收或 Gamma 服务积分槽位，采用默认拆分向量近似值，且根网全程满足分红条件、根网基线稳定占总预算的 5.4%（忽略最小单位取整）：

| 结算前暂存槽位 | 每块累加（alpha） | 360 块合计（alpha） |
|---|---:|---:|
| 子网主分成 | 0.18 | 64.80 |
| 矿工激励总池 | 0.41 | 147.60 |
| 根网验证者分红（抽成前） | 0.054 | 19.44 |
| 本地验证者分红（抽成前） | 0.41 − 0.054 | 128.16 |
| **合计** | **1.00** | **360.00** |

### 双机制矿工奖励的削平与合并 {#矿工甲的两份成绩单}

设该子网将 147.6 枚矿工总预算平分给算力与在线率两套子机制（各 73.8 枚）。在算力机制中，共有两名持有许可的活跃验证者，有效质押占比分别为 60% 与 40%，仅对矿工甲、乙两席打分，采用半数质押中位数截断的常规 Yuma 共识：

| 验证者有效质押占比 | 给甲原始分 | 给乙原始分 | 截断后给甲 | 截断后给乙 |
|---|---:|---:|---:|---:|
| 60% | 0.50 | 0.50 | 0.50 | 0.50 |
| 40% | 0.25 | 0.75 | 0.25 | 0.50 |

甲、乙两列的半数质押上限均为 `0.50`。截断后甲的质押加权得分为 `0.6 × 0.5 + 0.4 × 0.25 = 0.4`，乙为 `0.5`；按总和 `0.9` 归一化后，甲占算力预算的 `4/9`，乙占 `5/9`。另设在线率机制独立结算后甲占 `1/3`、乙占 `2/3`，两套机制按 `hotkey` 合并后的毛激励如下：

| 矿工席位 | 算力机制（alpha） | 在线率机制（alpha） | 合计分到（alpha） |
|---|---:|---:|---:|
| 矿工甲 | 32.8 | 24.6 | 57.4 |
| 矿工乙 | 41.0 | 49.2 | 90.2 |

<figure class="diagram">
  <strong>算力与在线率两套机制（各 73.8 枚）的矿工分成</strong>
  <b>算力</b>
  <div class="bars" style="--tall: 40px; --room: 64px">
    <div style="--end: 66.67" data-k="1"><span>甲</span><i class="rest" style="--size: 66.67"></i><b>32.8</b></div>
    <div style="--end: 83.33" data-k="2"><span>乙</span><i class="rest" style="--size: 83.33"></i><i class="paid" style="--from: 66.67; --size: 16.67">+8.2</i><b>41.0</b></div>
  </div>
  <b>在线率</b>
  <div class="bars" style="--tall: 40px; --room: 64px">
    <div style="--end: 50" data-k="1"><span>甲</span><i class="rest" style="--size: 50"></i><b>24.6</b></div>
    <div style="--end: 100" data-k="2"><span>乙</span><i class="rest" style="--size: 100"></i><i class="paid" style="--from: 50; --size: 50">+24.6</i><b>49.2</b></div>
  </div>
  <figcaption>蓝色标出乙比甲多拿的部分：两套机制合计多 32.8 枚，其中 24.6 枚（占四分之三）来自在线率机制。</figcaption>
</figure>

甲、乙合计分到 147.6 枚，刚好分完矿工预算。入账时，若矿工甲自设的 [注册押金](../mechanisms/collateral.md) 还差 2 枚，链会先扣下 2 枚补足押金，剩下 55.4 枚记入其质押份额；若该席位归属子网主名下 `hotkey`，则按 [子网主关联奖励扣除规则](../mechanisms/emission-split.md#发给子网主-uid-的矿工奖励) 销毁或回收。[^miner]

### 验证者质押占比与实际分红的偏离 {#质押占六成能否直接拿六成分红}

验证者持有 60% 有效质押并不直接对应 60% 的分红份额：分红权重由历史债券（`bonds`）累积值与所投矿工的当轮最终激励交叉相乘得出，随后再按该验证者的本地 alpha 与折算根网 TAO 比例切分流向。设某验证者经矩阵结算分得本地毛分红 50 枚、抽成率设为 10% 且无押金缺口，运行时先向该验证者划拨 5 枚抽成，余下 45 枚注入其本地质押份额池。[^div]

根网侧的 19.44 枚同样属于抽成前毛预算。扣除各验证者抽成后，待存入 [根网篮子](../mechanisms/root.md) 的 alpha 先进入全局待冲刷队列；链每个区块至多出队处理一位 `hotkey` 的待存款项（同一 `hotkey` 跨多个子网的待存额可单次合并入篮），因此本子网 epoch 结束当块，根网篮子未必已经入账。个人质押者如何从本地 45 枚净分红中折算个人所得，见 [TAO 质押与兑换链路](one-tao.md#质押者份额池分红折算)。

### 六成质押在 Yuma 2 与 Yuma 3 下的首轮分红对照

聚焦上述算力机制，设历史 `bonds` 为空、`β = 1`、验证者甲与验证者乙的固定学习率相同且大于零（忽略定点截断），结合矿工甲占 `4/9`、矿工乙占 `5/9` 的结算份额，可直接对比两代分红公式的差异：

| 验证者 | 有效质押占比 | 截断后给甲、乙得分 | 质押乘截断得分（甲列、乙列） |
|---|---:|---|---|
| 验证者甲 | 60% | 0.50、0.50 | 0.30、0.30 |
| 验证者乙 | 40% | 0.25、0.50 | 0.10、0.20 |

- [Yuma 2](../mechanisms/yuma-2.md#为什么第一轮能用行和验算) 先将评分乘以质押（取最右列）再按列归一化：验证者甲在矿工甲列占 `0.30 ÷ 0.40 = 3/4`，在矿工乙列占 `0.30 ÷ 0.50 = 3/5`，加权矿工激励后分得 `3/4 × 4/9 + 3/5 × 5/9 = 2/3`（约 `66.67%`）。
- [Yuma 3](../mechanisms/yuma-3.md#三席验证者的分红逐格复算) 先对未乘质押的评分列做归一化，最后一步才乘当轮质押：验证者甲在矿工甲列占 `0.50 ÷ 0.75 = 2/3`、在矿工乙列占 `1/2`，未加权债券得分为 `2/3 × 4/9 + 1/2 × 5/9 = 31/54`（验证者乙为 `23/54`）；末尾乘以各自质押后比例变为 `31 × 0.6 ∶ 23 × 0.4 = 93 ∶ 46`，验证者甲分得 `93 / 139`（约 `66.91%`）。

上述两组比例仅覆盖算力单套机制；在线率机制虽已知矿工最终占比为 `1/3` 与 `2/3`，但未给定各验证者的原始选票与历史债券，无法单凭矿工入账额反推验证者甲在两套机制合并后的总分红（上一节演示抽成所用的 50 枚也是单独给定的数值）。

### 无有效权重时的 Yuma 与 Null 回退分支 {#一张有效票也没有}

若两套子机制在当轮过滤后均无任何有效矿工评分，Yuma 与 [Null](../mechanisms/null.md) 共识按各自规则回退：在 Yuma 子网中，矿工激励清零且未发出的矿工预算并入本地分红池（本例合并为 `147.60 + 128.16 = 275.76` 枚），无正常共识分红时优先按活跃窗口内的有效质押比例分配，活跃质押也是零时改按过滤后的总质押分配，仍无人可领的余款执行回收；在 Null 子网中，只要子网内有正质押，当选验证者的空权重行会将该机制的 73.8 枚矿工预算在全体已注册 UID 间平分（如 4 个已注册 UID 先各分 18.45 枚，再按规则销毁或回收子网主名下席位的份额），若全子网总质押也是零，本地分红池会一并转入矿工均分池，而根网基线预算不参与并入。[^fallback]

## 子网结算错峰与延期调度 {#结算不会同时发生}

### 旧版 361 块取模公式与 v423 调度迁移

在 v422 及更早版本中，倒计时公式写为 `tempo − ((当前高度 + netuid + 1) mod (tempo + 1))`（返回 0 时触发结算），因此当参数 `tempo = 360` 时，真实结算间隔实为每 **361** 块循环一次，这也是早期技术文档普遍记载“361 块一轮”的根源。v423 迁移时先将各子网的首次到期块对齐旧公式，此后统一改从 `LastEpochBlock` 累加整 `tempo` 块起算。[^tempo] 设升级发生在区块 1,000（此时子网 1 距下次结算余 `360 − (1,002 mod 361) = 80` 块，子网 2 余 79 块），无其他延期时两代公式的后续触发高度对比如下：

| 子网编号 | 沿用 v422 旧公式 | v423 起现行公式 |
|---|---|---|
| SN1 | 1,080 → 1,441 | 1,080 → 1,440 |
| SN2 | 1,079 → 1,440 | 1,079 → 1,439 |

新建子网在注册时也会按 `netuid` 自动错峰：若 SN17 在区块 10,000 注册且采用默认 `tempo = 360`，初始调度锚点写为 `10,000 − (17 mod 360) = 9,983`，首次自动到期落在区块 10,343（实际开始累加排放还须满足手动启动条件，见 [子网生命周期](../mechanisms/subnet-lifecycle.md#启动)）。

### 到期、延期与跳过

主网区块 9,805,628 上的单块结算上限 `MaxEpochsPerBlock` 为 2（多机制子网在单块内合并占用 1 个名额）。设甲、乙、丙三个子网同时在区块 1,440 到期、遍历顺序为甲 → 乙 → 丙且输入均合法：

| 共识组合 | 区块 1,440 结算对象 | 区块 1,441 结算对象 |
|---|---|---|
| 三网均为 Yuma | 甲、乙结算，丙因满额顺延 | 丙结算 |
| 仅丙采用 Null | 丙优先结算，且当块总名额收紧至 1 | 甲、乙结算 |

v482 引入了到期 Null 子网优先抢占并将当块并发上限收紧为 1 的保护逻辑。在第一行全 Yuma 情形下，若子网丙上次结算于 1,080 块且每块累加 1 枚 alpha，顺延至 1,441 块结算时当轮共分账 361 枚（多出的 1 枚来自排队当块的正常累加），且其下一次到期高度顺延为 `1,441 + 360 = 1,801`。[^limits]

| 调度事件 | 待发池余额处理 | 调度锚点与轮次计数 |
|---|---|---|
| 当块名额已满（`EpochDeferred`） | 原数保留，下一区块继续排队 | 锚点与轮次均不推进 |
| 输入状态异常（`EpochSkipped`） | 原数保留，等待后续区块补试 | 锚点更新，轮次计数加 1 |
| 正常结算完成 | 全额提取并按权重矩阵发放 | 锚点更新，轮次计数加 1 |

自 v438 起，只要当前区块距上次成功结算的间隔计数严格大于本子网 `tempo`，就算不是整周期倍数块也能触发补试（例如第 360 块因输入异常跳过后，若第 361 块异常已解除且当块有空余名额，即可立即补结算）；但该间隔计数器封顶于 `tempo + 1`，无法单凭该字段反推历史停摆总时长。[^retry]

### 调整周期与提前结算

v602 允许子网主在避开结算前 10 块管理冻结窗口（`AdminFreezeWindow`）且距上次改周期已满 360 块冷却期的前提下，将 `tempo` 设在 `360` 至 `50,400` 块之间；修改操作会重置调度起点，已累积的待发池余额原数保留。若子网关闭了提交揭示、当前无挂起的提前结算请求且距下次自动到期超过 10 块冻结窗口，子网主还可调用 `trigger_epoch` 预约提前结算（例如在区块 1,200 提交请求，目标执行块将排在 `1,200 + 10 = 1,210`，到期仍受单块 2 个子网的并发上限约束）。[^manual]

## 链上状态核查命令

```bash
# 查询目标子网距下次预计结算的剩余块数
btcli query epoch-status --netuid 1
# 读取最近一次结算写回的席位激励与分红分布
btcli query metagraph --netuid 1
# 查看子网当前拆分向量与根网基线占比
btcli subnets emission show --netuid 1
```

主网区块 9,805,628 上，144 个非根子网中有 140 个维持 `Tempo = 360`；例外包括历史遗留的 SN1（`Tempo = 99`，低于现行接口允许新设的 360 下限），以及主动拉长周期的 SN18（`1,800`）、SN19（`7,200`）和 SN38（`1,440`）；源码中的参数范围仅约束新发起的修改交易，不能据此推定早期已落库的历史配置均在该区间内。查询进度时还要区分预计值与落库值：`epoch-status` 返回的是理论倒计时，某子网因同块并发满额顺延到下一块时，返回值可能停在剩余 `0` 块，核实结算是否真正执行需结合链上事件与记录最近成功执行高度的 `LastMechansimStepBlock`（保留上游源码拼写）交叉确认。[^read]

[^block]: 源码：[`block_step_for`](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/block_step.rs#L12-L54)、[延期跳过自动揭示](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/block_step.rs#L183-L196)、[v602 `run_coinbase_for` 先记后取](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/run_coinbase.rs#L96-L135)、[配池及买入预算](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/run_coinbase.rs#L327-L372)。
[^sequence]: 源码：[v602 轮次预读](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/weights.rs#L1667-L1678)、[按轮次选取提交](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/reveal_commits.rs#L39-L67)、[v602 重复检查](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/epoch/run_epoch.rs#L1992-L2003)、[取款与易主](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/run_coinbase.rs#L600-L638)、[发放时读取子网主](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/run_coinbase.rs#L740-L772)。
[^miner]: 源码：[v602 预算拆分](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/mechanism.rs#L777-L805)、[分机制执行并按 hotkey 合计](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/mechanism.rs#L859-L934)、[v602 中位数、削平和归一化](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/epoch/run_epoch.rs#L995-L1019)、[v602 扣留和入账](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/run_coinbase.rs#L785-L841)。
[^div]: 源码：[按来源分账](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/run_coinbase.rs#L960-L1023)、[抽成及质押池](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/run_coinbase.rs#L854-L900)、[v602 根网分红入队](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/run_coinbase.rs#L910-L938)、[每块轮转处理](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/staking/basket_flush.rs#L369-L396)。
[^fallback]: 源码：[v602 Yuma 零分回退](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/epoch/run_epoch.rs#L1151-L1162)、[全零不分](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/epoch/run_epoch.rs#L62-L89)、[剩余预算和回收](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/run_coinbase.rs#L1070-L1091)、[分项预算](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/epoch/null_epoch.rs#L231-L258)、[空评分或无质押](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/epoch/null_epoch.rs#L405-L438)。
[^tempo]: 源码：[`blocks_until_next_epoch` 实际返回值](https://github.com/RaoFoundation/subtensor/blob/v3.4.7-422/pallets/subtensor/src/coinbase/run_coinbase.rs#L1030-L1054)、[v423 迁移计算](https://github.com/RaoFoundation/subtensor/blob/v3.4.8-423/pallets/subtensor/src/migrations/migrate_dynamic_tempo.rs#L66-L99)、[新公式](https://github.com/RaoFoundation/subtensor/blob/v3.4.8-423/pallets/subtensor/src/coinbase/run_coinbase.rs#L1086-L1118)、[v602 `init_new_network`](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/subnet.rs#L543-L565)。
[^limits]: 官方：[v482](https://github.com/RaoFoundation/subtensor/releases/tag/v482)。源码：[Null 优先](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/run_coinbase.rs#L494-L517)、[延期状态](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/run_coinbase.rs#L568-L598)、[下一轮起点](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/run_coinbase.rs#L636-L652)。
[^retry]: 官方：[v438](https://www.bittensor.com/releases/v438-upgrade)。源码：[v438 补试条件](https://github.com/RaoFoundation/subtensor/blob/v438/pallets/subtensor/src/coinbase/run_coinbase.rs#L1156-L1170)、[v602 调度三种结果](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/run_coinbase.rs#L568-L652)、[补试条件](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/run_coinbase.rs#L1293-L1307)。
[^manual]: 源码：[v602 周期范围](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/lib.rs#L2972-L2980)、[设置条件](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/tempo_control.rs#L16-L44)、[只改周期和起点](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/utils/misc.rs#L154-L160)、[`do_trigger_epoch`](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/tempo_control.rs#L84-L125)。
[^read]: 源码：[成功高度](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/run_coinbase.rs#L656-L680)、[v602 查询字段](https://github.com/RaoFoundation/subtensor/blob/v602/sdk/python/bittensor/reads/epochs.py#L101-L131)、[预计高度](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/run_coinbase.rs#L1326-L1345)。主网读数按[归档节点示例](../mechanisms/parameters.md#子网实际采用的共识)查询 `Tempo`。
