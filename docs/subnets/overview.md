# 头部子网一览

> **状态**：快照  
> **核对**：主网区块 9,786,638（2026-12-23 16:41 UTC）；网页与仓库读于 2026-12-24  
> **相关**：[个案笔记](cases.md)、[子网份额](../mechanisms/subnet-share.md)

下表选了 15 个有代表性的子网，按发放排名，跳过的名次没有列入。市值按现价乘以 alpha 总量（池内加流通），没有计入卖出冲击。

| 排名 | 子网 | 做什么 | TAO/天 | 价格 τ | 市值 τ |
|---:|---|---|---:|---:|---:|
| 1 | SN51 Lium | GPU 出租 | 458 | 0.1021 | 684K |
| 2 | SN64 Chutes | 模型推理 | 259 | 0.0551 | 386K |
| 3 | SN4 Targon | 机密计算 | 221 | 0.0456 | 320K |
| 4 | [SN120 Affine](affine.md) | 模型改进 | 196 | 0.0417 | 209K |
| 5 | SN8 Vanta | 交易竞赛 | 177 | 0.0381 | 261K |
| 7 | SN53 engy | 可验证推理 | 126 | 0.0284 | 193K |
| 9 | SN44 Autonomy | 原视频分析，转向智能体 | 109 | 0.0246 | 166K |
| 11 | SN107 Minos | 基因分析竞赛 | 92 | 0.0200 | 59K |
| 12 | [SN3 Teutonic](teutonic.md) | 模型训练竞赛 | 91 | 0.0200 | 137K |
| 14 | SN114 bitts.io | 原上下文压缩，现为应用 | 74 | 0.0168 | 52K |
| 15 | SN75 Hippius | 存储 | 70 | 0.0160 | 102K |
| 17 | SN56 Gradients | 训练与压缩锦标赛 | 63 | 0.0144 | 98K |
| 22 | SN15 ORO | 智能体代码竞赛 | 49 | 0.0118 | 35K |
| 46 | SN62 Ridges | 智能体代码竞赛 | 14 | 0.0060 | 38K |
| 52 | SN1 Apex | 算法竞赛 | 8 | 0.0049 | 33K |

<figure class="diagram bars">
  <strong>发放排名前五的子网 · TAO／天</strong>
  <div><span>Lium</span><i style="--size: 100%" aria-hidden="true"></i><b>458</b></div>
  <div><span>Chutes</span><i style="--size: 56.55%" aria-hidden="true"></i><b>259</b></div>
  <div><span>Targon</span><i style="--size: 48.253%" aria-hidden="true"></i><b>221</b></div>
  <div><span>Affine</span><i style="--size: 42.795%" aria-hidden="true"></i><b>196</b></div>
  <div><span>Vanta</span><i style="--size: 38.646%" aria-hidden="true"></i><b>177</b></div>
  <figcaption>区块 9,786,638 的发放快照。柱长表示子网获得的发放量，不代表客户收入。</figcaption>
</figure>

## 矿工奖励到了谁手里

| 子网 | 有收入的 UID / coldkey | 头名占比 | 说明 |
|---|---:|---:|---|
| Lium | 66 / 64 | 86% | UID 47 是团队付款账户，代码里有标注，再付给机主 |
| Chutes | 15 / 15 | 19% | 前五名里最分散 |
| Targon | 4 / 4 | 67% | 其中一个接近 0 |
| Affine | 机制 0：1 / 1；机制 1：173 / 35 | 100%；12% | 机制 0 占九成；另有 80% 销毁（比例常改） |
| Vanta | 17 / 15 | 95% | 一个汇集账户 |
| engy | 6 / 6 | 50% | |
| Minos | 机制 0：20 / 20 | 80% | |
| Teutonic | 18 / 12 | 27% | 另有 69.6% 销毁 |
| bitts.io | 10 / 10 | 54% | |
| Hippius | 68 / 15 | 99.8% | 链上标注的付款池，再在自有链上分配 |
| Gradients | 10 / 9 | 38% | |
| ORO | 30 / 26 | 99% | |
| Ridges | 0 | | 全部发给子网主 UID；本子网设为回收，不是销毁 |
| Apex | 4 / 3 | 44% | 另有 55% 销毁 |

头名占比高有两种完全不同的含义：赢家通吃，或者团队收款再分。要看代码和链上身份才能分辨。

## 全网情况

只看机制 0 的 142 个子网：29 个把矿工奖励全部发给子网主 UID，另有 21 个发了一半以上，再有 24 个最多付给一个外部 coldkey。付给十个以上外部 coldkey 的有 43 个，五十个以上的有 16 个。

24 小时内提交过权重的验证者，中位数是 6 个。同几家验证者出现在大多数子网里：tao.bot、Yuma、Kraken、Crucible Labs、Rizzo。

## 怎么更新这张表

```bash
btcli subnets list
btcli query metagraph --netuid <n> --json
```

或看 [taostats](https://taostats.io/subnets)、[tao.app](https://tao.app)。各站对份额和市值的算法略有不同，对比时用同一家。
