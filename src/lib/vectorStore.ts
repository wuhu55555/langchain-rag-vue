import { Document } from '@langchain/core/documents'

/**
 * 带向量的文档
 */
export interface VectorizedDocument {
  document: Document
  vector: number[]
  id: string
}

// 带分数的文档接口
export interface DocumentWithScore {
  document: Document
  score: number
}

/**
 * 内存向量存储
 * 不需要安装本地数据库，完全在浏览器内存中运行
 */
export class InMemoryVectorStore {
  private documents: VectorizedDocument[] = []
  private nextId: number = 1
  private verbose: boolean = false

  /**
   * 设置详细日志模式
   */
  setVerbose(verbose: boolean): void {
    this.verbose = verbose
    console.log(`[VectorStore] 向量存储详细日志模式: ${verbose}`)
  }
  
  /**
   * 内部日志方法
   */
  private log(message: string, data?: any): void {
    console.log(`[VectorStore] ${message}`)
    if (data) {
      console.log(data)
    }
  }

  /**
   * 添加带向量的文档
   */
  addDocument(document: Document, vector: number[]): void {
    this.documents.push({
      document,
      vector,
      id: `doc_${this.nextId++}`,
    })
    if (this.verbose) {
      this.log(`添加文档: ${document.metadata?.source || 'unknown'}`)
    }
  }

  /**
   * 批量添加文档
   */
  addDocuments(documents: VectorizedDocument[]): void {
    this.documents.push(...documents)
    if (this.verbose) {
      this.log(`批量添加 ${documents.length} 个文档`)
    }
  }

  /**
   * 清空所有文档
   */
  clear(): void {
    this.documents = []
    this.nextId = 1
  }

  /**
   * 使用余弦相似度搜索最相关的文档
   * @param queryVector 查询向量
   * @param k 返回前 k 个结果
   * @returns 最相关的文档数组
   */
  similaritySearch(queryVector: number[], k: number = 3): Document[] {
    if (this.documents.length === 0) {
      if (this.verbose) {
        this.log('向量存储中没有文档')
      }
      return []
    }

    if (this.verbose) {
      this.log(`开始相似度搜索，向量维度: ${queryVector.length}`)
    }
    const startTime = Date.now()

    // 计算所有文档与查询向量的余弦相似度
    const scoredDocs = this.documents.map(doc => {
      const score = this.cosineSimilarity(queryVector, doc.vector)
      return {
        document: doc.document,
        score
      }
    })

    // 按相似度得分排序（降序）
    scoredDocs.sort((a, b) => b.score - a.score)

    // 返回前 k 个文档，并将分数附加到文档元数据中
    const topDocs = scoredDocs.slice(0, k).map(item => {
      // 创建带有分数的新文档
      const docWithScore = new Document({
        pageContent: item.document.pageContent,
        metadata: {
          ...item.document.metadata,
          score: item.score
        }
      })
      // 也将分数作为直接属性附加，以便外部访问
      ;(docWithScore as any).score = item.score
      return docWithScore
    })

    const endTime = Date.now()
    if (this.verbose) {
      this.log(`相似度搜索完成，耗时: ${endTime - startTime}ms`)
      this.log('相似度搜索结果:', {
        topScores: topDocs.map((doc, i) => ({
          rank: i + 1,
          score: (doc as any).score,
          source: (doc.metadata as any).source || '未知',
          page: (doc.metadata as any).page || '未知'
        }))
      })
    }

    return topDocs
  }

  /**
   * 获取带分数的相关文档
   * @param queryVector 查询向量
   * @param k 返回前 k 个结果
   * @returns 带分数的文档数组
   */
  similaritySearchWithScore(queryVector: number[], k: number = 3): DocumentWithScore[] {
    if (this.documents.length === 0) {
      return []
    }

    // 计算所有文档与查询向量的余弦相似度
    const scoredDocs = this.documents.map(doc => ({
      document: doc.document,
      score: this.cosineSimilarity(queryVector, doc.vector)
    }))

    // 按相似度得分排序（降序）
    scoredDocs.sort((a, b) => b.score - a.score)

    // 返回前 k 个带分数的文档
    return scoredDocs.slice(0, k)
  }

  /**
   * 计算余弦相似度
   * @param vecA 向量 A
   * @param vecB 向量 B
   * @returns 相似度得分（0-1之间）
   */
  private cosineSimilarity(vecA: number[], vecB: number[]): number {
    if (vecA.length !== vecB.length) {
      console.warn('向量维度不匹配:', vecA.length, vecB.length)
      return 0
    }

    // 计算点积
    let dotProduct = 0
    let normA = 0
    let normB = 0

    for (let i = 0; i < vecA.length; i++) {
      dotProduct += vecA[i] * vecB[i]
      normA += vecA[i] * vecA[i]
      normB += vecB[i] * vecB[i]
    }

    // 计算余弦相似度
    const magnitude = Math.sqrt(normA) * Math.sqrt(normB)
    if (magnitude === 0) return 0

    return Math.max(-1, Math.min(1, dotProduct / magnitude))
  }

  /**
   * 获取文档数量
   */
  getDocumentCount(): number {
    const count = this.documents.length
    if (this.verbose) {
      this.log(`当前向量存储中的文档数量: ${count}`)
    }
    return count
  }

  /**
   * 获取所有向量化的文档
   */
  getAllVectorizedDocuments(): VectorizedDocument[] {
    if (this.verbose) {
      this.log(`获取所有 ${this.documents.length} 个向量化文档`)
    }
    return this.documents
  }

  /**
   * 从序列化的数据恢复向量存储
   */
  fromVectorizedDocuments(docs: VectorizedDocument[]): void {
    this.documents = docs
    if (docs.length > 0) {
      // 更新 nextId
      const maxId = Math.max(
        ...docs.map(doc => {
          const match = doc.id.match(/doc_(\d+)/)
          return match ? parseInt(match[1]) : 0
        })
      )
      this.nextId = maxId + 1
    }
    if (this.verbose) {
      this.log(`从序列化数据恢复 ${docs.length} 个文档`)
    }
  }
}
