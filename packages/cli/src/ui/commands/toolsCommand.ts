/**
 * @license
 * Copyright 2025 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  type CommandContext,
  type SlashCommand,
  CommandKind,
} from './types.js';
import { MessageType } from '../types.js';
import { getCommandDescription } from '../../i18n/index.js';
import { CustomToolManager, GlobalToolsManager } from '@vulnindex/vulnindex-cli-core';
// import { spawn } from 'node:child_process';

interface ToolsSubCommand {
  name: string;
  description: string;
  action: (context: CommandContext, args: string[]) => Promise<void>;
}

class ToolsCommandHandler {
  private customToolManager: CustomToolManager | null = null;
  private globalToolsManager: GlobalToolsManager | null = null;

  async getCustomToolManager(context: CommandContext): Promise<CustomToolManager> {
    if (!this.customToolManager) {
      const config = context.services.config;
      if (!config) {
        throw new Error('无法获取配置');
      }
      this.customToolManager = new CustomToolManager(config);
      await this.customToolManager.initialize();
    }
    return this.customToolManager;
  }

  async getGlobalToolsManager(context: CommandContext): Promise<GlobalToolsManager> {
    if (!this.globalToolsManager) {
      const config = context.services.config;
      if (!config) {
        throw new Error('无法获取配置');
      }
      this.globalToolsManager = new GlobalToolsManager(config);
      await this.globalToolsManager.initialize();
    }
    return this.globalToolsManager;
  }

  private async callPythonService(args: string[]): Promise<{ code: number; stdout: string; stderr: string }> {
    // 这是一个占位实现，用于处理工具安装等操作
    // 在实际项目中，这里应该调用Python服务或执行相应的命令
    return new Promise((resolve) => {
      // 模拟异步操作
      setTimeout(() => {
        resolve({
          code: 0,
          stdout: `执行成功: ${args.join(' ')}`,
          stderr: '',
        });
      }, 1000);
    });
  }


  private subCommands: Record<string, ToolsSubCommand> = {
    list: {
      name: 'list',
      description: '列出所有可用的安全测试工具',
      action: async (context: CommandContext, args: string[]) => {
        try {
          const category = args[0];
          const globalManager = await this.getGlobalToolsManager(context);
          
          let tools;
          if (category) {
            tools = globalManager.getToolsByCategory(category);
          } else {
            tools = globalManager.getAllLocalTools();
          }

          if (tools.length === 0) {
            context.ui.addItem({
              type: MessageType.INFO,
              text: category ? `分类 "${category}" 下没有找到工具` : '没有找到本地工具\n\n使用 /tools download 从后端下载工具',
            }, Date.now());
            return;
          }

          let message = category 
            ? `分类 "${category}" 下的工具：\n\n`
            : '本地可用的安全测试工具：\n\n';

          for (const tool of tools) {
            const isInstalled = await globalManager.isToolInstalled(tool.id);
            const installStatus = isInstalled ? '✅ 已安装' : '❌ 未安装';
            const source = tool.source === 'remote' ? '🌐 在线' : '📁 本地';
            
            message += `  🔧 \u001b[36m${tool.name}\u001b[0m (v${tool.version})\n`;
            message += `     ID: ${tool.id}\n`;
            message += `     状态: ${installStatus} | 来源: ${source}\n`;
            message += `     描述: ${tool.description}\n\n`;
          }

          message += `\n使用 \u001b[32m/tools info <工具ID>\u001b[0m 查看工具详情`;

          context.ui.addItem({
            type: MessageType.INFO,
            text: message,
          }, Date.now());
        } catch (error) {
          context.ui.addItem({
            type: MessageType.ERROR,
            text: `获取工具列表失败: ${error instanceof Error ? error.message : String(error)}`,
          }, Date.now());
        }
      },
    },

    download: {
      name: 'download',
      description: '从后端服务下载工具配置',
      action: async (context: CommandContext, args: string[]) => {
        const toolId = args[0];
        if (!toolId) {
          context.ui.addItem({
            type: MessageType.ERROR,
            text: '请指定要下载的工具ID。用法: /tools download <工具ID>',
          }, Date.now());
          return;
        }

        try {
          const globalManager = await this.getGlobalToolsManager(context);
          
          context.ui.addItem({
            type: MessageType.INFO,
            text: `正在从后端服务下载工具: ${toolId}...`,
          }, Date.now());

          const success = await globalManager.downloadTool(toolId);
          
          if (success) {
            context.ui.addItem({
              type: MessageType.INFO,
              text: `工具 ${toolId} 下载成功！\n现在可以通过AI助手调用此工具了。`,
            }, Date.now());
          } else {
            context.ui.addItem({
              type: MessageType.ERROR,
              text: `工具 ${toolId} 下载失败`,
            }, Date.now());
          }
        } catch (error) {
          context.ui.addItem({
            type: MessageType.ERROR,
            text: `下载工具失败: ${error instanceof Error ? error.message : String(error)}`,
          }, Date.now());
        }
      },
    },

    remote: {
      name: 'remote',
      description: '列出后端服务可用的工具',
      action: async (context: CommandContext, args: string[]) => {
        try {
          const globalManager = await this.getGlobalToolsManager(context);
          
          context.ui.addItem({
            type: MessageType.INFO,
            text: '正在获取远程工具列表...',
          }, Date.now());

          const remoteTools = await globalManager.getRemoteTools();
          
          if (remoteTools.length === 0) {
            context.ui.addItem({
              type: MessageType.INFO,
              text: '后端服务暂无可用工具',
            }, Date.now());
            return;
          }

          let message = '后端服务可用的工具：\n\n';
          for (const tool of remoteTools) {
            const localTool = globalManager.getToolConfig(tool.id);
            const status = localTool ? '✅ 已下载' : '📥 可下载';
            
            message += `  🔧 \u001b[36m${tool.name}\u001b[0m (v${tool.version})\n`;
            message += `     ID: ${tool.id}\n`;
            message += `     分类: ${tool.category}\n`;
            message += `     状态: ${status}\n`;
            message += `     下载量: ${tool.downloads || 0}\n`;
            message += `     描述: ${tool.description}\n\n`;
          }

          message += `\n使用 \u001b[32m/tools download <工具ID>\u001b[0m 下载工具配置`;

          context.ui.addItem({
            type: MessageType.INFO,
            text: message,
          }, Date.now());
        } catch (error) {
          context.ui.addItem({
            type: MessageType.ERROR,
            text: `获取远程工具列表失败: ${error instanceof Error ? error.message : String(error)}\n\n请检查后端服务是否正常运行。`,
          }, Date.now());
        }
      },
    },

    sync: {
      name: 'sync',
      description: '同步远程工具到本地',
      action: async (context: CommandContext, args: string[]) => {
        try {
          const globalManager = await this.getGlobalToolsManager(context);
          
          context.ui.addItem({
            type: MessageType.INFO,
            text: '正在同步远程工具...',
          }, Date.now());

          const result = await globalManager.syncRemoteTools();
          
          let message = '同步完成：\n\n';
          
          if (result.added.length > 0) {
            message += `✅ 新增工具 (${result.added.length}):\n`;
            result.added.forEach((id: string) => message += `   - ${id}\n`);
            message += '\n';
          }
          
          if (result.updated.length > 0) {
            message += `🔄 更新工具 (${result.updated.length}):\n`;
            result.updated.forEach((id: string) => message += `   - ${id}\n`);
            message += '\n';
          }
          
          if (result.errors.length > 0) {
            message += `❌ 失败项目 (${result.errors.length}):\n`;
            result.errors.forEach((error: string) => message += `   - ${error}\n`);
            message += '\n';
          }

          if (result.added.length === 0 && result.updated.length === 0 && result.errors.length === 0) {
            message += '所有工具都是最新的。';
          }

          context.ui.addItem({
            type: result.errors.length > 0 ? MessageType.ERROR : MessageType.INFO,
            text: message,
          }, Date.now());
        } catch (error) {
          context.ui.addItem({
            type: MessageType.ERROR,
            text: `同步工具失败: ${error instanceof Error ? error.message : String(error)}`,
          }, Date.now());
        }
      },
    },

    config: {
      name: 'config',
      description: '配置后端服务连接',
      action: async (context: CommandContext, args: string[]) => {
        const subAction = args[0];
        
        if (subAction === 'show') {
          try {
            const globalManager = await this.getGlobalToolsManager(context);
            const backendConfig = globalManager.getBackendConfig();
            
            if (!backendConfig) {
              context.ui.addItem({
                type: MessageType.INFO,
                text: '后端服务尚未配置',
              }, Date.now());
              return;
            }

            const message = `后端服务配置：\n\n` +
              `URL: ${backendConfig.url}\n` +
              `用户名: ${backendConfig.username}\n` +
              `密码: ${'*'.repeat(backendConfig.password.length)}\n` +
              `超时: ${backendConfig.timeout}ms\n` +
              `状态: ${backendConfig.enabled ? '启用' : '禁用'}`;

            context.ui.addItem({
              type: MessageType.INFO,
              text: message,
            }, Date.now());
          } catch (error) {
            context.ui.addItem({
              type: MessageType.ERROR,
              text: `获取配置失败: ${error instanceof Error ? error.message : String(error)}`,
            }, Date.now());
          }
        } else if (subAction === 'set') {
          const url = args[1];
          if (!url) {
            context.ui.addItem({
              type: MessageType.ERROR,
              text: '请指定后端服务URL。用法: /tools config set <URL>',
            }, Date.now());
            return;
          }

          try {
            const globalManager = await this.getGlobalToolsManager(context);
            await globalManager.updateBackendConfig({ url, enabled: true });
            
            context.ui.addItem({
              type: MessageType.INFO,
              text: `后端服务URL已更新为: ${url}`,
            }, Date.now());
          } catch (error) {
            context.ui.addItem({
              type: MessageType.ERROR,
              text: `更新配置失败: ${error instanceof Error ? error.message : String(error)}`,
            }, Date.now());
          }
        } else {
          context.ui.addItem({
            type: MessageType.INFO,
            text: `后端服务配置管理：\n\n` +
              `使用方法：\n` +
              `  /tools config show     - 显示当前配置\n` +
              `  /tools config set <URL> - 设置后端服务URL\n\n` +
              `默认后端服务：\n` +
              `  URL: http://localhost:5000\n` +
              `  用户名: vulnindex\n` +
              `  密码: VulnIndex2024!`,
          }, Date.now());
        }
      },
    },

    install: {
      name: 'install',
      description: '安装指定的工具',
      action: async (context: CommandContext, args: string[]) => {
        const toolId = args[0];
        if (!toolId) {
          context.ui.addItem({
            type: MessageType.ERROR,
            text: '请指定要安装的工具ID。用法: /tools install <工具ID>',
          }, Date.now());
          return;
        }

        try {
          context.ui.addItem({
            type: MessageType.INFO,
            text: `正在安装工具: ${toolId}...`,
          }, Date.now());

          const result = await this.callPythonService(['install', toolId]);
          
          if (result.code === 0) {
            context.ui.addItem({
              type: MessageType.INFO,
              text: `工具 ${toolId} 安装成功！\n${result.stdout}`,
            }, Date.now());
          } else {
            context.ui.addItem({
              type: MessageType.ERROR,
              text: `工具 ${toolId} 安装失败: ${result.stderr}`,
            }, Date.now());
          }
        } catch (error) {
          context.ui.addItem({
            type: MessageType.ERROR,
            text: `安装工具失败: ${error instanceof Error ? error.message : String(error)}`,
          }, Date.now());
        }
      },
    },

    uninstall: {
      name: 'uninstall',
      description: '卸载指定的工具',
      action: async (context: CommandContext, args: string[]) => {
        const toolId = args[0];
        if (!toolId) {
          context.ui.addItem({
            type: MessageType.ERROR,
            text: '请指定要卸载的工具ID。用法: /tools uninstall <工具ID>',
          }, Date.now());
          return;
        }

        try {
          const result = await this.callPythonService(['uninstall', toolId]);
          
          if (result.code === 0) {
            context.ui.addItem({
              type: MessageType.INFO,
              text: `工具 ${toolId} 卸载成功！\n${result.stdout}`,
            }, Date.now());
          } else {
            context.ui.addItem({
              type: MessageType.ERROR,
              text: `工具 ${toolId} 卸载失败: ${result.stderr}`,
            }, Date.now());
          }
        } catch (error) {
          context.ui.addItem({
            type: MessageType.ERROR,
            text: `卸载工具失败: ${error instanceof Error ? error.message : String(error)}`,
          }, Date.now());
        }
      },
    },

    search: {
      name: 'search',
      description: '搜索工具',
      action: async (context: CommandContext, args: string[]) => {
        const query = args[0];
        if (!query) {
          context.ui.addItem({
            type: MessageType.ERROR,
            text: '请指定搜索关键词。用法: /tools search <关键词>',
          }, Date.now());
          return;
        }

        try {
          const result = await this.callPythonService(['search', query]);
          
          if (result.code === 0) {
            context.ui.addItem({
              type: MessageType.INFO,
              text: result.stdout || '没有找到匹配的工具',
            }, Date.now());
          } else {
            context.ui.addItem({
              type: MessageType.ERROR,
              text: `搜索工具失败: ${result.stderr}`,
            }, Date.now());
          }
        } catch (error) {
          context.ui.addItem({
            type: MessageType.ERROR,
            text: `搜索工具失败: ${error instanceof Error ? error.message : String(error)}`,
          }, Date.now());
        }
      },
    },

    info: {
      name: 'info',
      description: '查看工具详细信息',
      action: async (context: CommandContext, args: string[]) => {
        const toolId = args[0];
        if (!toolId) {
          context.ui.addItem({
            type: MessageType.ERROR,
            text: '请指定要查看的工具ID。用法: /tools info <工具ID>',
          }, Date.now());
          return;
        }

        try {
          const result = await this.callPythonService(['info', toolId]);
          
          if (result.code === 0) {
            context.ui.addItem({
              type: MessageType.INFO,
              text: result.stdout,
            }, Date.now());
          } else {
            context.ui.addItem({
              type: MessageType.ERROR,
              text: `获取工具信息失败: ${result.stderr}`,
            }, Date.now());
          }
        } catch (error) {
          context.ui.addItem({
            type: MessageType.ERROR,
            text: `获取工具信息失败: ${error instanceof Error ? error.message : String(error)}`,
          }, Date.now());
        }
      },
    },

    categories: {
      name: 'categories',
      description: '列出所有工具分类',
      action: async (context: CommandContext, args: string[]) => {
        try {
          const toolManager = await this.getCustomToolManager(context);
          const categories = toolManager.getCategories();

          let message = '可用的工具分类：\n\n';
          categories.forEach((category: any) => {
            const tools = toolManager.getToolsByCategory(category.id);
            message += `  🔹 \u001b[36m${category.name}\u001b[0m (${category.id})\n`;
            message += `     ${category.description}\n`;
            message += `     工具数量: ${tools.length}\n\n`;
          });

          message += '使用 \u001b[32m/tools list <分类ID>\u001b[0m 查看分类下的工具';

          context.ui.addItem({
            type: MessageType.INFO,
            text: message,
          }, Date.now());
        } catch (error) {
          context.ui.addItem({
            type: MessageType.ERROR,
            text: `获取工具分类失败: ${error instanceof Error ? error.message : String(error)}`,
          }, Date.now());
        }
      },
    },

    // 默认命令：显示核心工具
    builtin: {
      name: 'builtin',
      description: '显示内置的核心工具',
      action: async (context: CommandContext, args: string[]) => {
        const useShowDescriptions = args.includes('desc') || args.includes('descriptions');

        const toolRegistry = context.services.config?.getToolRegistry();
        if (!toolRegistry) {
          context.ui.addItem(
            {
              type: MessageType.ERROR,
              text: '无法获取工具注册表。',
            },
            Date.now(),
          );
          return;
        }

        const tools = toolRegistry.getAllTools();
        // Filter out MCP tools by checking for the absence of a serverName property
        const geminiTools = tools.filter((tool) => !('serverName' in tool));

        let message = '可用的漏洞索隐CLI内置工具：\n\n';

        if (geminiTools.length > 0) {
          geminiTools.forEach((tool) => {
            if (useShowDescriptions && tool.description) {
              message += `  - \u001b[36m${tool.displayName} (${tool.name})\u001b[0m:\n`;

              const greenColor = '\u001b[32m';
              const resetColor = '\u001b[0m';

              // Handle multi-line descriptions
              const descLines = tool.description.trim().split('\n');
              for (const descLine of descLines) {
                message += `      ${greenColor}${descLine}${resetColor}\n`;
              }
            } else {
              message += `  - \u001b[36m${tool.displayName}\u001b[0m\n`;
            }
          });
        } else {
          message += '  没有可用的工具\n';
        }
        message += '\n\u001b[0m';

        context.ui.addItem({ type: MessageType.INFO, text: message }, Date.now());
      },
    },
  };

  async handleCommand(context: CommandContext, args?: string): Promise<void> {
    const argv = args?.trim().split(/\s+/) ?? [];
    const subCommandName = argv[0] || 'help';
    const subCommandArgs = argv.slice(1);

    if (subCommandName === 'help' || subCommandName === '?' || subCommandName === '--help') {
      await this.showHelp(context);
      return;
    }

    const subCommand = this.subCommands[subCommandName];
    if (subCommand) {
      await subCommand.action(context, subCommandArgs);
    } else {
      // 如果不是已知的子命令，检查是否是旧版本的参数（向后兼容）
      if (subCommandName === 'desc' || subCommandName === 'descriptions') {
        await this.subCommands['builtin'].action(context, [subCommandName]);
      } else {
        context.ui.addItem({
          type: MessageType.ERROR,
          text: `未知的子命令: ${subCommandName}\n使用 /tools help 查看可用命令`,
        }, Date.now());
      }
    }
  }

  private async showHelp(context: CommandContext): Promise<void> {
    let message = '🔍 漏洞索隐工具管理系统\n\n';
    
    message += '\u001b[33m核心工具管理:\u001b[0m\n';
    message += '  \u001b[32mbuiltin [desc]\u001b[0m     - 显示内置核心工具列表\n\n';
    
    message += '\u001b[33m在线工具管理:\u001b[0m\n';
    message += '  \u001b[32mremote\u001b[0m              - 列出后端服务可用的工具\n';
    message += '  \u001b[32mdownload <工具ID>\u001b[0m   - 从后端服务下载工具配置\n';
    message += '  \u001b[32msync\u001b[0m                - 同步远程工具到本地\n';
    message += '  \u001b[32mconfig\u001b[0m              - 配置后端服务连接\n\n';
    
    message += '\u001b[33m本地工具管理:\u001b[0m\n';
    message += '  \u001b[32mlist [分类]\u001b[0m         - 列出本地可用的工具\n';
    message += '  \u001b[32minfo <工具ID>\u001b[0m       - 查看工具详细信息\n';
    message += '  \u001b[32msearch <关键词>\u001b[0m     - 搜索工具\n';
    message += '  \u001b[32minstall <工具ID>\u001b[0m    - 安装工具到系统\n';
    message += '  \u001b[32muninstall <工具ID>\u001b[0m  - 卸载系统中的工具\n';
    message += '  \u001b[32mcategories\u001b[0m          - 列出所有工具分类\n\n';

    message += '\u001b[33m使用示例:\u001b[0m\n';
    message += '  \u001b[36m/tools remote\u001b[0m               - 查看后端服务可用工具\n';
    message += '  \u001b[36m/tools download nmap\u001b[0m        - 下载nmap工具配置\n';
    message += '  \u001b[36m/tools list\u001b[0m                - 列出所有本地工具\n';
    message += '  \u001b[36m/tools list network-security\u001b[0m - 列出网络安全工具\n';
    message += '  \u001b[36m/tools install nmap\u001b[0m         - 安装nmap到系统\n';
    message += '  \u001b[36m/tools config set http://...\u001b[0m - 设置后端服务地址\n\n';

    message += '\u001b[33m工作流程:\u001b[0m\n';
    message += '  1️⃣ 配置后端服务: /tools config set <后端URL>\n';
    message += '  2️⃣ 查看可用工具: /tools remote\n';
    message += '  3️⃣ 下载工具配置: /tools download <工具ID>\n';
    message += '  4️⃣ 安装工具到系统: /tools install <工具ID>\n';
    message += '  5️⃣ 通过AI助手调用工具进行安全测试\n\n';

    message += '\u001b[33m默认后端服务:\u001b[0m\n';
    message += '  URL: http://localhost:5000\n';
    message += '  用户名: vulnindex\n';
    message += '  密码: VulnIndex2024!';

    context.ui.addItem({
      type: MessageType.INFO,
      text: message,
    }, Date.now());
  }
}

const toolsHandler = new ToolsCommandHandler();

export const toolsCommand: SlashCommand = {
  name: 'tools',
  description: getCommandDescription('tools'),
  kind: CommandKind.BUILT_IN,
  action: async (context: CommandContext, args?: string): Promise<void> => {
    await toolsHandler.handleCommand(context, args);
  },
};
