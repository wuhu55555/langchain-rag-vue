import { NumberProcessTool, NumberResetTool, isNumber } from "./numberTool";

/**
 * NumberAgent类 - 封装决策逻辑，处理数字相关操作
 * 使用自定义的决策逻辑替代复杂的LangChain Agent实现
 */
export class NumberAgent {
  // 使用any类型以兼容不同的模型实现
  private llm: any;
  private numberProcessTool: NumberProcessTool;
  private numberResetTool: NumberResetTool;
  
  constructor(llm: any) {
    this.llm = llm;
    // 初始化工具
    this.numberProcessTool = new NumberProcessTool();
    this.numberResetTool = new NumberResetTool();
  }
  
  /**
   * 执行用户请求
   * @param input 用户输入
   * @returns 处理结果
   */
  async execute(input: string): Promise<string> {
    try {
      const trimmedInput = input.trim();
      
      // 规则1: 检查是否为纯数字输入
      if (isNumber(trimmedInput)) {
        console.log(`[NumberAgent] 检测到数字输入: ${trimmedInput}`);
        return await this.numberProcessTool._call(trimmedInput);
      }
      
      // 规则2: 检查是否为重置请求
      const resetKeywords = ['重置', '清空', '重新开始', 'reset', 'clear', 'restart'];
      const isResetRequest = resetKeywords.some(keyword => 
        trimmedInput.toLowerCase().includes(keyword.toLowerCase())
      );
      
      if (isResetRequest) {
        console.log(`[NumberAgent] 检测到重置请求: ${trimmedInput}`);
        return await this.numberResetTool._call(trimmedInput);
      }
      
      // 规则3: 其他情况，返回特殊标记表示需要继续RAG流程
      // 这里返回一个特殊标记，让chatService知道需要继续原有流程
      return "__CONTINUE_RAG_FLOW__";
    } catch (error) {
      console.error("NumberAgent执行错误:", error);
      // 如果执行失败，返回特殊标记继续RAG流程
      return "__CONTINUE_RAG_FLOW__";
    }
  }
}