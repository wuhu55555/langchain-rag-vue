import { ChatOllama } from "@langchain/ollama";
import { ChatPromptTemplate } from "@langchain/core/prompts";
import { StringOutputParser } from "@langchain/core/output_parsers";

// 加载环境变量
import * as dotenv from "dotenv";
dotenv.config();

// 1. 创建模型
const model = new ChatOllama({
  model: "qwen3:8b",
  baseUrl: "http://localhost:11434/",
  temperature: 0.1,
});

// 2. 创建 Prompt 模板（可选）
const prompt = ChatPromptTemplate.fromMessages([
  ["system", "你是一个专业的公司制度问答助手。"],
  ["human", "{question}"],
]);

// 3. 创建 Chain（可选）
const chain = prompt.pipe(model).pipe(new StringOutputParser());

// 4. 调用
const result = await chain.invoke({ question: "年假怎么休？" });
console.log(result);