<script setup lang="ts">
// 事件页开头的一行事实：名称、数、补充说明。
defineProps<{ of: [string, string, string?][] }>();
</script>

<template>
  <dl>
    <div v-for="[name, value, note] in of" :key="name">
      <dt>{{ name }}</dt>
      <dd>{{ value }}<small v-if="note">{{ note }}</small></dd>
    </div>
  </dl>
</template>

<style scoped>
dl {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
  gap: 0 24px;
  margin: 0 0 28px;
  font-variant-numeric: tabular-nums;
}
div {
  padding: 10px 0 12px;
  border-top: 2px solid var(--ink);
}
dt {
  color: var(--muted);
  font-size: 14px;
  line-height: 1.5;
}
dd {
  margin: 0;
  font-size: 22px;
  font-weight: 650;
  line-height: 1.4;
}
small {
  display: block;
  color: var(--muted);
  font-size: 14px;
  font-weight: 400;
  line-height: 1.5;
}
@media (max-width: 720px) {
  dl {
    grid-template-columns: 1fr 1fr;
    gap: 0 16px;
  }
  dd {
    font-size: 19px;
  }
}
</style>
