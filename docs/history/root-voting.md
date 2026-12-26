# 根网投票时代

> **状态**：已失效（2023-10-02 至 2025-02-13）  
> **核对**：早期版本源码与官方公告，2026-12-24  
> **相关**：[根网与篮子](../mechanisms/root.md)、[SN28 事件](../events/2025-02-sn28-meme.md)

dTAO 之前没有子网代币。质押最多的 64 个根网验证者对子网打分，链用 Yuma 汇总，决定每个子网分到多少 TAO。质押者把 TAO 委托给验证者，拿 TAO 分红。

## 怎么运作

根网验证者提交一组子网权重，链按质押加权取共识，得出子网份额。矿工、验证者、子网主直接拿 TAO，比例 41/41/18。排放最低的子网在免疫期后会被新注册者顶掉。

2023 年 10 月开放时名额 12 个，10 月 10 日前提到 32。首笔注册锁定 1,000 TAO，之后每注册一次翻倍、再随时间回落；10 月 10 日前最低价设为 100 TAO。[^oct]

<figure class="diagram objects sequence">
  <strong>dTAO 之前，投票决定各子网拿多少</strong>
  <div>
    <span><i data-art="check" aria-hidden="true"></i><b>根网验证者</b>提交子网权重</span>
    <span><i data-art="layers" aria-hidden="true"></i><b>Yuma 汇总</b>按质押加权</span>
    <span><i data-art="tau" aria-hidden="true"></i><b>分配 TAO</b>直接付给参与者</span>
  </div>
  <figcaption>2023-10 至 2025-02 的旧机制。当时没有子网 alpha。</figcaption>
</figure>

## 问题

大验证者自己也开子网，或与子网主有关系，票投给谁没有约束。小子网要花时间游说少数几个验证者。质押者不满意只能换验证者，影响不到具体子网。

## 怎么结束的

2025 年 2 月 13 日的 v2.0.0 改为每个子网一种代币，由价格决定份额。为了平滑过渡，根网的权重先占主导，随 alpha 增发逐步下降。切换一周后根网仍握有约 95% 的排放影响力，同月 [SN28 事件](../events/2025-02-sn28-meme.md) 就是在这段过渡期里发生的。

原来的 `set_root_weights` 在 v2.0.0（2025-02-13）改名为 `set_tao_weights` 并改成空操作，v3.2.7（2025-09-10）删除。2026-08-27 到 09-17 有过一个同名的 `set_root_weights`，管的是篮子配置，与投票无关。

## 读旧资料时的提示

出现“根网验证者决定子网排放”“64 个参议员”“把 TAO 委托给验证者就能支持某子网”的，都写于这一时期。

[^oct]: 链上：归档节点的 `SubnetLimit`、`NetworkLastLockCost`、`NetworkMinLockCost`，区块 1,405,000 至 1,460,000。
