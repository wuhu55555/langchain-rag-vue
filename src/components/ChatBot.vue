<template>
  <div class="flex h-full">
    <!-- 左侧会话列表栏 -->
    <aside class="w-64 bg-gray-50 border-r border-gray-200 flex flex-col">
      <!-- 会话列表头部 -->
      <div class="p-4 border-b border-gray-200">
        <button
          @click="createNewSession"
          class="w-full px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-lg transition-colors duration-200 flex items-center justify-center gap-2"
        >
          <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4" />
          </svg>
          <span>新建对话</span>
        </button>
      </div>

      <!-- 会话列表 -->
      <div class="flex-1 overflow-y-auto">
        <div v-if="sessions.length === 0" class="p-4 text-center text-gray-500 text-sm">
          暂无会话
        </div>
        <div v-else class="p-2 space-y-1">
          <div
            v-for="session in sessions"
            :key="session.id"
            :class="[
              'group relative p-3 rounded-lg transition-colors duration-200',
              currentSession?.id === session.id
                ? 'bg-indigo-100 border border-indigo-300'
                : 'hover:bg-gray-100 border border-transparent',
              editingSessionId === session.id ? '' : 'cursor-pointer'
            ]"
            @click="editingSessionId !== session.id && switchSession(session.id)"
          >
            <div class="flex items-start justify-between gap-2">
              <div class="flex-1 min-w-0">
                <!-- 编辑模式：输入框 -->
                <input
                  v-if="editingSessionId === session.id"
                  v-model="editingTitle"
                  @keyup.enter="confirmRename(session.id)"
                  @keyup.esc="cancelRename"
                  class="text-sm font-semibold w-full px-1 py-0.5 mb-1 border border-indigo-400 rounded focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  :ref="el => { if (el) editInputRefs[session.id] = el as HTMLInputElement }"
                />
                <!-- 正常模式：标题 -->
                <h3
                  v-else
                  :class="[
                    'text-sm font-semibold truncate mb-1',
                    currentSession?.id === session.id ? 'text-indigo-900' : 'text-gray-900'
                  ]"
                  :title="session.title"
                >
                  {{ session.title }}
                </h3>
                <p class="text-xs text-gray-500">
                  {{ ChatHistoryStorage.formatTimestamp(session.updatedAt) }}
                </p>
                <p v-if="session.messages.length > 0" class="text-xs text-gray-400 mt-1 truncate">
                  {{ session.messages.length }} 条消息
                </p>
              </div>
              <!-- 右侧按钮组 - 垂直对齐 -->
              <div class="flex flex-col items-center gap-1 flex-shrink-0">
                <!-- 编辑/确认图标 - 顶部 -->
                <button
                  v-if="editingSessionId === session.id"
                  @click.stop="confirmRename(session.id)"
                  class="p-1 text-green-600 hover:text-green-700 transition-colors duration-200"
                  title="确认重命名"
                >
                  <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7" />
                  </svg>
                </button>
                <button
                  v-else
                  @click.stop="startRename(session.id, session.title)"
                  class="opacity-0 group-hover:opacity-100 p-1 text-gray-400 hover:text-indigo-600 transition-all duration-200"
                  title="重命名会话"
                >
                  <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                  </svg>
                </button>
                <!-- 删除按钮 - 底部，与编辑按钮垂直对齐 -->
                <button
                  v-if="editingSessionId !== session.id"
                  @click.stop="deleteSession(session.id)"
                  class="opacity-0 group-hover:opacity-100 p-1 text-gray-400 hover:text-red-600 transition-all duration-200"
                  title="删除会话"
                >
                  <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                  </svg>
                </button>
                <span v-else class="w-6 h-6"></span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- 底部操作 -->
      <div class="p-4 border-t border-gray-200 space-y-2">
        <router-link
          to="/documents"
          class="block w-full px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 rounded-lg transition-colors duration-200 text-center"
        >
          文档管理
        </router-link>
        <div class="text-xs text-gray-500 text-center">
          <span class="font-semibold text-indigo-600">{{ documentCount }}</span> 个文档片段
        </div>
      </div>
    </aside>

    <!-- 右侧主聊天区域 -->
    <div class="flex-1 flex flex-col overflow-hidden">
      <!-- 状态栏 - 固定在顶部 -->
      <div class="bg-white border-b border-gray-200 px-6 py-3 flex-shrink-0">
        <div class="max-w-4xl mx-auto flex items-center justify-between">
          <div class="text-sm text-gray-600">
            <span class="font-semibold text-indigo-600">{{ documentCount }}</span> 个文档片段
            <span class="ml-2 text-xs text-gray-500">（使用向量检索）</span>
          </div>
          <div v-if="currentSession" class="text-sm text-gray-500">
            {{ currentSession.title }}
          </div>
        </div>
      </div>

      <!-- 聊天区域 -->
      <div ref="messagesContainer" class="flex-1 overflow-y-auto px-4 py-6">
        <div class="max-w-4xl mx-auto space-y-4">
        <!-- 欢迎消息 -->
        <div v-if="messages.length === 0" class="text-center py-12">
          <div class="inline-block bg-white rounded-2xl shadow-lg p-8 max-w-md">
            <div class="text-5xl mb-4">👋</div>
            <h2 class="text-xl font-semibold text-gray-900 mb-2">欢迎使用公司制度问答助手</h2>
            <p v-if="documentCount === 0" class="text-gray-600 mb-4">
              请先前往<span class="font-semibold text-indigo-600">文档管理</span>页面上传公司制度文档
            </p>
            <p v-else class="text-gray-600 mb-4">您可以开始提问了</p>
            <p class="text-sm text-gray-500">例如："年假怎么休？"、"加班费怎么算？"</p>
          </div>
        </div>

        <!-- 消息列表 -->
        <div
          v-for="(message, index) in messages"
          :key="index"
          :class="[
            'flex',
            message.role === 'user' ? 'justify-end' : 'justify-start'
          ]"
        >
          <div
            :class="[
              'max-w-[70%] rounded-2xl px-6 py-4 shadow-md',
              message.role === 'user'
                ? 'bg-indigo-600 text-white'
                : 'bg-white text-gray-900'
            ]"
          >
            <div class="whitespace-pre-wrap break-words">{{ message.content }}</div>
            <div :class="[
              'text-xs mt-2',
              message.role === 'user' ? 'text-indigo-100' : 'text-gray-500'
            ]">
              {{ message.timestamp }}
            </div>
          </div>
        </div>

        <!-- 加载指示器 -->
        <div v-if="isLoading" class="flex justify-start">
          <div class="bg-white rounded-2xl px-6 py-4 shadow-md">
            <div class="flex items-center gap-2">
              <div class="animate-spin rounded-full h-5 w-5 border-b-2 border-indigo-600"></div>
              <span class="text-gray-600">正在思考...</span>
            </div>
          </div>
        </div>

        <!-- 问题登记表单 -->
        <div
          v-if="showRegistrationForm && currentSession"
          class="bg-white rounded-2xl px-6 py-4 shadow-md border-2 border-indigo-300"
        >
          <h3 class="text-lg font-semibold text-gray-900 mb-4">问题登记</h3>
          <p class="text-sm text-gray-600 mb-4">请填写以下信息，人事部门会为您解答：</p>
          <form @submit.prevent="submitRegistration" class="space-y-3">
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1">姓名</label>
              <input
                v-model="registrationForm.userName"
                type="text"
                required
                class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                placeholder="请输入您的姓名"
              />
            </div>
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1">电话</label>
              <input
                v-model="registrationForm.phone"
                type="tel"
                required
                class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                placeholder="请输入您的电话号码"
              />
            </div>
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1">部门</label>
              <input
                v-model="registrationForm.department"
                type="text"
                required
                class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                placeholder="请输入您的部门"
              />
            </div>
            <div class="flex gap-3 pt-2">
              <button
                type="submit"
                class="flex-1 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-lg transition-colors duration-200"
              >
                提交登记
              </button>
              <button
                type="button"
                @click="cancelRegistration"
                class="px-4 py-2 bg-gray-200 hover:bg-gray-300 text-gray-700 font-semibold rounded-lg transition-colors duration-200"
              >
                取消
              </button>
            </div>
          </form>
        </div>
      </div>
      </div>

      <!-- 输入区域 - 固定在底部 -->
      <div class="bg-white border-t border-gray-200 px-4 py-4 flex-shrink-0">
        <div class="max-w-4xl mx-auto">
        <form @submit.prevent="sendMessage" class="flex gap-3">
          <input
            v-model="inputText"
            type="text"
            :placeholder="documentCount === 0 ? '请先上传文档才能提问' : '请输入您的问题，例如：年假怎么休？'"
            :disabled="isLoading || documentCount === 0"
            class="flex-1 px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent disabled:bg-gray-100 disabled:cursor-not-allowed"
          />
          <button
            type="submit"
            :disabled="isLoading || !inputText.trim() || documentCount === 0"
            class="px-6 py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-lg transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            发送
          </button>
        </form>
        <p v-if="documentCount === 0" class="text-xs text-gray-500 mt-2 text-center">
          请先前往 <router-link to="/documents" class="text-indigo-600 hover:text-indigo-700 underline">文档管理</router-link> 页面上传文档
        </p>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, nextTick, watch } from 'vue'
import { ChatService } from '@/lib/chatService'
import { DocumentStorage } from '@/lib/documentStorage'
import { ChatHistoryStorage, type ChatSession, type ChatMessage } from '@/lib/chatHistory'
import { QuestionRegistrationStorage, type QuestionRegistration, type SessionUserInfo } from '@/lib/questionRegistration'

// API Key
const API_KEY = import.meta.env.VITE_TONGYI_API_KEY
const embeddingModel = 'text-embedding-v4'

// 消息类型
interface Message {
  role: 'user' | 'assistant'
  content: string
  timestamp: string
}

// 状态
const messages = ref<Message[]>([])
const messagesContainer = ref<HTMLElement>()
const inputText = ref('')
const isLoading = ref(false)
const documentCount = ref(0)
const currentSession = ref<ChatSession | null>(null)
const sessions = ref<ChatSession[]>([])
const editingSessionId = ref<string | null>(null)
const editingTitle = ref('')
const editInputRefs: Record<string, HTMLInputElement> = {}
const showRegistrationForm = ref(false)
const pendingQuestion = ref('')
const registrationForm = ref({
  userName: '',
  phone: '',
  department: '',
})

// 聊天服务
let chatService: ChatService

// 从存储加载文档
async function loadDocumentsFromStorage(): Promise<void> {
  if (!chatService) return
  
  try {
    const allDocs = DocumentStorage.getAllDocumentsAsLangChain()
    if (allDocs.length === 0) {
      updateDocumentCount()
      return
    }
    
    // 显示加载提示
    if (messages.value.length === 0) {
      addMessage('assistant', `📚 正在为 ${allDocs.length} 个文档片段生成向量嵌入，请稍候...`)
    }
    
    // 加载文档并生成向量（可能需要一些时间）
    await chatService.loadDocuments(allDocs)
    updateDocumentCount()
    
    // 更新提示消息
    if (messages.value.length === 1 && messages.value[0].content.includes('正在为')) {
      messages.value[0].content = `✅ 已加载 ${DocumentStorage.getAllDocuments().length} 个文档，共 ${allDocs.length} 个文档片段。使用向量检索，现在可以开始提问了！`
    }
  } catch (error) {
    console.error('加载文档错误:', error)
    if (messages.value.length > 0 && messages.value[0].content.includes('正在为')) {
      messages.value[0].content = `❌ 加载文档时出错: ${error instanceof Error ? error.message : '未知错误'}`
    }
  }
}

// 监听存储变化（用于跨页面同步）
function setupStorageListener(): void {
  // 使用 storage 事件监听 localStorage 变化（跨标签页）
  window.addEventListener('storage', () => {
    loadDocumentsFromStorage()
  })
  
  // 使用自定义事件监听同标签页的变化
  window.addEventListener('documents-updated', () => {
    loadDocumentsFromStorage()
  })
}

// 加载会话列表
function loadSessions(): void {
  sessions.value = ChatHistoryStorage.getAllSessions()
}

// 加载聊天历史
function loadChatHistory(): void {
  const session = ChatHistoryStorage.getOrCreateCurrentSession()
  currentSession.value = session
  
  // 将保存的消息转换为显示格式
  messages.value = session.messages.map(msg => ({
    role: msg.role,
    content: msg.content,
    timestamp: ChatHistoryStorage.formatTimestamp(msg.timestamp),
  }))
  
  // 恢复对话历史到 ChatService（如果已创建）
  if (chatService) {
    const history = session.messages.map(msg => ({
      role: msg.role,
      content: msg.content,
    }))
    chatService.setConversationHistory(history)
  }
  
  // 刷新会话列表
  loadSessions()
}

// 保存消息到当前会话
function saveMessageToHistory(role: 'user' | 'assistant', content: string): void {
  if (!currentSession.value) {
    currentSession.value = ChatHistoryStorage.getOrCreateCurrentSession()
  }
  
  const message: ChatMessage = {
    role,
    content,
    timestamp: Date.now(),
  }
  
  ChatHistoryStorage.addMessageToSession(currentSession.value.id, message)
  
  // 更新当前会话引用
  const updatedSession = ChatHistoryStorage.getSession(currentSession.value.id)
  if (updatedSession) {
    currentSession.value = updatedSession
  }
  
  // 刷新会话列表（因为标题可能更新了）
  loadSessions()
}

// 新建会话
function createNewSession(): void {
  const newSession = ChatHistoryStorage.createSession()
  ChatHistoryStorage.setCurrentSessionId(newSession.id)
  currentSession.value = newSession
  messages.value = []
  if (chatService) {
    chatService.clearConversationHistory()
  }
  
  // 刷新会话列表
  loadSessions()
}

// 切换会话
function switchSession(sessionId: string): void {
  const session = ChatHistoryStorage.getSession(sessionId)
  if (!session) return
  
  // 保存当前会话
  if (currentSession.value) {
    ChatHistoryStorage.saveSession(currentSession.value)
  }
  
  // 切换到新会话
  ChatHistoryStorage.setCurrentSessionId(sessionId)
  currentSession.value = session
  
  // 加载会话消息
  messages.value = session.messages.map(msg => ({
    role: msg.role,
    content: msg.content,
    timestamp: ChatHistoryStorage.formatTimestamp(msg.timestamp),
  }))
  
  // 滚动到底部
    scrollToBottom()
  
  // 恢复对话历史到 ChatService
  if (chatService) {
    const history = session.messages.map(msg => ({
      role: msg.role,
      content: msg.content,
    }))
    chatService.setConversationHistory(history)
  }
  
  // 刷新会话列表
  loadSessions()
}

// 删除会话
function deleteSession(sessionId: string): void {
  if (!confirm('确定要删除这个会话吗？')) return
  
  const success = ChatHistoryStorage.deleteSession(sessionId)
  if (!success) return
  
  // 如果删除的是当前会话，切换到其他会话或创建新会话
  if (currentSession.value?.id === sessionId) {
    const remainingSessions = ChatHistoryStorage.getAllSessions()
    if (remainingSessions.length > 0) {
      switchSession(remainingSessions[0].id)
    } else {
      createNewSession()
    }
  } else {
    // 刷新会话列表
    loadSessions()
  }
}

// 开始重命名
function startRename(sessionId: string, currentTitle: string): void {
  editingSessionId.value = sessionId
  editingTitle.value = currentTitle
  
  // 聚焦到输入框
  nextTick(() => {
    const input = editInputRefs[sessionId]
    if (input) {
      input.focus()
      input.select()
    }
  })
}

// 确认重命名
function confirmRename(sessionId: string): void {
  if (!editingTitle.value.trim()) {
    cancelRename()
    return
  }
  
  ChatHistoryStorage.updateSessionTitle(sessionId, editingTitle.value.trim())
  editingSessionId.value = null
  editingTitle.value = ''
  
  // 更新当前会话引用
  if (currentSession.value?.id === sessionId) {
    const updatedSession = ChatHistoryStorage.getSession(sessionId)
    if (updatedSession) {
      currentSession.value = updatedSession
    }
  }
  
  // 刷新会话列表
  loadSessions()
}

// 取消重命名
function cancelRename(): void {
  editingSessionId.value = null
  editingTitle.value = ''
}

// 监听消息列表变化，自动滚动到底部
watch(() => messages.value.length, () => {
  scrollToBottom()
})

onMounted(() => {
  // 使用嵌入模型
  chatService = new ChatService(API_KEY, { embeddingModel })
  
  // 加载会话列表
  loadSessions()
  
  // 加载聊天历史（需要在创建 chatService 之后）
  loadChatHistory()
  
  // 初始滚动到底部
  scrollToBottom()
  
  setupStorageListener()
  
  // 加载文档
  loadDocumentsFromStorage()
  
  // 监听会话更新事件（跨标签页同步）
  window.addEventListener('storage', () => {
    loadSessions()
    const sessionId = ChatHistoryStorage.getCurrentSessionId()
    if (sessionId && currentSession.value?.id !== sessionId) {
      switchSession(sessionId)
    }
  })
})

// 格式化时间
function formatTime(date: Date): string {
  return date.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })
}

// 更新文档数量
function updateDocumentCount(): void {
  if (chatService) {
    documentCount.value = chatService.getDocumentCount()
  }
}

// 添加消息
function addMessage(role: 'user' | 'assistant', content: string): void {
  const timestamp = formatTime(new Date())
  messages.value.push({
    role,
    content,
    timestamp,
  })
  
  // 保存到历史记录（系统消息不保存）
  if (!content.includes('📚 正在为') && !content.includes('✅ 已加载')) {
    saveMessageToHistory(role, content)
  }
  
  // 滚动到底部
  scrollToBottom()
}

// 滚动到底部函数
function scrollToBottom(): void {
  console.log('scrollToBottom==============')
  
  // 移除复杂的逻辑，使用最直接的方法
  if (messagesContainer.value) {
    console.log('Scrolling to bottom...')
    // 使用最基本的赋值操作，确保兼容性
    messagesContainer.value.scrollTop = messagesContainer.value.scrollHeight
    
    // 连续多次尝试，确保DOM更新后能正确滚动
    const attempts = [0, 50, 100, 200, 300]
    attempts.forEach(delay => {
      setTimeout(() => {
        if (messagesContainer.value) {
          console.log(`Scroll attempt with delay ${delay}ms`)
          messagesContainer.value.scrollTop = messagesContainer.value.scrollHeight
          // 打印状态信息
          const { scrollHeight, scrollTop, clientHeight } = messagesContainer.value
          console.log(`Scroll position: ${scrollTop}/${scrollHeight}, visible: ${clientHeight}`)
        }
      }, delay)
    })
  } else {
    console.log('Messages container not available')
  }
}


// 发送消息
async function sendMessage(): Promise<void> {
  if (!inputText.value.trim() || isLoading.value || documentCount.value === 0) return
  
  const question = inputText.value.trim()
  inputText.value = ''
  
  // 如果表单已显示，检查用户回复
  if (showRegistrationForm.value && pendingQuestion.value) {
    const lowerQuestion = question.toLowerCase()
    // 如果用户明确表示不需要登记
    if (lowerQuestion.includes('不需要') || lowerQuestion.includes('否') || lowerQuestion.includes('不用') || lowerQuestion.includes('取消')) {
      cancelRegistration()
      addMessage('assistant', '好的，如果您以后需要帮助，随时可以询问。')
      return
    }
    // 如果用户输入看起来像是新问题（长度较长或包含中文），取消表单并继续处理
    // 否则可能是填写表单信息，允许继续输入
    if (question.length > 15 || (question.length > 5 && /[\u4e00-\u9fa5]{3,}/.test(question))) {
      // 可能是新问题，取消表单显示，继续处理
      cancelRegistration()
    } else {
      // 可能是个人信息或短回复，如果表单正在显示，不处理（让表单继续显示）
      // 只有在用户提交表单后才会清除表单状态
      return
    }
  }
  
  // 添加用户消息
  addMessage('user', question)
  
  // 获取回答
  isLoading.value = true
  try {
    const answer = await chatService.ask(question)
    addMessage('assistant', answer)
    
    // 检查回答中是否包含登记提示（多种可能的表达方式）
    const hasRegistrationPrompt = answer.includes('是否需要登记') || 
                                 answer.includes('需要登记') ||
                                 answer.includes('帮您登记') ||
                                 answer.includes('可以帮您登记')
    
    if (hasRegistrationPrompt) {
      // 处理问题登记
      if (currentSession.value) {
        // 检查是否已有相同问题的登记
        const existingRegistrations = QuestionRegistrationStorage.getRegistrationsBySessionId(currentSession.value.id)
        const hasSameQuestion = existingRegistrations.some(r => r.question === question)
        
        if (hasSameQuestion) {
          // 如果已有相同问题登记，直接提示
          addMessage('assistant', '您的问题已登记，回头人事部门会为您解答。')
        } else {
          // 检查会话是否已有用户信息
          const userInfo = QuestionRegistrationStorage.getSessionUserInfo(currentSession.value.id)
          
          if (userInfo) {
            // 如果已有用户信息，直接登记问题（不显示表单）
            registerQuestionDirectly(question, userInfo)
          } else {
            // 如果没有用户信息，显示表单让用户填写
            pendingQuestion.value = question
            showRegistrationForm.value = true
          }
        }
      }
    }
  } catch (error) {
    console.error('获取回答错误:', error)
    addMessage('assistant', `抱歉，发生了错误: ${error instanceof Error ? error.message : '未知错误'}`)
  } finally {
    isLoading.value = false
    // 使用新的滚动到底部函数
    scrollToBottom()
  }
}

// 直接登记问题（使用已有的用户信息）
function registerQuestionDirectly(question: string, userInfo: SessionUserInfo): void {
  if (!currentSession.value) return
  
  // 检查是否已有相同问题的登记
  const existingRegistrations = QuestionRegistrationStorage.getRegistrationsBySessionId(currentSession.value.id)
  const hasSameQuestion = existingRegistrations.some(r => r.question === question)
  
  if (hasSameQuestion) {
    addMessage('assistant', '您的问题已登记，回头人事部门会为您解答。')
    return
  }
  
  // 创建新的登记
  const registration: QuestionRegistration = {
    id: `reg_${Date.now()}_${Math.random().toString(36).substring(7)}`,
    sessionId: currentSession.value.id,
    question: question,
    userName: userInfo.userName,
    phone: userInfo.phone,
    department: userInfo.department,
    createdAt: Date.now(),
    updatedAt: Date.now(),
    status: 'pending',
  }
  
  QuestionRegistrationStorage.saveRegistration(registration)
  
  // 添加确认消息（简化版，因为用户信息已存在）
  addMessage('assistant', '✅ 您的问题已成功登记！人事部门会尽快为您解答。')
  
  // 触发更新事件
  window.dispatchEvent(new Event('registrations-updated'))
}

// 提交问题登记
function submitRegistration(): void {
  if (!currentSession.value || !pendingQuestion.value) return
  
  // 检查该会话是否已有相同问题的登记
  const existingRegistrations = QuestionRegistrationStorage.getRegistrationsBySessionId(currentSession.value.id)
  const hasSameQuestion = existingRegistrations.some(r => r.question === pendingQuestion.value)
  
  if (hasSameQuestion) {
    addMessage('assistant', '您的问题已登记，回头人事部门会为您解答。')
    showRegistrationForm.value = false
    registrationForm.value = { userName: '', phone: '', department: '' }
    pendingQuestion.value = ''
    return
  }
  
  // 保存用户信息（一个会话只保存一次）
  const userInfo = {
    userName: registrationForm.value.userName.trim(),
    phone: registrationForm.value.phone.trim(),
    department: registrationForm.value.department.trim(),
  }
  QuestionRegistrationStorage.saveSessionUserInfo(currentSession.value.id, userInfo)
  
  // 创建新的登记
  const registration: QuestionRegistration = {
    id: `reg_${Date.now()}_${Math.random().toString(36).substring(7)}`,
    sessionId: currentSession.value.id,
    question: pendingQuestion.value,
    userName: userInfo.userName,
    phone: userInfo.phone,
    department: userInfo.department,
    createdAt: Date.now(),
    updatedAt: Date.now(),
    status: 'pending',
  }
  
  QuestionRegistrationStorage.saveRegistration(registration)
  
  // 添加确认消息
  addMessage('assistant', `✅ 您的问题已成功登记！\n\n问题：${pendingQuestion.value}\n姓名：${userInfo.userName}\n电话：${userInfo.phone}\n部门：${userInfo.department}\n\n人事部门会尽快为您解答。`)
  
  // 重置表单
  showRegistrationForm.value = false
  registrationForm.value = { userName: '', phone: '', department: '' }
  pendingQuestion.value = ''
  
  // 触发更新事件
  window.dispatchEvent(new Event('registrations-updated'))
}

// 取消问题登记
function cancelRegistration(): void {
  showRegistrationForm.value = false
  registrationForm.value = { userName: '', phone: '', department: '' }
  pendingQuestion.value = ''
}

</script>
