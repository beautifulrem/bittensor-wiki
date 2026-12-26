# 2026-07 ORO 子网主钱包失窃

> **证据**：团队公开的事故报告，媒体报道  
> **相关**：[钱包、代理与后量子](../mechanisms/wallets.md)、[PyPI 盗币](2024-07-pypi-theft.md)

攻击者用一次假会议控制了 SN15 ORO 一名成员的电脑，潜伏 25 天，拿到子网主钱包的助记词。2026 年 7 月 13 日卖出 147,000 alpha，约合 60 万至 63 万美元。

## 经过

时间为太平洋时间，取自团队报告。

| 时间 | 事件 |
|---|---|
| 06-18 06:28 | 攻击者用被盗的熟人 Telegram 账号发来假 Teams 会议链接，诱导成员运行“软件更新”，实为 AppleScript。手动运行绕过了 macOS 的多道检查，假密码框骗走登录密码 |
| 06-22 | 装入恶意浏览器扩展 |
| 之后三周 | 陆续取走 cookie、密钥，最后拿到钱包助记词 |
| 07-13 10:27 | 子网主钱包开始卖出，持续 10 小时 |
| 07-13 | 团队数分钟内发现，24 小时内切断远程连接、隔离扩展，并开始重装机器、轮换凭证 |
| 07-21 | 公开完整报告 |

ORO 团队称有“高度把握”认定攻击者是朝鲜背景的 Sapphire Sleet。[Lazarus.day 的摘要](https://lazarus.day/reports/oro-hack-post-mortem-the-sapphire-sleet-intrusion-O5OtH)沿用团队报告的判断。截至 2026-12-26，未查到独立调查确认这一归因。

## 影响

- alpha 价格承受 10 小时的连续卖压，买家同时受损。
- 验证者的钥匙在硬件钱包里，没有失窃，评分没有中断。
- 子网所有权没有丢，团队随后换了 coldkey。

<figure class="diagram tracks">
  <strong>同一子网的两套密钥</strong>
  <div><i data-art="key" aria-hidden="true"></i><b>子网主钱包</b><span>密钥失窃</span><span>持仓被卖出</span></div>
  <div><i data-art="shield" aria-hidden="true"></i><b>验证者钱包</b><span>密钥未失窃</span><span>评分继续</span></div>
  <figcaption>据 ORO 团队报告。损失集中在子网主钱包，子网所有权仍在。</figcaption>
</figure>

## 为什么发现了还是没拦住

卖出从开始到结束有 10 小时，团队在几分钟内就察觉，但没有能暂停该钱包的办法。alpha 的卖出立即成交，没有解锁期。如果子网主账户是多签，单个助记词不够用；日常机器只放带延迟的代理密钥，被盗时才有否决窗口。

## 教训

- 子网主钥匙是全队价值最高的钥匙，却常常放在软件钱包里。ORO 的验证者用了硬件，子网主没有。
- 会议软件要求临时更新时，从官网重新下载。熟人的账号也可能已被盗。
- 恶意程序潜伏了 25 天。重要密钥所在的机器不要用来开会、装扩展。
- 子网主仓位平时锁进 [信念锁](../mechanisms/conviction.md)，被盗后也不能立刻卖出。这是 ORO 事后采取的措施之一，另外两项是换 coldkey 和改用多签硬件。
- 公开报告写得具体，时间线、手法、补救都有。多数子网出事后只有 Discord 里几句话，这份报告可以当模板。

## 来源

- [ORO 事故报告](https://x.com/oroagents/status/2079371018880041257)，2026-07-21
- 金额估算：[Protos](https://protos.com/ai-firm-oro-says-north-korean-hacker-stole-600k-worth-of-crypto) 等媒体，2026-07
