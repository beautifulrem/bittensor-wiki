<script setup lang="ts">
import ChildkeyLab from "../.vitepress/theme/ChildkeyLab.vue"
</script>

# 角色

> **状态**：现行<br>
> **核对**：v602，参数取自主网区块 9,805,628（2026-12-26），席位统计另补区块 9,820,880（2026-12-28）<br>
> **相关**：[网络概览](overview.md)、[UID 注册与淘汰](../mechanisms/uid-registration.md)、[质押与兑换池](../mechanisms/staking.md)、[按角色汇总的教训](../lessons/index.md)

单个子网的日常运转涉及四类链上身份：矿工提供底层机器并交付计算结果，验证者抽检服务质量并提交评分权重，子网主维护任务协议与子网超参数，质押者将资金挂在选定验证者名下参与分红；同一主体可同时兼任多种角色。例如，按 [TAO 质押、分红与兑换](one-tao.md) 把 1 TAO 换成子网 alpha、挂入现有验证者池，这一账户即属质押者，无需注册矿工席位；若该账户同时计划接入自有显卡，则须另行按矿工规则注册 UID。

链上操作通过冷热双密钥隔离权限：`coldkey` 离线保管资产与所有权，转账、增减质押和转让子网均须由其签名；`hotkey` 部署在业务服务器上，仅用于注册 UID 席位、提交评测权重及签发节点间服务请求。即便服务器上的 `hotkey` 泄露，攻击者也无法直接划转 `coldkey` 名下的 TAO 本金，但可冒用验证者身份提交废票并损毁其历史债券（`bonds`）积累，详见 [钱包、代理与后量子](../mechanisms/wallets.md)。

| | 矿工 | 子网验证者 | 子网主 | 质押者 |
|---|---|---|---|---|
| 核心职责 | 按子网规则交付算力或模型成果 | 评测矿工产出并提交权重向量 | 设计任务协议、维护代码与设定超参数 | 将 TAO 换成子网 alpha 或存入根网 |
| 准入成本 | 单次注册费，默认下限 0.0005 TAO（主网中位数约 0.012 TAO，热门子网约 1 TAO），随注册需求浮动 | 席位注册费；普通 Yuma 验证者另需跨过质押权重门槛并排入前 K 名取得许可 | 子网注册锁定金，按 [成交时动态报价](../mechanisms/subnet-lifecycle.md#锁定金) 销毁支付，新注册子网注销不退 | 单笔最低 0.002 TAO |
| 收益来源 | 本网 alpha，默认占子网排放的 41% | 验证者分红，默认从 41% 槽位中先划扣根网基线份额 | 子网主分成，默认 18%（可在 0–33% 区间调整） | 验证者分红扣除抽成后的净额 |
| 主要风险 | 席位被新节点覆盖淘汰、评分规则变更、alpha 贬值 | 跌出许可名单导致历史 `bonds` 清零 | 子网价格垫底被注销、满一年后遭信念锁接管 | alpha 价格下跌、浅池滑点、子网被注销 |
| 退出路径 | 停机不退注册费，变现额取决于可用 alpha 与兑换池深度 | 赎回可用质押，受注册押金与信念锁冻结约束 | 可转让所有权；锁定金退还与否取决于历史注册区块 | 子网侧受池深滑点与冻结额约束，根网侧受持有期与借贷锁定约束 |

<figure class="illustration">
  <strong>冷热密钥隔离与四类子网身份</strong>
  <span class="plate"><img src="/images/roles-key-hierarchy.webp" alt="以离线与在线权限边界分隔：左侧离线冷钥域包含主冷钥 coldkey（保管本金、增减质押、持有子网所有权）、由冷钥或 Owner 代理签名的子网主（销毁锁定金建网、设定拆分向量与超参数）以及质押者；右侧在线热钥域包含运行明文 hotkey 的矿工席位与子网验证者（挂载质押者 SharePool 份额池并支持向子热钥 childkey 借出投票权重）。" width="1536" height="864" loading="lazy" decoding="async" /></span>
  <figcaption>资产所有权、质押与子网主超参数签名均留在离线 <code>coldkey</code>（或受限代理）域内，质押者资金挂入验证者 <code>SharePool</code> 份额池；业务服务器上的明文 <code>hotkey</code> 仅承担矿工席位与验证者权重在线签名。</figcaption>
</figure>

## 矿工

矿工将 `hotkey` 注册至目标子网以获取一个 UID 席位。新建子网默认开放 256 个席位，默认免疫保护期为 5,000 块（约 16.7 小时）。子网满员触发淘汰时，链优先在已过免疫期的老席位中挑选排放最低者替换；若老席位总数不超过保留下限，链就会在仍在免疫期内的新席位中淘汰排放最低的一席，详见 [UID 注册与淘汰](../mechanisms/uid-registration.md#淘汰规则)。

取得席位并不保证能分到排放。主网区块 9,786,638（2026-12-23）的 142 个非根子网中，单看机制 0 有 28 个子网的非零矿工激励全部流向子网主关联地址；合并正预算机制后，至少有 10 个外部 `coldkey` 拿到激励的子网共 44 个。至区块 9,820,880（2026-12-28，共 145 个子网，其中 120 个满员），全网 35,949 个已占用 UID 席位中仅 5,162 个拿到非零激励（占比 14.4%），单个子网拿到激励的外部冷钱包中位数只有 2 个。[^survey] 矿工进场前应先核查目标子网的活跃外部收款地址数、头名集中度与近期评分代码改动记录。

### 零激励席位的四步排查顺序

| 链上观测现象 | 核查项 |
|---|---|
| 席位列表中查不到自身 `hotkey` | 核对注册区块高度及后续是否已被新节点覆盖，不可仅凭旧 UID 编号检索 |
| 席位仍在，但权重矩阵无任何得分 | 检查验证者是否已完成链下评测，或加密权重是否还在 [时间锁等待揭示期](../mechanisms/commit-reveal.md#双时钟模型与三种揭示结局) |
| 已有验证者打分，但 `incentive` 仍为零 | 检查该笔分数是否未达半数质押共识、子网是否采用赢家通吃规则，或是否查错了子机制编号 |
| 事件有奖励记录，但可提取余额偏少 | 核对自设 [注册押金](../mechanisms/collateral.md) 自动回补差额、[信念锁](../mechanisms/conviction.md) 占用额以及子网主关联 UID 扣减规则 |

在开启多套评测机制的子网中，若节点甲仅在机制 1 获奖而机制 0 得分为零，单独查询机制 0 的 `incentive` 数组只能读到零值；排障时须先遍历各子机制的排放事件并按同一 `hotkey` 汇总金额，再核对押金回补与实际入账额。[^balance]

## 子网验证者

普通 Yuma 子网在结算时先剔除质押权重低于全网门槛（主网 `StakeThreshold = 1,000`）的席位；余下非零权重节点按权重取前 K 名授予验证者许可（子网主关联 UID 享有免检例外），采用 [Null](../mechanisms/null.md) 共识的子网每轮则仅由质押权重最高的一席单独决选。1,000 仅为 Yuma 普通验证者的准入下限，竞争激烈子网的前 K 名截断线通常远高于该数值；官方文档另提及的社区回本经验值不构成链上许可条件。[^validating]

验证者的质押权重由本地 alpha 与折算后的根网 TAO 共同构成，两种代币单位不同，不可直接相加。在无子热钥借权重的前提下，设某验证者在本子网持有 820 枚 alpha、在根网持有 1,000 TAO，按取样时的折算系数 `TaoWeight ≈ 0.18` 计算，其综合质押权重约为 `820 + 1,000 × 0.18 = 1,000`；若存在父子热钥借用，须先从本地与根网两部分各自扣减借出比例，再加上从父节点借入的份额，临界值应按链上定点精度复核。[^permit]

验证者权重的默认活跃窗口为 `floor(13,889 × 360 / 1,000) = 5,000` 块（若子网将 `tempo` 改为 720 且系数不变，窗口同步放大至 10,000 块）：上次更新在区块 10,000 时，至区块 15,000 仍视为活跃，15,001 起判定为停更。由于提交加密承诺同样会刷新 `LastUpdate` 时间戳，时间戳处于窗口内并不代表最新评分已完成揭示。[^window] 超过活跃窗口会将该行质押从当轮常规 Yuma 共识中剔除；而在结算末失去下一轮验证者许可，则会直接清空该席位累积的历史 `bonds`，待日后重获许可时从零计起，详见 [权重过滤条件](../mechanisms/yuma.md#权重矩阵的五道前置过滤)。中小型验证者可通过 `childkey` 借用头部验证者的质押权重，官方文档也建议新子网邀请成熟验证者用子热钥参与初期评测。

### 链下分数到 u16 整数权重的量化

验证者在链下算出各矿工的浮点得分后，要先转成 16 位无符号整数（`u16`，上限 `65,535`）才能提交上链。设某验证者对三名外部矿工打分（无自评，子网允许单项最高占比 100%，但要求至少包含 3 项非零权重）：按 v602 随附 Python SDK 的标准转换路径，程序以最大分值作分母将各项缩放至 `65,535` 并四舍五入取整，剔除取整后为零的项，最后校验剩余项数是否达到 `MinAllowedWeights`。[^quantize]

| 原始浮点得分 | 按最大值缩放至 65,535 | 剔除零值后剩余项数 | 提交校验结果 |
|---|---|---|---|
| 3、1、0 | 65,535、21,845、0 | 2 项 | 未达 3 项下限，拒绝提交 |
| 3、1、0.00001 | 65,535、21,845、约 0.218（取整为 0） | 2 项 | 原始有 3 项正分，量化截断后仍不足 3 项 |
| 3、1、0.0001 | 65,535、21,845、约 2.185（取整为 2） | 3 项 | 通过最小项数校验 |

将原始得分整体同乘 10 会使最大值同步放大 10 倍，无法挽回因相对悬殊而四舍五入归零的尾项；提交的整数向量之和允许大于 `65,535`，进入 [Yuma 结算](../mechanisms/yuma.md#步骤) 后链会在过滤完无效列后按行和重新归一化。若子网限制单项最大权重上限（`MaxWeightsLimit`），标准路径会先截断超限分值再执行量化；而 [Null](../mechanisms/null.md) 共识支持直接传入原始整数并严格保留比例：例如子网要求 2 项且上限设为 `32,767 / 65,535`（约 50%）时，传入 `3` 与 `1`（最大项占 75%）会被原始整数路径直接拒绝，因为任意两项非负数要同时满足上限就必须各占 50%。[^quantize] 排查丢失的选票时，须顺次核对四层数据：[链下本地得分](../analysis/verification.md#单题得分到链上权重的三层折算)、`u16` 量化后保留的 UID 列表、对应子机制揭示的权重行，以及链上过滤后进入结算的矩阵单元；任一前置环节丢失的 UID 均无法在后续归一化中恢复。

### childkey 权重借用与分账

设父热钥甲名下持有 1,600 枚本子网 alpha，子热钥乙持有 300 枚（双方均无根网质押及其他子热钥借用）。甲通过 `childkey` 把 50% 质押权重借给乙后，**底层 alpha 代币始终留在各自名下不动，仅在投票与分红核算时将 800 单位权重划归乙使用**。[^permit] 借用生效后，子热钥乙的可用投票权重升至 1,100（跨过普通许可的最低门槛 `StakeThreshold = 1,000`，仍需排入前 K 名），而父热钥甲剩余权重降至 800，按普通验证者标准跌破准入线。

<ChildkeyLab />

子热钥抽成仅对借入权重对应的那部分分红计收。在上述 50% 出借、且甲乙两个 `hotkey` 分属不同 `coldkey` 的设定下，若子热钥乙拿到许可并在某轮分到 110 枚 alpha 毛分红，则父热钥甲出借的 800 权重对应 `110 × 800 ÷ 1,100 = 80` 枚，乙按 10% 子热钥抽成率从中截留 8 枚，而乙自有 300 权重对应的 30 枚无需重复抽成。[^childkey] 经此切分后，回流至父热钥甲池的毛额为 72 枚，留在子热钥乙池的毛额为 38 枚；两侧随后各自扣除验证者抽成（`take`），再按 [份额池（SharePool）](../mechanisms/staking.md#份额池sharepool记账) 向名下质押者结算（本例沿用区块 9,805,628 的 `CKBurn = 0`，忽略定点舍入）。

<details>
<summary>边界算例：出借比例由 50% 下调至 40% 时的许可失效</summary>

沿用上例参数，若父热钥甲将出借比例从 `50%` 下调至 `40%`，子热钥乙借入的权重降至 `1,600 × 40% = 640`，叠加自有 `300` 后合计 `940`，低于普通 Yuma 验证者的质押权重准入线 `1,000`（子网主免检席位除外）。乙失去验证者许可后无法继续提交有效权重，下一轮结算写回时其历史 `bonds` 同步清零。

</details>

## 子网主

子网主销毁支付动态锁定金后，获得专属 `netuid`、初始兑换池与一组子网级超参数控制权；任务通信协议、验证者评测代码、矿工接入套件与辅助设施均由子网团队在链下自行研发维护。绝大多数子网超参数的修改冷却期为 2 个 tempo（调整 `tempo` 本身固定间隔 360 块），且每次结算前最后 10 块的管理冻结窗口（`AdminFreezeWindow`）内禁止变更参数。注册至注销的完整状态机见 [子网生命周期](../mechanisms/subnet-lifecycle.md)，成本与补贴变现测算见 [新子网成本与收支测算](../analysis/new-subnet-economics.md)。

子网主可每隔 360 块修改一次 [拆分向量](../mechanisms/emission-split.md)（其中子网主分成上限为 33%），也可在拆分向量中直接配置销毁或回收槽位，或将矿工激励指向子网主关联 UID（按 `RecycleOrBurn` 自动执行销毁或回收）。子网注册满 365 天（`2,629,800` 块）后，若信念排名第一的目标 `hotkey` 绑定有效外部 `coldkey`、名下信念值严格超过合格流通 alpha 的 18% 且通过席位校验，可通过 [信念锁](../mechanisms/conviction.md) 触发链上易主。

## 质押者

质押者配置资金共有两条路径：将 TAO 质押在根网（`netuid 0`），本金维持 TAO 计价，各子网分红汇入所选验证者的 `β` 篮子份额；或通过兑换池将 TAO 换为特定子网的 alpha，本金与分红同步承受该子网 alpha 的汇率涨跌与池深滑点。两条路径的净值与风险对比见 [根网与篮子](../mechanisms/root.md)。

账户在单一子网内的可赎回余额受多重锁定共同约束：若名下共持有 100 枚 alpha，其中 20 枚处于信念锁期内、15 枚用作席位注册押金，在无借贷冻结等其他占用时至多可解质押 65 枚；且押金校验按每个 `hotkey` 独立核算，其他热钥名下富余的质押无法替当前热钥垫付押金下限。[^lock] 官方文档偶用“slashing”指代验证者损失历史 `bonds` 与当轮分红，但 subtensor 协议层不存在扣罚质押者本金的链上罚没机制：验证者停更超过活跃窗口后，当轮有效质押置零（Yuma 2 下停更首轮仍可能凭衰减后的历史 `bonds` 分到一点分红，Yuma 3 下正常分红当轮归零），跌出许可名单后历史 `bonds` 清空；质押者名下的 alpha 份额数量全程保持原数，仅承受市场价格波动。

## 其他网络身份

除单个子网内部的四类参与者外，协议还包含三类跨子网或链级身份：根网验证者在 `netuid 0` 持有席位并调配一篮子子网 alpha 分红，见 [根网与篮子](../mechanisms/root.md)；Gamma 服务商与调用方用锚定美元的链上积分，结算推理或算力账单，见 [Gamma 服务积分](../mechanisms/gamma.md)；打包出块与 GRANDPA 终局投票的 20 个授权节点，由链级管理密钥静态指定，不对外开放注册，见 [出块与终局](../mechanisms/chain-consensus.md)。

[^survey]: 链上：主网区块 9,786,638（142 个子网）与区块 9,820,880（145 个子网，`SubnetworkN`、`MaxAllowedUids`、`Incentive`、`Keys`、`Owner`），统计口径见 [头部子网一览](../subnets/overview.md#全网情况)。
[^quantize]: 源码：[v602 随附 SDK 的取整](https://github.com/RaoFoundation/subtensor/blob/v602/sdk/python/bittensor/intents/weights.py#L116-L142)、[两条提交路径及最小项数](https://github.com/RaoFoundation/subtensor/blob/v602/sdk/python/bittensor/intents/weights.py#L304-L369)、[精确比例测试](https://github.com/RaoFoundation/subtensor/blob/v602/sdk/python/tests/unit/test_null_weights.py#L13-L39)。官方：[权重提交说明](https://www.bittensor.com/docs/tx/set-weights)。
[^childkey]: 源码：[v602 `split_parent_child_dividends`](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/run_coinbase.rs#L1125-L1250)、[`get_ck_burn`](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/staking/stake_utils.rs#L273-L277)。链上：主网区块 9,805,628，`SubtensorModule.CKBurn = 0`。
[^validating]: 官方：[Validating](https://www.bittensor.com/docs/guides/validating)。
[^balance]: 源码：[每机制的激励和事件](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/epoch/run_epoch.rs#L125-L142)、[合并金额](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/mechanism.rs#L923-L938)、[押金与入账](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/run_coinbase.rs#L809-L841)。
[^permit]: 源码：[v602 `get_stake_weights_for_network`](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/staking/stake_utils.rs#L408-L499)、[门槛和许可](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/epoch/run_epoch.rs#L745-L807)、[提交权重的许可检查](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/weights.rs#L1551-L1558)。
[^window]: 源码：[v602 默认系数](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/lib.rs#L2981-L2993)、[期限计算](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/utils/misc.rs#L680-L690)、[严格比较](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/epoch/run_epoch.rs#L713-L729)、[提交即更新](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/weights.rs#L653-L669)。
[^lock]: 源码：[v602 `stake_availability`](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/staking/lock.rs#L796-L819)、[撤出限制](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/staking/stake_utils.rs#L2250-L2298)、[根网持有期检查](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/staking/stake_utils.rs#L1183-L1198)。
