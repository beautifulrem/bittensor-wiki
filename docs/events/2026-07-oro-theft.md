<script setup>
import Facts from "../.vitepress/theme/Facts.vue"
import Sequence from "../.vitepress/theme/Sequence.vue"
</script>

# 2026-07 ORO 子网主钱包失窃

> **证据**：团队公开的事故报告，媒体报道  
> **相关**：[钱包、代理与后量子](../mechanisms/wallets.md)、[PyPI 盗币](2024-07-pypi-theft.md)

2026 年 6 月至 7 月，攻击者通过伪造在线会议链接入侵 SN15 ORO 一名团队成员的办公电脑，静默潜伏 25 天后窃取存放于本地软件钱包中的子网主助记词，并于 2026 年 7 月 13 日连续 10 小时抛售 147,000 枚 SN15 alpha（折合约 60 万至 63 万美元）。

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

按团队复盘披露，6 月 18 日植入的恶意 AppleScript 静默潜伏 5 天后，于 6 月 22 日向受控主机的全部浏览器配置文件安装恶意扩展。该扩展具备三项窃密能力：记录键盘输入与剪贴板历史；每 30 秒截取屏幕、完整网页内容、浏览记录及 `localStorage` / `sessionStorage` 外传至远程服务器；向网页实时注入 JavaScript（可在前端动态替换加密货币收款地址）。[^postmortem]

团队在报告第 5 节公开承认了导致资产失守的关键管理失误：最初取得 SN15 子网席位时，原计划将验证者密钥与子网主密钥全部存入硬件钱包；验证者签名密钥按计划落入了硬件钱包（事发全程未受波及），但因当时 Bittensor 工具链对子网主管理操作的硬件钱包支持尚不完善，团队将子网主 `coldkey` 临时建成了软件钱包存放在办公电脑上，且此后未及时迁出。

ORO 团队称根据受控主机回连 IP、载荷特征与基础设施和微软威胁情报公开的 macOS 攻击活动高度重合，有“高度把握”将攻击归因于朝鲜背景组织 Sapphire Sleet。[Lazarus.day 的摘要](https://lazarus.day/reports/oro-hack-post-mortem-the-sapphire-sleet-intrusion-O5OtH)沿用团队报告的判断，报告本身未公开具体威胁指标（IoC）数值；截至 2026-12-26，未查到独立第三方取证确认这一归因。

## 影响

- SN15 alpha 兑换池承受连续 10 小时抛压，二级市场持仓者同步受损。
- 验证者签名密钥存放于硬件钱包内，未受此次入侵波及，子网权重结算未中断。
- 子网所有权未易手，团队事后完成了子网主 `coldkey` 轮换。

## 无法中途冻结抛售的链上机制原因

抛售前后持续 10 小时，团队虽在数分钟内即察觉异常，但链上既无冻结单一冷钱包的权限接口，未加锁 alpha 的解质押卖出亦为即时成交、无等待解锁期。唯有将子网主账户配置为多签，使单份助记词无法凑够签名阈值，或在办公终端仅存放带公告延迟的受限代理密钥，才会在密钥失守时留出链上否决窗口。

## 教训

- 子网主 `coldkey` 掌握参数配置与分成收款权，安全等级不应低于验证者密钥；ORO 事发前已将验证者密钥迁入硬件钱包，却将子网主密钥滞留在本地软件钱包中。
- 熟人社交账号亦可能遭劫持，凡遇会议客户端提示手动执行更新脚本的情形，均须改从官方渠道独立校验安装包。
- 存放管理密钥或签发多签的终端须与日常办公、音视频会议及第三方浏览器扩展物理隔离。
- 将子网主长期持仓锁入 [信念锁](../mechanisms/conviction.md) 可阻断助记词外泄后的即时变现；ORO 事后同步完成了 `coldkey` 轮换、多签硬件钱包迁移与仓位加锁。
- 团队在事发 8 天后发布了包含精确时间戳、入侵链路与控制失误的事后复盘报告，为生态内子网安全事件披露提供了可核查样本。

## 来源

- [ORO 事故报告](https://x.com/oroagents/status/2079371018880041257)，2026-07-21
- 金额估算与转述：[Protos](https://protos.com/ai-firm-oro-says-north-korean-hacker-stole-600k-worth-of-crypto)、[TAO Media](https://www.tao.media/oro-attributes-sn15-wallet-hack-to-north-korean-threat-group-sapphire-sleet)、[TAO Daily](https://taodaily.io/oro-publishes-post-mortem-after-147000-sn15-wallet-breach)，2026-07

[^postmortem]: 官方（子网团队）：[ORO 2026-07-21 完整复盘帖](https://x.com/oroagents/status/2079371018880041257) 及 [TAO Media 全文整理](https://www.tao.media/oro-attributes-sn15-wallet-hack-to-north-korean-threat-group-sapphire-sleet)。
