// import { ChatOpenAI } from "@langchain/openai";
import { ChatOllama } from "@langchain/ollama";

// 加载环境变量
import * as dotenv from "dotenv";
dotenv.config();

// 初始化 ChatOpenAI 模型
// const model = new ChatOpenAI({
//   modelName: "gpt-3.5-turbo",
//   temperature: 0.7,
// });

const model = new ChatOllama({
  model: "qwen3:8b",
  baseUrl: "http://localhost:11434/",
  temperature: 0.1,
});

// 定义聊天完成函数
async function chatCompletion(text: string): Promise<string> {
  const response = await model.invoke(text);
  // 处理content可能是string或数组的情况
  const content = Array.isArray(response.content) 
    ? response.content.map(item => typeof item === 'string' ? item : item.text).join('')
    : response.content || '';
  console.log("AI Response:", content);
  return content;
}

// 浏览器环境下的简单测试函数
export async function testChatOpenAI(): Promise<void> {
  console.log("Testing ChatAI model...");
  try {
    const testPrompt = "Hello, how are you?";
    console.log("Sending prompt:", testPrompt);
    await chatCompletion(testPrompt);
    console.log("Test completed successfully!");
  } catch (error) {
    console.error("Error testing ChatAI:", error);
  }
}

// 仅在直接运行此文件时执行测试
if (import.meta.url === new URL(import.meta.url).href) {
  testChatOpenAI();
}