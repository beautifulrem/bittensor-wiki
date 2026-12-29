<script setup>
import Facts from "../.vitepress/theme/Facts.vue"
import Sequence from "../.vitepress/theme/Sequence.vue"
</script>

# 2026-07 ORO 子网主钱包失窃

> **证据**：团队公开的事故报告，媒体报道  
> **相关**：[钱包、代理与后量子](../mechanisms/wallets.md)、[PyPI 盗币](2024-07-pypi-theft.md)

攻击者用一次假会议控制了 SN15 ORO 一名成员的电脑，潜伏 25 天，拿到子网主钱包的助记词。2026 年 7 月 13 日卖出 147,000 alpha，约合 60 万至 63 万美元。

<Facts :of='[["潜伏", "25 天", "从假会议算起"], ["卖出", "10 小时", "07-13 10:27 起"], ["损失", "147,000 alpha", "约 60 万至 63 万美元"], ["公开报告", "8 天后", "07-21"]]' />

## 经过

时间为太平洋时间，取自团队报告。

<Sequence>

| 时间 | 事件 |
|---|---|
| 06-18 06:28 | 攻击者用被盗的熟人 Telegram 账号发来假 Teams 会议链接，诱导成员运行“软件更新”，实为 AppleScript。手动运行绕过了 macOS 的多道检查，假密码框骗走登录密码 |
| 06-22 | 装入恶意浏览器扩展 |
| 之后三周 | 陆续取走 cookie、密钥，最后拿到钱包助记词 |
| 07-13 10:27 | 子网主钱包开始卖出，持续 10 小时 |
| 当天 | 团队数分钟内发现，24 小时内切断远程连接、隔离扩展，并开始重装机器、轮换凭证 |
| 07-21 | 公开完整报告 |

</Sequence>

按团队复盘披露，6 月 18 日植入的恶意 AppleScript 刻意潜伏了 5 天，直到受害者早已淡忘那次“会议音频故障”后，才在 6 月 22 日向机器上的全部浏览器配置文件静默安装恶意扩展。该扩展具备三项窃密能力：记录键盘输入与剪贴板历史；每 30 秒截取屏幕、完整网页内容、浏览记录及 `localStorage` / `sessionStorage` 外传至远程服务器；向网页实时注入 JavaScript（可在前端动态替换加密货币收款地址）。[^postmortem]

团队在报告第 5 节公开承认了导致资产失守的关键管理失误：最初取得 SN15 子网席位时，原计划将验证者密钥与子网主密钥全部存入硬件钱包；验证者签名密钥按计划落入了硬件钱包（事发全程未受波及），但因当时 Bittensor 工具链对子网主管理操作的硬件钱包支持尚不完善，团队将子网主 `coldkey` 临时建成了软件钱包存放在办公电脑上，且此后未及时迁出。

ORO 团队称根据受控主机回连 IP、载荷特征与基础设施和微软威胁情报公开的 macOS 攻击活动高度重合，有“高度把握”将攻击归因于朝鲜背景组织 Sapphire Sleet。[Lazarus.day 的摘要](https://lazarus.day/reports/oro-hack-post-mortem-the-sapphire-sleet-intrusion-O5OtH)沿用团队报告的判断，报告本身未公开具体威胁指标（IoC）数值；截至 2026-12-26，未查到独立第三方取证确认这一归因。

## 影响

- alpha 价格承受 10 小时的连续卖压，买家同时受损。
- 验证者的钥匙在硬件钱包里，没有失窃，评分没有中断。
- 子网所有权没有丢，团队随后换了 coldkey。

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
- 金额估算与转述：[Protos](https://protos.com/ai-firm-oro-says-north-korean-hacker-stole-600k-worth-of-crypto)、[TAO Media](https://www.tao.media/oro-attributes-sn15-wallet-hack-to-north-korean-threat-group-sapphire-sleet)、[TAO Daily](https://taodaily.io/oro-publishes-post-mortem-after-147000-sn15-wallet-breach)，2026-07

[^postmortem]: 官方（子网团队）：[ORO 2026-07-21 完整复盘帖](https://x.com/oroagents/status/2079371018880041257) 及 [TAO Media 全文整理](https://www.tao.media/oro-attributes-sn15-wallet-hack-to-north-korean-threat-group-sapphire-sleet)。
