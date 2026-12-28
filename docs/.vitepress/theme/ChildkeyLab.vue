<script setup lang="ts">
import { computed, ref } from "vue";

const percent = ref(50);
const sameOwner = ref(false);
const borrowed = computed(() => (1600 * percent.value) / 100);
const weight = computed(() => 300 + borrowed.value);
// 只有 50% 的示例达到门槛。分红按 800 : 300 拆开，抽成只作用于前一份。
const fee = computed(() => (sameOwner.value ? 0 : 80 * 0.1));
const pools = computed(() => [
  { name: "老陈", gross: 80 - fee.value, take: 10 },
  { name: "小周", gross: 30 + fee.value, take: 5 },
]);
</script>

<template>
  <figure class="diagram delegation">
    <strong>① 老陈把多少权重交给小周？</strong>
    <div class="options" role="group" aria-label="委托比例">
      <button
        type="button"
        v-for="n in [0, 40, 50]"
        :key="n"
        :aria-pressed="percent === n"
        @click="percent = n"
      >
        {{ n ? n + "% 委托" : "不委托" }}
      </button>
    </div>
    <div class="stakes">
      <span>老陈</span>
      <div class="ruler">
        <i class="chen" :style="{ width: 100 - percent + '%' }">留用</i>
        <i class="lent" :style="{ width: percent + '%' }"></i>
        <small>门槛 1,000</small>
      </div>
      <b>{{ 1600 - borrowed }}</b>
      <span>小周</span>
      <div class="ruler">
        <i class="zhou" style="width: 18.75%">300</i>
        <i v-if="borrowed" class="chen" :style="{ width: percent + '%' }">+{{ borrowed }}</i>
      </div>
      <b>{{ weight }}</b>
    </div>
    <div class="key"><span>老陈的权重</span><span>小周自有 300</span></div>
    <div aria-live="polite" class="result">
      小周　300 + {{ borrowed }} = <b>{{ weight }}</b>，
      {{ weight < 1000 ? "还差 " + (1000 - weight) : "超过门槛 100，仍要进入前 K 名" }}。<br />
      老陈　1,600 − {{ borrowed }} = <b>{{ 1600 - borrowed }}</b>，
      {{ 1600 - borrowed < 1000 ? "自己低于门槛" : "仍高于门槛" }}。
    </div>
    <template v-if="weight >= 1000">
      <strong>② 假设毛分红为 110 枚 alpha</strong>
      <label><input type="checkbox" v-model="sameOwner" /> 两把热钥匙属于同一个 coldkey</label>
      <div class="shares">
        <div>老陈的权重<b>800 / 1,100</b>对应 80 枚</div>
        <div>小周的权重<b>300 / 1,100</b>对应 30 枚</div>
      </div>
      <svg viewBox="0 0 118 54" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0 0H80V6H0Z" class="chen" />
        <path d="M88 0H118V6H88Z" class="zhou" />
        <path :d="`M0 6H${80 - fee}V48H0Z`" fill="var(--parent)" opacity=".26" />
        <path d="M88 6H118V48H88Z" fill="var(--child)" opacity=".26" />
        <path v-if="fee" fill="var(--cut)" d="M72 6H80C80 27 88 27 88 48H80C80 27 72 27 72 6Z" />
        <path :d="`M0 48H${80 - fee}V54H0Z`" class="chen" />
        <path v-if="fee" d="M80 48H88V54H80Z" fill="var(--cut)" />
        <path d="M88 48H118V54H88Z" class="zhou" />
      </svg>
      <div class="shares">
        <div><b>老陈这边 {{ 80 - fee }} 枚</b>80 − {{ fee }}</div>
        <div><b>小周这边 {{ 30 + fee }} 枚</b>30 + {{ fee }}</div>
      </div>
      <div class="result" aria-live="polite">
        <span v-if="fee" class="commission">橙色的 8 枚从老陈那 80 枚里扣，80 × 10% = 8。</span>
        <span v-else>同一 coldkey 不扣这笔抽成，80 枚全部回到老陈这边。</span>
        <br />合计 {{ 80 - fee }} + {{ 30 + fee }} = 110 枚 alpha。
      </div>
      <details>
        <summary>③ 这两笔钱怎样分到质押池？</summary>
        <p>
          再假设老陈的验证者抽成为 10%，小周为 5%，双方都不用补押金。两条等长的灰底都代表 80 枚。
        </p>
        <div v-for="pool in pools" :key="pool.name" class="payout">
          <b>{{ pool.name }} · {{ pool.gross }} 枚</b>
          <div class="segments" aria-hidden="true">
            <i :style="{ width: (pool.gross * pool.take) / 80 + '%' }"></i>
            <i :style="{ width: (pool.gross * (100 - pool.take)) / 80 + '%' }"></i>
          </div>
          <div class="legend">
            <span>本人抽成 {{ (pool.gross * pool.take) / 100 }}</span>
            <span>全池分配 {{ (pool.gross * (100 - pool.take)) / 100 }}</span>
          </div>
        </div>
        <p>全池分配的部分按份额入账。验证者自己持有份额时，也参与这一步。</p>
      </details>
    </template>
    <p v-else>小周未过门槛，不能按本例取得普通许可。选择 50% 委托查看分红。</p>
    <figcaption>
      条纹表示老陈让出的权重，代币持仓不变。<template v-if="weight >= 1000"
        >色带越宽，分到的 alpha 越多。</template
      >
    </figcaption>
  </figure>
</template>

<style scoped>
.delegation {
  --parent: var(--blue);
  --child: #078477;
  --cut: #ed9123;
}
.dark .delegation {
  --child: #49cfb6;
}
.options,
.key,
.shares {
  display: flex;
  gap: 0.75rem;
}
.options button {
  flex: 1;
  padding: 0.55rem 0.1rem;
  border: 1px solid var(--line);
  border-radius: 8px;
}
.options [aria-pressed="true"] {
  color: var(--blue);
  background: var(--wash);
  border-color: currentColor;
}
.stakes {
  margin: 2.6rem 0 1rem;
  display: grid;
  grid-template-columns: auto 1fr 4ch;
  gap: 0.9rem 0.65rem;
}
.ruler {
  display: flex;
  position: relative;
  background: var(--vp-c-bg-soft);
}
.ruler i {
  text-align: center;
  color: var(--vp-c-bg);
  font: 600 13px/28px var(--vp-font-family-base);
}
.ruler small,
.ruler::after {
  position: absolute;
  left: 62.5%;
}
.ruler small {
  bottom: calc(100% + 9px);
  transform: translateX(-50%);
  white-space: nowrap;
}
.ruler::after {
  content: "";
  inset-block: -7px;
  border-left: 1px dashed var(--ink);
  box-shadow: -1px 0 var(--vp-c-bg);
}
.chen,
.key span:first-child::before {
  fill: var(--parent);
  background: var(--parent);
}
.zhou,
.key span:last-child::before {
  fill: var(--child);
  background: var(--child);
}
.lent {
  background: repeating-linear-gradient(120deg, var(--parent) 0 2px, transparent 2px 6px);
  opacity: 0.35;
}
.key {
  justify-content: center;
  font-size: 0.84rem;
}
.key span::before,
.commission::before {
  content: "";
  display: inline-block;
  width: 0.65rem;
  height: 0.65rem;
  margin-right: 0.35rem;
  background: var(--cut);
}
.result {
  padding: 0.8rem;
  margin-block: 1rem;
  background: var(--vp-c-bg-soft);
  border-radius: 0.6rem;
}
.shares {
  justify-content: space-between;
}
.shares div:last-child {
  text-align: right;
}
.shares b {
  display: block;
}
label {
  display: block;
  margin-bottom: 1.2rem;
}
input {
  appearance: auto;
  accent-color: var(--blue);
}
svg {
  width: 100%;
  height: 102px;
  margin-block: 0.4rem;
}
.payout .segments {
  margin-top: 0.35rem;
  gap: 0;
  background: var(--line);
}
.payout + .payout {
  margin-top: 1rem;
}
</style>
