# 未核实清单

> **核对**：2026-12-26
>
> **相关**：[来源与证据等级](sources.md)

已核实的部分写在相关页。SN49 转出的 alpha 数量和折算金额见[事件总表](../events/index.md#fn:sn49)，是否被盗仍有争议。下表列出其余缺证据的说法。

| 说法 | 现有证据 | 怎么核实 | 相关页 |
|---|---|---|---|
| 前开发者参与 2024 年盗窃 | 民事诉讼中的指控。双方协议撤诉，法院于 2026-10-01 结案，未认定责任 | 查有无独立调查结果或新的司法认定 | [PyPI](../events/2024-07-pypi-theft.md) |
| Covenant 曾遭人为停发 | 双方说法冲突。4 月查到的三次归零都符合当时的 TaoFlow 规则 | 需要具体干预时段、管理调用或与规则不符的排放记录 | [Covenant](../events/2026-04-covenant-exit.md#三次排放归零) |
| 新 sudo 多签的三位签名人是谁 | v602 仓库列出三把公钥和 2-of-3 门槛，未列持有人 | 查移交后官方披露的签名人名单 | [sudo 移交](../events/2026-12-sudo-handover.md) |
| 全部出块节点由同一家机构运营 | 链上有 20 把授权公钥。两份材料分别指向 Rao 和 Opentensor 两家基金会 | 查各节点运营方的公开声明或独立核验记录 | [出块与终局](../mechanisms/chain-consensus.md) |
| 各子网自报的收入总额 | 有第三方试购记录。Gamma 支付只覆盖部分渠道，还包括团队回购 | 按同一期间核对支付方账单，剔除回购和内部付款 | [补贴与真实需求](../analysis/subsidy-vs-demand.md) |
| 朝鲜背景组织攻击 ORO | 归因来自 ORO 团队。事件库转述了同一份报告 | 查独立取证或执法机构结论 | [ORO](../events/2026-07-oro-theft.md) |
| 外部机构审计过核心协议 | v419 发布说明提到安全审计，未列审计方 | 查注明机构、范围和代码版本的审计报告 | [治理](../mechanisms/governance.md#安全披露) |
| 2023 年 6 月矿工与验证者串通 | 社群截图讨论重复考题和矿工共享回答，链上能证实排放下降 | 查同期调查或可复核的评测与投票记录 | [评分争议](../events/2023-06-miner-collusion.md#争议来自哪里) |
| Yuma 1 对应哪套已部署公式、何时切换 | 旧指南有 V1 名称。早期论文、代码和第三方模拟器没有给出一致的部署映射 | 查同时标明版本名称、代码提交和生效区块的同期记录 | [早期共识](../history/yuma-1.md) |

<figure class="diagram tracks">
  <strong>同一条线索中，证据能说明什么</strong>
  <div><i data-art="alpha" aria-hidden="true"></i><b>SN49 转移</b><span>链上可查金额</span><span>动机仍未知</span></div>
  <div><i data-art="layers" aria-hidden="true"></i><b>出块名单</b><span>链上可查公钥</span><span>运营方待核实</span></div>
  <figcaption>区块记录能确认操作或数量。推断谁在控制账户、为何操作，还需要独立证据。</figcaption>
</figure>

## 待公布的日期

[抵押 alpha 借 TAO](../mechanisms/lending.md#做多)的开放日期未查到。2026-12-26 复查时主网和测试网的 `IsLongingEnabled` 都关着。主网已开放的是杠杆做多。
