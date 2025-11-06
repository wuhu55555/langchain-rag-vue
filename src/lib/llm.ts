import { BaseLLM } from '@langchain/core/language_models/llms'
import { BaseMessage, AIMessage } from '@langchain/core/messages'
import { Generation, LLMResult } from '@langchain/core/outputs'
import { Ollama } from '@langchain/ollama'
import { ChatOpenAI } from '@langchain/openai'

/**
 * 阿里百炼 DeepSeek LLM 集成
 * 使用LangChain官方API实现
 */
export class SiliconFlowLLM extends BaseLLM {
  private chatModel: ChatOpenAI
  verbose: boolean = false

  constructor(fields: { apiKey: string; modelName?: string; baseURL?: string; verbose?: boolean }) {
    super(fields)
    const modelName = fields.modelName || 'qwen-plus'
    const baseUrl = fields.baseURL || 'https://dashscope.aliyuncs.com/compatible-mode/v1'
    this.verbose = fields.verbose || false
    
    // 使用LangChain的ChatOpenAI类，配置为兼容模式连接阿里百炼API
    this.chatModel = new ChatOpenAI({
      apiKey: fields.apiKey, // 使用apiKey而不是openAIApiKey
      model: modelName,      // 使用model而不是modelName
      temperature: 0.7,
      configuration: {
        baseURL: baseUrl
      }
    })
    
    if (this.verbose) {
      console.log('[SiliconFlowLLM] 初始化完成', {
        model: modelName,
        baseUrl: baseUrl
      })
    }
  }
  
  /**
   * 设置详细日志模式
   */
  setVerbose(verbose: boolean): void {
    this.verbose = verbose
    if (this.verbose) {
      console.log('[SiliconFlowLLM] 详细日志模式开启')
    }
  }

  _llmType(): string {
    return 'siliconflow_deepseek'
  }

  async _generate(
    prompts: string[],
    options?: any,
    runManager?: any
  ): Promise<LLMResult> {
    const generations: Generation[][] = [];
    
    for (const prompt of prompts) {
      try {
        const text = await this._call(prompt, options, runManager);
        generations.push([{ text, generationInfo: {} }]);
      } catch (error) {
        console.error(`[SiliconFlowLLM] 生成失败 for prompt: ${prompt.substring(0, 50)}...`, error);
        generations.push([{ text: "生成失败", generationInfo: { error: true } }]);
      }
    }
    
    return { generations };
  }

  async _call(
    prompt: string,
    options?: any,
    runManager?: any
  ): Promise<string> {
    if (this.verbose) {
      console.log(`[SiliconFlowLLM] 调用模型`, {
        temperature: 0.7,
        promptLength: prompt.length,
        promptPreview: prompt.substring(0, 100) + (prompt.length > 100 ? '...' : '')
      })
    }
    
    const startTime = Date.now()
    
    try {
      // 使用LangChain的invoke方法代替手动axios调用
      const response = await this.chatModel.invoke(prompt, {
        ...options,
        callbacks: runManager?.getChild()?.callbacks
      })
      
      const endTime = Date.now()
      // 确保content是字符串
      let content = ''
      if (typeof response === 'string') {
        content = response
      } else if (response && typeof response === 'object' && 'content' in response && typeof (response as any).content === 'string') {
        content = (response as any).content
      }
      
      if (this.verbose) {
        console.log(`[SiliconFlowLLM] 调用完成，耗时: ${endTime - startTime}ms`, {
          responseLength: content.length,
          responsePreview: content.substring(0, 100) + (content.length > 100 ? '...' : '')
        })
      }
      
      return content
    } catch (error) {
      console.error('[SiliconFlowLLM] 调用失败:', error)
      throw error
    }
  }
}

/**
 * Ollama 本地 LLM 集成
 * 使用LangChain官方的Ollama API实现
 */
export class OllamaChatModel {
  private ollama: Ollama
  verbose: boolean = false

  constructor(fields: { modelName?: string; baseURL?: string; verbose?: boolean }) {
    const modelName = fields.modelName || 'qwen3:8b'
    const baseUrl = fields.baseURL || 'http://localhost:11434'
    this.verbose = fields.verbose || false
    
    // 使用LangChain官方的Ollama客户端
    this.ollama = new Ollama({
      model: modelName,
      baseUrl: baseUrl,
      temperature: 0.7,
    })
    
    if (this.verbose) {
      console.log('[OllamaChatModel] 初始化完成', {
        model: modelName,
        baseUrl: baseUrl
      })
    }
  }
  
  /**
   * 设置详细日志模式
   */
  setVerbose(verbose: boolean): void {
    this.verbose = verbose
    if (this.verbose) {
      console.log('[OllamaChatModel] 详细日志模式开启')
    }
  }

  async invoke(messages: BaseMessage[], options?: any): Promise<BaseMessage> {
    if (this.verbose) {
      console.log(`[OllamaChatModel] 调用模型`, {
        temperature: 0.7,
        messageCount: messages.length,
        firstMessageType: messages[0]?.getType() || 'none'
      })
      
      // 检查LangSmith是否可用
      if (typeof window !== 'undefined' && window.LANGSMITH_API_KEY) {
        console.log('[OllamaChatModel] LangSmith集成: 已检测到API密钥，将记录此次调用性能数据')
      }
    }
    
    const startTime = Date.now()
    
    try {
      // 使用LangChain的invoke方法处理消息
      const response = await this.ollama.invoke(messages, {
        ...options,
        stream: false // 默认不使用流式
      })
      
      const endTime = Date.now()
      // 确保content是字符串
      let content = ''
      if (typeof response === 'string') {
        content = response
      } else if (response && typeof response === 'object' && 'content' in response && typeof (response as any).content === 'string') {
        content = (response as any).content
      }
      
      if (this.verbose) {
        console.log(`[OllamaChatModel] 调用完成，总耗时: ${endTime - startTime}ms`, {
          responseLength: content.length,
          responsePreview: content.substring(0, 100) + (content.length > 100 ? '...' : '')
        })
        
        // LangSmith性能数据记录信息
        if (typeof window !== 'undefined' && window.LANGSMITH_API_KEY) {
          console.log('[OllamaChatModel] LangSmith记录: 模型调用性能数据已准备好发送', {
            modelType: 'ollama',
            modelName: this.ollama.model,
            executionTimeMs: endTime - startTime,
            responseSize: content.length
          })
        }
      }
      
      return new AIMessage(content)
    } catch (error) {
      console.error('[OllamaChatModel] 调用失败:', error)
      
      // 提供更友好的错误信息
      let errorMessage = '本地模型调用失败'
      
      // 检查是否是连接错误
      if (error instanceof Error) {
        if (error.message.includes('ECONNREFUSED')) {
          errorMessage = '无法连接到本地 Ollama 服务，请确保 Ollama 已启动并且监听在指定端口'
        } else if (error.message.includes('ECONNABORTED')) {
          errorMessage = '本地模型调用超时'
        } else if (error.message.includes('404')) {
          errorMessage = `找不到指定的模型 ${this.ollama.model}，请确保已下载该模型`
        }
      }
      
      throw new Error(errorMessage)
    }
  }
  
  /**
   * 检查Ollama服务是否可用
   */
  async checkAvailability(): Promise<boolean> {
    try {
      // 尝试调用一个简单的prompt来检查服务是否可用
      await this.ollama.invoke('ping')
      return true
    } catch (error) {
      console.error('[OllamaChatModel] 服务检查失败:', error)
      return false
    }
  }
  
  /**
   * 使用流式输出
   */
  async stream(messages: BaseMessage[], options?: any): Promise<string> {
    if (this.verbose) {
      console.log(`[OllamaChatModel] 开始流式请求`)
    }
    
    try {
      let fullContent = ''
      
      // 直接使用invoke并启用流式
      const response = await this.ollama.invoke(messages, {
        ...options,
        stream: true
      })
      
      // 处理流式响应（根据实际返回类型调整）
      if (typeof response === 'string') {
        fullContent = response
      } else if (response && typeof response === 'object' && 'content' in response && typeof (response as any).content === 'string') {
        fullContent = (response as any).content
      }
      
      return fullContent
    } catch (error) {
      console.error('[OllamaChatModel] 流式调用失败:', error)
      throw error
    }
  }
}

/**
 * ChatModel 版本（用于 ChatChain）
 * 使用LangChain官方API实现
 */
export class SiliconFlowChatModel {
  private chatModel: ChatOpenAI
  verbose: boolean = false
  modelName: string

  constructor(fields: { apiKey: string; modelName?: string; baseURL?: string; verbose?: boolean }) {
    const modelName = fields.modelName || 'qwen-plus'
    const baseUrl = fields.baseURL || 'https://dashscope.aliyuncs.com/compatible-mode/v1'
    this.verbose = fields.verbose || false
    this.modelName = modelName
    
    // 使用LangChain的ChatOpenAI类，配置为兼容模式连接阿里百炼API
    this.chatModel = new ChatOpenAI({
      apiKey: fields.apiKey, // 使用apiKey而不是openAIApiKey
      model: modelName,      // 使用model而不是modelName
      temperature: 0.7,
      configuration: {
        baseURL: baseUrl
      }
    })
    
    if (this.verbose) {
      console.log('[SiliconFlowChatModel] 初始化完成', {
        model: modelName,
        baseUrl: baseUrl
      })
    }
  }
  
  /**
   * 设置详细日志模式
   */
  setVerbose(verbose: boolean): void {
    this.verbose = verbose
    if (this.verbose) {
      console.log('[SiliconFlowChatModel] 详细日志模式开启')
    }
  }

  async invoke(messages: BaseMessage[], options?: any): Promise<BaseMessage> {
    if (this.verbose) {
      console.log(`[SiliconFlowChatModel] 调用模型`, {
        temperature: 0.7,
        messageCount: messages.length,
        firstMessageType: messages[0]?.getType() || 'none'
      })
      
      // 检查LangSmith是否可用
      if (typeof window !== 'undefined' && window.LANGSMITH_API_KEY) {
        console.log('[SiliconFlowChatModel] LangSmith集成: 已检测到API密钥，将记录此次调用性能数据')
      }
    }
    
    const startTime = Date.now()
    
    try {
      // 使用LangChain的invoke方法代替手动axios调用
      const response = await this.chatModel.invoke(messages, options)
      
      const endTime = Date.now()
      // 确保content是字符串
      let content = ''
      if (typeof response === 'string') {
        content = response
      } else if (response && typeof response === 'object' && 'content' in response && typeof (response as any).content === 'string') {
        content = (response as any).content
      }
      
      if (this.verbose) {
        console.log(`[SiliconFlowChatModel] 调用完成，耗时: ${endTime - startTime}ms`, {
          responseLength: content.length,
          responsePreview: content.substring(0, 100) + (content.length > 100 ? '...' : '')
        })
        
        // LangSmith性能数据记录信息
        if (typeof window !== 'undefined' && window.LANGSMITH_API_KEY) {
          console.log('[SiliconFlowChatModel] LangSmith记录: 模型调用性能数据已准备好发送', {
            modelType: 'siliconflow',
            modelName: this.modelName || 'unknown',
            executionTimeMs: endTime - startTime,
            responseSize: content.length
          })
        }
      }
      
      return new AIMessage(content)
    } catch (error) {
      console.error('[SiliconFlowChatModel] 调用失败:', error)
      throw error
    }
  }
  
  /**
   * 支持流式输出
   */
  async stream(messages: BaseMessage[], options?: any): Promise<string> {
    try {
      let fullContent = ''
      
      // 直接使用invoke并启用流式
      const response = await this.chatModel.invoke(messages, {
        ...options,
        stream: true
      })
      
      // 处理流式响应（根据实际返回类型调整）
      if (typeof response === 'string') {
        fullContent = response
      } else if (response && typeof response === 'object' && 'content' in response && typeof (response as any).content === 'string') {
        fullContent = (response as any).content
      }
      
      return fullContent
    } catch (error) {
      console.error('[SiliconFlowChatModel] 流式调用失败:', error)
      throw error
    }
  }
}
