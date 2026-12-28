<script setup lang="ts">
import { useData } from "vitepress";
import { onMounted, shallowRef, watch } from "vue";

const stories = [
  {
    id: "network",
    label: "网络入门",
    color: "#214eea",
    title: "一张显卡的第一笔奖励",
    intro: "矿工租出一张显卡，小林把 1 TAO 投进同一个子网。等到结算时，两个人拿到的钱是谁付的？",
    steps: [
      ["计算在链下，账记在链上", "网络概览", "/start/overview/"],
      ["谁来验收这次计算？", "三种角色", "/start/roles/"],
      ["跟着小林的 1 TAO 走一圈", "质押与兑换", "/start/one-tao/"],
      ["从一张评分表算出矿工的收入", "一个 tempo", "/start/one-tempo/"],
    ],
  },
  {
    id: "tao",
    label: "TAO 经济",
    color: "#0f706b",
    title: "币多了，为什么换回的 TAO 却少了？",
    intro: "从新币发行开始，跟着一笔奖励进入子网，再带着它去兑换池试试。",
    steps: [
      ["新币从哪里来？", "发行与减半", "/mechanisms/issuance/"],
      ["哪个子网分得最多？", "子网份额", "/mechanisms/subnet-share/"],
      ["买一笔 alpha，看看价格怎么动", "兑换池", "/mechanisms/alpha-pool/"],
      ["把奖励分给子网里的每个角色", "内部拆分", "/mechanisms/emission-split/"],
      ["现在退出能拿回本金吗？", "份额与退出", "/mechanisms/staking/"],
    ],
  },
  {
    id: "mining",
    label: "矿工",
    color: "#633dc1",
    title: "这台机器能赚回电费吗？",
    intro: "同一台机器，换个子网就换了考题。先看评分和淘汰规则，再算成本。",
    steps: [
      ["机器在线，为什么没得分？", "矿工排障", "/start/roles/#矿工"],
      ["新来的矿工能待多久？", "注册与淘汰", "/mechanisms/uid-registration/"],
      ["同一份工作为什么有两张成绩单？", "两场比赛", "/start/one-tempo/#矿工甲的两份成绩单"],
      ["要提前锁住多少钱？", "押金", "/mechanisms/collateral/"],
      ["补贴少了，谁还愿意付钱？", "真实需求", "/analysis/subsidy-vs-demand/"],
    ],
  },
  {
    id: "validator",
    label: "验证者",
    color: "#173e79",
    title: "两个人打分一样，分红也一样吗？",
    intro: "保留原来的评分，只移动一部分质押。两代 Yuma 从这里开始分歧。",
    steps: [
      ["一份好答案能证明模型好吗？", "评测难点", "/analysis/verification/"],
      ["把丙的质押调到 50% 会怎样？", "交互试算", "/lab/"],
      ["过去的质押怎样影响今天的分红？", "Yuma 2", "/mechanisms/yuma-2/"],
      ["先记评分再算质押，结果差多少？", "Yuma 3", "/mechanisms/yuma-3/"],
      ["按时提交的票怎么没赶上结算？", "提交揭示", "/mechanisms/commit-reveal/"],
    ],
  },
  {
    id: "subnet",
    label: "经营子网",
    color: "#9c4421",
    title: "新子网要接多少订单才能活下去？",
    intro: "从注册那天起算。团队和矿工各有一本账，哪一方会先撑不住？",
    steps: [
      ["注册之后，第一笔奖励什么时候来？", "子网生命周期", "/mechanisms/subnet-lifecycle/"],
      ["有资金进来就能分到钱吗？", "信用流量", "/mechanisms/credited-flow/"],
      ["团队能留下多少预算？", "内部拆分", "/mechanisms/emission-split/"],
      ["掉到第 48 名，收入还够吗？", "经营试算", "/analysis/new-subnet-economics/"],
      ["团队离开后，还剩下什么？", "护城河与退出", "/analysis/moat-and-exit/"],
    ],
  },
  {
    id: "source",
    label: "查证规则",
    color: "#384866",
    title: "文档和代码写得不一样，该信哪个？",
    intro: "挑一个区块，把源码里的默认值、链上配置和实际到账的金额放在一起核对。",
    steps: [
      ["哪种证据能回答哪类问题？", "证据等级", "/reference/sources/"],
      ["这个数是默认值还是主网值？", "参数速查", "/mechanisms/parameters/"],
      ["这笔钱能从区块记录算出来吗？", "链上对账", "/reference/block-audit/"],
      ["哪些文档还没跟上改动？", "文档与代码", "/reference/docs-vs-code/"],
    ],
  },
  {
    id: "history",
    label: "历史与事件",
    color: "#823b6e",
    title: "一条旧规则的来龙去脉",
    intro: "跟着分配规则走一遍时间线，分清公告发布、代码上线和主网生效的日期。",
    steps: [
      ["子网的份额曾经由谁决定？", "排放沿革", "/history/emission-rules/"],
      ["根网的票投给谁？", "根网投票", "/history/root-voting/"],
      ["按资金流量分配会发生什么？", "TaoFlow", "/history/taoflow/"],
      ["当时网络里发生了什么？", "事件总表", "/events/"],
      ["具体是哪次升级改了规则？", "版本表", "/history/runtime-releases/"],
    ],
  },
];

const { hash } = useData();
const selected = shallowRef(stories[0]);
onMounted(() => {
  watch(
    hash,
    (value) => {
      selected.value = stories.find((story) => "#" + story.id === value) ?? stories[0];
    },
    { immediate: true },
  );
});
</script>

<template>
  <div class="reader-map">
    <header>
      <h1>阅读指南</h1>
      <nav aria-label="选择阅读主题">
        <a
          v-for="story in stories"
          :key="story.id"
          :href="'#' + story.id"
          :aria-current="selected === story ? 'location' : undefined"
        >
          {{ story.label }}
        </a>
      </nav>
    </header>
    <div class="reading">
      <span v-for="story in stories" :key="story.id" :id="story.id" />
      <section
        v-for="(story, i) in stories"
        v-show="selected === story"
        :key="story.id"
        :aria-label="story.label"
        :style="{ '--accent': story.color }"
      >
        <div class="story-cover">
          <svg v-if="selected === story" aria-hidden="true" viewBox="-130 -130 260 260">
            <ellipse
              v-for="n in 44"
              :key="n"
              :rx="93 - i * 5"
              :ry="32 + i * 3"
              :cy="22 + i * 4"
              :transform="`rotate(${n * (4.6 + i * 0.9)}) skewX(${n - 22})`"
            />
          </svg>
          <h2>{{ story.title }}</h2>
          <p>{{ story.intro }}</p>
        </div>
        <a v-for="([title, label, href], j) in story.steps" :key="href" :href="href">
          <small>0{{ j + 1 }}</small>
          <strong>{{ title }}</strong>
          <span>{{ label }}</span>
        </a>
      </section>
    </div>
  </div>
</template>

<style scoped>
.reader-map {
  position: relative;
  display: grid;
  grid-template-columns: minmax(206px, 24%) 1fr;
  gap: 6%;
  margin: clamp(40px, 6vw, 84px) auto;
  max-width: 1160px;
}

.reader-map header h1 {
  margin: 0 0 30px;
  font-size: clamp(30px, 3vw, 42px);
}

.reader-map a {
  display: flex;
  gap: 18px;
  padding: 16px;
  align-items: center;
  text-decoration: none;
  color: var(--muted);
}

.reader-map small {
  font: 13px var(--vp-font-family-mono);
}

.reader-map nav a {
  border-left: 2px solid var(--line);
  padding-block: 12px;
}

.reader-map nav a[aria-current] {
  font-weight: 600;
  border-color: currentColor;
  color: var(--blue);
}

.reader-map a:hover,
.reading a:hover strong {
  color: var(--blue);
}

.reading > span {
  position: absolute;
  top: -84px;
}

.story-cover {
  position: relative;
  overflow: hidden;
  isolation: isolate;
  margin-bottom: 18px;
  padding: clamp(26px, 3.4vw, 48px);
  padding-right: 36%;
  background: var(--accent);
  border-radius: 8px;
  color: white;
}

.story-cover svg {
  width: 51%;
  position: absolute;
  right: -14%;
  top: 50%;
  transform: translateY(-50%);
  z-index: -1;
  fill: none;
  stroke: white;
  stroke-width: 0.55;
}

@media (prefers-reduced-motion: no-preference) {
  .story-cover svg {
    animation: unfold 0.65s ease-out;
  }

  @keyframes unfold {
    from {
      transform: translateY(-50%) rotate(-24deg);
      opacity: 0.35;
    }
  }
}

.story-cover h2 {
  margin: 0 0 16px;
  padding: 0;
  border: 0;
  font-size: clamp(26px, 2.85vw, 42px);
  line-height: 1.25;
  letter-spacing: -0.025em;
  text-wrap: balance;
}

.story-cover p {
  margin: 0;
  line-height: 1.75;
  color: #ffffffe0;
  text-wrap: pretty;
}

.reading a {
  display: grid;
  grid-template-columns: 2em 1fr auto 1em;
  border-bottom: 1px solid var(--line);
  padding-block: 22px;
}

.reading a::after {
  content: "→";
}

.reading strong {
  font-size: 18px;
  font-weight: 550;
  color: var(--ink);
}

.reading a span {
  font-size: 14px;
}

@media (max-width: 850px) {
  .reader-map {
    display: block;
    margin-top: 28px;
  }

  nav {
    display: flex;
    flex-wrap: wrap;
    margin-bottom: 20px;
    gap: 6px;
  }

  .reader-map nav a {
    padding: 9px;
    border: 0;
    border-bottom: 2px solid transparent;
    font-size: 14px;
  }
}

@media (max-width: 600px) {
  .reader-map header h1 {
    margin-bottom: 18px;
  }

  .story-cover {
    padding: 22px;
  }

  .story-cover svg {
    width: 44%;
    top: 10%;
    right: -9%;
  }

  .story-cover h2 {
    margin-top: 64px;
  }

  .story-cover p {
    font-size: 14px;
  }

  .reading a {
    grid-template-columns: 24px 1fr 16px;
    gap: 4px 8px;
    padding: 16px 4px;
  }

  .reading a span {
    grid-column: 2;
  }

  .reading a::after {
    grid-area: 1 / 3 / 3;
  }

  .reading strong {
    font-size: 16px;
  }
}
</style>
