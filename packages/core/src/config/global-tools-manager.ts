/**
 * @license
 * Copyright 2025 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import * as fs from 'node:fs/promises';
import * as path from 'node:path';
import { Storage } from './storage.js';
import { Config } from './config.js';

// 工具后端服务配置
export interface ToolsBackendConfig {
  url: string;
  username: string;
  password: string;
  timeout: number;
  enabled: boolean;
}

// 本地工具配置类型
export interface LocalToolConfig {
  id: string;
  name: string;
  version: string;
  category: string;
  description: string;
  homepage?: string;
  executable: {
    command: string;
    checkCommand: string;
    installMethods: Record<string, any>;
  };
  parameters: Array<{
    name: string;
    type: 'string' | 'number' | 'boolean' | 'select';
    required?: boolean;
    default?: any;
    description: string;
    options?: Array<{ value: string; label: string }>;
  }>;
  templates: Array<{
    name: string;
    description: string;
    command: string;
    example?: string;
  }>;
  source: 'local' | 'remote';
  installedAt?: string;
  lastUpdated?: string;
}

// 工具注册表结构
export interface ToolsRegistry {
  version: string;
  description?: string;
  backend?: ToolsBackendConfig;
  categories: Array<{
    id: string;
    name: string;
    description: string;
    enabled: boolean;
  }>;
  tools: Array<{
    id: string;
    category: string;
    enabled: boolean;
    source: 'local' | 'remote';
    configPath?: string;
    downloadUrl?: string;
  }>;
}

export class GlobalToolsManager {
  private readonly globalToolsDir: string;
  private readonly configPath: string;
  private readonly registryPath: string;
  private readonly categoriesDir: string;
  private readonly configsDir: string;
  
  private backendConfig: ToolsBackendConfig | null = null;
  private registry: ToolsRegistry | null = null;
  private toolConfigs: Map<string, LocalToolConfig> = new Map();

  constructor(private readonly config: Config) {
    this.globalToolsDir = Storage.getGlobalToolsDir();
    this.configPath = Storage.getGlobalToolsConfigPath();
    this.registryPath = Storage.getGlobalToolsRegistryPath();
    this.categoriesDir = Storage.getGlobalToolsCategoriesDir();
    this.configsDir = Storage.getGlobalToolsConfigsDir();
  }

  /**
   * 初始化全局工具管理器
   */
  async initialize(): Promise<void> {
    try {
      // 确保目录存在
      await this.ensureDirectoriesExist();
      
      // 加载配置
      await this.loadBackendConfig();
      await this.loadRegistry();
      await this.loadLocalToolConfigs();
    } catch (error) {
      console.error('初始化全局工具管理器失败:', error);
      throw error;
    }
  }

  /**
   * 确保必要目录存在
   */
  private async ensureDirectoriesExist(): Promise<void> {
    const directories = [
      this.globalToolsDir,
      this.categoriesDir,
      this.configsDir,
    ];

    for (const dir of directories) {
      try {
        await fs.mkdir(dir, { recursive: true });
      } catch (error) {
        console.warn(`创建目录失败: ${dir}`, error);
      }
    }
  }

  /**
   * 加载后端配置
   */
  private async loadBackendConfig(): Promise<void> {
    try {
      const content = await fs.readFile(this.configPath, 'utf-8');
      this.backendConfig = JSON.parse(content);
    } catch (error) {
      // 创建默认配置
      this.backendConfig = {
        url: 'http://localhost:5000',
        username: 'vulnindex',
        password: 'VulnIndex2024!',
        timeout: 30000,
        enabled: true,
      };
      
      await this.saveBackendConfig();
    }
  }

  /**
   * 保存后端配置
   */
  private async saveBackendConfig(): Promise<void> {
    if (!this.backendConfig) return;
    
    try {
      await fs.writeFile(
        this.configPath,
        JSON.stringify(this.backendConfig, null, 2),
        'utf-8'
      );
    } catch (error) {
      console.error('保存后端配置失败:', error);
    }
  }

  /**
   * 加载工具注册表
   */
  private async loadRegistry(): Promise<void> {
    try {
      const content = await fs.readFile(this.registryPath, 'utf-8');
      this.registry = JSON.parse(content);
    } catch (error) {
      // 创建默认注册表
      this.registry = {
        version: '1.0.0',
        description: '漏洞索隐全局工具注册表',
        backend: this.backendConfig || undefined,
        categories: [
          {
            id: 'network-security',
            name: '网络安全工具',
            description: '网络扫描、端口扫描、漏洞检测工具',
            enabled: true,
          },
          {
            id: 'web-application',
            name: 'Web应用工具',
            description: 'Web应用安全测试、漏洞扫描工具',
            enabled: true,
          },
          // ... 其他分类
        ],
        tools: [],
      };
      
      await this.saveRegistry();
    }
  }

  /**
   * 保存工具注册表
   */
  private async saveRegistry(): Promise<void> {
    if (!this.registry) return;
    
    try {
      await fs.writeFile(
        this.registryPath,
        JSON.stringify(this.registry, null, 2),
        'utf-8'
      );
    } catch (error) {
      console.error('保存工具注册表失败:', error);
    }
  }

  /**
   * 加载本地工具配置
   */
  private async loadLocalToolConfigs(): Promise<void> {
    if (!this.registry) return;

    for (const toolInfo of this.registry.tools) {
      if (toolInfo.source === 'local' && toolInfo.configPath) {
        try {
          const configPath = path.join(this.configsDir, toolInfo.configPath);
          const content = await fs.readFile(configPath, 'utf-8');
          const toolData = JSON.parse(content);
          this.toolConfigs.set(toolInfo.id, toolData.tool);
        } catch (error) {
          console.warn(`加载工具配置失败: ${toolInfo.id}`, error);
        }
      }
    }
  }

  /**
   * 获取后端配置
   */
  getBackendConfig(): ToolsBackendConfig | null {
    return this.backendConfig;
  }

  /**
   * 更新后端配置
   */
  async updateBackendConfig(config: Partial<ToolsBackendConfig>): Promise<void> {
    if (!this.backendConfig) return;
    
    this.backendConfig = { ...this.backendConfig, ...config };
    await this.saveBackendConfig();
    
    // 更新注册表中的后端配置
    if (this.registry) {
      this.registry.backend = this.backendConfig;
      await this.saveRegistry();
    }
  }

  /**
   * 获取远程工具列表
   */
  async getRemoteTools(): Promise<any[]> {
    if (!this.backendConfig?.enabled || !this.backendConfig.url) {
      throw new Error('后端服务未配置或未启用');
    }

    try {
      const response = await fetch(`${this.backendConfig.url}/api/tools`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
        signal: AbortSignal.timeout(this.backendConfig.timeout || 30000),
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const result = await response.json();
      
      if (result.success) {
        return result.data;
      } else {
        throw new Error(result.error || '获取远程工具列表失败');
      }
    } catch (error) {
      console.error('获取远程工具列表失败:', error);
      throw error;
    }
  }

  /**
   * 下载远程工具配置
   */
  async downloadTool(toolId: string): Promise<boolean> {
    if (!this.backendConfig?.enabled || !this.backendConfig.url) {
      throw new Error('后端服务未配置或未启用');
    }

    try {
      const response = await fetch(`${this.backendConfig.url}/api/tools/${toolId}/config`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
        signal: AbortSignal.timeout(this.backendConfig.timeout || 30000),
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const result = await response.json();
      
      if (result.success) {
        const toolConfig = result.data.tool;
        
        // 保存工具配置到本地
        const configPath = path.join(this.configsDir, `${toolId}.json`);
        await fs.writeFile(configPath, JSON.stringify(result.data, null, 2), 'utf-8');
        
        // 更新注册表
        if (this.registry) {
          const existingIndex = this.registry.tools.findIndex(t => t.id === toolId);
          const toolEntry = {
            id: toolId,
            category: toolConfig.category,
            enabled: true,
            source: 'remote' as const,
            configPath: `${toolId}.json`,
          };

          if (existingIndex >= 0) {
            this.registry.tools[existingIndex] = toolEntry;
          } else {
            this.registry.tools.push(toolEntry);
          }

          await this.saveRegistry();
        }

        // 更新内存中的配置
        toolConfig.source = 'remote';
        toolConfig.installedAt = new Date().toISOString();
        this.toolConfigs.set(toolId, toolConfig);

        console.log(`工具 ${toolId} 下载成功`);
        return true;
      } else {
        throw new Error(result.error || '下载工具配置失败');
      }
    } catch (error) {
      console.error(`下载工具 ${toolId} 失败:`, error);
      throw error;
    }
  }

  /**
   * 删除本地工具
   */
  async removeTool(toolId: string): Promise<boolean> {
    try {
      // 从注册表中移除
      if (this.registry) {
        this.registry.tools = this.registry.tools.filter(t => t.id !== toolId);
        await this.saveRegistry();
      }

      // 删除配置文件
      const configPath = path.join(this.configsDir, `${toolId}.json`);
      try {
        await fs.unlink(configPath);
      } catch (error) {
        console.warn(`删除工具配置文件失败: ${toolId}`, error);
      }

      // 从内存中移除
      this.toolConfigs.delete(toolId);

      console.log(`工具 ${toolId} 删除成功`);
      return true;
    } catch (error) {
      console.error(`删除工具 ${toolId} 失败:`, error);
      return false;
    }
  }

  /**
   * 获取所有本地工具
   */
  getAllLocalTools(): LocalToolConfig[] {
    return Array.from(this.toolConfigs.values());
  }

  /**
   * 获取工具配置
   */
  getToolConfig(toolId: string): LocalToolConfig | undefined {
    return this.toolConfigs.get(toolId);
  }

  /**
   * 按分类获取工具
   */
  getToolsByCategory(categoryId: string): LocalToolConfig[] {
    return Array.from(this.toolConfigs.values()).filter(
      tool => tool.category === categoryId
    );
  }

  /**
   * 搜索工具
   */
  searchTools(query: string): LocalToolConfig[] {
    const searchTerm = query.toLowerCase();
    return Array.from(this.toolConfigs.values()).filter(
      tool =>
        tool.name.toLowerCase().includes(searchTerm) ||
        tool.description.toLowerCase().includes(searchTerm) ||
        tool.category.toLowerCase().includes(searchTerm)
    );
  }

  /**
   * 同步远程工具列表
   */
  async syncRemoteTools(): Promise<{ added: string[]; updated: string[]; errors: string[] }> {
    const result = {
      added: [] as string[],
      updated: [] as string[],
      errors: [] as string[],
    };

    try {
      const remoteTools = await this.getRemoteTools();
      
      for (const remoteTool of remoteTools) {
        try {
          const existingTool = this.toolConfigs.get(remoteTool.id);
          
          if (!existingTool) {
            // 新工具，下载
            await this.downloadTool(remoteTool.id);
            result.added.push(remoteTool.id);
          } else if (existingTool.source === 'remote') {
            // 检查是否需要更新
            if (existingTool.version !== remoteTool.version) {
              await this.downloadTool(remoteTool.id);
              result.updated.push(remoteTool.id);
            }
          }
        } catch (error) {
          console.error(`同步工具 ${remoteTool.id} 失败:`, error);
          result.errors.push(`${remoteTool.id}: ${error instanceof Error ? error.message : String(error)}`);
        }
      }
    } catch (error) {
      console.error('同步远程工具列表失败:', error);
      result.errors.push(`同步失败: ${error instanceof Error ? error.message : String(error)}`);
    }

    return result;
  }

  /**
   * 检查工具是否已安装在系统中
   */
  async isToolInstalled(toolId: string): Promise<boolean> {
    const toolConfig = this.getToolConfig(toolId);
    if (!toolConfig) return false;

    try {
      const { spawn } = await import('node:child_process');
      const { checkCommand } = toolConfig.executable;
      
      return new Promise((resolve) => {
        const child = spawn(checkCommand, [], { shell: true });
        child.on('close', (code) => {
          resolve(code === 0);
        });
        child.on('error', () => {
          resolve(false);
        });
      });
    } catch {
      return false;
    }
  }

  /**
   * 获取统计信息
   */
  getStats(): {
    totalTools: number;
    localTools: number;
    remoteTools: number;
    categories: number;
    enabledTools: number;
  } {
    const tools = Array.from(this.toolConfigs.values());
    const categories = this.registry?.categories || [];
    
    return {
      totalTools: tools.length,
      localTools: tools.filter(t => t.source === 'local').length,
      remoteTools: tools.filter(t => t.source === 'remote').length,
      categories: categories.length,
      enabledTools: this.registry?.tools.filter(t => t.enabled).length || 0,
    };
  }
}