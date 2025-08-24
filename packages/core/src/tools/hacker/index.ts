/**
 * @license
 * Copyright 2025 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import { HackerToolBase, HackerToolCategory } from './hacker-tool-base.js';

// Network Security Tools
import { NmapTool } from './network-security/nmap-tool.js';

// Web Application Tools  
import { SqlmapTool } from './web-application/sqlmap-tool.js';

// Cloud Security Tools
import { AwsEnumTool } from './cloud-security/aws-enum-tool.js';

// Binary Analysis Tools
import { StringsTool } from './binary-analysis/strings-tool.js';

// API Testing Tools
import { CurlTool } from './api-testing/curl-tool.js';

// CTF Specific Tools
import { Base64Tool } from './ctf-specific/base64-tool.js';

// Information Gathering Tools
import { WhoisTool } from './information/whois-tool.js';

// Other Tools
import { HashTool } from './other/hash-tool.js';

/**
 * Hacker工具注册表实现
 */
export class HackerToolRegistry {
  private tools: Map<string, HackerToolBase<any, any>> = new Map();
  private toolsByCategory: Map<HackerToolCategory, HackerToolBase<any, any>[]> = new Map();

  constructor() {
    this.initializeTools();
  }

  private initializeTools(): void {
    // 创建工具实例
    const tools = [
      // 网络安全工具
      new NmapTool(),
      
      // Web应用工具
      new SqlmapTool(),
      
      // 云安全工具
      new AwsEnumTool(),
      
      // 二进制分析工具
      new StringsTool(),
      
      // API测试工具
      new CurlTool(),
      
      // CTF专用工具
      new Base64Tool(),
      
      // 信息收集工具
      new WhoisTool(),
      
      // 其他工具
      new HashTool(),
    ];

    // 注册所有工具
    for (const tool of tools) {
      this.registerHackerTool(tool);
    }
  }

  /**
   * 注册Hacker工具
   */
  registerHackerTool(tool: HackerToolBase<any, any>): void {
    this.tools.set(tool.name, tool);
    
    // 按类别分组
    const category = tool.getCategory();
    if (!this.toolsByCategory.has(category)) {
      this.toolsByCategory.set(category, []);
    }
    this.toolsByCategory.get(category)!.push(tool);
  }

  /**
   * 根据类别获取工具列表
   */
  getToolsByCategory(category: HackerToolCategory): HackerToolBase<any, any>[] {
    return this.toolsByCategory.get(category) || [];
  }

  /**
   * 获取所有Hacker工具
   */
  getAllHackerTools(): HackerToolBase<any, any>[] {
    return Array.from(this.tools.values()).sort((a, b) => a.displayName.localeCompare(b.displayName));
  }

  /**
   * 根据名称获取工具
   */
  getToolByName(name: string): HackerToolBase<any, any> | undefined {
    return this.tools.get(name);
  }

  /**
   * 获取所有类别
   */
  getAllCategories(): HackerToolCategory[] {
    return Array.from(this.toolsByCategory.keys()).sort();
  }

  /**
   * 获取工具统计信息
   */
  getToolStats(): { total: number; byCategory: Record<string, number> } {
    const byCategory: Record<string, number> = {};
    
    for (const [category, tools] of this.toolsByCategory.entries()) {
      byCategory[category] = tools.length;
    }

    return {
      total: this.tools.size,
      byCategory,
    };
  }

  /**
   * 搜索工具
   */
  searchTools(query: string): HackerToolBase<any, any>[] {
    const lowerQuery = query.toLowerCase();
    return this.getAllHackerTools().filter(tool => 
      tool.name.toLowerCase().includes(lowerQuery) ||
      tool.displayName.toLowerCase().includes(lowerQuery) ||
      tool.description.toLowerCase().includes(lowerQuery) ||
      tool.getCategory().toLowerCase().includes(lowerQuery)
    );
  }
}

// 导出所有工具类型
export {
  HackerToolBase,
  HackerToolCategory,
  
  // Network Security
  NmapTool,
  
  // Web Application
  SqlmapTool,
  
  // Cloud Security
  AwsEnumTool,
  
  // Binary Analysis
  StringsTool,
  
  // API Testing
  CurlTool,
  
  // CTF Specific
  Base64Tool,
  
  // Information Gathering
  WhoisTool,
  
  // Other
  HashTool,
};

// 创建全局实例
export const hackerToolRegistry = new HackerToolRegistry();