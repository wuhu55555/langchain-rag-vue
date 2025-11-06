import { SiliconFlowChatModel, OllamaChatModel } from './llm'
import { VectorRetriever, LogLevel, setLogLevel } from './vectorRetriever'
import { Document } from '@langchain/core/documents'
import { HumanMessage, AIMessage, BaseMessage, SystemMessage } from '@langchain/core/messages'
import { ChatPromptTemplate } from '@langchain/core/prompts'
import { RunnablePassthrough } from '@langchain/core/runnables'
import { NumberAgent } from './tools/agent'
// LangSmith集成通过环境变量配置
// 在Vite环境中，环境变量会自动注入，无需额外加载

// // 加载环境变量（node 环境下才能使用【后端node.js】）
// import * as dotenv from 'dotenv'
// dotenv.config()

// 扩展Window接口，添加updateModelStatus方法和LangSmith相关属性
declare global {
  interface Window {
    updateModelStatus?: (status: string) => void
    LANGSMITH_API_KEY?: string
    LANGSMITH_TRACING?: boolean
    LANGSMITH_PROJECT?: string
    testLangSmithConnection?: () => Promise<{ success: boolean; status?: number; error?: string }>
  }
}

/**
 * 聊天服务类
 * 实现基于向量的 RAG（检索增强生成）流程
 * 支持对话历史上下文
 */
export class ChatService {
  private llm: SiliconFlowChatModel | OllamaChatModel
  private retriever: VectorRetriever
  private conversationHistory: Array<{ role: 'user' | 'assistant', content: string }> = []
  private maxHistoryLength: number = 10 // 保留最近 10 轮对话作为上下文
  private verbose: boolean = false
  private useLocalModel: boolean = false
  private apiKey: string
  private systemPromptTemplate: ChatPromptTemplate
  private userWithContextPromptTemplate: ChatPromptTemplate
  private userWithoutContextPromptTemplate: ChatPromptTemplate
  private enableLangSmith: boolean = true
  private agent: NumberAgent
  
  constructor(apiKey: string, options?: {
    embeddingModel?: string
    logLevel?: LogLevel
    verbose?: boolean
    useLocalModel?: boolean
    enableLangSmith?: boolean
  }) {
    const { embeddingModel, logLevel, verbose, useLocalModel, enableLangSmith = true } = options || {}
    
    // 设置日志级别
    if (logLevel) {
      setLogLevel(logLevel)
    }
    
    // 是否启用详细日志模式
    this.verbose = verbose || true
    this.apiKey = apiKey
    this.useLocalModel = useLocalModel || false
    
    // 根据配置选择模型
    this.llm = this.useLocalModel 
      ? new OllamaChatModel({ verbose: this.verbose })
      : new SiliconFlowChatModel({ apiKey, verbose: this.verbose })
    
    this.retriever = new VectorRetriever(apiKey, embeddingModel, this.verbose)
    
    // 监听文档更新事件，重新加载文档
    if (typeof window !== 'undefined') {
      window.addEventListener('documents-updated', () => {
        console.log('[ChatService] 接收到文档更新事件，准备重新加载文档')
        // 注意：实际重新加载逻辑应该在外部调用此服务的地方处理
      })

      // 监听向量存储清理事件
      window.addEventListener('clear-vector-store', () => {
        console.log('[ChatService] 接收到向量存储清理事件')
        this.clearDocuments()
      })
    }
    
    this.enableLangSmith = enableLangSmith || true
    
    if (this.enableLangSmith) {
      // 检查环境变量是否存在
      const hasApiKey = import.meta.env?.LANGSMITH_API_KEY
      const tracingEnabled = import.meta.env?.LANGSMITH_TRACING === 'true'
      const projectName = import.meta.env?.LANGSMITH_PROJECT || 'default'
      
      console.log('[ChatService] LangSmith集成已启用', {
        hasApiKey: !!hasApiKey,
        tracingEnabled,
        projectName
      })
      
      // 自动配置LangSmith
      if (hasApiKey && typeof window !== 'undefined') {
        // 在浏览器环境中设置LangSmith全局配置
        // @ts-ignore - 忽略类型检查，因为这是动态设置
        window.LANGSMITH_API_KEY = import.meta.env.LANGSMITH_API_KEY
        // @ts-ignore
        window.LANGSMITH_TRACING = tracingEnabled
        // @ts-ignore
        window.LANGSMITH_PROJECT = projectName
        
        // 添加LangSmith连接验证和调试信息
        console.log('[ChatService] LangSmith环境变量已设置到window对象')
        
        // 添加连接测试函数，可通过控制台手动调用验证连接
        if (typeof window !== 'undefined') {
          // @ts-ignore
          window.testLangSmithConnection = async () => {
            console.log('[LangSmith] 开始测试连接...')
            const start = Date.now()
            
            try {
              // https://api.smith.langchain.com/docs#/
              // 尝试发送一个简单的请求到LangSmith API以验证连接
              const endpoint = import.meta.env?.LANGSMITH_ENDPOINT || 'https://api.smith.langchain.com'
              const response = await fetch(`${endpoint}/api/v1/api-key`, {
                method: 'GET',
                headers: {
                  'X-Api-Key': import.meta.env.LANGSMITH_API_KEY,
                  'Content-Type': 'application/json',
                },
                // 限制请求以快速获得响应
                signal: AbortSignal.timeout(10000)
              })
              
              const end = Date.now()
              console.log(`[LangSmith] 连接测试完成，耗时: ${end - start}ms，状态码: ${response.status}`)
              
              if (response.status === 200) {
                console.log('[LangSmith] ✅ 连接成功！LangSmith API可访问')
              } else if (response.status === 401) {
                console.log('[LangSmith] ❌ 连接失败：API密钥无效或已过期')
              } else {
                console.log(`[LangSmith] ⚠️  连接状态：${response.status} ${response.statusText}`)
              }
              
              return { success: response.ok, status: response.status }
            } catch (error) {
              const end = Date.now()
              console.error(`[LangSmith] ❌ 连接测试失败，耗时: ${end - start}ms`, error)
              return { success: false, error: error instanceof Error ? error.message : '未知错误' }
            }
          }
          
          // 记录测试函数已添加
          console.log('[ChatService] LangSmith连接测试函数已添加到window对象')
          console.log('[ChatService] 提示：在浏览器控制台中运行 window.testLangSmithConnection() 可验证LangSmith连接状态')
          
          // 自动执行一次连接测试，验证LangSmith配置是否正确
          // 使用setTimeout避免阻塞主线程
          setTimeout(() => {
            console.log('[ChatService] 自动执行LangSmith连接测试...')
            // 注意：这里不使用await，避免阻塞初始化流程
            window.testLangSmithConnection!().catch(err => {
              console.error('[ChatService] LangSmith自动测试失败:', err)
            })
          }, 1000)
        }
      }
    }
    
    // 初始化Agent
    this.agent = new NumberAgent(this.llm);
    
    // 初始化提示模板
    this.systemPromptTemplate = ChatPromptTemplate.fromMessages([
      ['system', `你是一个专业的公司制度问答助手。你的职责是根据提供的公司制度文档内容，准确回答用户的问题。

重要规则：
1. 只根据提供的文档内容回答问题，不要编造信息
2. 如果文档中没有相关信息，或者问题与公司制度无关，必须明确告知用户"无法回答"或"文档中没有相关信息"
3. 回答要准确、简洁、专业
4. 如果涉及具体数字或日期，请精确引用文档中的内容
5. 当无法回答时，必须在回答中包含"无法回答"、"无法提供"、"文档中没有相关信息"等明确表达`]
    ])
    
    this.userWithContextPromptTemplate = ChatPromptTemplate.fromMessages([
      ['human', `以下是相关的公司制度文档内容：

{context}

请根据以上文档内容回答用户的问题：{question}

如果文档中没有直接相关的信息，请说明文档中没有找到相关信息，不要编造答案。`]
    ])
    
    this.userWithoutContextPromptTemplate = ChatPromptTemplate.fromMessages([
      ['human', `请回答用户的问题：{question}

注意：目前还没有加载公司制度文档，所以你可能无法提供准确的答案。`]
    ])
    

    
    console.log('[ChatService] 初始化完成', {
      logLevel: logLevel || LogLevel.INFO,
      verbose: this.verbose,
      useLocalModel: this.useLocalModel,
      modelType: this.useLocalModel ? 'Ollama 本地模型' : '阿里百炼模型'
    })
  }
  
  /**
   * 初始化LangChain管道
   */

  
  /**
   * 设置详细日志模式
   */
  setVerbose(verbose: boolean): void {
    this.verbose = verbose
    this.llm.setVerbose(verbose)
    console.log('[ChatService] 详细日志模式:', verbose)
  }
  
  /**
   * 切换模型（阿里百炼/本地Ollama）
   */
  async switchModel(useLocal: boolean): Promise<{ success: boolean; message?: string }> {
    if (this.useLocalModel === useLocal) {
      return { success: true, message: `已经在使用${useLocal ? '本地模型' : '阿里百炼模型'}` }
    }
    
    try {
        // 更新状态显示
        if (typeof window !== 'undefined' && 'updateModelStatus' in window && window.updateModelStatus) {
          window.updateModelStatus('连接中...')
        }
        
        if (useLocal) {
        const ollamaModel = new OllamaChatModel({ verbose: this.verbose })
        const available = await ollamaModel.checkAvailability()
        if (!available) {
            // 更新状态显示为连接失败
            if (typeof window !== 'undefined' && 'updateModelStatus' in window && window.updateModelStatus) {
              window.updateModelStatus('连接失败')
            }
          
          return { 
            success: false, 
            message: '本地 Ollama 服务不可用，请确保 Ollama 已启动并且 qwen3:8b 模型已下载'
          }
        }
        this.llm = ollamaModel
        
        // 更新状态显示为已连接
          if (typeof window !== 'undefined' && 'updateModelStatus' in window && window.updateModelStatus) {
            window.updateModelStatus('已连接')
          }
      } else {
          // 切换到阿里百炼模型
          this.llm = new SiliconFlowChatModel({ apiKey: this.apiKey, verbose: this.verbose })
          
          // 清除本地模型状态显示
          if (typeof window !== 'undefined' && 'updateModelStatus' in window && window.updateModelStatus) {
            window.updateModelStatus('')
          }
      }
      
      this.useLocalModel = useLocal
      

      
      console.log(`[ChatService] 模型切换成功: ${useLocal ? 'Ollama 本地模型' : '阿里百炼模型'}`)
      return { 
        success: true, 
        message: `成功切换到${useLocal ? '本地模型' : '阿里百炼模型'}` 
      }
    } catch (error) {
        console.error('[ChatService] 模型切换失败:', error)
        
        // 更新状态显示为连接失败
        if (typeof window !== 'undefined' && 'updateModelStatus' in window && window.updateModelStatus) {
          window.updateModelStatus('连接失败')
        }
      
      return { 
        success: false, 
        message: `切换模型失败: ${error instanceof Error ? error.message : '未知错误'}` 
      }
    }
  }
  
  /**
   * 获取当前使用的模型类型
   */
  getCurrentModelType(): string {
    return this.useLocalModel ? 'Ollama 本地模型' : '阿里百炼模型'
  }
  
  /**
   * 检查当前是否使用本地模型
   */
  isUsingLocalModel(): boolean {
    return this.useLocalModel
  }
  
  /**
   * 设置日志级别
   */
  setLogLevel(level: LogLevel): void {
    setLogLevel(level)
  }
  
  /**
   * 设置对话历史（用于恢复会话）
   */
  setConversationHistory(history: Array<{ role: 'user' | 'assistant', content: string }>): void {
    this.conversationHistory = history.slice(-this.maxHistoryLength)
  }
  
  /**
   * 清空对话历史
   */
  clearConversationHistory(): void {
    this.conversationHistory = []
  }
  
  /**
   * 加载文档（会自动生成向量）
   */
  async loadDocuments(docs: Document[]): Promise<void> {
    console.log(`[ChatService] 开始加载 ${docs.length} 个文档`)
    const startTime = Date.now()
    await this.retriever.addDocuments(docs)
    const endTime = Date.now()
    console.log(`[ChatService] 文档加载完成，耗时: ${endTime - startTime}ms`)
  }
  
  /**
   * 从向量化的文档恢复（用于从存储加载）
   */
  fromVectorizedDocuments(vectorizedDocs: any[]): void {
    this.retriever.fromVectorizedDocuments(vectorizedDocs)
  }
  
  /**
   * 获取所有向量化的文档（用于持久化）
   */
  getAllVectorizedDocuments() {
    return this.retriever.getAllVectorizedDocuments()
  }
  
  /**
   * 清空文档
   */
  clearDocuments(): void {
    this.retriever.clear()
  }
  
  /**
   * 获取文档数量
   */
  getDocumentCount(): number {
    return this.retriever.getDocumentCount()
  }
  
  /**
   * 提问并获取回答
   * @param question 用户问题
   * @param onProgress 可选的进度回调，用于流式输出
   */
  async ask(question: string, onProgress?: (content: string, isComplete: boolean) => void): Promise<string> {
    console.log(`[ChatService] 收到问题: "${question}"`)
    const startTime = Date.now()
    
    // Step 0: 使用Agent处理可能的数字操作请求
    // 这里我们先尝试使用Agent处理，Agent会决定是否需要调用数字处理工具
    try {
      console.log('[ChatService] 使用Agent处理请求');
      const agentResult = await this.agent.execute(question);
      
      // 判断Agent是否处理了请求
      // 如果结果不是特殊标记，说明Agent已处理
      if (agentResult !== '__CONTINUE_RAG_FLOW__') {
        console.log('[ChatService] Agent成功处理请求');
        
        // 保存到对话历史
        this.conversationHistory.push(
          { role: 'user', content: question },
          { role: 'assistant', content: agentResult }
        );
        
        // 保持对话历史长度限制
        if (this.conversationHistory.length > this.maxHistoryLength * 2) {
          this.conversationHistory = this.conversationHistory.slice(-this.maxHistoryLength * 2);
        }
        
        // 通知进度回调
        if (onProgress) {
          onProgress(agentResult, true);
        }
        
        return agentResult;
      }
      // 如果是特殊标记，继续执行原有RAG流程
      console.log('[ChatService] Agent未处理请求，继续RAG流程');
    } catch (error) {
      console.error('[ChatService] Agent执行失败，继续使用原有流程:', error);
      // Agent执行失败时，继续使用原有RAG流程
    }
    
    // 检查本地模型状态
    if (this.isUsingLocalModel()) {
      if (typeof window !== 'undefined' && 'updateModelStatus' in window && window.updateModelStatus) {
        window.updateModelStatus('连接中...')
      }
      
      const ollamaModel = this.llm as OllamaChatModel
      const isAvailable = await ollamaModel.checkAvailability()
      
      if (!isAvailable) {
        if (typeof window !== 'undefined' && 'updateModelStatus' in window && window.updateModelStatus) {
          window.updateModelStatus('连接失败')
        }
        
        // 直接返回友好的错误提示，而不是抛出异常
        return `⚠️ 本地模型服务连接失败\n\n请确保：\n1. Ollama服务已启动\n2. qwen3:8b模型已正确安装\n3. 本地网络连接正常\n\n您可以尝试切换回云服务模型继续使用。`
      }
      
      if (typeof window !== 'undefined' && 'updateModelStatus' in window && window.updateModelStatus) {
        window.updateModelStatus('已连接')
      }
    }
    
    // 判断是否为公司制度咨询的chain节点 - 使用大模型语义判断
    console.log('[ChatService] 判断用户问题类型')
    const isCompanyPolicyQuery = await this.judgeIfCompanyPolicyQuery(question)
    console.log(`[ChatService] 问题类型判断结果: ${isCompanyPolicyQuery ? '公司制度咨询' : '普通问答'}`)
    
    let context = ''
    let relevantDocs = []
    const contextBuildStartTime = Date.now() // 提前声明变量以避免作用域问题
    
    // 如果是公司制度咨询，则进行向量化-RAG流程
    if (isCompanyPolicyQuery) {
      // 1. 从文档中检索相关内容
      console.log('[ChatService] 步骤1: 开始检索相关文档')
      relevantDocs = await this.retriever.getRelevantDocuments(question, 3)
      
      // 2. 构建上下文
      console.log(`[ChatService] 步骤2: 构建上下文，使用 ${relevantDocs.length} 个检索结果`)
      context = relevantDocs
        .map((doc, index) => {
          const score = (doc as any).score ? ` (相似度: ${(doc as any).score.toFixed(4)})` : ''
          const source = doc.metadata.source ? ` [来源: ${doc.metadata.source}]` : ''
          const page = doc.metadata.page ? ` [页码: ${doc.metadata.page}]` : ''
          
          if (this.verbose) {
            console.log(`[ChatService] 文档片段 ${index + 1}${score}${source}${page}`)
          }
          
          return `[文档片段 ${index + 1}]${source}${page}${score ? score : ''}
${doc.pageContent}`
        })
        .join('\n\n')
    }
    // 如果不是公司制度咨询，则跳过RAG流程，不构建上下文
    
    if (this.verbose) {
      console.log(`[ChatService] 上下文构建完成，耗时: ${Date.now() - contextBuildStartTime}ms，上下文长度: ${context.length} 字符`)
    }
    
    // 3. 构建提示词
    console.log('[ChatService] 步骤3: 使用LangChain模板构建提示词')
    const systemMessage = await this.systemPromptTemplate.formatMessages({})
    
    // 针对不同类型的问题使用不同的提示词策略
    let userPromptTemplate
    if (isCompanyPolicyQuery) {
      // 公司制度咨询使用现有的模板
      userPromptTemplate = context ? this.userWithContextPromptTemplate : this.userWithoutContextPromptTemplate
    } else {
      // 普通问答使用专门的模板，直接简短回答问题，完全不涉及文档或上下文
      userPromptTemplate = ChatPromptTemplate.fromTemplate(`
请直接简短回答用户的问题。不要提及文档、上下文或是否有相关信息。

问题：{question}
简短回答：`)
    }
    
    const userMessage = await userPromptTemplate.formatMessages({
      context,
      question
    })

    // 4. 构建消息数组
    const messageBuildStartTime = Date.now()
    console.log('[ChatService] 步骤4: 构建消息数组')
    const messages: BaseMessage[] = [
      ...systemMessage
    ]
    
    // 添加历史对话作为上下文
    if (this.conversationHistory.length > 0) {
      const recentHistory = this.conversationHistory.slice(-this.maxHistoryLength)
      console.log(`[ChatService] 添加 ${recentHistory.length} 条历史对话作为上下文`)
      
      for (const msg of recentHistory) {
        if (msg.role === 'user') {
          messages.push(new HumanMessage(msg.content))
        } else {
          messages.push(new AIMessage(msg.content))
        }
      }
    }
    
    // 添加当前问题
    messages.push(...userMessage)
    
    if (this.verbose) {
      // 计算消息总数和估计的令牌数
      const messageCount = messages.length
      const estimatedTokens = messages.reduce((sum, msg) => {
        const contentLength = msg.content?.length || 0
        return sum + contentLength / 4 // 粗略估计：1个token约等于4个字符
      }, 0)
      
      console.log(`[ChatService] 消息数组构建完成，耗时: ${Date.now() - messageBuildStartTime}ms`)
      console.log(`[ChatService] 发送到模型的消息数量: ${messageCount}，估计令牌数: ~${Math.round(estimatedTokens)} tokens`)
    }
    
    // 5. 调用 LLM 生成回答
    console.log('[ChatService] 步骤5: 调用 LLM 生成回答')
    const llmStartTime = Date.now()
    
    // 输出模型调用的详细信息
    if (this.verbose) {
      console.log(`[ChatService] 调用模型类型: ${this.isUsingLocalModel() ? 'Ollama本地模型' : 'SiliconFlow在线模型'}`)
      console.log(`[ChatService] 模型名称: ${this.isUsingLocalModel() ? 'qwen3:8b' : 'Qwen/Qwen2-72B-Instruct'}`)
      
      // 对于本地模型，输出更多信息
      if (this.isUsingLocalModel()) {
        console.log(`[ChatService] 本地模型特点：`)
        console.log(`[ChatService] - 8b参数模型需要较高的本地计算资源`)
        console.log(`[ChatService] - 首次加载可能需要较长时间`)
        console.log(`[ChatService] - 回答生成速度取决于CPU/GPU性能`)
      }
    }
    
    try {
      // 调用LLM时可以添加性能监控
      if (this.enableLangSmith && this.verbose) {
        console.log('[ChatService] LangSmith性能跟踪已启用，将记录此次LLM调用性能数据')
      }

      // 创建动态chain流程 - 原有实现（已注释）
      /* const chain = RunnableSequence.from([
        // 第一步：传递消息数组
        RunnablePassthrough.assign({
          messages: () => messages
        }),
        // 第二步：调用LLM
        async (input: { messages: BaseMessage[] }) => {
          return await this.llm.invoke(input.messages)
        }
      ])

      // 使用chain调用模型
      const response = await chain.invoke({}) */

      // 使用pipe()方式实现管道技术
      const response = await RunnablePassthrough
        .assign({ messages: () => messages })
        .pipe(async (input: { messages: BaseMessage[] }) => {
          return await this.llm.invoke(input.messages)
        })
        .invoke({})
      const llmEndTime = Date.now()
      console.log(`[ChatService] LLM 调用完成，耗时: ${llmEndTime - llmStartTime}ms`)
      
      let answer = response.content as string
      
      // 对于普通问答，如果回答中包含"无法回答"等负面词汇，重新生成更友好的回答
      if (!isCompanyPolicyQuery) {
        const negativePhrases = ['无法回答', '无法提供', '文档中没有相关信息', '无法根据现有信息', '未找到相关信息']
        const containsNegative = negativePhrases.some(phrase => answer.includes(phrase))
        
        if (containsNegative) {
          console.log('[ChatService] 检测到普通问答返回负面内容，重新生成友好回答')
          const friendlyPrompt = `
请用友好的方式回答用户问题，不要提及无法回答或缺乏信息。

问题：${question}
友好回答：`
          
          const friendlyMessages: BaseMessage[] = [
            new SystemMessage("你是一个友好的智能助手，总是尽力回答用户问题。"),
            new HumanMessage(friendlyPrompt)
          ]
          
          const friendlyResponse = await this.llm.invoke(friendlyMessages)
          answer = friendlyResponse.content as string
        }
      }
      
      if (this.verbose) {
        console.log(`[ChatService] LLM 返回内容长度: ${answer.length} 字符`)
        console.log(`[ChatService] LLM 生成速度: ${((answer.length / (llmEndTime - llmStartTime)) * 1000).toFixed(2)} 字符/秒`)
      }
      
      // 检测是否无法回答（需要登记）- 仅对公司制度咨询进行检测
      const needsRegistration = isCompanyPolicyQuery && this.checkIfNeedsRegistration(answer, relevantDocs.length === 0, relevantDocs.length)
      
      // 如果需要登记，在回答后添加明确的登记提示
      let finalAnswer = answer
      if (needsRegistration) {
        finalAnswer = answer + '\n\n💡 我无法根据公司制度文档回答这个问题。我可以帮您登记这个问题，人事部门会为您解答。您是否需要登记？'
      }
      
      // 保存对话历史
      console.log('[ChatService] 步骤6: 保存对话历史')
      this.conversationHistory.push(
        { role: 'user', content: question },
        { role: 'assistant', content: answer }
      )
      
      // 保持对话历史长度限制
      if (this.conversationHistory.length > this.maxHistoryLength * 2) {
        this.conversationHistory = this.conversationHistory.slice(-this.maxHistoryLength * 2)
        if (this.verbose) {
          console.log(`[ChatService] 已修剪对话历史，保留最新的 ${this.conversationHistory.length} 条消息`)
        }
      }
      
      // 通知进度回调
      if (onProgress) {
        onProgress(finalAnswer, true)
      }
      
      const endTime = Date.now()
      console.log(`[ChatService] 完整问答流程完成，总耗时: ${endTime - startTime}ms`)
      console.log(`[ChatService] 各阶段耗时明细:`)
      console.log(`[ChatService] - 文档检索: ${contextBuildStartTime - startTime}ms`)
      console.log(`[ChatService] - 上下文构建: ${messageBuildStartTime - contextBuildStartTime}ms`)
      console.log(`[ChatService] - 消息数组构建: ${llmStartTime - messageBuildStartTime}ms`)
      console.log(`[ChatService] - LLM调用: ${llmEndTime - llmStartTime}ms`)
      console.log(`[ChatService] - 后处理: ${endTime - llmEndTime}ms`)
      
      return finalAnswer
    } catch (error) {
      console.error('[ChatService] LLM 调用失败:', error)
      
      // 如果是本地模型，提供更友好的错误提示
        if (this.isUsingLocalModel()) {
          if (typeof window !== 'undefined' && 'updateModelStatus' in window && window.updateModelStatus) {
            window.updateModelStatus('连接失败')
          }
        
        // 根据错误类型提供具体的故障排除建议
        let errorDetails = ''
        if (error instanceof Error) {
          if (error.message.includes('ECONNREFUSED')) {
            errorDetails = '连接被拒绝，Ollama服务可能未启动'
          } else if (error.message.includes('timeout')) {
            errorDetails = '连接超时，请检查Ollama服务是否正常运行'
          } else if (error.message.includes('not found')) {
            errorDetails = '模型未找到，请确保已安装qwen3:8b模型'
          } else {
            errorDetails = error.message
          }
        }
        
        return `⚠️ 本地模型服务发生错误\n\n错误详情: ${errorDetails}\n\n请尝试: \n1. 确认Ollama服务状态\n2. 检查网络连接\n3. 切换到云服务模型继续使用\n\n注意：系统不会自动切换模型，请根据您的需要手动选择。`
      }
      
      throw new Error(`生成回答时出错: ${error instanceof Error ? error.message : '未知错误'}`)
    }
  }
  
  private async judgeIfCompanyPolicyQuery(question: string): Promise<boolean> {
    // 使用大模型进行语义判断，确定用户问题是否涉及公司制度咨询
    try {
      const classificationPrompt = `
请判断以下用户问题是否与公司制度、员工手册、人事政策等公司内部规定相关。
只需要判断是或不是，不要提供额外解释。

问题: ${question}

请以JSON格式返回结果，只包含一个字段：{"isCompanyPolicy": true/false}
`
      
      // 构建分类消息
      const classificationMessages: BaseMessage[] = [
        new SystemMessage("你是一个专业的问题分类助手，擅长判断问题是否与公司制度相关。"),
        new HumanMessage(classificationPrompt)
      ]
      
      // 调用大模型进行分类
      const response = await this.llm.invoke(classificationMessages)
      const responseContent = response.content as string
      
      // 尝试解析JSON结果
      try {
        const parsedResult = JSON.parse(responseContent)
        return Boolean(parsedResult.isCompanyPolicy)
      } catch (parseError) {
        // 如果JSON解析失败，尝试从文本中提取信息
        const lowerContent = responseContent.toLowerCase()
        return lowerContent.includes('true') || lowerContent.includes('是')
      }
    } catch (error) {
      console.error('[ChatService] 问题分类出错:', error)
      // 出错时默认返回false，避免影响整体功能
      return false
    }
  }

  /**
   * 检测是否需要问题登记
   * 如果回答表明无法回答或文档中没有相关信息，则需要登记
   */
  private checkIfNeedsRegistration(answer: string, noDocuments: boolean, relevantDocsCount: number): boolean {
    // 检查回答是否包含无法回答的关键词
    const unableToAnswerKeywords = [
      '无法回答', '无法提供', '无法确定', '没有足够信息', '不了解', 
      '无法根据现有信息', '未找到相关信息', '没有相关记录', '不清楚',
      '没有明确说明', '没有相关规定', '不适用', '不确定'
    ]
    
    // 检查回答是否明显偏离问题或过于模糊
    const answerTooShort = answer.length < 50
    const containsUncertainty = unableToAnswerKeywords.some(keyword => 
      answer.toLowerCase().includes(keyword.toLowerCase())
    )
    
    // 如果没有找到任何相关文档，或者文档数量很少但回答不确定，则标记为需要登记
    return (noDocuments || relevantDocsCount < 2) && (containsUncertainty || answerTooShort)
  }
}
