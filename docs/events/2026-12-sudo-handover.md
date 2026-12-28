<script setup>
import Facts from "../.vitepress/theme/Facts.vue"
import Sequence from "../.vitepress/theme/Sequence.vue"
</script>

# 2026-12 sudo 密钥移交

> **证据**：链上读取、官方仓库 [PR #3537](https://github.com/RaoFoundation/subtensor/pull/3537)；没有正式公告  
> **相关**：[治理与升级](../mechanisms/governance.md)、[谁控制这条链](../analysis/decentralisation.md)

2026 年 12 月 21 日 21:02 UTC，区块 9,773,541，原来的 2-of-3 多签把 sudo 权限交给一个新账户。sudo 能改任何人的余额、任何参数和全部代码。新账户是一个新的 2-of-3 多签。多签账户本身不签名，它的签名人以抗量子签名批准了随后两次升级：601（区块 9,773,892）和 602（区块 9,781,144）。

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

官方文档说，在启用后量子紧急开关之前，治理密钥必须先换成抗量子签名。时间上吻合，因此移交很可能是这个准备步骤。这是推断，没有官方确认。

发布流程文档到 v602 仍写着由三人组 2-of-3 批准。

## 为什么重要

普通换密钥是好习惯。问题在于没有正式公告。签名人更换只能从代码仓库和链上看到，背后是哪些人没有公开，对一条最高权限没有任何制衡的链，这个信息缺口很大。

## 教训

- 最高权限的变更，执行前公告新账户地址、签名结构和原因，执行后用新密钥签一条消息证明可用。
- 监控权限不要只看团队公告。订阅 `Sudo` 事件，或定期读 `Sudo.Key`。
- 安全改进如果不解释，会被当成权力集中。

## 来源

- [Own Your Mind](https://ownyourmind.ai/projects/bittensor)，2026-12-22/23
- 官方：[PR #3537](https://github.com/RaoFoundation/subtensor/pull/3537)、[`sudo-signatories.json`](https://github.com/RaoFoundation/subtensor/blob/v602/.github/scripts/deploy/sudo-signatories.json)
- 官方：[Post-quantum security](https://www.bittensor.com/docs/guides/post-quantum)、[Release process](https://www.bittensor.com/docs/internals/release-process)
