<script setup lang="ts">
import { useSidebar } from "vitepress/theme-without-fonts";
import { data as facts } from "../facts.data";
import { sections } from "../sections";

const { hasSidebar } = useSidebar();
const REPO = "https://github.com/beautifulrem/bittensor-wiki";
</script>

<template>
  <footer class="site-footer" :class="{ beside: hasSidebar }">
    <div>
      <nav aria-label="章节">
        <a v-for="{ text } in sections" :key="text" :href="'/directory/#' + text">{{ text }}</a>
      </nav>
      <dl>
        <div>
          <dt>规则</dt>
          <dd><a href="/mechanisms/parameters/">{{ facts.version }}，区块 {{ facts.checked }}（{{ facts.date }}）</a></dd>
        </div>
        <div>
          <dt>首页快照</dt>
          <dd>区块 {{ facts.block }}</dd>
        </div>
        <div>
          <dt>查证</dt>
          <dd>
            <a href="/reference/sources/">来源与证据等级</a>
            <a href="/reference/unverified/">未核实清单</a>
          </dd>
        </div>
        <div>
          <dt>仓库</dt>
          <dd>
            <a :href="REPO">源文件</a>
            <a :href="REPO + '/issues'">报告错误</a>
          </dd>
        </div>
      </dl>
    </div>
  </footer>
</template>

<style scoped>
.site-footer {
  padding-inline: 32px;
  font-size: 14px;
  line-height: 24px;
}
.site-footer > div {
  display: grid;
  gap: 12px;
  max-width: 1376px;
  margin-inline: auto;
  padding-block: 16px 24px;
  border-top: 2px solid var(--ink);
}
nav,
dl {
  display: flex;
  flex-wrap: wrap;
  gap: 4px 24px;
}
nav a {
  font-weight: 600;
}
dl > div,
dd {
  display: flex;
  flex-wrap: wrap;
  gap: 0 12px;
}
dt {
  color: var(--muted);
}
dd {
  margin: 0;
  font-variant-numeric: tabular-nums;
}
dd a {
  text-decoration: underline;
  text-decoration-color: color-mix(in srgb, var(--ink) 35%, transparent);
  text-underline-offset: 0.24em;
}
@media (hover: hover) {
  a:hover {
    color: var(--blue);
  }
}
@media (min-width: 960px) {
  .beside {
    margin-left: var(--vp-sidebar-width);
  }
}
@media (min-width: 1440px) {
  .beside {
    margin-right: calc((100vw - var(--vp-layout-max-width)) / 2);
    margin-left: calc((100vw - var(--vp-layout-max-width)) / 2 + var(--vp-sidebar-width));
  }
}
@media (max-width: 767px) {
  .site-footer {
    padding-inline: 24px;
  }
  nav {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 0;
  }
  :is(nav, dd) a {
    display: flex;
    align-items: center;
    min-height: 44px;
  }
  dl {
    row-gap: 0;
  }
  dl > div {
    align-items: center;
    min-height: 44px;
  }
}
</style>
