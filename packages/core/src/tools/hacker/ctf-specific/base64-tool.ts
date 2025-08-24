/**
 * @license
 * Copyright 2025 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import { BaseToolInvocation, ToolResult } from '../../tools.js';
import { HackerToolBase, HackerToolCategory } from '../hacker-tool-base.js';

interface Base64Params {
  data: string;
  operation: 'encode' | 'decode';
  url_safe?: boolean;
  iterations?: number;
}

class Base64Invocation extends BaseToolInvocation<Base64Params, ToolResult> {
  getDescription(): string {
    const { data, operation, iterations = 1 } = this.params;
    const preview = data.length > 50 ? `${data.substring(0, 50)}...` : data;
    return `Base64${operation === 'encode' ? '编码' : '解码'}: ${preview} (迭代${iterations}次)`;
  }

  async execute(
    _signal: AbortSignal,
    _updateOutput?: (output: string) => void,
  ): Promise<ToolResult> {
    const { data, operation, url_safe = false, iterations = 1 } = this.params;

    try {
      let result = data;
      let operationHistory: string[] = [];

      for (let i = 0; i < iterations; i++) {
        if (operation === 'encode') {
          result = url_safe 
            ? Buffer.from(result, 'utf8').toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '')
            : Buffer.from(result, 'utf8').toString('base64');
          operationHistory.push(`第${i + 1}次编码: ${result.length > 100 ? result.substring(0, 100) + '...' : result}`);
        } else {
          // 解码
          try {
            const normalizedData = url_safe 
              ? result.replace(/-/g, '+').replace(/_/g, '/').padEnd(result.length + (4 - result.length % 4) % 4, '=')
              : result;
            result = Buffer.from(normalizedData, 'base64').toString('utf8');
            operationHistory.push(`第${i + 1}次解码: ${result.length > 100 ? result.substring(0, 100) + '...' : result}`);
          } catch (error) {
            throw new Error(`第${i + 1}次解码失败: 无效的Base64数据`);
          }
        }
      }

      // 尝试检测是否包含常见编码格式
      const analysis = this.analyzeResult(result);

      const summary = [
        `原始数据长度: ${data.length}`,
        `结果数据长度: ${result.length}`,
        `操作: ${operation === 'encode' ? 'Base64编码' : 'Base64解码'}`,
        `迭代次数: ${iterations}`,
        `URL安全模式: ${url_safe ? '是' : '否'}`,
        ...analysis
      ].join('\n');

      return {
        llmContent: `Base64操作结果:\n\n${summary}\n\n最终结果:\n${result}${operationHistory.length > 1 ? '\n\n操作历史:\n' + operationHistory.join('\n') : ''}`,
        returnDisplay: `**Base64操作结果**\n\n${summary}\n\n**最终结果**:\n\`\`\`\n${result}\`\`\`${operationHistory.length > 1 ? '\n\n**操作历史**:\n' + operationHistory.map(h => `- ${h}`).join('\n') : ''}`,
      };
    } catch (error) {
      return {
        llmContent: `Base64操作失败: ${error instanceof Error ? error.message : String(error)}`,
        returnDisplay: `❌ **Base64操作失败**\n\n${error instanceof Error ? error.message : String(error)}`,
        error: {
          message: error instanceof Error ? error.message : String(error),
        },
      };
    }
  }

  private analyzeResult(result: string): string[] {
    const analysis: string[] = [];

    // 检测是否是Base64编码
    if (/^[A-Za-z0-9+/]*={0,2}$/.test(result)) {
      analysis.push('检测: 可能是Base64编码');
    }

    // 检测是否是十六进制
    if (/^[0-9a-fA-F]+$/.test(result)) {
      analysis.push('检测: 可能是十六进制');
    }

    // 检测是否是URL
    if (result.startsWith('http://') || result.startsWith('https://')) {
      analysis.push('检测: 包含URL');
    }

    // 检测是否是JSON
    try {
      JSON.parse(result);
      analysis.push('检测: 有效的JSON格式');
    } catch {
      // 不是JSON
    }

    // 检测常见flag格式
    if (/flag\{.*\}/i.test(result)) {
      analysis.push('🚩 检测: 包含CTF flag格式');
    }

    // 检测是否包含可见ASCII字符
    const printableChars = result.match(/[\x20-\x7E]/g);
    if (printableChars) {
      const printableRatio = printableChars.length / result.length;
      analysis.push(`可打印字符比例: ${(printableRatio * 100).toFixed(1)}%`);
    }

    return analysis;
  }
}

export class Base64Tool extends HackerToolBase<Base64Params, ToolResult> {
  constructor() {
    super(
      'base64',
      'Base64编解码工具',
      'Base64编码和解码工具，支持多次迭代和URL安全模式，常用于CTF题目',
      HackerToolCategory.CtfSpecific,
      {
        type: 'object',
        properties: {
          data: {
            type: 'string',
            description: '要编码或解码的数据',
          },
          operation: {
            type: 'string',
            enum: ['encode', 'decode'],
            description: '操作类型：编码或解码',
          },
          url_safe: {
            type: 'boolean',
            description: '是否使用URL安全的Base64（用-和_替换+和/）',
          },
          iterations: {
            type: 'number',
            minimum: 1,
            maximum: 10,
            description: '迭代次数（多次编码或解码）',
          },
        },
        required: ['data', 'operation'],
      },
    );
  }

  protected createInvocation(params: Base64Params) {
    return new Base64Invocation(params);
  }
}