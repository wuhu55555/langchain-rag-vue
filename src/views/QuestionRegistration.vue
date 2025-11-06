<template>
  <div class="h-screen flex flex-col bg-gradient-to-br from-blue-50 to-indigo-100 overflow-hidden">
    <div class="flex-shrink-0 container mx-auto px-4 py-6">
      <div class="max-w-6xl mx-auto">
        <!-- 头部 -->
        <header class="mb-6">
          <h1 class="text-3xl font-bold text-gray-900 mb-2">问题登记管理</h1>
          <p class="text-gray-600">查看和管理用户提交的问题登记</p>
        </header>

        <!-- 操作栏 -->
        <div class="bg-white rounded-xl shadow-lg p-6">
          <div class="flex items-center justify-between">
            <div class="flex items-center gap-4">
              <button
                @click="filterStatus = 'all'"
                :class="[
                  'px-4 py-2 rounded-lg transition-colors duration-200',
                  filterStatus === 'all'
                    ? 'bg-indigo-600 text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                ]"
              >
                全部
              </button>
              <button
                @click="filterStatus = 'pending'"
                :class="[
                  'px-4 py-2 rounded-lg transition-colors duration-200',
                  filterStatus === 'pending'
                    ? 'bg-orange-600 text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                ]"
              >
                待处理
              </button>
              <button
                @click="filterStatus = 'resolved'"
                :class="[
                  'px-4 py-2 rounded-lg transition-colors duration-200',
                  filterStatus === 'resolved'
                    ? 'bg-green-600 text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                ]"
              >
                已解决
              </button>
            </div>
            <div class="text-sm text-gray-600">
              共 <span class="font-semibold text-indigo-600">{{ filteredRegistrations.length }}</span> 条登记
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- 可滚动的内容区域 -->
    <div class="flex-1 overflow-y-auto container mx-auto px-4">
      <div class="max-w-6xl mx-auto py-6 pb-12">
        <!-- 登记列表 -->
        <div v-if="filteredRegistrations.length === 0" class="text-center py-16 bg-white rounded-xl shadow-lg">
          <div class="text-6xl mb-4">📋</div>
          <h3 class="text-xl font-semibold text-gray-900 mb-2">暂无问题登记</h3>
          <p class="text-gray-600">用户提交的问题登记将显示在这里</p>
        </div>

        <div v-else class="space-y-4">
          <div
            v-for="registration in filteredRegistrations"
            :key="registration.id"
            class="bg-white rounded-xl shadow-lg p-6 hover:shadow-xl transition-shadow duration-300"
          >
            <div class="flex items-start justify-between mb-4">
              <div class="flex-1">
                <div class="flex items-center gap-3 mb-2">
                  <span
                    :class="[
                      'px-3 py-1 rounded-full text-xs font-semibold',
                      registration.status === 'pending'
                        ? 'bg-orange-100 text-orange-700'
                        : 'bg-green-100 text-green-700'
                    ]"
                  >
                    {{ registration.status === 'pending' ? '待处理' : '已解决' }}
                  </span>
                  <span class="text-sm text-gray-500">
                    {{ QuestionRegistrationStorage.formatTimestamp(registration.createdAt) }}
                  </span>
                </div>
                <h3 class="text-lg font-semibold text-gray-900 mb-3">{{ registration.question }}</h3>
              </div>
              <div class="flex gap-2">
                <button
                  v-if="registration.status === 'pending'"
                  @click="markAsResolved(registration.id)"
                  class="px-4 py-2 bg-green-500 hover:bg-green-600 text-white text-sm font-semibold rounded-lg transition-colors duration-200"
                >
                  标记为已解决
                </button>
                <button
                  v-if="registration.status === 'resolved'"
                  @click="markAsPending(registration.id)"
                  class="px-4 py-2 bg-orange-500 hover:bg-orange-600 text-white text-sm font-semibold rounded-lg transition-colors duration-200"
                >
                  标记为待处理
                </button>
                <button
                  @click="deleteRegistration(registration.id)"
                  class="px-4 py-2 bg-red-500 hover:bg-red-600 text-white text-sm font-semibold rounded-lg transition-colors duration-200"
                >
                  删除
                </button>
              </div>
            </div>

            <!-- 用户信息 -->
            <div class="bg-gray-50 rounded-lg p-4">
              <h4 class="text-sm font-semibold text-gray-700 mb-3">联系信息</h4>
              <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <p class="text-xs text-gray-500 mb-1">姓名</p>
                  <p class="text-sm font-medium text-gray-900">{{ registration.userName }}</p>
                </div>
                <div>
                  <p class="text-xs text-gray-500 mb-1">电话</p>
                  <p class="text-sm font-medium text-gray-900">{{ registration.phone }}</p>
                </div>
                <div>
                  <p class="text-xs text-gray-500 mb-1">部门</p>
                  <p class="text-sm font-medium text-gray-900">{{ registration.department }}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { QuestionRegistrationStorage, type QuestionRegistration } from '@/lib/questionRegistration'

const registrations = ref<QuestionRegistration[]>([])
const filterStatus = ref<'all' | 'pending' | 'resolved'>('all')

// 过滤后的登记列表
const filteredRegistrations = computed(() => {
  if (filterStatus.value === 'all') {
    return registrations.value
  }
  return registrations.value.filter(r => r.status === filterStatus.value)
})

// 加载登记列表
function loadRegistrations(): void {
  registrations.value = QuestionRegistrationStorage.getAllRegistrations()
}

// 标记为已解决
function markAsResolved(id: string): void {
  QuestionRegistrationStorage.updateRegistrationStatus(id, 'resolved')
  loadRegistrations()
}

// 标记为待处理
function markAsPending(id: string): void {
  QuestionRegistrationStorage.updateRegistrationStatus(id, 'pending')
  loadRegistrations()
}

// 删除登记
function deleteRegistration(id: string): void {
  if (!confirm('确定要删除这个登记吗？')) return
  QuestionRegistrationStorage.deleteRegistration(id)
  loadRegistrations()
}

onMounted(() => {
  loadRegistrations()
  
  // 监听更新事件
  window.addEventListener('registrations-updated', loadRegistrations)
  window.addEventListener('storage', loadRegistrations)
})
</script>
