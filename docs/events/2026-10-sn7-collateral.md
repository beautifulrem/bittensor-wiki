# 2026-10 SN7 矿工押金被罚走

> **证据**：周报转述团队在 Discord 的说明  
> **相关**：[注册押金](../mechanisms/collateral.md)（链上机制，与本事件的担保金是两回事）、[验证为什么难](../analysis/verification.md)

SN7 Allways 是跨链兑换子网，矿工交押金担保兑换完成，超时就赔给对方。2026 年 10 月 20 日 06:22 至 07:10 UTC，一名用户利用验证者处理事件的漏洞，把已经完成的兑换标成超时，矿工的押金被划进他的钱包。

漏洞来自前一周修复时引入的代码回退。团队停掉网络，一天后恢复，同时把矿工报酬改为与兑换手续费挂钩。普通用户没有损失，每笔兑换要么完成，要么退款。

<figure class="diagram tracks">
  <strong>同一笔兑换，结果和判定发生分歧</strong>
  <div><i data-art="check" aria-hidden="true"></i><b>实际结果</b><span>兑换已完成</span><span>本应保留押金</span></div>
  <div><i data-art="clock" aria-hidden="true"></i><b>验证者判定</b><span>误报超时</span><span>矿工被扣押金</span></div>
  <figcaption>据 2026-10-23 周报转述。普通用户的兑换结果与矿工的押金损失要分开看。</figcaption>
</figure>

## 教训

- 验证者能罚钱，它就成了攻击目标。罚没逻辑的测试要比发奖逻辑更严，因为错发奖励只是多花代币，错罚会直接拿走别人的本金。
- 罚没款不要直接付给可能操纵判定的一方。改为销毁或先托管一段时间，攻击就无利可图。
- 修 bug 后要重放历史事件，确认旧案例的判定没有变。
- 罚没加延迟。50 分钟的窗口足够人工暂停，但资金已经到账。
- 矿工在交押金前应当问清：谁能扣，凭什么证据，有没有申诉期。

## 来源

- [Bittensor Weekly，2026-10-23](https://newsletter.bittensor.quest/p/bittensor-weekly-october-23-2026)
