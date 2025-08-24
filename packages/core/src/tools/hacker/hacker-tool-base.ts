/**
 * @license
 * Copyright 2025 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import { BaseDeclarativeTool, ToolResult, Kind } from '../tools.js';

/**
 * Hacker工具的类别枚举
 */
export enum HackerToolCategory {
  NetworkSecurity = '网络安全工具',
  WebApplication = 'Web应用工具',
  CloudSecurity = '云安全工具',
  BinaryAnalysis = '二进制分析工具',
  ApiTesting = 'API测试工具',
  CtfSpecific = 'CTF专用工具',
  Information = '信息收集工具',
  Other = '其他工具',
}

/**
 * Hacker工具的基类
 */
export abstract class HackerToolBase<
  TParams extends object,
  TResult extends ToolResult,
> extends BaseDeclarativeTool<TParams, TResult> {
  constructor(
    name: string,
    displayName: string,
    description: string,
    readonly category: HackerToolCategory,
    parameterSchema: unknown,
    isOutputMarkdown: boolean = true,
    canUpdateOutput: boolean = false,
  ) {
    // 所有Hacker工具都归类为Other类型，通过category来区分具体类别
    super(
      `hacker_${name}`,
      displayName,
      `[${category}] ${description}`,
      Kind.Other,
      parameterSchema,
      isOutputMarkdown,
      canUpdateOutput,
    );
  }

  /**
   * 获取工具类别
   */
  getCategory(): HackerToolCategory {
    return this.category;
  }

  /**
   * 获取工具的完整描述，包含类别信息
   */
  getFullDescription(): string {
    return `${this.description}\n\n类别: ${this.category}`;
  }
}

/**
 * Hacker工具注册表接口
 */
export interface HackerToolRegistry {
  /**
   * 根据类别获取工具列表
   */
  getToolsByCategory(category: HackerToolCategory): HackerToolBase<any, any>[];

  /**
   * 获取所有Hacker工具
   */
  getAllHackerTools(): HackerToolBase<any, any>[];

  /**
   * 注册Hacker工具
   */
  registerHackerTool(tool: HackerToolBase<any, any>): void;
}