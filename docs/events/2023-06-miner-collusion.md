# 2023-06 矿工串通与排放骤降

> **证据**：链上读数（降幅与起止时间）；串通经过只有一篇译文，没有找到官方原文  
> **相关**：[刷排放的手法史](../analysis/gaming.md)、[验证为什么难](../analysis/verification.md)

2023 年 6 月，部分矿工和验证者被指串通，给彼此打高分换取奖励。团队随后把排放临时降低九成，直到修正上线。链上记录是 2023-06-15（约区块 625,800）到 07-04（约区块 764,100），每块发行从 1 TAO 降到 0.1 TAO，约 19 天。当时链上已有 netuid 1、3、11 三个网络，排放由 1 和 3 分，用户还不能自建子网。

<figure class="diagram trend steps">
  <strong>每块发行量 · TAO</strong>
  <div class="plot">
    <svg viewBox="0 0 600 100" preserveAspectRatio="none" aria-hidden="true">
      <path d="M0 0H200V90H400V0H600V100H0Z" fill="currentColor" opacity=".09"/>
      <path d="M0 0H200V90H400V0H600" fill="none" stroke="currentColor" stroke-width="2.5" vector-effect="non-scaling-stroke"/>
    </svg>
    <span style="left: 16.667%; --level: 0%"><b>1</b>调整前</span>
    <span style="left: 50%; --level: 90%"><b>0.1</b>06-15</span>
    <span style="left: 83.333%; --level: 0%"><b>1</b>07-04</span>
  </div>
  <figcaption>2023 年低发行阶段约持续 19 天。链上能核实降幅，无法据此判断串通指控。</figcaption>
</figure>

## 影响

- 正常矿工的收入也同时少了九成。
- 事件之后，团队把“同一种验证管不住所有任务”作为推出子网的理由之一。同年 10 月 2 日开放用户自建子网。

## 教训

- 单一评分规则出漏洞，全网一起遭殃。子网把这种风险切小了，但没有消掉，每个子网仍有自己的单点。
- 紧急刹车有代价。设计子网时提前准备好“暂停发奖但不伤诚实矿工”的方式，例如把当轮奖励全部回收，而不是继续按有问题的分数发。
- 权重一致不等于评分正确。Yuma 只看一致，串通的多数在它眼里和诚实的多数没有区别。

## 待核实

串通经过和涉及地址没有第二个来源。

## 来源

- 链上：归档节点的 `EmissionValues`、`NetworksAdded`、`TotalIssuance`
- 三方：Gate 学院转载的 Revelo Intel 报告译文，内容约写于 2023 年底
