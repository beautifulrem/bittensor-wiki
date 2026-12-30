<script setup>
import Facts from "../.vitepress/theme/Facts.vue"
import Sequence from "../.vitepress/theme/Sequence.vue"
</script>

# 2026-12 sudo 密钥移交

> **证据**：链上读取、官方仓库 [PR #3537](https://github.com/RaoFoundation/subtensor/pull/3537)；没有正式公告  
> **相关**：[治理与升级](../mechanisms/governance.md)、[链级权限与质押集中度](../analysis/decentralisation.md)

2026 年 12 月 21 日 21:02 UTC（主网区块 9,773,541），掌管余额改写、超参数配置与运行时升级的链级最高权限账户 `sudo` 由原 2-of-3 多签移交至一组新的 2-of-3 多签地址。新多签的成员公钥改用抗量子签名方案，并在移交后接连批准了运行时 `601`（区块 9,773,892）与 `602`（区块 9,781,144）两次主网升级。

<Facts :of='[["移交", "12-21 21:02", "UTC"], ["首次升级", "351 块后", "运行时 601"], ["正式公告", "没有", "链上和仓库可查"], ["新签名人", "未公开", "三人中两人同意"]]' />

## 经过

<Sequence>

| 时间（UTC） | 事件 |
|---|---|
| 12-17 | 出块节点改用后量子签名 |
| 12-21 21:02 | 旧多签把 sudo 移交给新多签，区块 9,773,541 |
| 12-21 22:12 前后 | 升级到 601，区块 9,773,892，距移交 351 块 |
| 12-22 22:22 前后 | 升级到 602，区块 9,781,144，又过 7,252 块 |

</Sequence>

在 9,773,541 的交易索引 10 能看到 `Sudo.KeyChanged`。9,773,892 的索引 16 和 9,781,144 的索引 25 都出现两次多签执行、一次管理调用成功和一次代码更新。两层签名怎样配合，见[部署多签与管理多签](../mechanisms/governance.md#两层多签分别需要谁同意)。

## 已知与未知

| 已知 | 未知 |
|---|---|
| 移交由旧多签自己发起 | 三位新签名人是谁 |
| 新账户由三位新签名人以 2-of-3 控制，公钥公开在仓库 | 签名密钥是否放在硬件里 |
| 移交前四天，出块节点刚换成后量子签名 | 移交是否属于后量子迁移的一部分 |

官方后量子安全指南写明，在启用后量子紧急开关前须先将治理密钥切换为抗量子签名；此次移交与出块节点切换抗量子密钥仅隔四天，时间窗口吻合，但这只是外部按公开文档做的推断，未获官方确认。截至 `v602`，官方发布流程文档仍沿用旧版“三人组 2-of-3 批准”的表述。

## 权限治理的信息披露缺口

定期轮换高权限密钥并升级抗量子算法符合常规安全运维要求，外界争议主要集中于全程未发正式公告：链级最高管理权限的变更仅能通过检索 GitHub 提交记录与链上 `Sudo.KeyChanged` 事件获知，三位新签署人的身份与冷储方案均未公开，在 `sudo` 不经链上公投、也不受强制时间锁约束的前提下，外部参与者无从核实当前掌管最高权限的究竟是谁。

## 教训

- 链级最高管理权限轮换前，应先行公示新多签地址、阈值结构与轮换动因，并在链上移交完成后通过新密钥签发公开校验声明。
- 权限监控不应仅依赖团队社媒公告，外部审计者与节点运营方须直接订阅链上 `Sudo` 事件或定时轮询 `Sudo.Key` 存储项。
- 即使换钥只是为了升级抗量子签名，不发公开说明仍会让外界无法区分正常轮换与异常变更。

## 来源

- [Own Your Mind](https://ownyourmind.ai/projects/bittensor)，2026-12-22/23
- 官方：[PR #3537](https://github.com/RaoFoundation/subtensor/pull/3537)、[`sudo-signatories.json`](https://github.com/RaoFoundation/subtensor/blob/v602/.github/scripts/deploy/sudo-signatories.json)
- 官方：[Post-quantum security](https://www.bittensor.com/docs/guides/post-quantum)、[Release process](https://www.bittensor.com/docs/internals/release-process)
