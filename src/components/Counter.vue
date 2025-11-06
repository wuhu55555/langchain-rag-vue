<template>
  <div class="text-center">
    <h2 class="text-2xl font-semibold text-gray-800 mb-6">计数器示例</h2>
    <div class="flex items-center justify-center gap-4">
      <button
        @click="decrement"
        class="px-6 py-3 bg-red-500 hover:bg-red-600 text-white font-semibold rounded-lg shadow-md transition-colors duration-200"
      >
        -
      </button>
      <div class="min-w-[120px] px-6 py-3 bg-gray-100 rounded-lg">
        <span class="text-3xl font-bold text-gray-900">{{ count }}</span>
      </div>
      <button
        @click="increment"
        class="px-6 py-3 bg-green-500 hover:bg-green-600 text-white font-semibold rounded-lg shadow-md transition-colors duration-200"
      >
        +
      </button>
    </div>
    <p class="mt-4 text-gray-600">
      当前计数: <span class="font-semibold text-indigo-600">{{ count }}</span>
    </p>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'

const count = ref<number>(0)

const increment = (): void => {
  count.value++
}

const decrement = (): void => {
  count.value--
}
</script>
