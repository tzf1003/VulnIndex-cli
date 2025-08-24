# 漏洞索隐后端工具分发系统完整指南

## 系统概述

漏洞索隐后端工具分发系统是一个独立的在线服务，用于集中管理和分发安全测试工具配置文件。用户可以通过友好的Web界面管理工具，并通过VulnIndex CLI在线下载和使用这些工具。

## 系统架构

```
┌─────────────────────────┐    ┌─────────────────────────┐    ┌─────────────────────────┐
│   VulnIndex CLI         │    │   后端分发服务           │    │   Web管理界面           │
│                         │    │                         │    │                         │
│ ~/.gemini/tools/        │◄──►│  Flask API 服务         │◄──►│  工具管理界面            │
│ ├── config.json         │    │  ├── SQLite 数据库      │    │  ├── 工具上传           │
│ ├── registry.json       │    │  ├── 工具配置管理       │    │  ├── 分类管理           │
│ └── configs/            │    │  └── 用户认证          │    │  └── 统计面板           │
└─────────────────────────┘    └─────────────────────────┘    └─────────────────────────┘
```

## 快速开始

### 1. 启动后端服务

```bash
# 进入后端服务目录
cd tools-backend-service

# 安装依赖
pip install -r requirements.txt

# 启动服务
python app.py
```

服务启动后，可通过以下地址访问：
- Web界面: http://localhost:5000
- 管理后台: http://localhost:5000/admin
- API文档: http://localhost:5000/api/

### 2. 配置CLI连接

```bash
# 设置后端服务地址
/tools config set http://localhost:5000

# 查看配置
/tools config show
```

### 3. 基本使用流程

```bash
# 1. 查看后端可用工具
/tools remote

# 2. 下载工具配置
/tools download nmap

# 3. 查看本地工具
/tools list

# 4. 安装工具到系统
/tools install nmap

# 5. 通过AI调用工具
# 直接对话: "请使用nmap扫描192.168.1.1的端口"
```

## 后端服务详细说明

### 认证信息

```
用户名: vulnindex
密码: VulnIndex2024!
```

### API接口

#### 公开接口 (无需认证)

- `GET /api/tools` - 获取工具列表
- `GET /api/tools/<tool_id>/config` - 获取工具配置
- `GET /api/categories` - 获取分类列表
- `GET /api/registry` - 获取工具注册表

#### 管理接口 (需要认证)

- `POST /api/tools` - 添加新工具
- `DELETE /api/tools/<tool_id>` - 删除工具

### 数据库结构

#### 工具表 (tools)
- `id` - 工具唯一标识符
- `name` - 工具名称
- `version` - 工具版本
- `category` - 工具分类
- `description` - 工具描述
- `homepage` - 工具官网
- `config_data` - 完整工具配置JSON
- `downloads` - 下载次数
- `created_at` / `updated_at` - 时间戳

#### 分类表 (categories)
- `id` - 分类标识符
- `name` - 分类名称
- `description` - 分类描述
- `icon` - 分类图标
- `priority` - 显示优先级

#### 下载统计表 (download_stats)
- `tool_id` - 工具ID
- `client_ip` - 客户端IP
- `user_agent` - 用户代理
- `downloaded_at` - 下载时间

## CLI命令完整参考

### 在线工具管理

```bash
# 查看后端可用工具
/tools remote

# 下载指定工具配置
/tools download <工具ID>

# 同步所有远程工具
/tools sync

# 配置后端服务
/tools config                    # 显示配置帮助
/tools config show               # 显示当前配置
/tools config set <URL>          # 设置后端地址
```

### 本地工具管理

```bash
# 列出本地工具
/tools list                      # 所有工具
/tools list network-security     # 指定分类

# 工具信息和搜索
/tools info <工具ID>             # 查看工具详情
/tools search <关键词>           # 搜索工具
/tools categories                # 列出所有分类

# 系统安装管理
/tools install <工具ID>          # 安装工具到系统
/tools uninstall <工具ID>        # 从系统卸载工具

# 查看内置工具
/tools builtin                   # 显示内置工具
/tools builtin desc              # 显示内置工具及描述
```

### 帮助信息

```bash
/tools help                      # 显示完整帮助
/tools                          # 默认显示帮助
```

## 工具配置文件格式

### 完整配置示例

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
        },
        "macos": {
          "method": "package",
          "commands": ["brew install nmap"]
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

### 配置字段说明

#### 基本信息
- `id` - 唯一标识符，必填
- `name` - 工具显示名称，必填
- `version` - 工具版本，必填
- `category` - 工具分类，必填
- `description` - 工具描述，必填
- `homepage` - 官方网站，可选

#### 执行配置
- `command` - 可执行命令，必填
- `checkCommand` - 检查安装命令，必填
- `installMethods` - 各平台安装方法，必填

#### 参数定义
- `name` - 参数名称
- `type` - 参数类型 (string/number/boolean/select)
- `required` - 是否必填
- `default` - 默认值
- `description` - 参数描述
- `options` - 选择项 (仅select类型)

#### 命令模板
- `name` - 模板名称
- `description` - 模板描述
- `command` - 命令模板 (支持{参数名}占位符)
- `example` - 使用示例

## 工具分类说明

系统预定义了8个工具分类：

1. **network-security** - 网络安全工具
   - 网络扫描、端口扫描、漏洞检测
   - 示例：Nmap, Masscan, Nuclei

2. **web-application** - Web应用工具
   - Web应用安全测试、漏洞扫描
   - 示例：Nikto, Dirb, SQLMap

3. **cloud-security** - 云安全工具
   - 云环境安全评估、配置检查
   - 示例：ScoutSuite, Prowler

4. **binary-analysis** - 二进制分析工具
   - 逆向工程、恶意软件分析
   - 示例：Ghidra, Radare2

5. **api-testing** - API测试工具
   - API安全测试、接口扫描
   - 示例：Postman, HTTPie

6. **ctf-tools** - CTF专用工具
   - CTF竞赛专用安全工具
   - 示例：John, Hashcat

7. **information-gathering** - 信息收集工具
   - OSINT、信息搜集、侦察
   - 示例：TheHarvester, Recon-ng

8. **other-tools** - 其他工具
   - 其他安全测试相关工具

## Web管理界面使用

### 用户界面 (http://localhost:5000)

- **工具浏览**: 按分类浏览所有可用工具
- **搜索功能**: 根据名称、描述、分类搜索工具
- **工具详情**: 查看工具的完整配置信息
- **下载统计**: 查看工具的下载次数和受欢迎程度

### 管理后台 (http://localhost:5000/admin)

需要使用管理员账号登录：
- 用户名: `vulnindex`
- 密码: `VulnIndex2024!`

功能包括：
- **工具管理**: 添加、编辑、删除工具
- **分类管理**: 管理工具分类
- **统计面板**: 查看下载统计和使用情况
- **配置编辑器**: 可视化编辑工具配置

## 最佳实践

### 1. 工具配置规范

```json
{
  "tool": {
    "id": "使用小写字母和连字符",
    "name": "简洁明了的显示名称",
    "description": "详细说明工具用途和特点",
    "parameters": "只包含必要参数，避免冗余",
    "templates": "提供常用场景的模板"
  }
}
```

### 2. 安全考虑

- 所有工具仅用于合法授权的安全测试
- 使用前确认拥有目标系统授权
- 定期更新工具版本和配置
- 谨慎添加可能产生破坏性影响的工具

### 3. 性能优化

- 定期清理下载统计数据
- 使用适当的数据库索引
- 监控后端服务性能
- 考虑使用CDN加速工具下载

## 故障排查

### 常见问题

1. **无法连接后端服务**
   ```bash
   # 检查服务状态
   curl http://localhost:5000/api/tools
   
   # 检查配置
   /tools config show
   ```

2. **工具下载失败**
   - 检查网络连接
   - 确认后端服务正常运行
   - 查看后端服务日志

3. **工具未显示在AI可调用列表中**
   - 确认工具已下载到本地
   - 检查工具配置格式
   - 重启VulnIndex CLI

### 日志查看

后端服务日志会显示：
- API请求和响应
- 工具下载记录
- 错误和异常信息

## 扩展开发

### 添加新的工具分类

1. 修改后端服务的 `init_default_categories` 方法
2. 更新数据库结构
3. 重启服务

### 自定义工具验证

可以在后端服务中添加工具配置验证逻辑：

```python
def validate_tool_config(config):
    # 验证必需字段
    required_fields = ['id', 'name', 'version', 'category']
    for field in required_fields:
        if field not in config['tool']:
            raise ValueError(f"缺少必需字段: {field}")
    
    # 验证参数格式
    for param in config['tool'].get('parameters', []):
        if param['type'] not in ['string', 'number', 'boolean', 'select']:
            raise ValueError(f"无效的参数类型: {param['type']}")
```

## 部署说明

### 生产环境部署

1. **使用正式数据库**: 替换SQLite为PostgreSQL或MySQL
2. **配置HTTPS**: 使用SSL证书保护API通信
3. **设置反向代理**: 使用Nginx或Apache
4. **启用日志**: 配置详细的访问和错误日志
5. **备份策略**: 定期备份数据库和工具配置

### Docker部署

```dockerfile
FROM python:3.9-slim

WORKDIR /app
COPY requirements.txt .
RUN pip install -r requirements.txt

COPY . .
EXPOSE 5000

CMD ["python", "app.py"]
```

### 环境变量配置

```bash
export BACKEND_USERNAME="your_username"
export BACKEND_PASSWORD="your_password"
export DATABASE_PATH="tools_database.db"
export FLASK_ENV="production"
```

## 贡献指南

欢迎为漏洞索隐后端工具分发系统贡献代码和工具配置！

### 贡献工具配置

1. Fork项目仓库
2. 创建工具配置文件
3. 测试工具功能
4. 提交Pull Request

### 代码贡献

1. 遵循Python PEP 8编码规范
2. 添加适当的错误处理
3. 编写单元测试
4. 更新文档

---

## 联系支持

如有问题或建议，请通过以下方式联系：

- GitHub Issues: https://github.com/vulnindex/vulnindex-cli/issues
- 邮箱: support@vulnindex.com
- 文档: https://docs.vulnindex.com

**漏洞索隐工具分发系统** - 让AI驱动的安全测试更加高效和便捷！