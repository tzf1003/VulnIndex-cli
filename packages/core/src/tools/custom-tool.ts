/**
 * @license
 * Copyright 2025 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  BaseDeclarativeTool,
  BaseToolInvocation,
  ToolResult,
  Kind,
} from './tools.js';
import { Config } from '../config/config.js';
import { CustomToolManager, CustomToolConfig } from '../config/custom-tool-manager.js';
import { spawn } from 'node:child_process';
import { FunctionDeclaration } from '@google/genai';

interface CustomToolParams {
  toolId: string;
  templateName: string;
  parameters: Record<string, any>;
}

class CustomToolInvocation extends BaseToolInvocation<CustomToolParams, ToolResult> {
  constructor(
    private readonly config: Config,
    private readonly toolManager: CustomToolManager,
    params: CustomToolParams,
  ) {
    super(params);
  }

  getDescription(): string {
    const toolConfig = this.toolManager.getToolConfig(this.params.toolId);
    const template = toolConfig?.templates.find(t => t.name === this.params.templateName);
    return `执行 ${toolConfig?.name} - ${template?.description || this.params.templateName}`;
  }

  async execute(
    signal: AbortSignal,
    updateOutput?: (output: string) => void,
  ): Promise<ToolResult> {
    const { toolId, templateName, parameters } = this.params;
    
    // 获取工具配置
    const toolConfig = this.toolManager.getToolConfig(toolId);
    if (!toolConfig) {
      return {
        kind: Kind.Error,
        text: `工具配置不存在: ${toolId}`,
      };
    }

    // 验证参数
    const validation = this.toolManager.validateParameters(toolId, parameters);
    if (!validation.valid) {
      return {
        kind: Kind.Error,
        text: `参数验证失败:\n${validation.errors.join('\n')}`,
      };
    }

    // 检查工具是否已安装
    const isInstalled = await this.toolManager.isToolInstalled(toolId);
    if (!isInstalled) {
      return {
        kind: Kind.Error,
        text: `工具 ${toolConfig.name} 未安装。请使用 /tools install ${toolId} 安装该工具。`,
      };
    }

    try {
      // 构建执行命令
      const command = this.toolManager.buildToolCommand(toolId, templateName, parameters);
      
      updateOutput?.(`正在执行: ${command}\n`);

      // 执行命令
      const result = await this.executeCommand(command, signal, updateOutput);
      
      return {
        kind: Kind.Success,
        text: result.stdout,
        stderr: result.stderr,
        exitCode: result.exitCode,
      };
    } catch (error) {
      return {
        kind: Kind.Error,
        text: `工具执行失败: ${error instanceof Error ? error.message : String(error)}`,
      };
    }
  }

  private async executeCommand(
    command: string,
    signal: AbortSignal,
    updateOutput?: (output: string) => void,
  ): Promise<{ stdout: string; stderr: string; exitCode: number }> {
    return new Promise((resolve, reject) => {
      const child = spawn(command, [], { 
        shell: true,
        cwd: this.config.getWorkingDir(),
      });

      let stdout = '';
      let stderr = '';

      // 处理取消信号
      const onAbort = () => {
        child.kill();
        reject(new Error('工具执行被取消'));
      };

      if (signal.aborted) {
        child.kill();
        reject(new Error('工具执行被取消'));
        return;
      }

      signal.addEventListener('abort', onAbort);

      child.stdout?.on('data', (data) => {
        const output = data.toString();
        stdout += output;
        updateOutput?.(output);
      });

      child.stderr?.on('data', (data) => {
        const output = data.toString();
        stderr += output;
        updateOutput?.(output);
      });

      child.on('close', (code) => {
        signal.removeEventListener('abort', onAbort);
        resolve({
          stdout,
          stderr,
          exitCode: code || 0,
        });
      });

      child.on('error', (error) => {
        signal.removeEventListener('abort', onAbort);
        reject(error);
      });
    });
  }
}

export class CustomTool extends BaseDeclarativeTool<CustomToolParams, ToolResult> {
  static override readonly Name = 'custom-tool';

  constructor(
    private readonly config: Config,
    private readonly toolManager: CustomToolManager,
    private readonly toolConfig: CustomToolConfig,
  ) {
    super();
  }

  override getFunctionDeclaration(): FunctionDeclaration {
    // 动态生成参数定义
    const properties: Record<string, any> = {
      toolId: {
        type: 'string',
        description: '工具ID',
      },
      templateName: {
        type: 'string',
        description: '使用的模板名称',
        enum: this.toolConfig.templates.map(t => t.name),
      },
      parameters: {
        type: 'object',
        description: '工具参数',
        properties: {},
        required: [],
      },
    };

    // 根据工具配置生成参数定义
    for (const param of this.toolConfig.parameters) {
      const paramDef: any = {
        description: param.description,
      };

      switch (param.type) {
        case 'string':
          paramDef.type = 'string';
          if (param.options) {
            paramDef.enum = param.options.map(opt => opt.value);
          }
          break;
        case 'number':
          paramDef.type = 'number';
          break;
        case 'boolean':
          paramDef.type = 'boolean';
          break;
        case 'select':
          paramDef.type = 'string';
          if (param.options) {
            paramDef.enum = param.options.map(opt => opt.value);
          }
          break;
      }

      if (param.default !== undefined) {
        paramDef.default = param.default;
      }

      properties.parameters.properties[param.name] = paramDef;
      
      if (param.required) {
        properties.parameters.required.push(param.name);
      }
    }

    return {
      name: `custom_tool_${this.toolConfig.id}`,
      description: `${this.toolConfig.name} - ${this.toolConfig.description}`,
      parameters: {
        type: 'object',
        properties,
        required: ['toolId', 'templateName', 'parameters'],
      },
    };
  }

  override createInvocation(params: CustomToolParams) {
    // 确保toolId正确
    params.toolId = this.toolConfig.id;
    return new CustomToolInvocation(this.config, this.toolManager, params);
  }
}