/**
 * @license
 * Copyright 2025 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import { BaseToolInvocation, ToolResult } from '../../tools.js';
import { HackerToolBase, HackerToolCategory } from '../hacker-tool-base.js';
import { spawn } from 'node:child_process';

interface NmapParams {
  target: string;
  ports?: string;
  scan_type?: 'tcp' | 'udp' | 'syn' | 'connect' | 'ack' | 'version';
  options?: string[];
}

class NmapInvocation extends BaseToolInvocation<NmapParams, ToolResult> {
  getDescription(): string {
    const { target, ports, scan_type, options } = this.params;
    return `执行Nmap扫描: 目标=${target}, 端口=${ports || '默认'}, 扫描类型=${scan_type || 'tcp'}, 附加选项=${options?.join(' ') || '无'}`;
  }

  async execute(
    signal: AbortSignal,
    updateOutput?: (output: string) => void,
  ): Promise<ToolResult> {
    const { target, ports, scan_type = 'tcp', options = [] } = this.params;

    // 构建nmap命令
    const args = [];

    // 根据扫描类型添加参数
    switch (scan_type) {
      case 'syn':
        args.push('-sS');
        break;
      case 'tcp':
        args.push('-sT');
        break;
      case 'udp':
        args.push('-sU');
        break;
      case 'connect':
        args.push('-sT');
        break;
      case 'ack':
        args.push('-sA');
        break;
      case 'version':
        args.push('-sV');
        break;
    }

    // 添加端口范围
    if (ports) {
      args.push('-p', ports);
    }

    // 添加其他选项
    args.push(...options);
    
    // 添加目标
    args.push(target);

    try {
      const child = spawn('nmap', args);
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
            reject(new Error(`Nmap命令失败，退出码: ${code}\n错误信息: ${stderr}`));
          }
        });

        child.on('error', reject);

        signal.addEventListener('abort', () => {
          child.kill();
          reject(new Error('Nmap扫描被取消'));
        });
      });

      return {
        llmContent: `Nmap扫描结果:\n\n${stdout}`,
        returnDisplay: `**Nmap扫描结果**\n\n\`\`\`\n${stdout}\`\`\``,
      };
    } catch (error) {
      return {
        llmContent: `Nmap扫描失败: ${error instanceof Error ? error.message : String(error)}`,
        returnDisplay: `❌ **Nmap扫描失败**\n\n${error instanceof Error ? error.message : String(error)}`,
        error: {
          message: error instanceof Error ? error.message : String(error),
        },
      };
    }
  }
}

export class NmapTool extends HackerToolBase<NmapParams, ToolResult> {
  constructor() {
    super(
      'nmap',
      'Nmap端口扫描',
      '使用Nmap进行网络端口扫描，支持多种扫描类型和选项配置',
      HackerToolCategory.NetworkSecurity,
      {
        type: 'object',
        properties: {
          target: {
            type: 'string',
            description: '扫描目标（IP地址、域名或IP范围）',
          },
          ports: {
            type: 'string',
            description: '端口范围，如 "80,443" 或 "1-1000"',
          },
          scan_type: {
            type: 'string',
            enum: ['tcp', 'udp', 'syn', 'connect', 'ack', 'version'],
            description: '扫描类型',
          },
          options: {
            type: 'array',
            items: { type: 'string' },
            description: '额外的Nmap选项，如 ["-O", "-A"]',
          },
        },
        required: ['target'],
      },
    );
  }

  protected createInvocation(params: NmapParams) {
    return new NmapInvocation(params);
  }
}