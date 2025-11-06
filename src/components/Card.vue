<template>
  <div class="bg-white rounded-xl shadow-lg p-6 hover:shadow-xl transition-shadow duration-300">
    <div class="flex items-center gap-3 mb-4">
      <span class="text-3xl">{{ icon }}</span>
      <h3 class="text-xl font-semibold text-gray-900">{{ title }}</h3>
    </div>
    <p class="text-gray-600 leading-relaxed">
      <slot />
    </p>
  </div>
</template>

<script setup lang="ts">
defineProps<{
  title: string
  icon: string
}>()
</script>
