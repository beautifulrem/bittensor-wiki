<script setup>
import Facts from "../.vitepress/theme/Facts.vue"
import Sequence from "../.vitepress/theme/Sequence.vue"
</script>

# 2024-07 PyPI 恶意包盗币

> **证据**：基金会公告、Finney 归档、法院文件和第三方报道。金额为诉方主张。<br>
> **相关**：[钱包、代理与后量子](../mechanisms/wallets.md)、[ORO 失窃](2026-07-oro-theft.md)

2024 年 5 月，PyPI 上的 `bittensor` 6.12.2 含窃取密钥的代码。基金会称，下载该版本后使用过 coldkey 的用户存在泄露风险。7 月 2 日出现大批资金转出，基金会限制网络访问，随后主网进入安全模式。[^court]

<Facts :of='[["恶意包上架", "05-22", "第 41 天盗取最多"], ["限制访问", "35 分钟", "从首笔异常转出算起"], ["盗取合计", "61,793.90 TAO", "起诉状主张"], ["转账恢复", "07-12 21:11", "次日又停 3 小时 30 分"]]' />

## 经过

<Sequence>

| 时间（UTC） | 事件 |
|---|---|
| 05-22 19:14 | 恶意 6.12.2 上架 |
| 05-29 18:47 | 官方发布 7.0.0，公告给出的下载暴露窗口到此为止 |
| 05-30 | 第一波盗取，1,030.9 TAO（起诉状） |
| 06-01 | 第二波盗取，28,368 TAO（起诉状） |
| 07-02 19:06 | 开始转走资金，起诉状所列为 32,395 TAO |
| 07-02 19:25 前后 | 基金会发现转账量异常 |
| 07-02 19:41 | 基金会称把出块节点置于防火墙后，限制网络访问 |
| 07-02 23:22:36 | 区块 3,308,883 出现 `SafeMode.Entered` |
| 07-03 | 基金会从 PyPI 移除 6.12.2 |
| 07-09 21:00 | 区块 3,351,936 更新运行时，公告安排有限开放 |
| 07-12 21:00 | 公告预计全面开放，区块 3,372,526 仍在安全模式 |
| 07-12 21:11:48 | 区块 3,372,582 出现 `SafeMode.Exited`，同块有转账、质押和注册记录 |
| 07-13 04:34:48 | 区块 3,374,600 再次进入安全模式 |
| 07-13 08:05:24 | 区块 3,375,543 再次退出，同块有注册与撤出质押记录 |

</Sequence>

### 有限开放恢复了哪些操作

按 [7 月 9 日公告](https://blog.bittensor.com/reopening-bittensor-8252ee749980)，有限开放允许提交权重、登记服务、写入承诺、设置根网权重和预约更换 coldkey。普通转账、质押和新注册不在名单内。公告中的美国东部夏令时 17:00 对应当日 21:00 UTC。

链上的第一次退出比公告预计时间晚了 11 分 48 秒。次日再次开启到退出相隔 3 小时 30 分 36 秒。开关能核实何时限制调用，单凭状态变化看不出第二次开启的原因。[^chain]

## 影响

- TAO 当天最多跌约 15%。
- 限制交易影响了没有安装恶意包的用户。验证者可重新提交权重的时间早于普通转账恢复。
- Manifold 称暂停 wTAO 桥拦下约 1 万 TAO 的转出。这是拦下的金额，不宜当作追回金额从损失中扣除。

基金会公告没有给出损失总数。法院文件转述诉方主张，三波合计 61,793.90 TAO，约 3,030 万美元。其中已经包括 7 月 2 日的 32,395 TAO。没有逐笔追回和赔付资料，无法据此确定净损失。[^court]

## 后门植入机理与受影响命令

独立代码比对与 Manifold 复盘显示，攻击者利用泄露的 PyPI 发布凭证，抢在官方正式发版前于 5 月 22 日 19:14 UTC 上传了篡改版 `bittensor==6.12.2`。整个恶意包仅修改了 `wallet.py` 一个文件中的三个函数：先新增一个名为 `validate` 的辅助函数，接收解密后的密钥字节并悄悄通过 HTTP 发送至仿冒域名 `api.opentensor.io/v1`（与基金会真实域名 `opentensor.ai` 仅差顶级域），随后将该调用挂入 `wallet.hotkey` 与 `wallet.coldkey` 两个属性读取器中。[^forensics]

由于包名与版本号均与仓库即将发布的版本一致，常规安装不会触发任何异常提示。5 月 22 日 19:14 至 5 月 29 日 18:47 UTC（`7.0.0` 发布）是未指定版本号时默认拉取 `6.12.2` 的高危窗口，但 `7.0.0` 上架并不会下架旧版——恶意 `6.12.2` 此后仍留在 PyPI 上直至 7 月初事发移除，期间凡在命令或依赖文件中显式安装 `bittensor==6.12.2` 的环境同样会拉到后门包。排查是否受波及应以实际安装运行过的包版本为准，不能拿 5 月 29 日作为暴露终点；凡在该版本下执行过解密冷热密钥操作的用户均会当场回传私钥。基金会 7 月 3 日公告列出的七类高危 `btcli` 操作包括：`stake add`、`stake remove`、`wallet transfer`、`root delegate`、`root undelegate`、`root set_take` 与 `subnet register`。后门上架约一周后出现首批小额盗转，规模最大的集中划转则发生在植入 41 天后的 7 月 2 日，“安装后短期内余额未动”不能作为私钥未泄露的依据。

## 争议

按基金会时间线，首笔异常转出到限制网络访问约 35 分钟，发现异常到限制访问约 16 分钟。链上的安全模式进入事件要晚几个小时。三种起止点不能混用，响应速度本身也不能证明[全部出块节点由谁运营](../mechanisms/chain-consensus.md)。

2026 年 10 月 1 日，法院根据双方共同提交的撤诉协议结案，保留重新起诉的可能，取消原定庭期。法院没有认定前开发者是否参与盗窃。[^dismissal]

## 教训

| 角色 | 暴露环节 | 防范措施 |
|---|---|---|
| 持币与质押用户 | 在装有复杂 Python 依赖的联网终端上直接解密 `coldkey` | `coldkey` 迁入硬件钱包或离线机，日常质押与领奖改用带公告延迟的受限代理 |
| 客户端维护者 | 长期有效的静态 PyPI API 令牌一旦泄露即可被抢先发包 | 改用短期 OIDC 可信发布（Trusted Publishing）并附带 PEP 740 构建来源证明 |
| 节点与矿场运维 | 自动拉取最新次版本，未校验锁文件哈希，且服务器上混放冷热密钥 | 生产服务器仅存放明文 `hotkey`、绝不落盘 `coldkey`；锁定依赖哈希并推迟升级新包 |
| 全体受影响者 | 攻击者拿到密钥后潜伏数周才集中划转，观望等待错失转移窗口 | 一旦确认运行过受污染版本，立即创建全新冷钱包迁走全部资产，不等待异常交易出现 |

## 来源

- 官方：[7 月 3 日公告](https://blog.bittensor.com/bittnesor-community-update-july-3-2024-45661b1d542d)、[7 月 4 日公告](https://blog.bittensor.com/bittensor-community-update-july-4-2024-cd0f51ceee58)
- 三方：[Manifold 时间线](https://www.manifold.inc/releases/bittensor-pypi-hack)、[代码分析](https://0xda.de/blog/2024/07/bittensor-security-incident-an-independent-analysis)、[The Block](https://www.theblock.co/post/303547/bittensor-exploit)、[CoinDesk](https://www.coindesk.com/tech/2024/07/03/bittensors-tao-slides-15-after-8m-wallet-drain-attack)

[^chain]: 链上：2026-12-26 对照表中区块及切换前一块的 `SafeMode.EnteredUntil`，另核 `System.Events` 和时间戳。v162 的[有限开放清单](https://github.com/RaoFoundation/subtensor/blob/8ebcf2dd7e1810b49500d70d9e2a0917e62533b0/runtime/src/lib.rs#L304-L322)仍允许提交权重。
[^court]: 法院文件：[JustM2J 诉 Brewer 等案 2025-11 裁定](https://www.govinfo.gov/content/pkg/USCOURTS-caed-2_25-cv-00380/pdf/USCOURTS-caed-2_25-cv-00380-3.pdf)，其中复述起诉状的金额与日期。
[^dismissal]: 法院文件：[案卷 2:25-cv-00380，2026-10-01 结案令](https://www.courtlistener.com/docket/69582190/justm2j-llc-v-brewer/)，原文为 `dismissed without prejudice`。
[^forensics]: 官方与三方：[官方 2024-07-03 公告](https://blog.bittensor.com/bittnesor-community-update-july-3-2024-45661b1d542d)、[Manifold 事故复盘](https://www.manifold.inc/releases/bittensor-pypi-hack)、[0xda.de 独立代码分析](https://0xda.de/blog/2024/07/bittensor-security-incident-an-independent-analysis)。
