# LangChain RAG 流程技术要点汇总

本文档汇总了项目中使用LangChain实现RAG（检索增强生成）系统的技术要点，围绕完整的RAG流程展开。

## 1. 文档切割 (Document Loading & Splitting)

### 核心功能
- 支持多种文档格式的加载和处理
- 将长文档分割成适当大小的文本块

### 关键文件
- `src/lib/documentLoader.ts`

### 主要API和实现

#### 文档加载函数
```typescript
// 统一的文档加载入口
async function loadDocumentFromFile(file: File): Promise<Document[]> {
  // 根据文件类型调用不同的加载器
}
```

#### 支持的文件格式
- **PDF**: 使用 `pdfjs-dist` 库解析
- **DOCX/DOC**: 使用 `mammoth` 库提取文本
- **TXT**: 直接读取文本内容

#### 文本分割实现
```typescript
// 使用LangChain的RecursiveCharacterTextSplitter进行文本分割
import { RecursiveCharacterTextSplitter } from '@langchain/textsplitters'

// 创建文本分割器实例，配置块大小为500，重叠为100
const textSplitter = new RecursiveCharacterTextSplitter({
  chunkSize: 500,
  chunkOverlap: 100,
  separators: ['\n\n', '\n', ' ', '']
})

// 分割文本
const chunks = await textSplitter.splitText(text)
```

#### 关键技术点
- **使用LangChain内置分割器**: 采用RecursiveCharacterTextSplitter，按照字符优先级递归分割文本
- **块大小控制**: 每块500字符，设置100字符的重叠，确保上下文连贯性
- **智能分割策略**: 优先在段落、句子、单词边界分割，保持语义完整性
- **保留文档元数据**: 记录来源、页码、块索引等信息
- **格式特定处理**: 为不同文档格式提供专门的解析逻辑

## 2. 向量化 (Embedding)

### 核心功能
- 将文本转换为向量表示
- 支持批量向量化操作

### 关键文件
- `src/lib/embedding.ts`

### 主要API和实现

#### EmbeddingService类
```typescript
class EmbeddingService {
  // 初始化嵌入服务
  constructor(apiKey: string, modelName?: string)
  
  // 单个文本嵌入
  async embedText(text: string): Promise<number[]>
  
  // 批量文本嵌入
  async embedTexts(texts: string[]): Promise<number[][]>
}
```

#### 技术细节
- **使用模型**: text-embedding-v4（阿里百炼）
- **API调用**: REST API调用，基于`axios`库
- **向量维度**: 根据模型输出（通常为高维向量）

#### 错误处理
- 完善的错误捕获和信息反馈
- 详细的错误日志记录

## 3. 用户问题处理

### 核心功能
- 接收和处理用户查询
- 管理聊天历史
- 协调整个RAG流程

### 关键文件
- `src/lib/chatService.ts`

### 主要组件和流程

#### ChatService类
```typescript
class ChatService {
  // 核心查询处理方法
  async processQuery(query: string): Promise<string>
  
  // 检查是否需要问题登记
  private checkIfNeedsRegistration(answer: string, noDocs: boolean, docCount: number): boolean
}
```

#### 问题处理流程
- 接收用户查询
- 调用检索器获取相关文档
- 构建增强的提示词
- 调用LLM生成回答
- 处理和返回结果

#### 性能监控
- 记录查询处理各阶段耗时
- 支持LangSmith集成进行性能分析

## 4. 检索比对 (Vector Retrieval)

### 核心功能
- 将查询转换为向量
- 执行相似度搜索
- 返回最相关的文档

### 关键文件
- `src/lib/vectorRetriever.ts`
- `src/lib/vectorStore.ts`

### 主要API和实现

#### VectorRetriever类
```typescript
class VectorRetriever {
  // 检索相关文档
  async getRelevantDocuments(query: string, k: number = 3): Promise<Document[]>
  
  // 添加文档到检索器
  async addDocuments(documents: Document[]): Promise<void>
}
```

#### InMemoryVectorStore类
```typescript
class InMemoryVectorStore {
  // 相似度搜索
  similaritySearch(queryVector: number[], k: number = 3): Document[]
  
  // 带分数的相似度搜索
  similaritySearchWithScore(queryVector: number[], k: number = 3): DocumentWithScore[]
  
  // 计算余弦相似度
  private cosineSimilarity(vecA: number[], vecB: number[]): number
  
  // 其他辅助方法
  addDocument(document: Document, vector: number[]): void
  addDocuments(documents: VectorizedDocument[]): void
  clear(): void
  getDocumentCount(): number
}
```

#### 检索技术细节
- **相似度算法**: 余弦相似度
- **结果排序**: 按相似度得分降序排列
- **返回数量**: 默认返回前3个最相关文档
- **内存实现**: 完全在浏览器内存中运行，无需外部数据库
- **类型安全性**: 实现了metadata属性访问的类型安全处理，使用适当的类型断言确保代码类型安全

## 5. Prompt 增强

### 核心功能
- 构建包含上下文信息的提示词
- 优化提示词结构以提高生成质量

### 关键实现

#### 提示词构建流程
- 将检索到的相关文档整合到提示词中
- 加入系统指令以指导模型行为
- 格式化用户查询以提高理解准确性

#### LangChain集成
```typescript
// 使用LangChain的提示词模板
import { ChatPromptTemplate } from '@langchain/core/prompts'

// 消息格式转换
const apiMessages = messages.map((msg) => {
  // 根据消息类型转换为不同角色
})
```

#### 提示词优化策略
- 清晰的指令分离
- 合理的上下文组织
- 控制token数量，避免超出限制

## 6. LLM处理

### 核心功能
- 调用大语言模型生成回答
- 支持多种模型后端
- 实现流式输出以提升用户体验

### 关键文件
- `src/lib/llm.ts`

### 主要API和实现

#### 支持的模型类

##### 在线模型: SiliconFlowChatModel
```typescript
class SiliconFlowChatModel {
  // 初始化模型
  constructor(fields: { apiKey: string; modelName?: string; baseURL?: string; verbose?: boolean })
  
  // 调用模型生成回答
  async invoke(messages: BaseMessage[]): Promise<BaseMessage>
}
```

##### 本地模型: OllamaChatModel
```typescript
class OllamaChatModel {
  // 初始化本地模型
  constructor(fields: { modelName?: string; baseURL?: string; verbose?: boolean })
  
  // 调用本地模型
  async invoke(messages: BaseMessage[]): Promise<BaseMessage>
  
  // 流式响应实现
  private async generateStreamedResponse(messages: { role: string; content: string }[]): Promise<string>
}
```

#### 技术细节
- **在线模型**: 使用Qwen/Qwen2-72B-Instruct（阿里百炼）
- **本地模型**: 使用qwen3:8b（通过Ollama运行）
- **参数配置**: 温度参数设为0.7，平衡创造性和准确性
- **流式输出**: 使用fetch API的ReadableStream实现

#### 错误处理和重试机制
- 连接错误检测
- 超时处理
- 用户友好的错误信息

## 7. 展示结果

### 核心功能
- 处理和格式化LLM生成的回答
- 检测无法回答的情况
- 提供问题登记机制

### 关键实现

#### 结果处理流程
- 接收LLM生成的原始回答
- 处理特殊情况（如需要问题登记）
- 格式化返回给前端展示

#### 性能统计
- 记录生成速度（字符/秒）
- 计算总处理时间
- 收集回答质量相关指标

#### 用户体验优化
- 流式输出提升实时感
- 详细的性能日志（在verbose模式下）
- 错误情况的友好提示

## 8. 数据持久化

### 核心功能
- 存储和恢复文档
- 持久化向量数据

### 关键文件
- `src/lib/documentStorage.ts`

### 主要API和实现

#### DocumentStorage类
```typescript
class DocumentStorage {
  // 保存文档
  static saveDocument(storedDoc: StoredDocument): void
  
  // 获取所有文档
  static getAllDocuments(): StoredDocument[]
  
  // 转换为LangChain Document对象
  static convertToDocuments(storedDoc: StoredDocument): Document[]
}
```

#### 存储实现
- 使用localStorage进行浏览器端存储
- 支持文档元数据管理
- 提供完整的CRUD操作

## 技术栈总结

### 核心库
- **LangChain**: 提供基础组件和集成框架
- **axios**: HTTP请求处理
- **pdfjs-dist**: PDF文档解析
- **mammoth**: Office文档处理

### 模型服务
- **阿里百炼**: 提供在线LLM和Embedding服务
- **Ollama**: 本地模型运行环境

### 关键设计模式
- 模块化设计，职责分离
- 可插拔的模型后端
- 完整的错误处理和日志记录
- 性能监控和分析集成

## 优化建议

1. **向量存储优化**: 考虑使用更高效的向量索引算法，如HNSW
2. **批处理优化**: 改进批量向量化和检索的性能
3. **缓存机制**: 实现查询结果缓存，减少重复计算
4. **分布式扩展**: 为更大规模部署提供分布式架构支持

通过以上技术要点的整合，项目实现了一个完整、高效的RAG系统，支持多格式文档处理、准确的语义检索和高质量的生成回答。