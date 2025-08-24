/**
 * @license
 * Copyright 2025 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import { BaseToolInvocation, ToolResult } from '../../tools.js';
import { HackerToolBase, HackerToolCategory } from '../hacker-tool-base.js';
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';

interface StringsParams {
  file_path: string;
  min_length?: number;
  encoding?: 'ascii' | 'unicode' | 'both';
  print_offset?: boolean;
  grep_pattern?: string;
}

class StringsInvocation extends BaseToolInvocation<StringsParams, ToolResult> {
  getDescription(): string {
    const { file_path, min_length, encoding, grep_pattern } = this.params;
    return `提取二进制文件字符串: 文件=${file_path}, 最小长度=${min_length || 4}, 编码=${encoding || 'ascii'}, 过滤=${grep_pattern || '无'}`;
  }

  async execute(
    signal: AbortSignal,
    updateOutput?: (output: string) => void,
  ): Promise<ToolResult> {
    const { file_path, min_length = 4, encoding = 'ascii', print_offset = false, grep_pattern } = this.params;

    // 检查文件是否存在
    if (!existsSync(file_path)) {
      return {
        llmContent: `文件不存在: ${file_path}`,
        returnDisplay: `❌ **文件不存在**: ${file_path}`,
        error: {
          message: `文件不存在: ${file_path}`,
        },
      };
    }

    try {
      // 构建strings命令
      const args = [];
      
      // 设置最小字符串长度
      args.push('-n', min_length.toString());
      
      // 设置编码
      switch (encoding) {
        case 'unicode':
          args.push('-u');
          break;
        case 'both':
          args.push('-a');
          break;
        default:
          // ascii是默认的，不需要额外参数
          break;
      }
      
      // 是否打印偏移量
      if (print_offset) {
        args.push('-t', 'x');
      }
      
      args.push(file_path);

      const child = spawn('strings', args);
      let stdout = '';
      let stderr = '';

      child.stdout.on('data', (data) => {
        const output = data.toString();
        stdout += output;
        updateOutput?.(output);
      });

      child.stderr.on('data', (data) => {
        stderr += data.toString();
      });

      await new Promise<void>((resolve, reject) => {
        child.on('close', (code) => {
          if (code === 0) {
            resolve();
          } else {
            reject(new Error(`strings命令失败，退出码: ${code}\n错误信息: ${stderr}`));
          }
        });

        child.on('error', reject);

        signal.addEventListener('abort', () => {
          child.kill();
          reject(new Error('字符串提取被取消'));
        });
      });

      // 如果有grep模式，则过滤结果
      let filteredOutput = stdout;
      if (grep_pattern && stdout) {
        const lines = stdout.split('\n');
        const regex = new RegExp(grep_pattern, 'i');
        const filteredLines = lines.filter(line => regex.test(line));
        filteredOutput = filteredLines.join('\n');
      }

      return {
        llmContent: `字符串提取结果 (${file_path}):\n\n${filteredOutput}`,
        returnDisplay: `**字符串提取结果** (${file_path})\n\n\`\`\`\n${filteredOutput}\`\`\``,
      };
    } catch (error) {
      return {
        llmContent: `字符串提取失败: ${error instanceof Error ? error.message : String(error)}`,
        returnDisplay: `❌ **字符串提取失败**\n\n${error instanceof Error ? error.message : String(error)}`,
        error: {
          message: error instanceof Error ? error.message : String(error),
        },
      };
    }
  }
}

export class StringsTool extends HackerToolBase<StringsParams, ToolResult> {
  constructor() {
    super(
      'strings',
      '二进制字符串提取',
      '从二进制文件中提取可打印字符串，支持不同编码和过滤',
      HackerToolCategory.BinaryAnalysis,
      {
        type: 'object',
        properties: {
          file_path: {
            type: 'string',
            description: '要分析的二进制文件路径',
          },
          min_length: {
            type: 'number',
            minimum: 1,
            description: '最小字符串长度，默认为4',
          },
          encoding: {
            type: 'string',
            enum: ['ascii', 'unicode', 'both'],
            description: '字符编码类型',
          },
          print_offset: {
            type: 'boolean',
            description: '是否打印字符串在文件中的偏移量',
          },
          grep_pattern: {
            type: 'string',
            description: '过滤字符串的正则表达式模式',
          },
        },
        required: ['file_path'],
      },
    );
  }

  protected createInvocation(params: StringsParams) {
    return new StringsInvocation(params);
  }
}