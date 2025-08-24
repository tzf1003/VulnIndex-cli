/**
 * @license
 * Copyright 2025 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * 中文（简体）本地化字符串
 * VulnIndex (漏洞索隐) CLI 中文本地化
 */
export const zhCN = {
  // 通用词汇
  common: {
    error: '错误',
    warning: '警告',
    info: '信息',
    success: '成功',
    loading: '加载中',
    cancel: '取消',
    confirm: '确认',
    yes: '是',
    no: '否',
    unknown: '未知',
    none: '无',
    all: '全部',
    save: '保存',
    delete: '删除',
    edit: '编辑',
    view: '查看',
    refresh: '刷新',
    restart: '重启',
    start: '启动',
    stop: '停止',
    enable: '启用',
    disable: '禁用',
    configure: '配置',
    manage: '管理',
  },

  // 应用程序信息
  app: {
    name: '漏洞索隐',
    fullName: 'VulnIndex - AI驱动的安全测试工具',
    version: '版本',
    about: '关于漏洞索隐CLI',
  },

  // 命令描述
  commands: {
    help: '显示漏洞索隐的帮助信息',
    about: '显示版本信息',
    auth: '更改认证方式',
    bug: '提交漏洞报告',
    chat: '管理对话历史',
    clear: '清除屏幕和对话历史',
    compress: '通过摘要替换来压缩上下文',
    copy: '复制上次结果或代码片段到剪贴板',
    corgi: '切换柯基模式',
    directory: '管理工作空间目录',
    docs: '在浏览器中打开完整的漏洞索隐CLI文档',
    editor: '设置外部编辑器偏好',
    extensions: '列出活跃的扩展',
    ide: '管理IDE集成',
    init: '分析项目并创建定制的GEMINI.md文件',
    mcp: '管理MCP服务器配置',
    memory: '内存交互命令',
    privacy: '显示隐私声明',
    quit: '退出命令行工具',
    restore: '恢复会话状态',
    settings: '查看和编辑漏洞索隐CLI设置',
    setupGithub: '设置GitHub Actions',
    stats: '检查会话统计信息',
    terminal: '终端设置命令',
    theme: '更改主题',
    tools: '管理和使用漏洞索隐安全测试工具',
    vim: '切换vim模式开关',
  },

  // 子命令描述
  subcommands: {
    directory: {
      add: '向工作空间添加目录。使用逗号分隔多个路径',
      remove: '从工作空间移除目录',
      list: '显示工作空间中的所有目录',
      clear: '清空工作空间目录列表',
    },
    chat: {
      list: '列出已保存的对话检查点',
      save: '保存当前对话检查点。用法：/chat save <标签>',
      resume: '恢复保存的对话检查点。用法：/chat resume <标签>',
      delete: '删除对话检查点。用法：/chat delete <标签>',
    },
    memory: {
      show: '显示当前内存内容',
      add: '向内存添加内容',
      refresh: '从源刷新内存',
    },
    mcp: {
      list: '列出已配置的MCP服务器和工具',
      restart: '重启MCP服务器',
      oauth: '使用支持OAuth的MCP服务器进行认证',
      add: '添加新的MCP服务器',
      remove: '移除MCP服务器',
    },
    ide: {
      status: '检查IDE集成状态',
      install: '安装所需的IDE伴侣',
      enable: '启用IDE集成',
      disable: '禁用IDE集成',
    },
    stats: {
      model: '显示特定于模型的使用统计信息',
      tools: '显示特定于工具的使用统计信息',
    },
  },

  // 错误消息
  errors: {
    configNotAvailable: '配置不可用。',
    configNotLoaded: '配置未加载。',
    toolRegistryNotFound: '无法检索工具注册表。',
    noFilesFound: '未找到文件',
    invalidCommand: '命令无效',
    missingParameter: '缺少参数',
    invalidParameter: '参数无效',
    operationFailed: '操作失败',
    unknownError: '未知错误',
    networkError: '网络错误',
    authenticationFailed: '认证失败',
    permissionDenied: '权限被拒绝',
    fileNotFound: '文件未找到',
    directoryNotFound: '目录未找到',
    invalidPath: '路径无效',
    invalidAuthType: 'GEMINI_DEFAULT_AUTH_TYPE的值无效',
    providePath: '请提供至少一个要添加的路径。',
    restrictiveSandboxDir: '/directory add 命令在限制性沙箱配置中不受支持。请在启动会话时使用 --include-directories。',
    errorAdding: '添加 "{path}" 时出错：{error}',
    errorRefreshingMemory: '刷新内存时出错：{error}',
    toolNotFound: '错误：未找到 {tool} 工具。',
    invalidAtCommand: '错误：无效的 @ 命令 "{command}"。未指定路径。',
  },

  // 系统消息
  system: {
    untrusted: '不受信任',
    noSandbox: '无沙箱',
    seeDocsLink: '（查看/docs）',
    macOSSeatbelt: 'macOS Seatbelt',
    contextFiles: '上下文文件',
    memoryEmpty: '内存当前为空。',
    memoryContentFrom: '来自 {count} 个文件的当前内存内容',
    refreshingMemory: '从源文件刷新内存...',
    attemptingSaveToMemory: '尝试保存到内存: "{content}"',
    mcpServersStarting: 'MCP服务器正在启动（{count} 个正在初始化）...',
    firstStartupNote: '注意：首次启动可能需要更长时间。工具可用性将自动更新。',
    noMcpServersConfigured: '未配置MCP服务器。请在浏览器中查看MCP文档：{url} 或使用cli /docs命令',
    configuredMcpServers: '已配置的MCP服务器：',
    addedGeminiFiles: '成功添加了以下目录中的GEMINI.md文件（如果存在）：\n- {directories}',
    addedDirectories: '成功添加目录：\n- {directories}',
    currentWorkspaceDirectories: '当前工作空间目录：\n{directories}',
  },

  // 聊天消息
  chat: {
    noCheckpointsFound: '未找到已保存的对话检查点。',
    checkpointSaved: '对话检查点已保存，标签：{tag}。',
    checkpointDeleted: '对话检查点 "{tag}" 已被删除。',
    noCheckpointWithTag: '未找到标签为 "{tag}" 的保存检查点。',
    noConversationToSave: '未找到要保存的对话。',
    noChatClientAvailable: '没有可用的聊天客户端来保存对话。',
    listOfSavedConversations: '已保存的对话列表：',
    missingTagUsage: '缺少标签。用法：{usage}',
  },

  // 内存相关
  memory: {
    currentContent: '当前内存内容来自 {fileCount} 个文件：\n\n---\n{content}\n---',
    empty: '内存当前为空。',
    addUsage: '用法：/memory add <要记住的文本>',
    refreshing: '从源文件刷新内存...',
    attemptingSave: '尝试保存到内存: "{fact}"',
  },

  // 帮助文本
  help: {
    basics: '基本操作：',
    addContext: '添加上下文',
    addContextDesc: '使用 @ 指定上下文文件（例如：@src/myFile.ts）来目标特定文件或文件夹。',
    shellMode: 'Shell模式',
    shellModeDesc: '通过 ! (e.g., !npm run start）执行Shell命令，或使用自然语言（例如：启动服务器）。',
    commands: '命令：',
    shellCommand: 'shell命令',
    keyboardShortcuts: '键盘快捷键：',
    shortcuts: {
      altLeftRight: '在输入中跳转单词',
      ctrlC: '退出应用程序',
      ctrlJEnter: '新行',
      ctrlL: '清空屏幕',
      ctrlX: '在外部编辑器中打开输入',
      ctrlY: '切换YOLO模式',
      enter: '发送消息',
      esc: '取消操作 / 清空输入（双击）',
      shiftTab: '切换自动接受编辑',
      upDown: '循环浏览提示历史',
    },
    viewFullShortcuts: '查看完整快捷键列表，请参阅 docs/keyboard-shortcuts.md',
  },

  // About页面
  about: {
    title: '关于漏洞索隐CLI',
    cliVersion: 'CLI版本',
    gitCommit: 'Git提交',
    model: '模型',
    sandbox: '沙箱',
    operatingSystem: '操作系统',
    authMethod: '认证方式',
    gcpProject: 'GCP项目',
    ideClient: 'IDE客户端',
  },

  // 使用说明格式化
  usage: {
    chatSave: '/chat save <标签>',
    chatResume: '/chat resume <标签>',
    chatDelete: '/chat delete <标签>',
    memoryAdd: '/memory add <要记住的文本>',
    stats: '/stats [model|tools]',
  },
} as const;