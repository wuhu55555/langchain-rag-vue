# LangChain 日志功能使用指南

本项目已集成完整的LangChain日志功能，方便开发者查看检索过程、文档向量存储和模型调用的详细信息。本文档介绍如何使用和配置这些日志功能。

## 日志功能概述

我们在以下核心组件中添加了详细的日志记录：

1. **向量检索器** (vectorRetriever.ts)
2. **向量存储** (vectorStore.ts)
3. **聊天服务** (chatService.ts) - RAG主流程
4. **LLM模型** (llm.ts) - 模型调用过程

## 日志级别

系统支持以下日志级别（在vectorRetriever.ts中定义）：

```typescript
export enum LogLevel {
  ERROR = 'ERROR',
  WARN = 'WARN',
  INFO = 'INFO',
  DEBUG = 'DEBUG',
  TRACE = 'TRACE'
}
```

## 使用方法

### 1. 初始化ChatService时配置日志

```typescript
import { ChatService } from './lib/chatService'
import { LogLevel } from './lib/vectorRetriever'

// 创建带日志配置的ChatService实例
const chatService = new ChatService('YOUR_API_KEY', {
  logLevel: LogLevel.DEBUG,  // 设置日志级别
  verbose: true,            // 启用详细日志
  embeddingModel: 'text-embedding-v4' // 可选的嵌入模型
})
```

### 2. 动态设置日志级别和详细模式

```typescript
// 设置详细日志模式
chatService.setVerbose(true)

// 设置日志级别
chatService.setLogLevel(LogLevel.TRACE)
```

### 3. 查看日志输出

启用日志后，您可以在浏览器控制台中看到以下类型的日志输出：

#### 文档加载日志
```
[ChatService] 开始加载 5 个文档
[VectorRetriever] 开始向量化 5 个文档
[EmbeddingService] 批量向量化文档，数量: 5
[VectorRetriever] 文档向量化完成，耗时: 1234ms
[ChatService] 文档加载完成，耗时: 1356ms
```

#### 检索过程日志
```
[ChatService] 收到问题: "公司年假政策是什么？"
[ChatService] 步骤1: 开始检索相关文档
[VectorRetriever] 计算查询向量: "公司年假政策是什么？"
[EmbeddingService] 向量化文本，长度: 12
[VectorStore] 执行相似度搜索，查询向量维度: 768
[VectorStore] 找到 3 个相关文档，最高相似度: 0.8765
[ChatService] 步骤2: 构建上下文，使用 3 个检索结果
[ChatService] 文档片段 1 (相似度: 0.8765) [来源: 员工手册.pdf] [页码: 15]
```

#### LLM调用日志
```
[ChatService] 步骤5: 调用 LLM 生成回答
[SiliconFlowChatModel] 调用模型: deepseek-chat
[SiliconFlowChatModel] 系统提示词预览: 你是一个专业的公司制度问答助手。你的职责是根据提供的公司制度文档内容...
[SiliconFlowChatModel] 发送请求到 Silicon Flow API
[SiliconFlowChatModel] 调用完成，耗时: 2345ms
[ChatService] LLM 调用完成，耗时: 2345ms
[ChatService] 完整问答流程完成，总耗时: 3567ms
```

## 日志内容详解

### 向量检索器日志
- 文档向量化过程
- 检索查询向量生成
- 相似度计算过程
- 检索到的文档数量和相似度分数

### 向量存储日志
- 文档添加、删除和清空操作
- 相似度搜索过程
- 文档分数计算和排序
- 存储统计信息

### 聊天服务日志
- RAG流程的各个步骤（检索、上下文构建、提示词生成、模型调用）
- 每一步的耗时统计
- 检索到的文档详情（来源、页码、相似度）
- 对话历史管理

### LLM模型日志
- 模型调用参数（模型名称、温度等）
- 输入提示词预览
- API请求和响应过程
- 调用耗时统计
- 响应内容预览

## 调试技巧

1. **排查检索问题**：将日志级别设置为DEBUG，查看检索的文档和相似度分数
2. **性能分析**：使用日志中的耗时信息，找出性能瓶颈
3. **模型调用问题**：检查LLM调用的输入和响应预览
4. **上下文构建**：通过详细日志查看RAG流程中的上下文构建过程

## 生产环境建议

- 在生产环境中，建议将日志级别设置为INFO或WARN
- 可以根据需要开启或关闭verbose模式
- 考虑实现自定义日志处理器，将日志发送到日志服务

## 示例代码

```typescript
// 创建ChatService并启用详细日志
const chatService = new ChatService('YOUR_API_KEY', {
  logLevel: LogLevel.DEBUG,
  verbose: true
})

// 加载文档
const docs = await loadDocumentsFromFiles(files)
await chatService.loadDocuments(docs)

// 提问并获取回答
const answer = await chatService.ask('公司的考勤制度是什么？')

// 关闭详细日志（生产环境中使用）
chatService.setVerbose(false)
chatService.setLogLevel(LogLevel.INFO)
```

通过使用这些日志功能，您可以更好地理解和调试LangChain RAG流程的各个环节，提高应用的可维护性和性能。