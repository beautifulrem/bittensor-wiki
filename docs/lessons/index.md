<script setup lang="ts">
import LessonBoard from "../.vitepress/theme/LessonBoard.vue";
</script>

# 按角色汇总的教训

> **状态**：经验汇总<br>
> **核对**：2026-12-29<br>
> **相关**：[事件总表](../events/index.md)、[刷排放的手法史](../analysis/gaming.md)、[个案笔记](../subnets/cases.md)

各参与角色的操作与风控经验，均提炼自已公开的主网事故、源码核查或机制改版记录，不收录无具体事件出处的泛泛建议。

<LessonBoard>

## 子网主

### 密钥与权限隔离

- 子网主 `coldkey` 用硬件钱包或多签保管，日常调整超参数改用受限 `Owner` 代理，临时过渡所用的软件钱包也要开启公告延迟。（[ORO](../events/2026-07-oro-theft.md)）
- 存私钥的机器与日常办公隔离，不在同机开音视频会议、装浏览器扩展或跑未经检查的第三方脚本。（[ORO](../events/2026-07-oro-theft.md)）
- 团队持有的大额 alpha 仓位平时加上信念锁或延时限制，避免私钥失窃后在几小时内被集中抛售。（[ORO](../events/2026-07-oro-theft.md)）
- 代理调用与内部接口设好白名单，所有能代发签名交易的 EVM 预编译合约都要拦截 `DELEGATECALL` 与重入回调。（[EVM 漏洞及同期公告](../events/2026-08-evm-delegatecall.md)）
- 链下矿池自动分账时，后端服务器不以明文存放付款钱包助记词。（[IOTA](../subnets/iota.md)）

### 评测与计分设计

- 权重按有效计算产出发放，不按 UID 席位数量平摊，同一份提交成果只计酬一次。（[SN105](../analysis/gaming.md)）
- 验证者计分不能拿矿工持币量或买入额当指标，否则会变成脱离任务的持币刷分盘。（[SN28](../events/2025-02-sn28-meme.md)）
- 自动罚没比发放奖励风险更高：罚没须留延迟窗口、罚金不直接划给交易对手方，单日激励总额按真实业务手续费封顶。（[SN7](../events/2026-10-sn7-collateral.md)）
- 修补计分或结算漏洞后，先拿历史异常交易样本离线重放一遍，核对无误再上线。（[SN7](../events/2026-10-sn7-collateral.md)）
- 验证端落盘记录每次提交时间、跑完的评测批次和覆盖的新注册矿工；若多名验证者交出完全相同的权重行，先查上游共用数据源是否停更。（[SN100](../events/2026-10-sn100-validator.md)）
- 任务协议上线前，先写明作弊剔除、网络中断与评测故障时的当轮权重回退规则。（[SN105](../analysis/gaming.md)、SN55）
- 批量分子或样本提交加上结构查重与多样性下限，防止矿工围着单个已知高分母核微改刷分。（[NOVA](../subnets/cases.md)）

### 运维与对外披露

- 给验证者权重停更配好监控告警，并把热备验证节点放在独立物理机器上。（[SN100](../events/2026-10-sn100-validator.md)）
- 重大业务发版或新合约上线避开 subtensor 主网运行时升级时段。（[9 月停摆](../events/2026-09-wallet-outage.md)）
- 计分公式与淘汰参数改动提前写入机器可读配置文件，并标明生效区块或日期。（[Gradients](../subnets/cases.md)）
- 代码仓库归档或把核心控制面切为闭源实现时，同步更新对外开源说明与状态监控页。（[Chutes](../subnets/chutes.md)）
- 对外状态接口与矿工参赛文档读取同一份配置，避免控制面已停收而文档还写开放。（[Affine](../subnets/affine.md)）
- 评测数据库不要监听宿主机全部网卡；同机部署只绑本地回环地址，跨机通信走内网与访问控制。（[Targon](../subnets/targon.md)）
- 出安全事故后公布完整区块时间线、实际损失额、根因与后续修补措施。（[ORO](../events/2026-07-oro-theft.md)）
- 子网业务转型或关停时发正式迁移公告，并在旧版文档页醒目标注已停用。（[Ridges、SN114](../subnets/cases.md)）

### 预算与所有权风控

- 子网排放公式两年内已改过根网投票、平滑池价、净资金流与未成熟资金折扣四版，财务预算要为底层分配规则大改留足余量。（[dTAO 上线](../events/2025-02-dtao-launch.md)、[排放规则变迁](../history/emission-rules.md)）
- 新子网准备启动资金时，按前几周零链上排放、纯靠自筹算力运转来测算。（[新子网成本与收支测算](../analysis/new-subnet-economics.md)）
- 子网注册满 365 天后，定期按外部单一最大 `hotkey` 的信念值核算潜在的链上接管成本。（[接管成本](../events/2026-08-takeover-cost.md)）
- 核心业务代码、训练数据集与商业客户合同在链下独立留存备份，防止子网易主或注销后业务停摆。（[Covenant](../events/2026-04-covenant-exit.md)）

## 验证者

- 复用上游评测结果包时，在日志与说明里区分自行复核过的字段与直接转发的分值，并检查上链权重是否已覆盖新注册矿工。（[SN100](../events/2026-10-sn100-validator.md)）
- 评测脚本连接的 subtensor RPC 节点配置多源自动切换，避免单个节点断连卡住整轮权重提交。（SN55）
- 拉取子网验证端代码更新前先读变更集，重点检查押金罚没与黑名单判定分支。（[SN7](../events/2026-10-sn7-collateral.md)）
- 生产节点锁死 Python 及系统依赖的精确版本号与哈希值，新发布的上游包先观察几天再升。（[PyPI](../events/2024-07-pypi-theft.md)）
- 链运行时启用新的交易签名扩展时，同步测一遍硬件钱包固件与第三方 SDK 兼容开关。（[9 月停摆](../events/2026-09-wallet-outage.md)）
- 联网评测服务器只放 `hotkey`；若某子网部署文档要求上传未加密冷钱包文件，在查清风险前不要照做。（[SN53 验证者指南](https://github.com/hanlinai/engy/blob/main/docs/VALIDATOR.md)）
- 验证者向矿工下发评测请求的接口附带签名校验，防止外部节点冒充验证者白跑矿工算力。（SN61）

## 矿工

- 付费注册席位前先查三项链上数据：拿到非零激励的外部冷钱包数、主验证者最近一次权重揭示高度，以及近期评分代码改动频率。（[角色](../start/roles.md#矿工)）
- 避开免疫期短于验证者实际评测周期的子网，否则新节点还没等来第一次评分就会被淘汰。（[UID 注册](../mechanisms/uid-registration.md)）
- 席位注册费中的非押金部分回收后不退（未启用注册押金的子网全额不退），提交注册交易前先在本地跑通子网评测基准与网络连通性测试。（[角色](../start/roles.md)、[注册押金](../mechanisms/collateral.md)）
- 算回本周期时直接读验证端源码里的稀释拐点与扣分系数，不单看宣传页面或均值估算。（[Targon](../subnets/targon.md)、[Lium](../subnets/lium.md)）
- 签机器租约按不利行情留余量：浅池里头名席位也可能亏电费，部分预训练矿池在全局损失未创新低时还会将整日奖励清零。（[Apex](../subnets/cases.md)、[IOTA](../subnets/iota.md)）
- 进场前核清 [链上注册押金](../mechanisms/collateral.md) 解锁条件与重注册抵扣规则；对 SN7 这类另收业务押金的子网，分开核对用户退款与矿工赔付两本账。（[SN7](../events/2026-10-sn7-collateral.md)）
- 算力集群不要全押在单一子网，避免主导团队撤出或一天内多次重置模型检查点导致算力白跑。（[Covenant](../events/2026-04-covenant-exit.md)、[Teutonic](../subnets/teutonic.md)）
- 提交模型或权重承诺时把自身 `hotkey` 混入哈希盐值或用时间锁加密，防止别的席位照抄公开提交物。（[提交揭示](../mechanisms/commit-reveal.md)）
- 每天到账的子网 alpha 按风控计划及时变现或锁仓，长期裸持相当于单边押注子网运营团队。（[护城河与退出](../analysis/moat-and-exit.md)）

## 质押者

- 子网账面市值与排放排名不等于真实业务收入，换入 alpha 前先查该子网的评分源码与外部收款集中度。（[SN28](../events/2025-02-sn28-meme.md)）
- 评估仓位变现价值须计入退出流动性而非仅看边际现价：赎回前用 `btcli query quote-unstake` 查扣除滑点后的实收 TAO，大单进出拆单或挂限价单防三明治夹击。（[质押](../mechanisms/staking.md)、[MEV 防护与限价单](../mechanisms/mev-and-orders.md)）
- 持仓期间持续跟踪子网主关联地址的信念锁比例，以及近期大额解质押卖出记录。（[Covenant](../events/2026-04-covenant-exit.md)）
- 大额质押冷钥用硬件钱包离线签名；2024 年恶意 PyPI 包上架一周后才开始首波盗转，最大一笔更是在第 41 天才动手。（[PyPI](../events/2024-07-pypi-theft.md)）
- 在根网选验证者相当于选主动管理篮子的基金经理，重点看其 `β` 篮子的子网持仓与历史净值，不只比抽成高低。（[根网与篮子](../mechanisms/root.md)）
- 定期查看 subtensor 的 GitHub Releases 与链上超参数变动：治理结构、子网名额上限、免疫期与价格门槛，都有过未提前长期预告便直接修改的先例。（[名额 160](../events/2026-11-limit-160.md)、[参议院退役](../history/senate.md)）
- 借贷、做空等新金融模块上线首周常有密集改参与边界修补，大额资金等参数稳定后再进场。（[做空与杠杆做多上线](../events/2026-12-shorting-launch.md)）
- 面对高年化质押收益率时先核对分红资金来源：多数子网分红来自本网 alpha 增发稀释，而非外部客户买盘回流。（[补贴与真实需求](../analysis/subsidy-vs-demand.md)）

## 资料核查者

- 读外部文章先对发布日期与引用的运行时版本号；2026 年 12 月中旬以前的子网排放文章，大多未计入现行未成熟资金折扣。（[排放规则变迁](../history/emission-rules.md)）
- 官方文档站常有滞后；核对超参数数值与边界分支时，一律以链上存储和当前运行版本的标签源码为准。（[不一致清单](../reference/docs-vs-code.md)）
- GitHub 合入主干不等于已在主网生效，有些合入后在发版前撤掉的逻辑从未上过主网。（[烧毁惩罚](../history/burn-penalty.md#未上链的-8-月撤销提交记录)）
- 统计商业收入时，分清链上 Gamma 直接划拨、团队自报开票额与链上回购三套口径，不跨口径混加或直接相减。（[补贴与真实需求](../analysis/subsidy-vs-demand.md)、[Lium](../subnets/lium.md)）
- 同一市场或安全事件常因时间窗口、计价币种不同而出现多组跌幅与损失数字，引用时一并注明出处与截取时段。（[Covenant](../events/2026-04-covenant-exit.md)、[PyPI](../events/2024-07-pypi-theft.md)）
- 遇到“排放归零”的表述时，先区分所指层级：[首次减半](../events/2025-12-first-halving.md) 管全网单块 TAO 发行档位，[Covenant 的三个观测点](../events/2026-04-covenant-exit.md#三次排放归零) 指注入兑换池的 TAO，而 [SN100](../events/2026-10-sn100-validator.md) 只指单个矿工席位的 `incentive` 读数，三者不能混用。

</LessonBoard>
