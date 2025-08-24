/**
 * @license
 * Copyright 2025 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import { BaseToolInvocation, ToolResult } from '../../tools.js';
import { HackerToolBase, HackerToolCategory } from '../hacker-tool-base.js';
import { spawn } from 'node:child_process';

interface AwsEnumParams {
  profile?: string;
  region?: string;
  service: 'ec2' | 's3' | 'iam' | 'lambda' | 'rds' | 'all';
  output_format?: 'json' | 'table' | 'text';
}

class AwsEnumInvocation extends BaseToolInvocation<AwsEnumParams, ToolResult> {
  getDescription(): string {
    const { service, profile, region } = this.params;
    return `AWS资源枚举: 服务=${service}, 配置=${profile || 'default'}, 区域=${region || 'default'}`;
  }

  async execute(
    signal: AbortSignal,
    updateOutput?: (output: string) => void,
  ): Promise<ToolResult> {
    const { profile, region, service, output_format = 'json' } = this.params;

    try {
      const results: string[] = [];
      
      if (service === 'all') {
        // 枚举所有服务
        const services = ['ec2', 's3', 'iam', 'lambda', 'rds'];
        for (const svc of services) {
          const result = await this.enumerateService(svc, profile, region, output_format, signal, updateOutput);
          results.push(`\n=== ${svc.toUpperCase()} ===\n${result}`);
        }
      } else {
        const result = await this.enumerateService(service, profile, region, output_format, signal, updateOutput);
        results.push(result);
      }

      const output = results.join('\n');
      return {
        llmContent: `AWS资源枚举结果:\n\n${output}`,
        returnDisplay: `**AWS资源枚举结果**\n\n\`\`\`json\n${output}\`\`\``,
      };
    } catch (error) {
      return {
        llmContent: `AWS枚举失败: ${error instanceof Error ? error.message : String(error)}`,
        returnDisplay: `❌ **AWS枚举失败**\n\n${error instanceof Error ? error.message : String(error)}`,
        error: {
          message: error instanceof Error ? error.message : String(error),
        },
      };
    }
  }

  private async enumerateService(
    service: string,
    profile?: string,
    region?: string,
    outputFormat: string = 'json',
    signal?: AbortSignal,
    updateOutput?: (output: string) => void,
  ): Promise<string> {
    const args = ['aws'];
    
    if (profile) {
      args.push('--profile', profile);
    }
    
    if (region) {
      args.push('--region', region);
    }

    args.push('--output', outputFormat);

    // 根据服务类型添加具体命令
    switch (service) {
      case 'ec2':
        args.push('ec2', 'describe-instances');
        break;
      case 's3':
        args.push('s3api', 'list-buckets');
        break;
      case 'iam':
        args.push('iam', 'list-users');
        break;
      case 'lambda':
        args.push('lambda', 'list-functions');
        break;
      case 'rds':
        args.push('rds', 'describe-db-instances');
        break;
      default:
        throw new Error(`不支持的服务类型: ${service}`);
    }

    return new Promise((resolve, reject) => {
      const child = spawn('aws', args.slice(1)); // 去掉 'aws' 因为它是命令本身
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

      child.on('close', (code) => {
        if (code === 0) {
          resolve(stdout);
        } else {
          reject(new Error(`AWS CLI命令失败，退出码: ${code}\n错误信息: ${stderr}`));
        }
      });

      child.on('error', reject);

      signal?.addEventListener('abort', () => {
        child.kill();
        reject(new Error('AWS枚举被取消'));
      });
    });
  }
}

export class AwsEnumTool extends HackerToolBase<AwsEnumParams, ToolResult> {
  constructor() {
    super(
      'aws_enum',
      'AWS资源枚举',
      '枚举AWS账户中的资源，包括EC2、S3、IAM、Lambda、RDS等服务',
      HackerToolCategory.CloudSecurity,
      {
        type: 'object',
        properties: {
          profile: {
            type: 'string',
            description: 'AWS配置文件名称',
          },
          region: {
            type: 'string',
            description: 'AWS区域',
          },
          service: {
            type: 'string',
            enum: ['ec2', 's3', 'iam', 'lambda', 'rds', 'all'],
            description: '要枚举的AWS服务',
          },
          output_format: {
            type: 'string',
            enum: ['json', 'table', 'text'],
            description: '输出格式',
          },
        },
        required: ['service'],
      },
    );
  }

  protected createInvocation(params: AwsEnumParams) {
    return new AwsEnumInvocation(params);
  }
}