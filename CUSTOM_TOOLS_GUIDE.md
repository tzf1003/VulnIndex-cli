# 漏洞索隐自定义工具系统使用指南

## 概述

漏洞索隐(VulnIndex)自定义工具系统允许用户通过配置文件的方式扩展CLI工具的功能，支持多种安全测试工具的集成和管理。

## 系统架构

```
packages/core/src/
├── config/custom-tools/          # 自定义工具配置目录
│   ├── registry.json             # 工具注册表
│   ├── categories/               # 工具分类配置
│   │   ├── network-security.json
│   │   ├── web-application.json
│   │   └── ...
│   └── tools/                    # 具体工具配置
│       ├── nmap.json
│       ├── nikto.json
│       └── ...
├── config/custom-tool-manager.ts # 工具管理器
├── tools/custom-tool.ts          # 自定义工具实现
└── services/tool-backend-service.py # Python后端服务
```

## 工具分类

系统预定义了8个工具分类：

1. **网络安全工具** (`network-security`) - 网络扫描、端口扫描、漏洞检测
2. **Web应用工具** (`web-application`) - Web应用安全测试、漏洞扫描
3. **云安全工具** (`cloud-security`) - 云环境安全评估、配置检查
4. **二进制分析工具** (`binary-analysis`) - 逆向工程、恶意软件分析
5. **API测试工具** (`api-testing`) - API安全测试、接口扫描
6. **CTF专用工具** (`ctf-tools`) - CTF竞赛专用安全工具
7. **信息收集工具** (`information-gathering`) - OSINT、信息搜集、侦察
8. **其他工具** (`other-tools`) - 其他安全测试相关工具

## 命令使用

### 基础命令

```bash
/tools help                    # 显示帮助信息
/tools categories             # 列出所有工具分类
/tools list                   # 列出所有可用工具
/tools list network-security  # 列出网络安全工具
/tools search nmap            # 搜索包含"nmap"的工具
/tools info nmap              # 查看nmap工具详细信息
```

### 工具安装管理

```bash
/tools install nmap           # 安装nmap工具
/tools uninstall nmap         # 卸载nmap工具
```

### 内置工具

```bash
/tools builtin               # 显示内置核心工具
/tools builtin desc          # 显示内置工具及描述
```

## 工具配置文件格式

### 工具配置文件结构 (tools/toolname.json)

```json
{
  "tool": {
    "id": "工具唯一标识符",
    "name": "工具显示名称", 
    "version": "工具版本",
    "category": "工具分类ID",
    "description": "工具描述",
    "homepage": "工具官网(可选)",
    "executable": {
      "command": "可执行命令",
      "checkCommand": "检查工具是否安装的命令",
      "installMethods": {
        "windows": {
          "method": "安装方法",
          "url": "下载URL(可选)",
          "commands": ["安装命令数组(可选)"],
          "installer": true/false
        },
        "linux": {
          "method": "package",
          "commands": ["apt-get install -y toolname"]
        },
        "macos": {
          "method": "package", 
          "commands": ["brew install toolname"]
        }
      }
    },
    "parameters": [
      {
        "name": "参数名",
        "type": "参数类型 (string/number/boolean/select)",
        "required": true/false,
        "default": "默认值(可选)",
        "description": "参数描述",
        "options": [
          {"value": "选项值", "label": "选项标签"}
        ]
      }
    ],
    "templates": [
      {
        "name": "模板名称",
        "description": "模板描述", 
        "command": "执行命令模板",
        "example": "使用示例(可选)"
      }
    ]
  }
}
```

### 配置参数详解

#### 参数类型
- `string`: 字符串参数
- `number`: 数字参数  
- `boolean`: 布尔值参数
- `select`: 选择框参数(需要提供options)

#### 安装方法
- `package`: 通过包管理器安装
- `download`: 通过下载文件安装
- `manual`: 手动安装(仅提示用户)

#### 命令模板
使用 `{参数名}` 作为占位符，系统会自动替换为实际参数值。

## 示例配置

### Nmap工具配置示例

```json
{
  "tool": {
    "id": "nmap",
    "name": "Nmap",
    "version": "7.94",
    "category": "network-security",
    "description": "网络发现和安全扫描工具",
    "homepage": "https://nmap.org",
    "executable": {
      "command": "nmap",
      "checkCommand": "nmap --version",
      "installMethods": {
        "windows": {
          "method": "download",
          "url": "https://nmap.org/dist/nmap-7.94-setup.exe",
          "installer": true
        },
        "linux": {
          "method": "package",
          "commands": ["apt-get update && apt-get install -y nmap"]
        }
      }
    },
    "parameters": [
      {
        "name": "target",
        "type": "string",
        "required": true,
        "description": "目标主机或网络段"
      },
      {
        "name": "scan_type",
        "type": "select",
        "options": [
          {"value": "-sT", "label": "TCP连接扫描"},
          {"value": "-sS", "label": "TCP SYN扫描"}
        ],
        "default": "-sT",
        "description": "扫描类型"
      }
    ],
    "templates": [
      {
        "name": "basic_scan",
        "description": "基础端口扫描", 
        "command": "nmap {scan_type} {target}",
        "example": "nmap -sT 192.168.1.1"
      }
    ]
  }
}
```

## 添加新工具

### 1. 创建工具配置文件

在 `packages/core/src/config/custom-tools/tools/` 目录下创建 `工具名.json` 文件。

### 2. 更新注册表

编辑 `packages/core/src/config/custom-tools/registry.json`，在tools数组中添加新工具条目：

```json
{
  "id": "工具ID",
  "category": "工具分类",
  "enabled": true,
  "configPath": "tools/工具名.json"
}
```

### 3. 更新分类配置(可选)

在对应的分类配置文件中添加工具ID到tools数组。

### 4. 重启应用

重新启动VulnIndex CLI以加载新工具配置。

## Python后端服务

系统包含一个Python后端服务 (`tool-backend-service.py`) 用于：

- 工具安装和卸载
- 工具列表管理
- 工具搜索和信息查询
- 自动下载和部署

### 独立使用后端服务

```bash
cd packages/core/src/services
python tool-backend-service.py list
python tool-backend-service.py install nmap
python tool-backend-service.py search web
```

## 最佳实践

### 1. 工具ID命名
- 使用小写字母和连字符
- 保持简洁易记
- 避免与现有工具冲突

### 2. 参数设计
- 只包含必要参数，避免冗余
- 提供合理的默认值
- 使用清晰的描述文字

### 3. 模板设计
- 创建常用场景的模板
- 提供使用示例
- 考虑参数的各种组合

### 4. 安装配置
- 提供多平台支持
- 考虑不同的安装方式
- 提供安装后的配置说明

## 故障排查

### 常见问题

1. **工具未显示在列表中**
   - 检查registry.json中是否正确注册
   - 确认工具配置文件格式正确
   - 检查enabled字段是否为true

2. **工具安装失败**
   - 确认网络连接正常
   - 检查安装命令是否正确
   - 验证系统权限是否足够

3. **工具执行失败**
   - 确认工具已正确安装
   - 检查参数是否有效
   - 查看工具的checkCommand是否通过

### 日志查看

系统会输出详细的日志信息，包括：
- 工具注册过程
- 安装执行过程  
- 错误和警告信息

## 贡献指南

欢迎贡献新的工具配置！请遵循以下步骤：

1. Fork项目仓库
2. 创建工具配置文件
3. 测试工具功能
4. 提交Pull Request
5. 详细说明工具用途和配置

## 注意事项

- 所有工具仅用于合法的安全测试目的
- 使用前请确认拥有目标系统的授权
- 工具配置应该遵循最小权限原则
- 定期更新工具版本和配置信息