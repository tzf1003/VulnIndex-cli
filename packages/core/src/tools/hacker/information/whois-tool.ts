/**
 * @license
 * Copyright 2025 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import { BaseToolInvocation, ToolResult } from '../../tools.js';
import { HackerToolBase, HackerToolCategory } from '../hacker-tool-base.js';
import { spawn } from 'node:child_process';

interface WhoisParams {
  target: string;
  server?: string;
  follow_referrals?: boolean;
}

class WhoisInvocation extends BaseToolInvocation<WhoisParams, ToolResult> {
  getDescription(): string {
    const { target, server } = this.params;
    return `WHOIS查询: 目标=${target}${server ? `, 服务器=${server}` : ''}`;
  }

  async execute(
    signal: AbortSignal,
    updateOutput?: (output: string) => void,
  ): Promise<ToolResult> {
    const { target, server, follow_referrals = true } = this.params;

    try {
      // 构建whois命令
      const args = [];
      
      // 指定whois服务器
      if (server) {
        args.push('-h', server);
      }
      
      // 是否跟随引用
      if (!follow_referrals) {
        args.push('-H');
      }
      
      args.push(target);

      const child = spawn('whois', args);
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
            reject(new Error(`whois命令失败，退出码: ${code}\n错误信息: ${stderr}`));
          }
        });

        child.on('error', reject);

        signal.addEventListener('abort', () => {
          child.kill();
          reject(new Error('WHOIS查询被取消'));
        });
      });

      // 解析whois信息
      const parsedInfo = this.parseWhoisInfo(stdout);

      return {
        llmContent: `WHOIS查询结果 (${target}):\n\n${stdout}\n\n解析信息:\n${parsedInfo}`,
        returnDisplay: `**WHOIS查询结果** (${target})\n\n${parsedInfo}\n\n**完整信息**:\n\`\`\`\n${stdout}\`\`\``,
      };
    } catch (error) {
      return {
        llmContent: `WHOIS查询失败: ${error instanceof Error ? error.message : String(error)}`,
        returnDisplay: `❌ **WHOIS查询失败**\n\n${error instanceof Error ? error.message : String(error)}`,
        error: {
          message: error instanceof Error ? error.message : String(error),
        },
      };
    }
  }

  private parseWhoisInfo(whoisData: string): string {
    const info: string[] = [];
    const lines = whoisData.split('\n');

    // 提取关键信息
    const keyFields = [
      { key: 'Domain Name:', label: '域名' },
      { key: 'Registrar:', label: '注册商' },
      { key: 'Creation Date:', label: '创建日期' },
      { key: 'Updated Date:', label: '更新日期' },
      { key: 'Expiry Date:', label: '过期日期' },
      { key: 'Registry Expiry Date:', label: '注册局过期日期' },
      { key: 'Registrant Organization:', label: '注册机构' },
      { key: 'Registrant Country:', label: '注册国家' },
      { key: 'Admin Email:', label: '管理员邮箱' },
      { key: 'Tech Email:', label: '技术联系邮箱' },
      { key: 'Name Server:', label: '名称服务器' },
      { key: 'Status:', label: '状态' },
    ];

    const nameServers: string[] = [];
    const statuses: string[] = [];

    for (const line of lines) {
      const trimmedLine = line.trim();
      
      for (const field of keyFields) {
        if (trimmedLine.toLowerCase().startsWith(field.key.toLowerCase())) {
          const value = trimmedLine.substring(field.key.length).trim();
          
          if (field.key === 'Name Server:') {
            nameServers.push(value);
          } else if (field.key === 'Status:') {
            statuses.push(value);
          } else if (value) {
            info.push(`**${field.label}**: ${value}`);
          }
        }
      }
    }

    // 添加名称服务器
    if (nameServers.length > 0) {
      info.push(`**名称服务器**: \n${nameServers.map(ns => `  - ${ns}`).join('\n')}`);
    }

    // 添加状态信息
    if (statuses.length > 0) {
      info.push(`**状态**: \n${statuses.map(status => `  - ${status}`).join('\n')}`);
    }

    // 如果没有解析到信息，返回原始数据的前几行
    if (info.length === 0) {
      const firstLines = lines.slice(0, 10).filter(line => line.trim()).join('\n');
      return firstLines || '无法解析WHOIS信息';
    }

    return info.join('\n');
  }
}

export class WhoisTool extends HackerToolBase<WhoisParams, ToolResult> {
  constructor() {
    super(
      'whois',
      'WHOIS域名查询',
      '查询域名、IP地址的WHOIS注册信息，包括注册商、创建日期、过期日期等',
      HackerToolCategory.Information,
      {
        type: 'object',
        properties: {
          target: {
            type: 'string',
            description: '要查询的域名或IP地址',
          },
          server: {
            type: 'string',
            description: '指定WHOIS服务器',
          },
          follow_referrals: {
            type: 'boolean',
            description: '是否跟随引用到其他WHOIS服务器',
          },
        },
        required: ['target'],
      },
    );
  }

  protected createInvocation(params: WhoisParams) {
    return new WhoisInvocation(params);
  }
}