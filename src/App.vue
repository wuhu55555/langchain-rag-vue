<template>
  <div class="flex flex-col h-screen">
    <!-- 主应用内容 -->
    <Layout />
    
    <!-- 底部状态显示栏 - 固定定位 -->
    <footer class="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 py-2 px-4 text-sm text-gray-600 z-20">
      <div class="max-w-7xl mx-auto flex items-center justify-between">
        <div class="flex items-center gap-2">
          <span class="font-medium">当前模型：</span>
          <span :class="modelTypeClass">{{ currentModelType }}</span>
        </div>
        <div v-if="modelStatus" class="flex items-center gap-2">
          <span class="flex items-center">
            <span v-if="isLocalModel" class="inline-block w-2 h-2 rounded-full mr-1" :class="modelStatusClass"></span>
            {{ modelStatus }}
          </span>
        </div>
      </div>
    </footer>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, computed } from 'vue'
import Layout from './components/Layout.vue'
import { useChatStore } from './store/chatStore'

const chatStore = useChatStore()
const modelStatus = ref('')

// 使用计算属性，直接引用store中的响应式状态，确保模型切换时UI实时更新
const currentModelType = computed(() => {
  try {
    // 直接使用store中的响应式状态
    if (chatStore.isUsingLocalModelState.value) {
      return '本地模型 (qwen3:8b)'
    } else {
      return '云端模型 (Qwen/Qwen2-72B-Instruct)'
    }
  } catch (error) {
    return '加载中...'
  }
})

// 计算当前是否使用本地模型 - 直接引用store的响应式状态
const isLocalModel = computed(() => chatStore.isUsingLocalModelState.value)

// 计算模型类型的样式类
const modelTypeClass = computed(() => ({
  'text-indigo-600 font-semibold': isLocalModel.value,
  'text-blue-600 font-semibold': !isLocalModel.value
}))

// 计算模型状态的样式类
const modelStatusClass = computed(() => ({
  'bg-green-500': modelStatus.value === '已连接',
  'bg-red-500': modelStatus.value === '连接失败',
  'bg-yellow-500': modelStatus.value === '连接中...'
}))

// 初始化应用
onMounted(() => {
  try {
    // 初始化聊天服务
    chatStore.init()
    
    // 如果是本地模型，显示初始状态
    if (isLocalModel.value) {
      modelStatus.value = '已连接'
    }
    
    console.log('应用已初始化，当前模型:', currentModelType.value)
  } catch (error) {
    console.error('应用初始化错误:', error)
    modelStatus.value = '初始化失败'
  }
})

// 提供一个全局方法来更新模型状态（可以从其他组件调用）
window.updateModelStatus = (status: string) => {
  modelStatus.value = status
  // 如果状态是连接失败，并且是本地模型，自动恢复到阿里百炼模型
  if (status === '连接失败' && isLocalModel.value) {
    console.warn('本地模型连接失败，保持当前状态，等待用户操作')
  }
}
</script>

<style scoped>
footer {
  z-index: 100;
  box-shadow: 0 -1px 3px rgba(0, 0, 0, 0.1);
}
</style>
