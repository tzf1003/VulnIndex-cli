/**
 * @license
 * Copyright 2025 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import { BaseToolInvocation, ToolResult } from '../../tools.js';
import { HackerToolBase, HackerToolCategory } from '../hacker-tool-base.js';
import { spawn } from 'node:child_process';

interface SqlmapParams {
  url: string;
  method?: 'GET' | 'POST';
  data?: string;
  headers?: Record<string, string>;
  level?: number;
  risk?: number;
  technique?: string;
  batch?: boolean;
}

class SqlmapInvocation extends BaseToolInvocation<SqlmapParams, ToolResult> {
  getDescription(): string {
    const { url, method, level, risk } = this.params;
    return `执行SQLMap SQL注入测试: URL=${url}, 方法=${method || 'GET'}, 级别=${level || 1}, 风险=${risk || 1}`;
  }

  async execute(
    signal: AbortSignal,
    updateOutput?: (output: string) => void,
  ): Promise<ToolResult> {
    const { url, method = 'GET', data, headers, level = 1, risk = 1, technique, batch = true } = this.params;

    // 构建sqlmap命令
    const args = ['-u', url];

    // 设置请求方法和数据
    if (method === 'POST' && data) {
      args.push('--data', data);
    }

    // 设置请求头
    if (headers) {
      for (const [key, value] of Object.entries(headers)) {
        args.push('--header', `${key}: ${value}`);
      }
    }

    // 设置级别和风险
    args.push('--level', level.toString());
    args.push('--risk', risk.toString());

    // 设置技术
    if (technique) {
      args.push('--technique', technique);
    }

    // 批处理模式
    if (batch) {
      args.push('--batch');
    }

    try {
      const child = spawn('sqlmap', args);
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
            reject(new Error(`SQLMap命令失败，退出码: ${code}\n错误信息: ${stderr}`));
          }
        });

        child.on('error', reject);

        signal.addEventListener('abort', () => {
          child.kill();
          reject(new Error('SQLMap扫描被取消'));
        });
      });

      return {
        llmContent: `SQLMap扫描结果:\n\n${stdout}`,
        returnDisplay: `**SQLMap扫描结果**\n\n\`\`\`\n${stdout}\`\`\``,
      };
    } catch (error) {
      return {
        llmContent: `SQLMap扫描失败: ${error instanceof Error ? error.message : String(error)}`,
        returnDisplay: `❌ **SQLMap扫描失败**\n\n${error instanceof Error ? error.message : String(error)}`,
        error: {
          message: error instanceof Error ? error.message : String(error),
        },
      };
    }
  }
}

export class SqlmapTool extends HackerToolBase<SqlmapParams, ToolResult> {
  constructor() {
    super(
      'sqlmap',
      'SQLMap SQL注入检测',
      '使用SQLMap自动检测和利用SQL注入漏洞',
      HackerToolCategory.WebApplication,
      {
        type: 'object',
        properties: {
          url: {
            type: 'string',
            description: '目标URL地址',
          },
          method: {
            type: 'string',
            enum: ['GET', 'POST'],
            description: 'HTTP请求方法',
          },
          data: {
            type: 'string',
            description: 'POST数据（当method为POST时使用）',
          },
          headers: {
            type: 'object',
            additionalProperties: { type: 'string' },
            description: '自定义HTTP头',
          },
          level: {
            type: 'number',
            minimum: 1,
            maximum: 5,
            description: '检测级别（1-5）',
          },
          risk: {
            type: 'number',
            minimum: 1,
            maximum: 3,
            description: '风险级别（1-3）',
          },
          technique: {
            type: 'string',
            description: '注入技术，如 "BEUSTQ"',
          },
          batch: {
            type: 'boolean',
            description: '批处理模式，不需要用户交互',
          },
        },
        required: ['url'],
      },
    );
  }

  protected createInvocation(params: SqlmapParams) {
    return new SqlmapInvocation(params);
  }
}