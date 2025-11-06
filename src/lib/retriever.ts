import { Document } from '@langchain/core/documents'

/**
 * 简单的文本检索器
 * 基于关键词匹配和文本相似度
 */
export class SimpleRetriever {
  private documents: Document[] = []
  
  /**
   * 添加文档
   */
  addDocuments(docs: Document[]): void {
    this.documents.push(...docs)
  }
  
  /**
   * 清空所有文档
   */
  clear(): void {
    this.documents = []
  }
  
  /**
   * 检索相关文档
   */
  async getRelevantDocuments(query: string, k: number = 3): Promise<Document[]> {
    if (this.documents.length === 0) {
      return []
    }
    
    // 计算每个文档与查询的相关性得分
    const scoredDocs = this.documents.map(doc => ({
      doc,
      score: this.calculateRelevanceScore(query, doc.pageContent),
    }))
    
    // 按得分排序并返回前 k 个
    return scoredDocs
      .sort((a, b) => b.score - a.score)
      .slice(0, k)
      .map(item => item.doc)
  }
  
  /**
   * 计算相关性得分
   * 使用简单的关键词匹配和文本重叠度
   */
  private calculateRelevanceScore(query: string, content: string): number {
    const queryLower = query.toLowerCase()
    const contentLower = content.toLowerCase()
    
    // 提取关键词（去除常见停用词）
    const queryWords = this.extractKeywords(queryLower)
    const contentWords = this.extractKeywords(contentLower)
    
    // 计算匹配的关键词数量
    let matchCount = 0
    for (const word of queryWords) {
      if (contentWords.includes(word)) {
        matchCount++
      }
    }
    
    // 计算查询词在内容中的出现频率
    let frequencyScore = 0
    for (const word of queryWords) {
      const regex = new RegExp(`\\b${word}\\b`, 'gi')
      const matches = contentLower.match(regex)
      frequencyScore += matches ? matches.length : 0
    }
    
    // 计算文本重叠度（简单的 Jaccard 相似度）
    const querySet = new Set(queryWords)
    const contentSet = new Set(contentWords)
    const intersection = new Set([...querySet].filter(x => contentSet.has(x)))
    const union = new Set([...querySet, ...contentSet])
    const jaccardScore = union.size > 0 ? intersection.size / union.size : 0
    
    // 综合得分
    const keywordScore = matchCount / Math.max(queryWords.length, 1)
    const finalScore = (keywordScore * 0.4 + frequencyScore * 0.3 + jaccardScore * 0.3)
    
    return finalScore
  }
  
  /**
   * 提取关键词（简单的实现，去除常见停用词）
   */
  private extractKeywords(text: string): string[] {
    const stopWords = new Set([
      '的', '了', '和', '是', '就', '不', '人', '都', '一', '一个', '上', '也', '很', '到', '说', '要', '去', '你', '会', '着', '没有', '看', '好', '自己', '这',
      'the', 'is', 'at', 'which', 'on', 'a', 'an', 'as', 'are', 'was', 'were', 'been', 'be', 'have', 'has', 'had', 'do', 'does', 'did', 'will', 'would', 'should', 'could', 'may', 'might', 'must', 'can'
    ])
    
    // 提取中英文单词
    const words = text.match(/[\u4e00-\u9fa5]+|[a-zA-Z]+/g) || []
    return words
      .filter(word => word.length > 1 && !stopWords.has(word.toLowerCase()))
      .map(word => word.toLowerCase())
  }
  
  /**
   * 获取所有文档数量
   */
  getDocumentCount(): number {
    return this.documents.length
  }
}
