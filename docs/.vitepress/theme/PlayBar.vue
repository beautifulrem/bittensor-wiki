<script setup lang="ts">
// 播放按钮、时间滑杆和当前时刻，排成一行。
defineProps<{ at: number; end: number; playing: boolean; name: string; text: string }>();
defineEmits<{ seek: [value: number]; toggle: [] }>();
</script>

<template>
  <div class="dial play">
    <button type="button" @click="$emit('toggle')">
      <svg viewBox="0 0 16 16" aria-hidden="true">
        <path :d="playing ? 'M2 1h4v14H2zM10 1h4v14h-4z' : 'M3 1l12 7-12 7z'" />
      </svg>
      {{ playing ? "暂停" : at >= end ? "重放" : "播放" }}
    </button>
    <input
      v-fill
      type="range"
      min="0"
      :max="end"
      step="1"
      :value="at"
      :aria-label="name"
      :aria-valuetext="text"
      @input="$emit('seek', +($event.target as HTMLInputElement).value)"
    />
    <output>{{ text }}</output>
  </div>
</template>

<style scoped>
.lab .play {
  grid-template-columns: 96px 1fr 6.5em;
  margin-block: 4px 8px;
}
button {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  height: 44px;
  background: var(--blue);
  color: var(--paper);
  font-weight: 600;
  transition: scale 0.12s var(--ease-out);
}
button:active {
  scale: 0.97;
}
svg {
  width: 14px;
  fill: currentColor;
}
/* 手机上也排成一行，免得多占高度 */
@media (max-width: 720px) {
  .lab .play {
    grid-template-columns: 84px 1fr 5.6em;
    gap: 12px;
  }
  .lab .play input {
    grid-area: auto;
  }
}
</style>
