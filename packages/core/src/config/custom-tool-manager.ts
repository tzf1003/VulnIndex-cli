/**
 * @license
 * Copyright 2025 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import * as fs from 'node:fs/promises';
import * as path from 'node:path';
import { Config } from './config.js';

// 工具配置类型定义
export interface ToolCategory {
  id: string;
  name: string;
  description: string;
  icon?: string;
  priority?: number;
}

export interface ToolParameter {
  name: string;
  type: 'string' | 'number' | 'boolean' | 'select';
  required?: boolean;
  default?: any;
  description: string;
  options?: Array<{ value: string; label: string }>;
}

export interface ToolTemplate {
  name: string;
  description: string;
  command: string;
  example?: string;
}

export interface ToolInstallMethod {
  method: 'download' | 'package' | 'manual';
  url?: string;
  installer?: boolean;
  commands?: string[];
  postInstall?: string;
}

export interface ToolExecutable {
  command: string;
  checkCommand: string;
  installMethods: Record<string, ToolInstallMethod>;
}

export interface CustomToolConfig {
  id: string;
  name: string;
  version: string;
  category: string;
  description: string;
  homepage?: string;
  executable: ToolExecutable;
  parameters: ToolParameter[];
  templates: ToolTemplate[];
}

export interface ToolRegistryConfig {
  version: string;
  description?: string;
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
    configPath: string;
  }>;
}

export class CustomToolManager {
  private readonly configDir: string;
  private registry: ToolRegistryConfig | null = null;
  private toolConfigs: Map<string, CustomToolConfig> = new Map();
  private categories: Map<string, ToolCategory> = new Map();

  constructor(private readonly config: Config) {
    // 如果在开发环境或项目目录中有配置文件，使用项目目录
    // 否则回退到全局配置目录
    const projectConfigDir = path.join(
      this.config.getTargetDir(),
      'packages/core/src/config/custom-tools'
    );
    
    // 优先使用项目目录中的配置文件（用于示例和开发）
    // 但在生产环境中，应该使用全局配置目录
    this.configDir = projectConfigDir;
  }

  /**
   * 初始化工具管理器，加载配置文件
   */
  async initialize(): Promise<void> {
    try {
      await this.loadRegistry();
      await this.loadCategories();
      await this.loadToolConfigs();
    } catch (error) {
      console.error('初始化自定义工具管理器失败:', error);
      throw error;
    }
  }

  /**
   * 加载工具注册表
   */
  private async loadRegistry(): Promise<void> {
    const registryPath = path.join(this.configDir, 'registry.json');
    try {
      const content = await fs.readFile(registryPath, 'utf-8');
      this.registry = JSON.parse(content);
    } catch (error) {
      console.error('加载工具注册表失败:', error);
      throw new Error('无法加载工具注册表');
    }
  }

  /**
   * 加载分类配置
   */
  private async loadCategories(): Promise<void> {
    if (!this.registry) return;

    const categoriesDir = path.join(this.configDir, 'categories');
    
    for (const categoryInfo of this.registry.categories) {
      if (!categoryInfo.enabled) continue;

      try {
        const categoryFile = path.join(categoriesDir, `${categoryInfo.id}.json`);
        const content = await fs.readFile(categoryFile, 'utf-8');
        const categoryData = JSON.parse(content);
        this.categories.set(categoryInfo.id, categoryData.category);
      } catch (error) {
        console.warn(`加载分类配置失败: ${categoryInfo.id}`, error);
      }
    }
  }

  /**
   * 加载工具配置
   */
  private async loadToolConfigs(): Promise<void> {
    if (!this.registry) return;

    for (const toolInfo of this.registry.tools) {
      if (!toolInfo.enabled) continue;

      try {
        const toolConfigPath = path.join(this.configDir, toolInfo.configPath);
        const content = await fs.readFile(toolConfigPath, 'utf-8');
        const toolData = JSON.parse(content);
        this.toolConfigs.set(toolInfo.id, toolData.tool);
      } catch (error) {
        console.warn(`加载工具配置失败: ${toolInfo.id}`, error);
      }
    }
  }

  /**
   * 获取所有可用的工具分类
   */
  getCategories(): ToolCategory[] {
    return Array.from(this.categories.values());
  }

  /**
   * 根据分类ID获取工具列表
   */
  getToolsByCategory(categoryId: string): CustomToolConfig[] {
    return Array.from(this.toolConfigs.values()).filter(
      tool => tool.category === categoryId
    );
  }

  /**
   * 获取所有可用工具
   */
  getAllTools(): CustomToolConfig[] {
    return Array.from(this.toolConfigs.values());
  }

  /**
   * 根据工具ID获取工具配置
   */
  getToolConfig(toolId: string): CustomToolConfig | undefined {
    return this.toolConfigs.get(toolId);
  }

  /**
   * 检查工具是否已安装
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
   * 添加新工具配置
   */
  async addTool(toolConfig: CustomToolConfig): Promise<void> {
    if (!this.registry) {
      throw new Error('工具注册表未加载');
    }

    // 保存工具配置文件
    const toolConfigPath = path.join(this.configDir, 'tools', `${toolConfig.id}.json`);
    const toolData = { tool: toolConfig };
    await fs.writeFile(toolConfigPath, JSON.stringify(toolData, null, 2));

    // 更新注册表
    const existingToolIndex = this.registry.tools.findIndex(t => t.id === toolConfig.id);
    const toolEntry = {
      id: toolConfig.id,
      category: toolConfig.category,
      enabled: true,
      configPath: `tools/${toolConfig.id}.json`
    };

    if (existingToolIndex >= 0) {
      this.registry.tools[existingToolIndex] = toolEntry;
    } else {
      this.registry.tools.push(toolEntry);
    }

    // 保存更新后的注册表
    const registryPath = path.join(this.configDir, 'registry.json');
    await fs.writeFile(registryPath, JSON.stringify(this.registry, null, 2));

    // 更新内存中的配置
    this.toolConfigs.set(toolConfig.id, toolConfig);
  }

  /**
   * 删除工具配置
   */
  async removeTool(toolId: string): Promise<void> {
    if (!this.registry) {
      throw new Error('工具注册表未加载');
    }

    // 从注册表中移除
    this.registry.tools = this.registry.tools.filter(t => t.id !== toolId);

    // 保存更新后的注册表
    const registryPath = path.join(this.configDir, 'registry.json');
    await fs.writeFile(registryPath, JSON.stringify(this.registry, null, 2));

    // 删除工具配置文件
    const toolConfigPath = path.join(this.configDir, 'tools', `${toolId}.json`);
    try {
      await fs.unlink(toolConfigPath);
    } catch (error) {
      console.warn(`删除工具配置文件失败: ${toolId}`, error);
    }

    // 从内存中移除
    this.toolConfigs.delete(toolId);
  }

  /**
   * 启用/禁用工具
   */
  async toggleTool(toolId: string, enabled: boolean): Promise<void> {
    if (!this.registry) {
      throw new Error('工具注册表未加载');
    }

    const toolIndex = this.registry.tools.findIndex(t => t.id === toolId);
    if (toolIndex >= 0) {
      this.registry.tools[toolIndex].enabled = enabled;
      
      // 保存更新后的注册表
      const registryPath = path.join(this.configDir, 'registry.json');
      await fs.writeFile(registryPath, JSON.stringify(this.registry, null, 2));
    }
  }

  /**
   * 构建工具执行命令
   */
  buildToolCommand(toolId: string, templateName: string, parameters: Record<string, any>): string {
    const toolConfig = this.getToolConfig(toolId);
    if (!toolConfig) {
      throw new Error(`工具配置不存在: ${toolId}`);
    }

    const template = toolConfig.templates.find(t => t.name === templateName);
    if (!template) {
      throw new Error(`模板不存在: ${templateName}`);
    }

    let command = template.command;
    
    // 替换参数占位符
    for (const [key, value] of Object.entries(parameters)) {
      const placeholder = `{${key}}`;
      command = command.replace(new RegExp(placeholder, 'g'), String(value));
    }

    return command;
  }

  /**
   * 验证工具参数
   */
  validateParameters(toolId: string, parameters: Record<string, any>): { valid: boolean; errors: string[] } {
    const toolConfig = this.getToolConfig(toolId);
    if (!toolConfig) {
      return { valid: false, errors: [`工具配置不存在: ${toolId}`] };
    }

    const errors: string[] = [];

    for (const param of toolConfig.parameters) {
      const value = parameters[param.name];

      // 检查必填参数
      if (param.required && (value === undefined || value === '')) {
        errors.push(`参数 ${param.name} 是必填的`);
        continue;
      }

      // 检查参数类型
      if (value !== undefined) {
        switch (param.type) {
          case 'number':
            if (typeof value !== 'number' && isNaN(Number(value))) {
              errors.push(`参数 ${param.name} 必须是数字`);
            }
            break;
          case 'boolean':
            if (typeof value !== 'boolean') {
              errors.push(`参数 ${param.name} 必须是布尔值`);
            }
            break;
          case 'select':
            if (param.options && !param.options.some(opt => opt.value === value)) {
              errors.push(`参数 ${param.name} 的值无效`);
            }
            break;
        }
      }
    }

    return { valid: errors.length === 0, errors };
  }
}