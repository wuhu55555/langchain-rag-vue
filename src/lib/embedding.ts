import axios from 'axios'

/**
 * 嵌入模型服务
 * 使用阿里百炼 API 调用 text-embedding-v4 模型
 */
export class EmbeddingService {
  private apiKey: string
  private baseURL: string = 'https://dashscope.aliyuncs.com/compatible-mode/v1'
  private modelName: string = 'text-embedding-v4'

  constructor(apiKey: string, modelName?: string) {
    this.apiKey = apiKey
    if (modelName) {
      this.modelName = modelName
    }
  }

  /**
   * 将文本转换为向量嵌入
   * @param text 要嵌入的文本
   * @returns 向量数组
   */
  async embedText(text: string): Promise<number[]> {
    try {
      // 阿里百炼的 embedding API 格式
      const response = await axios.post(
        `${this.baseURL}/embeddings`,
        {
          model: this.modelName,
          input: text,
        },
        {
          headers: {
            'Authorization': `Bearer ${this.apiKey}`,
            'Content-Type': 'application/json',
          },
        }
      )

      // 返回第一个（也是唯一的）嵌入向量
      return response.data.data[0]?.embedding || []
    } catch (error) {
      console.error('嵌入模型调用错误:', error)
      throw new Error(`获取文本嵌入失败: ${error instanceof Error ? error.message : '未知错误'}`)
    }
  }

  /**
   * 批量将文本转换为向量嵌入
   * @param texts 文本数组
   * @returns 向量数组的数组
   */
  async embedTexts(texts: string[]): Promise<number[][]> {
    try {
      const response = await axios.post(
        `${this.baseURL}/embeddings`,
        {
          model: this.modelName,
          input: texts,
        },
        {
          headers: {
            'Authorization': `Bearer ${this.apiKey}`,
            'Content-Type': 'application/json',
          },
        }
      )

      // 返回所有嵌入向量
      return response.data.data.map((item: any) => item.embedding) || []
    } catch (error) {
      console.error('批量嵌入模型调用错误:', error)
      throw new Error(`批量获取文本嵌入失败: ${error instanceof Error ? error.message : '未知错误'}`)
    }
  }
}
