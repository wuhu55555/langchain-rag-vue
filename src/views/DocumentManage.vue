<template>
  <div class="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
    <div class="container mx-auto px-4 py-8">
      <div class="max-w-6xl mx-auto">
        <!-- 头部 -->
        <header class="mb-8">
          <h1 class="text-3xl font-bold text-gray-900 mb-2">文档管理</h1>
          <p class="text-gray-600">管理您的公司制度文档，支持 PDF、Word 和 TXT 格式</p>
        </header>

        <!-- 操作栏 -->
        <div class="bg-white rounded-xl shadow-lg p-6 mb-6">
          <div class="flex flex-wrap items-center gap-4">
            <label class="cursor-pointer px-6 py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-lg transition-colors duration-200 inline-flex items-center gap-2">
              <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4" />
              </svg>
              <span>上传文档</span>
              <input
                type="file"
                ref="fileInput"
                @change="handleFileUpload"
                accept=".pdf,.docx,.doc,.txt"
                class="hidden"
                multiple
              />
            </label>

            <button
              @click="clearAllDocuments"
              :disabled="documents.length === 0"
              class="px-6 py-3 bg-red-500 hover:bg-red-600 disabled:bg-gray-300 disabled:cursor-not-allowed text-white font-semibold rounded-lg transition-colors duration-200 inline-flex items-center gap-2"
            >
              <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
              </svg>
              <span>清空全部</span>
            </button>

            <div class="ml-auto text-sm text-gray-600">
              共 <span class="font-semibold text-indigo-600">{{ documents.length }}</span> 个文档
            </div>
          </div>
        </div>

        <!-- 加载状态 -->
        <div v-if="isLoading" class="text-center py-12">
          <div class="inline-block">
            <div class="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 mx-auto mb-4"></div>
            <p class="text-gray-600">正在处理文档...</p>
          </div>
        </div>

        <!-- 文档列表 -->
        <div v-else-if="documents.length > 0" class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <div
            v-for="doc in documents"
            :key="doc.id"
            class="bg-white rounded-xl shadow-lg p-6 hover:shadow-xl transition-shadow duration-300"
          >
            <div class="flex items-start justify-between mb-4">
              <div class="flex items-center gap-3">
                <span class="text-3xl">{{ DocumentStorage.getFileTypeIcon(doc.fileType) }}</span>
                <div>
                  <h3 class="font-semibold text-gray-900 truncate max-w-[200px]" :title="doc.fileName">
                    {{ doc.fileName }}
                  </h3>
                  <p class="text-xs text-gray-500 mt-1">
                    {{ DocumentStorage.formatUploadTime(doc.uploadTime) }}
                  </p>
                </div>
              </div>
              <button
                @click="deleteDocument(doc.id)"
                class="text-red-500 hover:text-red-700 transition-colors p-1"
                title="删除文档"
              >
                <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                </svg>
              </button>
            </div>

            <div class="space-y-2">
              <div class="flex items-center gap-2 text-sm text-gray-600">
                <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
                <span>{{ doc.fileType.toUpperCase() }}</span>
              </div>
              <div class="flex items-center gap-2 text-sm text-gray-600">
                <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6h16M4 12h16M4 18h16" />
                </svg>
                <span>{{ doc.documentCount }} 个文档片段</span>
              </div>
            </div>
          </div>
        </div>

        <!-- 空状态 -->
        <div v-else class="text-center py-16 bg-white rounded-xl shadow-lg">
          <div class="text-6xl mb-4">📚</div>
          <h3 class="text-xl font-semibold text-gray-900 mb-2">暂无文档</h3>
          <p class="text-gray-600 mb-6">请上传公司制度文档开始使用</p>
          <label class="cursor-pointer inline-block px-6 py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-lg transition-colors duration-200">
            <input
              type="file"
              ref="fileInput"
              @change="handleFileUpload"
              accept=".pdf,.docx,.doc,.txt"
              class="hidden"
            />
            <span>上传第一个文档</span>
          </label>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { DocumentStorage, type StoredDocument } from '@/lib/documentStorage'
import { loadDocumentFromFile } from '@/lib/documentLoader'

const router = useRouter()
const documents = ref<StoredDocument[]>([])
const isLoading = ref(false)
const fileInput = ref<HTMLInputElement | null>(null)

// 加载文档列表
function loadDocuments(): void {
  documents.value = DocumentStorage.getAllDocuments()
}

// 处理文件上传
async function handleFileUpload(event: Event): Promise<void> {
  const target = event.target as HTMLInputElement
  const files = target.files
  
  if (!files || files.length === 0) return
  
  isLoading.value = true
  
  try {
    for (let i = 0; i < files.length; i++) {
      const file = files[i]
      const fileType = getFileType(file.name)
      
      // 加载文档
      const docs = await loadDocumentFromFile(file)
      
      // 保存到存储
      DocumentStorage.saveDocument(file.name, fileType, docs)
    }
    
    // 重新加载列表
    loadDocuments()
    
    // 通知文档已更新
    notifyDocumentsUpdated()
    
    // 清空文件输入
    if (fileInput.value) {
      fileInput.value.value = ''
    }
  } catch (error) {
    console.error('文档上传错误:', error)
    alert(`上传失败: ${error instanceof Error ? error.message : '未知错误'}`)
  } finally {
    isLoading.value = false
  }
}

// 获取文件类型
function getFileType(fileName: string): string {
  const ext = fileName.toLowerCase().split('.').pop() || ''
  if (['pdf', 'docx', 'doc', 'txt'].includes(ext)) {
    return ext
  }
  return 'unknown'
}

// 触发文档更新事件
function notifyDocumentsUpdated(): void {
  // 触发自定义事件，通知其他组件文档已更新
  window.dispatchEvent(new Event('documents-updated'))
}

// 触发向量存储清理事件
function notifyClearVectorStore(): void {
  // 触发自定义事件，通知其他组件清空向量存储
  window.dispatchEvent(new Event('clear-vector-store'))
}

// 删除文档
function deleteDocument(id: string): void {
  if (confirm('确定要删除这个文档吗？')) {
    DocumentStorage.deleteDocument(id)
    loadDocuments()
    notifyDocumentsUpdated()
  }
}

// 清空所有文档
function clearAllDocuments(): void {
  if (confirm('确定要清空所有文档吗？此操作不可恢复！')) {
    DocumentStorage.clearAllDocuments()
    loadDocuments()
    notifyDocumentsUpdated()
    notifyClearVectorStore()
  }
}

onMounted(() => {
  loadDocuments()
})
</script>
