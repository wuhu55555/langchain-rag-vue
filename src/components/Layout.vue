<template>
  <div class="flex flex-col min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
    <!-- 导航栏 - 固定定位 -->
    <nav class="fixed top-0 left-0 right-0 bg-white shadow-sm px-6 py-4 z-20">
      <div class="max-w-7xl mx-auto flex items-center justify-between">
        <div class="flex items-center gap-4">
          <h1 class="text-xl font-bold text-gray-900">公司制度问答助手</h1>
          
          <!-- 本地模型开关 -->
          <div class="relative group" title="切换模型">
            <label class="inline-flex items-center cursor-pointer">
              <input 
                type="checkbox" 
                v-model="useLocalModel" 
                @change="handleModelSwitch" 
                class="sr-only peer"
              >
              <div class="relative w-11 h-6 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-indigo-600"></div>
              <span class="ml-2 text-sm font-medium text-gray-700 peer-checked:text-indigo-700">
                {{ useLocalModel ? '本地' : '云服务' }}
              </span>
            </label>
            <div class="absolute left-1/2 top-full mt-2 w-48 -translate-x-1/2 bg-gray-800 text-white text-xs rounded py-1 px-2 opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap z-10">
              {{ useLocalModel ? '使用本地Ollama模型' : '使用阿里百炼API' }}
            </div>
          </div>
        </div>
        <div class="flex items-center gap-4">
          <router-link
            to="/"
            class="px-4 py-2 rounded-lg transition-colors duration-200"
            :class="isActive('/') ? 'bg-indigo-600 text-white' : 'text-gray-700 hover:bg-gray-100'"
          >
            聊天问答
          </router-link>
          <router-link
            to="/documents"
            class="px-4 py-2 rounded-lg transition-colors duration-200"
            :class="isActive('/documents') ? 'bg-indigo-600 text-white' : 'text-gray-700 hover:bg-gray-100'"
          >
            文档管理
          </router-link>
          <router-link
            to="/registrations"
            class="px-4 py-2 rounded-lg transition-colors duration-200"
            :class="isActive('/registrations') ? 'bg-indigo-600 text-white' : 'text-gray-700 hover:bg-gray-100'"
          >
            问题登记
          </router-link>
        </div>
      </div>
    </nav>

    <!-- 主要内容 - 添加顶部和底部间距以避免被固定栏遮挡 -->
    <main class="flex-1 pt-20 pb-12 overflow-hidden">
      <router-view />
    </main>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { useChatStore } from '../store/chatStore'

const route = useRoute()
const chatStore = useChatStore()
const useLocalModel = ref(false)

function isActive(path: string): boolean {
  return route.path === path
}

// 处理模型切换
async function handleModelSwitch() {
  try {
    // 通知store切换模型
    const result = await chatStore.switchModel(useLocalModel.value)
    
    if (!result.success) {
      // 如果切换失败，恢复原状态
      useLocalModel.value = !useLocalModel.value
      
      // 显示错误提示
      alert(result.message || '模型切换失败')
    }
  } catch (error) {
    // 切换失败，恢复原状态
    useLocalModel.value = !useLocalModel.value
    alert('模型切换出错，请稍后重试')
    console.error('模型切换错误:', error)
  }
}

// 从localStorage加载保存的偏好设置
onMounted(() => {
  const savedPreference = localStorage.getItem('useLocalModel')
  if (savedPreference !== null) {
    useLocalModel.value = savedPreference === 'true'
    // 如果设置为使用本地模型，在页面加载时尝试切换
    if (useLocalModel.value) {
      handleModelSwitch()
    }
  }
})

// 监听模型切换，保存到localStorage
useLocalModel.value = chatStore.isUsingLocalModel()
</script>
