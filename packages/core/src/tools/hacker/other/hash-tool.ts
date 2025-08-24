/**
 * @license
 * Copyright 2025 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import { BaseToolInvocation, ToolResult } from '../../tools.js';
import { HackerToolBase, HackerToolCategory } from '../hacker-tool-base.js';
import { createHash, createHmac } from 'node:crypto';
import { readFileSync, existsSync } from 'node:fs';

interface HashParams {
  input: string;
  input_type: 'text' | 'file';
  algorithms?: string[];
  hmac_key?: string;
}

class HashInvocation extends BaseToolInvocation<HashParams, ToolResult> {
  getDescription(): string {
    const { input, input_type, algorithms = ['md5', 'sha1', 'sha256'] } = this.params;
    const preview = input_type === 'text' 
      ? (input.length > 50 ? `${input.substring(0, 50)}...` : input)
      : input;
    return `计算哈希值: ${input_type === 'file' ? '文件' : '文本'}=${preview}, 算法=[${algorithms.join(', ')}]`;
  }

  async execute(
    _signal: AbortSignal,
    _updateOutput?: (output: string) => void,
  ): Promise<ToolResult> {
    const { input, input_type, algorithms = ['md5', 'sha1', 'sha256'], hmac_key } = this.params;

    try {
      let data: Buffer;
      
      if (input_type === 'file') {
        if (!existsSync(input)) {
          throw new Error(`文件不存在: ${input}`);
        }
        data = readFileSync(input);
      } else {
        data = Buffer.from(input, 'utf8');
      }

      const results: Array<{ algorithm: string; hash: string }> = [];
      const supportedAlgorithms = ['md5', 'sha1', 'sha224', 'sha256', 'sha384', 'sha512', 'blake2b512', 'blake2s256'];

      for (const algorithm of algorithms) {
        if (!supportedAlgorithms.includes(algorithm.toLowerCase())) {
          results.push({
            algorithm,
            hash: `❌ 不支持的算法: ${algorithm}`,
          });
          continue;
        }

        try {
          let hash: string;
          
          if (hmac_key) {
            // 使用HMAC
            const hmac = createHmac(algorithm, hmac_key);
            hmac.update(data);
            hash = hmac.digest('hex');
          } else {
            // 使用普通哈希
            const hasher = createHash(algorithm);
            hasher.update(data);
            hash = hasher.digest('hex');
          }

          results.push({
            algorithm: algorithm.toUpperCase(),
            hash,
          });
        } catch (error) {
          results.push({
            algorithm,
            hash: `❌ 错误: ${error instanceof Error ? error.message : String(error)}`,
          });
        }
      }

      // 构建输出
      const summary = [
        `输入类型: ${input_type === 'file' ? '文件' : '文本'}`,
        `输入${input_type === 'file' ? '路径' : '内容'}: ${input_type === 'file' ? input : (input.length > 100 ? input.substring(0, 100) + '...' : input)}`,
        `数据大小: ${data.length} 字节`,
        `算法数量: ${results.length}`,
        hmac_key ? `HMAC密钥: ${hmac_key.length > 20 ? hmac_key.substring(0, 20) + '...' : hmac_key}` : null,
      ].filter(Boolean).join('\n');

      const hashResults = results.map(r => `**${r.algorithm}**: \`${r.hash}\``).join('\n');

      // 分析是否为常见哈希值
      const analysis = this.analyzeHashes(results);

      return {
        llmContent: `哈希计算结果:\n\n${summary}\n\n哈希值:\n${results.map(r => `${r.algorithm}: ${r.hash}`).join('\n')}${analysis ? '\n\n分析:\n' + analysis : ''}`,
        returnDisplay: `**哈希计算结果**\n\n${summary}\n\n**哈希值**:\n${hashResults}${analysis ? '\n\n**分析**:\n' + analysis : ''}`,
      };
    } catch (error) {
      return {
        llmContent: `哈希计算失败: ${error instanceof Error ? error.message : String(error)}`,
        returnDisplay: `❌ **哈希计算失败**\n\n${error instanceof Error ? error.message : String(error)}`,
        error: {
          message: error instanceof Error ? error.message : String(error),
        },
      };
    }
  }

  private analyzeHashes(results: Array<{ algorithm: string; hash: string }>): string {
    const analysis: string[] = [];

    for (const result of results) {
      const { algorithm, hash } = result;
      
      if (hash.startsWith('❌')) {
        continue;
      }

      // 检查哈希长度是否符合算法标准
      const expectedLengths: Record<string, number> = {
        'MD5': 32,
        'SHA1': 40,
        'SHA224': 56,
        'SHA256': 64,
        'SHA384': 96,
        'SHA512': 128,
      };

      const expectedLength = expectedLengths[algorithm];
      if (expectedLength && hash.length !== expectedLength) {
        analysis.push(`⚠️  ${algorithm} 哈希长度异常 (期望${expectedLength}位，实际${hash.length}位)`);
      }

      // 检查是否为空数据的哈希
      const emptyHashes: Record<string, string> = {
        'MD5': 'd41d8cd98f00b204e9800998ecf8427e',
        'SHA1': 'da39a3ee5e6b4b0d3255bfef95601890afd80709',
        'SHA256': 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
      };

      if (emptyHashes[algorithm] === hash) {
        analysis.push(`📝 ${algorithm} 是空数据的哈希值`);
      }

      // 检查是否包含重复模式
      if (/(.{2})\1{3,}/.test(hash)) {
        analysis.push(`🔄 ${algorithm} 包含重复模式，可能不是随机数据`);
      }

      // 检查是否全为同一字符
      if (/^(.)\1+$/.test(hash)) {
        analysis.push(`⚠️  ${algorithm} 哈希值全为同一字符，数据可能异常`);
      }
    }

    return analysis.join('\n');
  }
}

export class HashTool extends HackerToolBase<HashParams, ToolResult> {
  constructor() {
    super(
      'hash',
      '哈希计算工具',
      '计算文本或文件的各种哈希值，支持MD5、SHA系列等算法，可用于完整性验证',
      HackerToolCategory.Other,
      {
        type: 'object',
        properties: {
          input: {
            type: 'string',
            description: '输入数据（文本内容或文件路径）',
          },
          input_type: {
            type: 'string',
            enum: ['text', 'file'],
            description: '输入类型：text为文本，file为文件路径',
          },
          algorithms: {
            type: 'array',
            items: {
              type: 'string',
              enum: ['md5', 'sha1', 'sha224', 'sha256', 'sha384', 'sha512', 'blake2b512', 'blake2s256'],
            },
            description: '要使用的哈希算法列表',
          },
          hmac_key: {
            type: 'string',
            description: 'HMAC密钥（如果需要计算HMAC）',
          },
        },
        required: ['input', 'input_type'],
      },
    );
  }

  protected createInvocation(params: HashParams) {
    return new HashInvocation(params);
  }
}