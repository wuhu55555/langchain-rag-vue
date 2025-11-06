import { ref } from 'vue'
import { ChatService } from '../lib/chatService'

// API Key (实际项目中应该从环境变量或安全存储中获取)
const API_KEY = 'your_api_key_here'

class ChatStore {
  private chatService: ChatService | null = null
  private isInitialized: boolean = false
  
  // 响应式状态
  public isUsingLocalModelState = ref(false)
  public currentModelType = ref('阿里百炼模型')
  
  // 初始化聊天服务
  init() {
    if (!this.isInitialized) {
      // 从localStorage获取模型偏好设置
      const useLocalModel = localStorage.getItem('useLocalModel') === 'true'
      
      this.chatService = new ChatService(API_KEY, {
        verbose: true,
        useLocalModel
      })
      
      this.isUsingLocalModelState.value = useLocalModel
      this.currentModelType.value = useLocalModel ? 'Ollama 本地模型' : '阿里百炼模型'
      this.isInitialized = true
    }
    
    return this.chatService
  }
  
  // 获取聊天服务实例
  getChatService(): ChatService {
    if (!this.chatService) {
      this.init()
    }
    return this.chatService!
  }
  
  // 切换模型
  async switchModel(useLocal: boolean): Promise<{ success: boolean; message?: string }> {
    const chatService = this.getChatService()
    const result = await chatService.switchModel(useLocal)
    
    if (result.success) {
      // 更新状态
      this.isUsingLocalModelState.value = useLocal
      this.currentModelType.value = useLocal ? 'Ollama 本地模型' : '阿里百炼模型'
      
      // 保存到localStorage
      localStorage.setItem('useLocalModel', useLocal.toString())
    }
    
    return result
  }
  
  // 检查当前是否使用本地模型
  isUsingLocalModel(): boolean {
    if (this.chatService) {
      return this.chatService.isUsingLocalModel()
    }
    return this.isUsingLocalModelState.value
  }
  
  // 获取当前模型类型
  getCurrentModelType(): string {
    if (this.chatService) {
      return this.chatService.getCurrentModelType()
    }
    return this.currentModelType.value
  }
}

// 创建单例实例
const chatStore = new ChatStore()

// 导出composable
function useChatStore() {
  return chatStore
}

export { useChatStore }