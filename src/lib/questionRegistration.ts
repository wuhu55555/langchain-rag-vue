/**
 * 问题登记接口
 */
export interface QuestionRegistration {
  id: string
  sessionId: string
  question: string
  userName: string
  phone: string
  department: string
  createdAt: number
  updatedAt: number
  status: 'pending' | 'resolved' // 待处理 | 已解决
}

const STORAGE_KEY = 'question_registrations'
const SESSION_USER_INFO_KEY = 'session_user_info'

/**
 * 问题登记存储服务
 */
export class QuestionRegistrationStorage {
  /**
   * 保存问题登记（允许一个会话有多个登记）
   */
  static saveRegistration(registration: QuestionRegistration): void {
    const allRegistrations = this.getAllRegistrations()
    
    // 添加新登记（不再检查是否已有，允许多个登记）
    allRegistrations.push(registration)
    
    // 按创建时间排序（最新的在前）
    allRegistrations.sort((a, b) => b.createdAt - a.createdAt)
    
    localStorage.setItem(STORAGE_KEY, JSON.stringify(allRegistrations))
  }
  
  /**
   * 根据会话 ID 获取所有登记（一个会话可以有多个登记）
   */
  static getRegistrationsBySessionId(sessionId: string): QuestionRegistration[] {
    const allRegistrations = this.getAllRegistrations()
    return allRegistrations.filter(r => r.sessionId === sessionId)
  }
  
  /**
   * 获取所有登记
   */
  static getAllRegistrations(): QuestionRegistration[] {
    const data = localStorage.getItem(STORAGE_KEY)
    if (!data) return []
    
    try {
      return JSON.parse(data) as QuestionRegistration[]
    } catch {
      return []
    }
  }
  
  /**
   * 根据会话 ID 获取登记
   */
  static getRegistrationBySessionId(sessionId: string): QuestionRegistration | null {
    const allRegistrations = this.getAllRegistrations()
    return allRegistrations.find(r => r.sessionId === sessionId) || null
  }
  
  /**
   * 根据 ID 获取登记
   */
  static getRegistrationById(id: string): QuestionRegistration | null {
    const allRegistrations = this.getAllRegistrations()
    return allRegistrations.find(r => r.id === id) || null
  }
  
  /**
   * 删除登记
   */
  static deleteRegistration(id: string): boolean {
    const allRegistrations = this.getAllRegistrations()
    const filtered = allRegistrations.filter(r => r.id !== id)
    
    if (filtered.length === allRegistrations.length) {
      return false
    }
    
    localStorage.setItem(STORAGE_KEY, JSON.stringify(filtered))
    return true
  }
  
  /**
   * 更新登记状态
   */
  static updateRegistrationStatus(id: string, status: 'pending' | 'resolved'): boolean {
    const registration = this.getRegistrationById(id)
    if (!registration) return false
    
    registration.status = status
    this.saveRegistration(registration)
    return true
  }
  
  /**
   * 清空所有登记
   */
  static clearAllRegistrations(): void {
    localStorage.removeItem(STORAGE_KEY)
  }
  
  /**
   * 格式化时间
   */
  static formatTimestamp(timestamp: number): string {
    const date = new Date(timestamp)
    return date.toLocaleString('zh-CN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    })
  }
  
  /**
   * 保存会话的用户信息（一个会话只保存一次）
   */
  static saveSessionUserInfo(sessionId: string, userInfo: { userName: string; phone: string; department: string }): void {
    const allUserInfos = this.getAllSessionUserInfos()
    
    // 检查是否已有该会话的用户信息
    const existingIndex = allUserInfos.findIndex(info => info.sessionId === sessionId)
    
    if (existingIndex >= 0) {
      // 更新现有信息
      allUserInfos[existingIndex] = {
        sessionId,
        ...userInfo,
      }
    } else {
      // 添加新信息
      allUserInfos.push({
        sessionId,
        ...userInfo,
      })
    }
    
    localStorage.setItem(SESSION_USER_INFO_KEY, JSON.stringify(allUserInfos))
  }
  
  /**
   * 获取会话的用户信息
   */
  static getSessionUserInfo(sessionId: string): SessionUserInfo | null {
    const allUserInfos = this.getAllSessionUserInfos()
    return allUserInfos.find(info => info.sessionId === sessionId) || null
  }
  
  /**
   * 获取所有会话的用户信息
   */
  static getAllSessionUserInfos(): SessionUserInfo[] {
    const data = localStorage.getItem(SESSION_USER_INFO_KEY)
    if (!data) return []
    
    try {
      return JSON.parse(data) as SessionUserInfo[]
    } catch {
      return []
    }
  }
}

/**
 * 用户信息接口
 */
export interface SessionUserInfo {
  sessionId: string
  userName: string
  phone: string
  department: string
}
