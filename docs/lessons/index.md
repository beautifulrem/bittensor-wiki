<script setup lang="ts">
import LessonBoard from "../.vitepress/theme/LessonBoard.vue";
</script>

# 按角色汇总的教训

> **状态**：经验汇总<br>
> **核对**：2026-12-29<br>
> **相关**：[事件总表](../events/index.md)、[刷排放的手法史](../analysis/gaming.md)、[个案笔记](../subnets/cases.md)

每条教训均对应至少一次已公开的链上事故、源码审计或机制演进；缺乏具体事件支撑的泛化建议不予收录。

<LessonBoard>

## 子网主

### 钥匙和权限

- 子网主 coldkey 放硬件或多签，日常改参数用 Owner 代理，软件临时钱包也必须启用延迟签名。（[ORO](../events/2026-07-oro-theft.md)）
- 放钥匙的电脑不开会、不装扩展、不跑陌生脚本。（[ORO](../events/2026-07-oro-theft.md)）
- 大额仓位平时锁住，失窃后也不能立刻卖出。（[ORO](../events/2026-07-oro-theft.md)）
- 代理和内部权限用允许名单，预编译合约统一拦截 `DELEGATECALL` 与重入回调。（[EVM 漏洞及同期公告](../events/2026-08-evm-delegatecall.md)）
- 链下矿池的自动发币后台不要直接托管钱包助记词。（[IOTA](../subnets/iota.md)）

### 评分

- 奖励给成果，不要给席位。同一成果只付一次。（[SN105](../analysis/gaming.md)）
- 评分依据不能是持币量。（[SN28](../events/2025-02-sn28-meme.md)）
- 罚没比发奖更危险。延迟执行，罚款不直接付给对手方，单日发奖按真实手续费封顶。（[SN7](../events/2026-10-sn7-collateral.md)）
- 修漏洞后重放历史案例，再上线。（[SN7](../events/2026-10-sn7-collateral.md)）
- 记录上次提交的时间、实际评测的批次和覆盖的新矿工。多行权重相同，先查输入和数据来源。（[SN100](../events/2026-10-sn100-validator.md)）
- 事先写明：作弊、断网、裁判出错时当轮怎么处理。（[SN105](../analysis/gaming.md)、SN55）
- 批次提交加同构查重与多样性熵下限，防止微改母核刷分。（[NOVA](../subnets/cases.md)）

### 运营

- 权重停更要报警，备用验证者放在另一台机器。（[SN100](../events/2026-10-sn100-validator.md)）
- 避开运行时升级当天上线。（[9 月停摆](../events/2026-09-wallet-outage.md)）
- 规则变化提前写进机器可读文件并注明生效日期。（[Gradients](../subnets/cases.md)）
- 仓库归档或切换闭源控制面时，同步修改对外开源声明与状态页记录。（[Chutes](../subnets/chutes.md)）
- 状态接口与参赛指南只读同一数据源，避免一边显示停收一边写开放。（[Affine](../subnets/affine.md)）
- 数据库不要把端口发布到全部宿主机网卡；同机部署绑本地回环地址，跨容器或跨节点改走内部私网与访问控制策略。（[Targon](../subnets/targon.md)）
- 出事后尽快公开时间线、损失、自己的错误和改进。（[ORO](../events/2026-07-oro-theft.md)）
- 转向或关停要公告，旧页面标注已结束。（[Ridges、SN114](../subnets/cases.md)）

### 经济

- 排放先从根网投票改成池价，再改成流量，又改回带折扣的平滑价格。做预算时给规则变化留出余地。（[dTAO 上线](../events/2025-02-dtao-launch.md)、[排放规则变迁](../history/emission-rules.md)）
- 按开头几周可能零收入做预算。（[新子网的账](../analysis/new-subnet-economics.md)）
- 子网满一年后，定期按单个最大对手信念值计算自己的接管成本。（[接管成本](../events/2026-08-takeover-cost.md)）
- 代码、数据、客户合同留一份在平台之外。（[Covenant](../events/2026-04-covenant-exit.md)）

## 验证者

- 复用同一结果包时，把核对过的字段和独立跑过的任务分开说明。查最新权重有没有覆盖新提交。（[SN100](../events/2026-10-sn100-validator.md)）
- 评测依赖的链节点要有备用，单一节点出错会卡住整轮评测。（SN55）
- 更新前看改动，尤其是涉及罚没的部分。（[SN7](../events/2026-10-sn7-collateral.md)）
- 锁定依赖的精确版本和哈希，新版本放几天。（[PyPI](../events/2024-07-pypi-theft.md)）
- 运行时开启新签名扩展时，连同硬件钱包和第三方 SDK 的兼容开关一起回归测试。（[9 月停摆](../events/2026-09-wallet-outage.md)）
- 服务器上只放 hotkey。指南如果要求未加密的钱包，先问清原因。（[SN53 验证者指南](https://github.com/hanlinai/engy/blob/main/docs/VALIDATOR.md)）
- 给矿工的接口签名，防止有人冒充验证者。（SN61）

## 矿工

- 注册前查三件事：外部地址有几个拿到钱，验证者最近何时更新，规则最近改过几次。（[角色](../start/roles.md#矿工)）
- 免疫期短于评分周期的子网不要进。（[UID 注册](../mechanisms/uid-registration.md)）
- 先在本地跑通评测，再付注册费。停机也不退。（[角色](../start/roles.md)）
- 核对源码里的真实稀释拐点和扣罚条款，不要只读宣传页或收益说明。（[Targon](../subnets/targon.md)、[Lium](../subnets/lium.md)）
- 按最坏情况算账。领先者也可能亏损，全局指标未创新低时矿池奖励可能整日作废。（[Apex](../subnets/cases.md)、[IOTA](../subnets/iota.md)）
- 查清[链上注册押金](../mechanisms/collateral.md)如何释放、被淘汰后怎样抵扣重注册。SN7 为兑换业务另收押金，要分开查用户退款和矿工获赔。（[SN7](../events/2026-10-sn7-collateral.md)）
- 不要把全部机器放在一个子网，主导团队可能突然离开或一天内五次重置模型起点。（[Covenant](../events/2026-04-covenant-exit.md)、[Teutonic](../subnets/teutonic.md)）
- 承诺成果时把自己的 hotkey 混进哈希或用时间锁加密，防止被抄走。（[提交揭示](../mechanisms/commit-reveal.md)）
- 赚到的 alpha 及时决定去留。持有等于押注这个团队。（[护城河与退出](../analysis/moat-and-exit.md)）

## 质押者

- 市值和排名不代表产出。买之前读一遍评分规则。（[SN28](../events/2025-02-sn28-meme.md)）
- 看能不能卖出，再看值多少。用 `quote-unstake` 查实际到手，大单优先挂限价单防三明治夹击。（[质押](../mechanisms/staking.md)、[MEV 防护与限价单](../mechanisms/mev-and-orders.md)）
- 查子网主锁了多少、最近是否在卖。（[Covenant](../events/2026-04-covenant-exit.md)）
- 钥匙放硬件。恶意软件包植入约一周后才第一次盗取，最大的一次在第 41 天。（[PyPI](../events/2024-07-pypi-theft.md)）
- 选根网验证者就是选基金经理，看持仓和净值，不要只看抽成。（[根网与篮子](../mechanisms/root.md)）
- 关注 GitHub Releases 和链上参数。治理模块、免疫期、名额和门槛都改过，且未必提前预告。（[名额 160](../events/2026-11-limit-160.md)、[参议院退役](../history/senate.md)）
- 新功能上线第一周观望。（[做空与杠杆做多上线](../events/2026-12-shorting-launch.md)）
- 收益率高时先问钱从哪来。多数来自增发。（[补贴与真实需求](../analysis/subsidy-vs-demand.md)）

## 读资料的人

- 先看文章日期，再看它引用的版本。2026 年 12 月中旬以前写的排放说明都可能过时。（[排放规则变迁](../history/emission-rules.md)）
- 官方文档也会落后，参数以链上和当前标签源码为准。（[不一致清单](../reference/docs-vs-code.md)）
- 提交记录不等于上线记录。合并后又撤回的代码可能从未运行。（[烧毁惩罚](../history/burn-penalty.md#一处容易查错的地方)）
- 区分链上直接划拨、平台自报开票额与链上可核验回购，三种口径不能直接加减。（[补贴与真实需求](../analysis/subsidy-vs-demand.md)、[Lium](../subnets/lium.md)）
- 同一事件的跌幅和损失会有多个数字，引用时带来源和时间窗口。（[Covenant](../events/2026-04-covenant-exit.md)、[PyPI](../events/2024-07-pypi-theft.md)）
- 看到“排放归零”先查单位。[首次减半](../events/2025-12-first-halving.md)改变全网 TAO 预算，[Covenant 的三个观测点](../events/2026-04-covenant-exit.md#三次排放归零)涉及入池 TAO，[SN100](../events/2026-10-sn100-validator.md) 涉及个别矿工的激励。三种读数不能互换。

</LessonBoard>
