/**
 * 聊天消息接口
 */
export interface ChatMessage {
  role: 'user' | 'assistant'
  content: string
  timestamp: number
  id?: string
}

/**
 * 聊天会话接口
 */
export interface ChatSession {
  id: string
  title: string
  messages: ChatMessage[]
  createdAt: number
  updatedAt: number
}

const STORAGE_KEY = 'chat_history'
const CURRENT_SESSION_KEY = 'current_chat_session_id'

/**
 * 聊天历史记录管理服务
 */
export class ChatHistoryStorage {
  /**
   * 保存聊天会话
   */
  static saveSession(session: ChatSession): void {
    const sessions = this.getAllSessions()
    const index = sessions.findIndex(s => s.id === session.id)
    
    if (index >= 0) {
      sessions[index] = session
    } else {
      sessions.push(session)
    }
    
    // 按更新时间排序（最新的在前）
    sessions.sort((a, b) => b.updatedAt - a.updatedAt)
    
    localStorage.setItem(STORAGE_KEY, JSON.stringify(sessions))
  }
  
  /**
   * 获取所有会话
   */
  static getAllSessions(): ChatSession[] {
    const data = localStorage.getItem(STORAGE_KEY)
    if (!data) return []
    
    try {
      return JSON.parse(data) as ChatSession[]
    } catch {
      return []
    }
  }
  
  /**
   * 获取会话
   */
  static getSession(sessionId: string): ChatSession | null {
    const sessions = this.getAllSessions()
    return sessions.find(s => s.id === sessionId) || null
  }
  
  /**
   * 删除会话
   */
  static deleteSession(sessionId: string): boolean {
    const sessions = this.getAllSessions()
    const filtered = sessions.filter(s => s.id !== sessionId)
    
    if (filtered.length === sessions.length) {
      return false
    }
    
    localStorage.setItem(STORAGE_KEY, JSON.stringify(filtered))
    return true
  }
  
  /**
   * 清空所有会话
   */
  static clearAllSessions(): void {
    localStorage.removeItem(STORAGE_KEY)
    localStorage.removeItem(CURRENT_SESSION_KEY)
  }
  
  /**
   * 创建新会话
   */
  static createSession(title?: string): ChatSession {
    const sessionId = `session_${Date.now()}_${Math.random().toString(36).substring(7)}`
    const now = Date.now()
    
    const session: ChatSession = {
      id: sessionId,
      title: title || `新对话 ${new Date(now).toLocaleString('zh-CN')}`,
      messages: [],
      createdAt: now,
      updatedAt: now,
    }
    
    this.saveSession(session)
    return session
  }
  
  /**
   * 添加消息到会话
   */
  static addMessageToSession(sessionId: string, message: ChatMessage): void {
    const session = this.getSession(sessionId)
    if (!session) return
    
    const messageWithId: ChatMessage = {
      ...message,
      id: message.id || `msg_${Date.now()}_${Math.random().toString(36).substring(7)}`,
    }
    
    session.messages.push(messageWithId)
    session.updatedAt = Date.now()
    
    // 如果第一条用户消息，更新会话标题
    if (session.messages.length === 1 && message.role === 'user') {
      session.title = message.content.length > 30 
        ? message.content.substring(0, 30) + '...' 
        : message.content
    }
    
    this.saveSession(session)
  }
  
  /**
   * 更新会话标题
   */
  static updateSessionTitle(sessionId: string, newTitle: string): void {
    const session = this.getSession(sessionId)
    if (!session) return
    
    session.title = newTitle.trim() || '新对话'
    session.updatedAt = Date.now()
    this.saveSession(session)
  }
  
  /**
   * 设置当前会话 ID
   */
  static setCurrentSessionId(sessionId: string): void {
    localStorage.setItem(CURRENT_SESSION_KEY, sessionId)
  }
  
  /**
   * 获取当前会话 ID
   */
  static getCurrentSessionId(): string | null {
    return localStorage.getItem(CURRENT_SESSION_KEY)
  }
  
  /**
   * 获取或创建当前会话
   */
  static getOrCreateCurrentSession(): ChatSession {
    let sessionId = this.getCurrentSessionId()
    
    if (sessionId) {
      const session = this.getSession(sessionId)
      if (session) return session
    }
    
    // 创建新会话
    const newSession = this.createSession()
    this.setCurrentSessionId(newSession.id)
    return newSession
  }
  
  /**
   * 格式化时间
   */
  static formatTimestamp(timestamp: number): string {
    const date = new Date(timestamp)
    const now = new Date()
    const diff = now.getTime() - date.getTime()
    const days = Math.floor(diff / (1000 * 60 * 60 * 24))
    
    if (days === 0) {
      return date.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })
    } else if (days === 1) {
      return '昨天'
    } else if (days < 7) {
      return `${days}天前`
    } else {
      return date.toLocaleDateString('zh-CN', { month: '2-digit', day: '2-digit' })
    }
  }
}
