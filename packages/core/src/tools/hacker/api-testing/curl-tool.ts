/**
 * @license
 * Copyright 2025 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import { BaseToolInvocation, ToolResult } from '../../tools.js';
import { HackerToolBase, HackerToolCategory } from '../hacker-tool-base.js';
import { spawn } from 'node:child_process';

interface CurlParams {
  url: string;
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH' | 'HEAD' | 'OPTIONS';
  headers?: Record<string, string>;
  data?: string;
  follow_redirects?: boolean;
  timeout?: number;
  verbose?: boolean;
  include_headers?: boolean;
  user_agent?: string;
}

class CurlInvocation extends BaseToolInvocation<CurlParams, ToolResult> {
  getDescription(): string {
    const { url, method, headers } = this.params;
    const headerCount = headers ? Object.keys(headers).length : 0;
    return `执行HTTP请求: ${method || 'GET'} ${url} (头部: ${headerCount}个)`;
  }

  async execute(
    signal: AbortSignal,
    updateOutput?: (output: string) => void,
  ): Promise<ToolResult> {
    const { 
      url, 
      method = 'GET', 
      headers, 
      data, 
      follow_redirects = true,
      timeout = 30,
      verbose = false,
      include_headers = true,
      user_agent = 'VulnIndex-CLI/1.0'
    } = this.params;

    try {
      // 构建curl命令
      const args = [];
      
      // 设置请求方法
      if (method !== 'GET') {
        args.push('-X', method);
      }
      
      // 设置超时
      args.push('--max-time', timeout.toString());
      
      // 设置User-Agent
      args.push('-A', user_agent);
      
      // 是否跟随重定向
      if (follow_redirects) {
        args.push('-L');
      }
      
      // 是否包含响应头
      if (include_headers) {
        args.push('-i');
      }
      
      // 详细输出
      if (verbose) {
        args.push('-v');
      }
      
      // 添加自定义头部
      if (headers) {
        for (const [key, value] of Object.entries(headers)) {
          args.push('-H', `${key}: ${value}`);
        }
      }
      
      // 添加数据（POST、PUT等）
      if (data) {
        args.push('-d', data);
      }
      
      // 添加URL
      args.push(url);

      const child = spawn('curl', args);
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
            reject(new Error(`curl命令失败，退出码: ${code}\n错误信息: ${stderr}`));
          }
        });

        child.on('error', reject);

        signal.addEventListener('abort', () => {
          child.kill();
          reject(new Error('HTTP请求被取消'));
        });
      });

      // 解析响应
      const responseInfo = this.parseResponse(stdout, stderr, verbose);

      return {
        llmContent: `HTTP请求结果:\n请求: ${method} ${url}\n\n${responseInfo.summary}\n\n响应内容:\n${responseInfo.body}`,
        returnDisplay: `**HTTP请求结果**\n\n**请求**: \`${method} ${url}\`\n\n${responseInfo.summary}\n\n**响应内容**:\n\`\`\`\n${responseInfo.body}\`\`\``,
      };
    } catch (error) {
      return {
        llmContent: `HTTP请求失败: ${error instanceof Error ? error.message : String(error)}`,
        returnDisplay: `❌ **HTTP请求失败**\n\n${error instanceof Error ? error.message : String(error)}`,
        error: {
          message: error instanceof Error ? error.message : String(error),
        },
      };
    }
  }

  private parseResponse(stdout: string, stderr: string, verbose: boolean) {
    let headers = '';
    let body = '';
    let summary = '';

    if (stdout.includes('\r\n\r\n') || stdout.includes('\n\n')) {
      // 分离头部和主体
      const separator = stdout.includes('\r\n\r\n') ? '\r\n\r\n' : '\n\n';
      const parts = stdout.split(separator, 2);
      headers = parts[0];
      body = parts[1] || '';
    } else {
      body = stdout;
    }

    // 提取状态码
    const statusMatch = headers.match(/HTTP\/[\d.]+\s+(\d+)/);
    const statusCode = statusMatch ? statusMatch[1] : '未知';

    // 提取内容类型
    const contentTypeMatch = headers.match(/content-type:\s*([^\r\n]+)/i);
    const contentType = contentTypeMatch ? contentTypeMatch[1] : '未知';

    // 提取内容长度
    const contentLengthMatch = headers.match(/content-length:\s*(\d+)/i);
    const contentLength = contentLengthMatch ? contentLengthMatch[1] : '未知';

    summary = `**状态码**: ${statusCode}\n**内容类型**: ${contentType}\n**内容长度**: ${contentLength}`;

    if (verbose && stderr) {
      summary += `\n\n**详细信息**:\n\`\`\`\n${stderr}\`\`\``;
    }

    return {
      summary,
      headers,
      body: body.substring(0, 5000) + (body.length > 5000 ? '\n...(响应内容过长，已截断)' : ''),
    };
  }
}

export class CurlTool extends HackerToolBase<CurlParams, ToolResult> {
  constructor() {
    super(
      'curl',
      'HTTP请求工具',
      '使用curl发送HTTP请求，支持各种HTTP方法、头部和数据',
      HackerToolCategory.ApiTesting,
      {
        type: 'object',
        properties: {
          url: {
            type: 'string',
            description: '目标URL',
          },
          method: {
            type: 'string',
            enum: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'HEAD', 'OPTIONS'],
            description: 'HTTP请求方法',
          },
          headers: {
            type: 'object',
            additionalProperties: { type: 'string' },
            description: '自定义HTTP头部',
          },
          data: {
            type: 'string',
            description: '请求数据（用于POST、PUT等）',
          },
          follow_redirects: {
            type: 'boolean',
            description: '是否跟随重定向',
          },
          timeout: {
            type: 'number',
            description: '请求超时时间（秒）',
          },
          verbose: {
            type: 'boolean',
            description: '是否输出详细信息',
          },
          include_headers: {
            type: 'boolean',
            description: '是否在输出中包含响应头',
          },
          user_agent: {
            type: 'string',
            description: '自定义User-Agent',
          },
        },
        required: ['url'],
      },
    );
  }

  protected createInvocation(params: CurlParams) {
    return new CurlInvocation(params);
  }
}