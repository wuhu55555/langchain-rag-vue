import { Document } from '@langchain/core/documents'

/**
 * 存储的文档元数据
 */
export interface StoredDocument {
  id: string
  fileName: string
  fileType: string
  uploadTime: number
  documentCount: number
  documents: SerializedDocument[]
}

/**
 * 序列化的文档数据
 */
interface SerializedDocument {
  pageContent: string
  metadata: {
    source: string
    page?: number
    chunk?: number
    type: string
  }
  vector?: number[] // 可选的向量数据（可能很大，谨慎使用）
}

const STORAGE_KEY = 'company_policy_documents'

/**
 * 文档存储服务
 * 使用 localStorage 持久化存储文档
 */
export class DocumentStorage {
  /**
   * 保存文档
   */
  static saveDocument(fileName: string, fileType: string, documents: Document[]): string {
    const id = `${Date.now()}_${Math.random().toString(36).substring(7)}`
    
    const storedDoc: StoredDocument = {
      id,
      fileName,
      fileType,
      uploadTime: Date.now(),
      documentCount: documents.length,
      documents: documents.map(doc => ({
        pageContent: doc.pageContent,
        metadata: {
          source: doc.metadata?.source || 'unknown',
          type: doc.metadata?.type || 'document',
          page: doc.metadata?.page,
          chunk: doc.metadata?.chunk,
          ...doc.metadata
        },
      })),
    }
    
    const allDocs = this.getAllDocuments()
    allDocs.push(storedDoc)
    localStorage.setItem(STORAGE_KEY, JSON.stringify(allDocs))
    console.log(`[DocumentStorage] 已保存文档 ${id} 到本地存储`)
    
    return id
  }
  
  /**
   * 获取所有文档
   */
  static getAllDocuments(): StoredDocument[] {
    const data = localStorage.getItem(STORAGE_KEY)
    if (!data) return []
    
    try {
      return JSON.parse(data) as StoredDocument[]
    } catch (error) {
      console.error('[DocumentStorage] 解析文档数据失败:', error)
      return []
    }
  }
  
  /**
   * 获取文档详情
   */
  static getDocument(id: string): StoredDocument | null {
    const allDocs = this.getAllDocuments()
    return allDocs.find(doc => doc.id === id) || null
  }
  
  /**
   * 删除文档
   */
  static deleteDocument(id: string): boolean {
    const allDocs = this.getAllDocuments()
    const filtered = allDocs.filter(doc => doc.id !== id)
    
    if (filtered.length === allDocs.length) {
      return false // 文档不存在
    }
    
    localStorage.setItem(STORAGE_KEY, JSON.stringify(filtered))
    console.log(`[DocumentStorage] 已删除文档 ${id}`)
    return true
  }
  
  /**
   * 清空所有文档
   */
  static clearAllDocuments(): void {
    localStorage.removeItem(STORAGE_KEY)
    console.log('[DocumentStorage] 已清空所有文档')
  }
  
  /**
   * 将存储的文档转换为 LangChain Document 对象
   */
  static convertToDocuments(storedDoc: StoredDocument): Document[] {
    return storedDoc.documents.map(
      doc => new Document({
        pageContent: doc.pageContent,
        metadata: doc.metadata,
      })
    )
  }
  
  /**
   * 获取所有文档的 LangChain Document 对象
   */
  static getAllDocumentsAsLangChain(): Document[] {
    const allDocs = this.getAllDocuments()
    const result: Document[] = []
    
    for (const storedDoc of allDocs) {
      result.push(...this.convertToDocuments(storedDoc))
    }
    
    return result
  }
  
  /**
   * 格式化上传时间
   */
  static formatUploadTime(timestamp: number): string {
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
   * 获取文件类型图标
   */
  static getFileTypeIcon(fileType: string): string {
    switch (fileType.toLowerCase()) {
      case 'pdf':
        return '📄'
      case 'docx':
      case 'doc':
        return '📝'
      case 'txt':
        return '📃'
      default:
        return '📎'
    }
  }
}
