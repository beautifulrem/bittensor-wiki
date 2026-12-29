<script setup>
import CaseSwitch from "../.vitepress/theme/CaseSwitch.vue"
import Facts from "../.vitepress/theme/Facts.vue"
</script>

# 2026-10 SN7 矿工押金被罚走

> **证据**：2026-10-23 版 Bittensor Weekly 转述团队公告、Allways 官方架构文档与代码仓库  
> **相关**：[注册押金](../mechanisms/collateral.md)（链上席位机制，与本事件的跨链履约押金不同）、[验证为什么难](../analysis/verification.md)

SN7 Allways 是无桥接原生跨链兑换子网：结算状态由部署在 Solana 上的智能合约 `allways_swap_manager` 托管，资产以 `sol` 与 `tao` 为双枢纽（hub-and-spoke）在各源链与目标链原生划转，矿工预先质押押金担保按时交割，由子网验证者核查双链到账事件并向合约投票放款或超时罚没。[^arch]

2026 年 10 月 20 日 06:22 至 07:10 UTC，一名吃单方（taker）利用验证者事件解析代码在前一周修复后引入的回归漏洞，将矿工已经履约交付的跨链兑换伪造标记为超时，48 分钟内把多名矿工的履约押金直接罚没划入吃单方自己的钱包。

<Facts :of='[["开始", "10-20 06:22", "UTC"], ["持续", "48 分钟", "到 07:10"], ["恢复", "次日", "3.7.3 版"], ["赔付", "首位矿工", "UID 189 获赔，后续未赔"]]' />

子网紧急停机并经红队复核后于次日以 `3.7.3` 版重启，同时将矿工排放上限改绑在过去 24 小时的真实兑换手续费上。

## 经过

<CaseSwitch id="sn7-slash" />

| 时间（UTC） | 事件 |
|---|---|
| 10-20 06:22 | 吃单方开始利用验证者事件解析回归漏洞，把已完成的兑换伪造标为超时并领走罚没押金 |
| 10-20 07:10 | 异常罚没窗口结束，团队暂停子网并澄清被扣资金流向了攻击者钱包而非项目方 |
| 10-21 | 完成红队排查后以 `3.7.3` 版恢复运行，上线手续费挂钩排放与新钱包登记规则 |
| 2026 年底后续 | 公开仓库 `entrius/allways` 将跨链兑换代码归档至 `allways-old` 分支，主分支验证者改为将 100% 权重固定打给金库席位 `TREASURY_UID = 78` |

## 赔付边界、3.7.3 改制与遗留取舍

| 对象 | 处置结果 |
|---|---|
| 发起兑换的普通用户 | 所有兑换均正常完成或全额退款，无用户本金受损 |
| 首位受罚矿工（`UID 189`） | 由团队在链上全额赔付，并确立此后“仅赔首例、漏洞被利用后再补交的报告不发赏金”的固定规则 |
| 后续被罚押金的矿工 | 未获团队赔付（周报未披露全体矿工被罚总额与未赔明细） |

`3.7.3` 版重启时同步上线了三项机制改动：每轮评分向矿工发放的奖励最高不超过**过去 24 小时实际收取兑换手续费的 2 倍**，超出部分的矿工排放直接销毁；矿工登记新收款钱包须一次性支付 `0.02 SOL`；已登记的矿工钱包不得再作为吃单发起源地址。

周报同时记录了另一处团队知情但暂缓修补的设计取舍：吃单方预约兑换时，验证者仅比对源地址字符串而未强制要求吃单方签名证明自己控制该源钱包（团队成员指出补上签名校验可彻底堵死冒用地址预约，但因增加普通用户操作步骤而暂未启用，仅在矿工指南中建议矿工在补仓前先拉取报价自保）。至 2026 年 12 月末核查 `entrius/allways` 仓库时，主分支已停用链下兑换评分逻辑，验证者每轮将 `100%` 权重固定投给金库席位 `UID 78`。[^repo]

## 教训

- 验证者能罚钱，它就成了攻击目标。罚没逻辑的测试要比发奖逻辑更严，因为错发奖励只是多花代币，错罚会直接拿走别人的本金。
- 把判定和付款分开，保留复核时间。若先托管再支付，要写清谁受理争议、何时放款。
- 修 bug 后要重放历史事件，确认旧案例的判定没有变。
- 06:22 至 07:10 相差 48 分钟。团队何时发现和收到报告，决定了实际能用来暂停的时间。
- 矿工在交押金前应当问清：谁能扣，凭什么证据，有没有申诉期。

## 来源

- 三方：[Bittensor Weekly，2026-10-23](https://newsletter.bittensor.quest/p/bittensor-weekly-october-23-2026)
- 官方（子网团队）：[Allways 架构文档](https://docs.all-ways.io/how-it-works.html)、[`entrius/allways` GitHub 仓库](https://github.com/entrius/allways)

[^arch]: 子网官方文档：[Allways — How It Works](https://docs.all-ways.io/how-it-works.html)（Solana `allways_swap_manager` 结算合约与 `sol` / `tao` 双枢纽模型）。
[^repo]: 三方与源码：[Bittensor Weekly 2026-10-23](https://newsletter.bittensor.quest/p/bittensor-weekly-october-23-2026)（`UID 189` 赔付、2 倍日手续费上限与源钱包验签取舍）；[`entrius/allways` 主分支 README 与 `constants.py`](https://github.com/entrius/allways)（`TREASURY_UID = 78` 与 `allways-old` 归档说明）。
