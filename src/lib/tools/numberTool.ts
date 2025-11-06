import { Tool } from '@langchain/core/tools';

/**
 * 数字处理工具类 - 作为单例管理累加器状态
 */
export class NumberProcessor {
  private cachedNumber: number = 0;
  private static instance: NumberProcessor;

  // 单例模式
  private constructor() {}

  public static getInstance(): NumberProcessor {
    if (!NumberProcessor.instance) {
      NumberProcessor.instance = new NumberProcessor();
    }
    return NumberProcessor.instance;
  }

  /**
   * 处理用户输入的数字
   * @param number 用户输入的数字
   * @returns 处理结果对象
   */
  public processNumber(number: number): { newNumber: number; accumulatedNumber: number } {
    // 累加数字
    this.cachedNumber += number;
    
    // 打印结果
    console.log(`[NumberProcessor] 输入数字: ${number}, 累计数字: ${this.cachedNumber}`);
    
    return {
      newNumber: number,
      accumulatedNumber: this.cachedNumber
    };
  }

  /**
   * 获取当前缓存的累计数字
   */
  public getCachedNumber(): number {
    return this.cachedNumber;
  }

  /**
   * 重置缓存的数字
   */
  public reset(): void {
    this.cachedNumber = 0;
    console.log('[NumberProcessor] 已重置累计数字');
  }
}

/**
 * LangChain兼容的数字处理工具
 * 实现Tool接口，供Agent调用
 */
export class NumberProcessTool extends Tool {
  name = "number_processor";
  description = "用于处理和累加数字。当用户输入数字需要进行累加操作时使用此工具。输入格式为数字字符串，例如：'42'";
  
  private processor: NumberProcessor;
  
  constructor() {
    super();
    this.processor = NumberProcessor.getInstance();
  }
  
  async _call(input: string): Promise<string> {
    try {
      const number = parseFloat(input.trim());
      
      if (isNaN(number) || !isFinite(number)) {
        return "错误：输入不是有效数字";
      }
      
      const result = this.processor.processNumber(number);
      return `您输入的数字是 ${result.newNumber}，累计数字为 ${result.accumulatedNumber}`;
    } catch (error) {
      console.error("数字处理工具错误:", error);
      return "处理数字时发生错误";
    }
  }
}

/**
 * 数字重置工具 - 用于重置累加器
 */
export class NumberResetTool extends Tool {
  name = "number_reset";
  description = "用于重置数字累加器。当用户需要清除之前的累计数字时使用此工具";
  
  private processor: NumberProcessor;
  
  constructor() {
    super();
    this.processor = NumberProcessor.getInstance();
  }
  
  async _call(_input: string): Promise<string> {
    this.processor.reset();
    return "数字累加器已重置";
  }
}

/**
 * 检查字符串是否为有效数字
 */
export function isNumber(value: string): boolean {
  return !isNaN(Number(value)) && isFinite(Number(value));
}

/**
 * 提取字符串中的数字
 */
export function extractNumber(value: string): number | null {
  const numStr = value.trim();
  if (isNumber(numStr)) {
    return Number(numStr);
  }
  return null;
}