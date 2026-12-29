<script setup lang="ts">
// 滑杆一行：名字、滑杆、当前读数。
withDefaults(defineProps<{ name: string; min?: number; max: number; step?: number; text: string; spoken?: string }>(), {
  min: 0,
  step: 1,
  spoken: undefined,
});
const value = defineModel<number>({ required: true });
</script>

<template>
  <label class="dial">
    <span>{{ name }}</span>
    <input
      v-fill
      type="range"
      :min="min"
      :max="max"
      :step="step"
      :value="value"
      :aria-valuetext="spoken ?? text"
      @input="value = +($event.target as HTMLInputElement).value"
    />
    <output>{{ text }}</output>
  </label>
</template>
