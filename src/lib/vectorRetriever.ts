import { Document } from '@langchain/core/documents'
import { EmbeddingService } from './embedding'
import { InMemoryVectorStore, VectorizedDocument } from './vectorStore'

// 日志级别枚举
export enum LogLevel {
  DEBUG = 'debug',
  INFO = 'info',
  WARN = 'warn',
  ERROR = 'error'
}

// 日志配置
let currentLogLevel = LogLevel.INFO

// 设置日志级别
export function setLogLevel(level: LogLevel): void {
  currentLogLevel = level
  console.log(`[LangChain] 日志级别设置为: ${level}`)
}

// 日志工具函数
function log(level: LogLevel, message: string, data?: any): void {
  const levelOrder = [LogLevel.DEBUG, LogLevel.INFO, LogLevel.WARN, LogLevel.ERROR]
  const currentIndex = levelOrder.indexOf(currentLogLevel)
  const messageIndex = levelOrder.indexOf(level)
  
  // 修改为小于等于关系，这样设置为INFO级别时也能看到DEBUG日志
  // 原逻辑: if (messageIndex >= currentIndex) { 
  if (messageIndex <= currentIndex) {
    const timestamp = new Date().toLocaleTimeString()
    console.log(`[LangChain-${level.toUpperCase()}] [${timestamp}] ${message}`)
    if (data) {
      console.groupCollapsed('详细信息:')
      console.dir(data)
      console.groupEnd()
    }
  }
}

/**
 * 基于向量的检索器
 * 使用嵌入模型和向量相似度搜索
 */
export class VectorRetriever {
  private embeddingService: EmbeddingService
  private vectorStore: InMemoryVectorStore
  private verbose: boolean = false

  constructor(apiKey: string, embeddingModel?: string, verbose: boolean = false) {
    this.embeddingService = new EmbeddingService(apiKey, embeddingModel)
    this.vectorStore = new InMemoryVectorStore()
    this.verbose = verbose
    log(LogLevel.INFO, '向量检索器初始化完成')
  }

  /**
   * 添加文档并生成向量
   */
  async addDocuments(docs: Document[]): Promise<void> {
    if (docs.length === 0) {
      log(LogLevel.INFO, '没有要添加的文档')
      return
    }

    log(LogLevel.INFO, `开始处理 ${docs.length} 个文档`)
    if (this.verbose) {
      log(LogLevel.DEBUG, '文档详情:', docs.map(doc => ({ 
        source: doc.metadata.source, 
        length: doc.pageContent.length 
      })))
    }

    try {
      // 批量获取文档的嵌入向量
      log(LogLevel.DEBUG, '开始生成文档嵌入向量')
      const startTime = Date.now()
      const texts = docs.map(doc => doc.pageContent)
      const vectors = await this.embeddingService.embedTexts(texts)
      const endTime = Date.now()
      log(LogLevel.INFO, `嵌入向量生成完成，耗时: ${endTime - startTime}ms`)

      // 将文档和向量添加到向量存储
      log(LogLevel.DEBUG, '将文档和向量添加到向量存储')
      for (let i = 0; i < docs.length; i++) {
        this.vectorStore.addDocument(docs[i], vectors[i])
      }
      log(LogLevel.INFO, `成功添加 ${docs.length} 个文档到向量存储`)
    } catch (error) {
      log(LogLevel.ERROR, '添加文档失败', error)
      throw error
    }
  }

  /**
   * 从向量化的文档恢复
   */
  fromVectorizedDocuments(vectorizedDocs: VectorizedDocument[]): void {
    this.vectorStore.fromVectorizedDocuments(vectorizedDocs)
  }

  /**
   * 检索相关文档
   * @param query 查询文本
   * @param k 返回前 k 个结果
   */
  async getRelevantDocuments(query: string, k: number = 3): Promise<Document[]> {
    const docCount = this.vectorStore.getDocumentCount()
    if (docCount === 0) {
      log(LogLevel.WARN, '向量存储为空，无法进行检索')
      return []
    }
    
    

    log(LogLevel.INFO, `开始检索相关文档 - 查询: "${query}", 最大结果数: ${k}`)
    const startTime = Date.now()

    try {
      // 将查询文本转换为向量
      log(LogLevel.DEBUG, '开始生成查询嵌入向量')
      const queryVector = await this.embeddingService.embedText(query)
      log(LogLevel.DEBUG, '查询向量生成完成', { vectorLength: queryVector.length })

      // 使用向量相似度搜索
      log(LogLevel.DEBUG, `在 ${docCount} 个文档中搜索最相关的 ${k} 个`)
      const relevantDocs = this.vectorStore.similaritySearch(queryVector, k)
      const endTime = Date.now()
      
      log(LogLevel.INFO, `检索完成，耗时: ${endTime - startTime}ms，找到 ${relevantDocs.length} 个相关文档`)
      
      
      
      if (this.verbose && relevantDocs.length > 0) {
        const docInfo = relevantDocs.map((doc, index) => ({
          rank: index + 1,
          source: doc.metadata.source,
          page: doc.metadata.page || 'N/A',
          snippet: doc.pageContent.substring(0, 100) + '...',
          score: (doc as any).score || 'N/A'
        }))
        log(LogLevel.DEBUG, '检索结果详情:', docInfo)
      }
      
      return relevantDocs
    } catch (error) {
      log(LogLevel.ERROR, '检索文档失败', error)
      throw error
    }
  }

  /**
   * 清空所有文档
   */
  clear(): void {
    this.vectorStore.clear()
  }

  /**
   * 获取文档数量
   */
  getDocumentCount(): number {
    return this.vectorStore.getDocumentCount()
  }

  /**
   * 获取所有向量化的文档（用于持久化）
   */
  getAllVectorizedDocuments(): VectorizedDocument[] {
    return this.vectorStore.getAllVectorizedDocuments()
  }
}
