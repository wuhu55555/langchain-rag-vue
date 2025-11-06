# Vue 3 + LangChain.js + 公司制度问答机器人

这是一个基于 Vue 3、TypeScript、Tailwind CSS 和 LangChain.js 构建的智能问答系统，专门用于回答关于公司制度的问题。
系统采用了检索增强生成(RAG)技术，能够基于上传的文档内容提供准确的问答服务。
对于普通问题，系统会直接基于模型知识回答，无需依赖文档。
对于无法回答的问题，系统会自动登记用户信息，并提示用户后续人工跟进处理。
对于纯数字问题，直接调用工具回复，比如：您输入的数字是 520，累计数字为 1000。

## 特性

- ✅ Vue 3 - 使用最新的 Composition API 和 `<script setup>` 语法
- ✅ TypeScript - 完整的类型支持
- ✅ Tailwind CSS - 实用优先的 CSS 框架
- ✅ LangChain.js - 强大的 LLM 应用开发框架
- ✅ LangSmith - 集成 LangSmith 平台，方便调试和监控模型性能
- ✅ RAG（检索增强生成）- 基于文档的智能问答
- ✅ 多文档格式支持 - PDF、Word、TXT 文件
- ✅ 阿里百炼云端模型集成，也可切换本地部署的 Ollama 模型
- ✅ 智能聊天界面 - 支持自动滚动到底部
- ✅ 会话管理 - 支持多会话创建和切换
- ✅ 聊天记录 - 缓存用户会话历史，支持切换会话时的快速恢复

## 功能说明

### 核心功能

1. **文档上传**：支持上传 PDF、Word（.docx/.doc）、TXT 格式的公司制度文档
2. **智能问答**：
   - **公司制度咨询**：基于上传的文档内容回答用户关于公司制度的问题
   - **普通问答**：直接基于模型知识简短回答一般性问题，无需依赖文档
3. **问题类型识别**：使用大模型进行语义判断，自动区分问题类型并应用相应的回答策略
4. **文档检索**：使用文本相似度算法检索最相关的文档片段
5. **上下文理解**：结合检索到的文档内容和 LLM 生成准确答案
6. **会话管理**：支持创建、切换、重命名和删除会话
7. **聊天缓存**：缓存用户会话历史，支持切换会话时的快速恢复
8. **问题登记**：遇到无法回答的问题，系统会自动收集并登记用户信息

### 技术架构

- **文档加载器** (`src/lib/documentLoader.ts`)：解析和加载不同格式的文档
- **文档存储** (`src/lib/documentStorage.ts`)：管理上传的文档内容
- **向量存储** (`src/lib/vectorStore.ts`)：存储文档向量表示
- **嵌入服务** (`src/lib/embedding.ts`)：生成文本嵌入向量
- **检索器** (`src/lib/retriever.ts`)：基于关键词匹配和文本相似度的文档检索
- **LLM 集成** (`src/lib/llm.ts`)：阿里百炼 Qwen2-72B-Instruct、text-embedding-v4 模型
- **Ollama 集成** (`src/lib/llm.ts`)： Ollama 本地部署 qwen3:8b 模型
- **聊天服务** (`src/lib/chatService.ts`)：实现智能问题分类和条件处理流程
  - 问题类型语义判断
  - 公司制度咨询：执行完整的 RAG 流程
  - 普通问答：直接基于模型知识生成回答
  - 纯数字问题：调用工具回复，比如：您输入的数字是 520，累计数字为 1000
- **聊天历史管理** (`src/lib/chatHistory.ts`)：管理用户对话历史
- **问题登记表** (`src/lib/questionRegistration.ts`)：处理问题登记功能
- **聊天界面** (`src/components/ChatBot.vue`)：包含自动滚动到底部功能的用户界面

### 截图

![聊天界面截图](./screenshots/chat-interface.png)
![文件管理截图](./screenshots/file-management.png)
![问题登记截图](./screenshots/question-registration.png)

## 开始使用

### 安装依赖

```bash
npm install
```

### 开发

```bash
npm run dev
```

### 构建

```bash
npm run build
```

### 预览构建结果

```bash
npm run preview
```

## 使用指南

### 1. 上传文档

点击"上传文档"按钮，选择您的公司制度文档（PDF、Word 或 TXT 格式）。系统会自动解析文档内容。

### 2. 开始提问

系统支持两种类型的问题：

**公司制度咨询**（基于上传文档）：
- "年假怎么休？"
- "加班费怎么算？"
- "工作时间是什么？"
- "请假需要什么流程？"

**普通问答**（基于模型知识）：
- "今天星期几？"
- "如何学习编程？"
- "什么是人工智能？"

系统会自动识别问题类型并给出相应回答。

### 3. 查看回答

系统会根据上传的文档内容，检索相关信息并生成准确的回答。

### 示例文档

项目包含一个示例文档 `src/assets/example-policy.txt`，您可以参考其格式创建自己的公司制度文档。

## 项目结构

```
.
├── src/
│   ├── components/
│   │   ├── ChatBot.vue      # 聊天机器人主组件（带自动滚动功能）
│   │   ├── Counter.vue       # 示例组件
│   │   ├── Card.vue          # 卡片组件
│   │   └── Layout.vue        # 布局组件
│   ├── lib/
│   │   ├── chatHistory.ts    # 聊天历史管理
│   │   ├── chatService.ts    # 聊天服务（RAG 核心）
│   │   ├── documentLoader.ts # 文档加载器
│   │   ├── documentStorage.ts # 文档存储管理
│   │   ├── embedding.ts      # 文本嵌入服务
│   │   ├── llm.ts            # LLM 集成（阿里百炼 DeepSeek）
│   │   ├── questionRegistration.ts # 问题登记处理
│   │   ├── retriever.ts      # 文档检索器
│   │   ├── tools/            # 工具函数集合
│   │   ├── vectorRetriever.ts # 向量检索器
│   │   └── vectorStore.ts    # 向量存储
│   ├── assets/
│   │   ├── example-policy.txt # 示例公司制度文档
│   │   └── langchain_study_guide.md # LangChain 学习指南
│   ├── router/
│   │   └── index.ts          # 路由配置
│   ├── store/
│   │   └── chatStore.ts      # 聊天状态管理
│   ├── views/
│   │   ├── DocumentManage.vue # 文档管理页面
│   │   └── QuestionRegistration.vue # 问题登记页面
│   ├── App.vue               # 根组件
│   ├── main.ts               # 入口文件
│   └── style.css             # 全局样式
├── index.html                # HTML 模板
├── package.json              # 项目配置
├── tsconfig.json             # TypeScript 配置
├── vite.config.ts            # Vite 配置
└── tailwind.config.js        # Tailwind CSS 配置
```

## 技术栈

- [Vue 3](https://vuejs.org/) - 渐进式 JavaScript 框架
- [TypeScript](https://www.typescriptlang.org/) - JavaScript 的超集
- [Tailwind CSS](https://tailwindcss.com/) - 实用优先的 CSS 框架
- [Vite](https://vitejs.dev/) - 下一代前端构建工具
- [Vue Router](https://router.vuejs.org/) - Vue 路由管理
- [LangChain.js](https://js.langchain.com/) - LLM 应用开发框架
- [阿里百炼](https://siliconflow.cn/) - DeepSeek 模型 API 服务
- [PDF.js](https://mozilla.github.io/pdf.js/) - PDF 文档解析
- [Mammoth](https://github.com/mwilliamson/mammoth.js) - Word 文档解析

## LangChain.js 学习要点

### 1. 文档处理流程

```typescript
// 加载文档
const docs = await loadDocumentFromFile(file)

// 添加到检索器
retriever.addDocuments(docs)

// 检索相关文档
const relevantDocs = await retriever.getRelevantDocuments(query)
```

### 2. 智能问答流程

**公司制度咨询**（RAG 流程）：
1. **检索（Retrieval）**：从文档库中检索与问题相关的文档片段
2. **增强（Augmentation）**：将检索到的文档作为上下文
3. **生成（Generation）**：LLM 基于上下文生成答案

**普通问答**（直接回答流程）：
1. **问题识别**：通过语义判断识别为普通问题
2. **直接生成**：LLM 基于自身知识直接生成简短回答，不提及文档

系统通过监听消息数组变化和使用 Vue 的响应式特性，确保在新消息发送或接收时自动触发滚动。

本项目展示了如何创建自定义 LLM 类来集成第三方 API：
- 继承 `BaseLLM` 或创建自定义 ChatModel
- 实现 `invoke` 或 `_call` 方法
- 处理消息格式转换

## 许可证

MIT
