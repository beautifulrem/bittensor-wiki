# 2026-08 接管成本下降与当天补救

> **证据**：官方发布页及其测算  
> **相关**：[信念锁与易主](../mechanisms/conviction.md)

v446 修正了易主门槛的分母，不再计入协议持有和已销毁的 alpha。修正本身合理，副作用是接管变便宜：中位成本从 2,182 TAO 降到 1,765。团队在同一天（2026 年 8 月 14 日）又发 v447，改为只看单个 hotkey 是否超过 18%，中位成本升到 3,915。

| | v446 前 | v446 | v447 |
|---|---:|---:|---:|
| 接管成本中位数（TAO） | 2,182 | 1,765 | 3,915 |
| 低于 1,000 TAO 的子网 | 13 | 23 | 5 |
| 市场上买不到足够 alpha | 2 | 1 | 21 |

样本为 88 个子网，区块 8,844,344。

<figure class="diagram">
  <strong>88&nbsp;个子网的接管成本中位数 · TAO</strong>
  <div class="bars">
    <div style="--end: 55.734"><span>修改前</span><i class="said" style="--size: 55.734"></i><b>2,182</b></div>
    <div style="--end: 45.083"><span>v446</span><i class="said" style="--size: 45.083"></i><b>1,765</b></div>
    <div style="--end: 100"><span>v447</span><i class="paid" style="--size: 100"></i><b>3,915</b></div>
  </div>
  <figcaption>官方按区块 8,844,344 测算。只改分母时成本下降，改成单个 hotkey 过线后又上升。</figcaption>
</figure>

## 旧规则的另一个问题

v447 之前看的是全子网信念总量是否过线，再选最高者。原子网主自己锁的仓也算进总量，等于帮挑战者凑数。改成单个 hotkey 之后，防守方的锁不再起反作用。

## 教训

- 改分母和改阈值是两件事，要一起算。修正记账口径会移动所有依赖它的门槛。
- 发布前用真实数据模拟攻击成本，这次的测算做得好，只是晚了一步。
- 子网主不能把接管成本当常数。alpha 跌价、协议持仓变化、规则调整都会改变它，应当定期重算自己子网的数字。

## 来源

- 官方：[V446 发布页](https://www.bittensor.com/releases/v446-upgrade)，[Conviction normalization](https://www.bittensor.com/releases/conviction-normalization)
