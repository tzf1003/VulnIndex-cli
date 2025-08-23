# 漏洞索隐 (VulnIndex)

[![VulnIndex CI](https://github.com/vulnindex/vulnindex-cli/actions/workflows/ci.yml/badge.svg)](https://github.com/vulnindex/vulnindex-cli/actions/workflows/ci.yml)
[![Version](https://img.shields.io/npm/v/@vulnindex/vulnindex-cli)](https://www.npmjs.com/package/@vulnindex/vulnindex-cli)
[![License](https://img.shields.io/github/license/vulnindex/vulnindex-cli)](https://github.com/vulnindex/vulnindex-cli/blob/main/LICENSE)

![VulnIndex Screenshot](./docs/assets/vulnindex-screenshot.png)

漏洞索隐 (VulnIndex) 是一个开源的AI驱动自动化安全测试工具，基于强大的AI技术，为安全专家提供直接在命令行中进行漏洞发现和安全测试的能力。

## 🚀 为什么选择漏洞索隐？

- **🔍 智能漏洞发现**: AI驱动的自动化安全测试和漏洞识别
- **🛡️ 安全专业**: 专门针对安全测试场景设计
- **🔧 内置工具**: 代码分析、文件操作、命令执行、网络检测
- **🔌 可扩展**: 支持MCP协议，可自定义安全工具集成
- **💻 命令行优先**: 为安全专家量身打造的命令行工具
- **🛡️ 开源免费**: Apache 2.0 协议开源发布

## 📦 安装指南

### 快速安装

#### 使用 npx 即时运行

```bash
# 使用 npx（无需安装）
npx https://github.com/vulnindex/vulnindex-cli
```

#### 使用 npm 全局安装

```bash
npm install -g @vulnindex/vulnindex-cli
```

#### 使用 Homebrew 全局安装 (macOS/Linux)

```bash
brew install vulnindex-cli
```

#### 系统要求

- Node.js 20 或更高版本
- macOS, Linux, 或 Windows

## 发布节奏和标签

See [Releases](./docs/releases.md) for more details.

### 预览版

每周二 UTC 23:59 发布新的预览版本。这些版本尚未完全验证，可能包含回归或其他问题。请帮助测试并使用 `preview` 标签安装。

```bash
npm install -g @vulnindex/vulnindex-cli@preview
```

### 稳定版

- 每周二 UTC 20:00 发布新的稳定版本，这将是上周 `preview` 版本的完整推广 + 任何错误修复和验证。使用 `latest` 标签。

```bash
npm install -g @vulnindex/vulnindex-cli@latest
```

### 夜间版

- 每日 UTC 00:00 发布新版本，将包含主分支的所有更改。应假设存在待完成的验证和问题。使用 `nightly` 标签。

```bash
npm install -g @vulnindex/vulnindex-cli@nightly
```

## 📋 核心特性

### 代码理解和安全分析

- 查询和分析大型代码库的安全漏洞
- 从文档、图像或示意图生成安全测试用例
- 使用自然语言调试安全问题和漏洞

### 自动化和集成

- 自动化安全测试任务，如查询拉取请求或处理复杂的代码合并
- 使用 MCP 服务器连接新能力，包括安全工具和漏洞扫描器
- 在脚本中非交互式运行，实现工作流自动化

### Advanced Capabilities

- Ground your queries with built-in [Google Search](https://ai.google.dev/gemini-api/docs/grounding) for real-time information
- Conversation checkpointing to save and resume complex sessions
- Custom context files (GEMINI.md) to tailor behavior for your projects

### GitHub Integration

Integrate Gemini CLI directly into your GitHub workflows with [**Gemini CLI GitHub Action**](https://github.com/google-github-actions/run-gemini-cli):

- **Pull Request Reviews**: Automated code review with contextual feedback and suggestions
- **Issue Triage**: Automated labeling and prioritization of GitHub issues based on content analysis
- **On-demand Assistance**: Mention `@gemini-cli` in issues and pull requests for help with debugging, explanations, or task delegation
- **Custom Workflows**: Build automated, scheduled and on-demand workflows tailored to your team's needs

## 🔐 认证选项

选择最适合您需求的认证方式：

### 选项 1：OAuth 登录（使用您的 Google 账户）

**✨ Best for:** Individual developers as well as anyone who has a Gemini Code Assist License. (see [quota limits and terms of service](https://cloud.google.com/gemini/docs/quotas) for details)

**Benefits:**

- **Free tier**: 60 requests/min and 1,000 requests/day
- **Gemini 2.5 Pro** with 1M token context window
- **No API key management** - just sign in with your Google account
- **Automatic updates** to latest models

#### 启动 VulnIndex，然后选择 OAuth 并按提示进行浏览器认证流程

```bash
vulnindex
```

#### If you are using a paid Code Assist License from your organization, remember to set the Google Cloud Project

```bash
# 设置您的 Google Cloud 项目
export GOOGLE_CLOUD_PROJECT="YOUR_PROJECT_NAME"
vulnindex
```

### Option 2: Gemini API Key

**✨ Best for:** Developers who need specific model control or paid tier access

**Benefits:**

- **Free tier**: 100 requests/day with Gemini 2.5 Pro
- **Model selection**: Choose specific Gemini models
- **Usage-based billing**: Upgrade for higher limits when needed

```bash
# 从 https://aistudio.google.com/apikey 获取您的密钥
export GEMINI_API_KEY="YOUR_API_KEY"
vulnindex
```

### Option 3: Vertex AI

**✨ Best for:** Enterprise teams and production workloads

**Benefits:**

- **Enterprise features**: Advanced security and compliance
- **Scalable**: Higher rate limits with billing account
- **Integration**: Works with existing Google Cloud infrastructure

```bash
# Get your key from Google Cloud Console
export GOOGLE_API_KEY="YOUR_API_KEY"
export GOOGLE_GENAI_USE_VERTEXAI=true
gemini
```

For Google Workspace accounts and other authentication methods, see the [authentication guide](./docs/cli/authentication.md).

## 🚀 Getting Started

### Basic Usage

#### Start in current directory

```bash
gemini
```

#### Include multiple directories

```bash
gemini --include-directories ../lib,../docs
```

#### Use specific model

```bash
gemini -m gemini-2.5-flash
```

#### Non-interactive mode for scripts

```bash
gemini -p "Explain the architecture of this codebase"
```

### Quick Examples

#### Start a new project

```bash
cd new-project/
gemini
> Write me a Discord bot that answers questions using a FAQ.md file I will provide
```

#### Analyze existing code

```bash
git clone https://github.com/google-gemini/gemini-cli
cd gemini-cli
gemini
> Give me a summary of all of the changes that went in yesterday
```

## 📚 Documentation

### Getting Started

- [**Quickstart Guide**](./docs/cli/index.md) - Get up and running quickly
- [**Authentication Setup**](./docs/cli/authentication.md) - Detailed auth configuration
- [**Configuration Guide**](./docs/cli/configuration.md) - Settings and customization
- [**Keyboard Shortcuts**](./docs/keyboard-shortcuts.md) - Productivity tips

### Core Features

- [**Commands Reference**](./docs/cli/commands.md) - All slash commands (`/help`, `/chat`, `/mcp`, etc.)
- [**Checkpointing**](./docs/checkpointing.md) - Save and resume conversations
- [**Memory Management**](./docs/tools/memory.md) - Using GEMINI.md context files
- [**Token Caching**](./docs/cli/token-caching.md) - Optimize token usage

### Tools & Extensions

- [**Built-in Tools Overview**](./docs/tools/index.md)
  - [File System Operations](./docs/tools/file-system.md)
  - [Shell Commands](./docs/tools/shell.md)
  - [Web Fetch & Search](./docs/tools/web-fetch.md)
  - [Multi-file Operations](./docs/tools/multi-file.md)
- [**MCP Server Integration**](./docs/tools/mcp-server.md) - Extend with custom tools
- [**Custom Extensions**](./docs/extension.md) - Build your own commands

### Advanced Topics

- [**Architecture Overview**](./docs/architecture.md) - How Gemini CLI works
- [**IDE Integration**](./docs/ide-integration.md) - VS Code companion
- [**Sandboxing & Security**](./docs/sandbox.md) - Safe execution environments
- [**Enterprise Deployment**](./docs/deployment.md) - Docker, system-wide config
- [**Telemetry & Monitoring**](./docs/telemetry.md) - Usage tracking
- [**Tools API Development**](./docs/core/tools-api.md) - Create custom tools

### Configuration & Customization

- [**Settings Reference**](./docs/cli/configuration.md) - All configuration options
- [**Theme Customization**](./docs/cli/themes.md) - Visual customization
- [**.gemini Directory**](./docs/gemini-ignore.md) - Project-specific settings
- [**Environment Variables**](./docs/cli/configuration.md#environment-variables)

### Troubleshooting & Support

- [**Troubleshooting Guide**](./docs/troubleshooting.md) - Common issues and solutions
- [**FAQ**](./docs/troubleshooting.md#frequently-asked-questions) - Quick answers
- Use `/bug` command to report issues directly from the CLI

### Using MCP Servers

Configure MCP servers in `~/.gemini/settings.json` to extend Gemini CLI with custom tools:

```text
> @github List my open pull requests
> @slack Send a summary of today's commits to #dev channel
> @database Run a query to find inactive users
```

See the [MCP Server Integration guide](./docs/tools/mcp-server.md) for setup instructions.

## 🤝 Contributing

We welcome contributions! Gemini CLI is fully open source (Apache 2.0), and we encourage the community to:

- Report bugs and suggest features
- Improve documentation
- Submit code improvements
- Share your MCP servers and extensions

See our [Contributing Guide](./CONTRIBUTING.md) for development setup, coding standards, and how to submit pull requests.

Check our [Official Roadmap](https://github.com/orgs/google-gemini/projects/11/) for planned features and priorities.

## 📖 Resources

- **[Official Roadmap](./ROADMAP.md)** - See what's coming next
- **[NPM Package](https://www.npmjs.com/package/@google/gemini-cli)** - Package registry
- **[GitHub Issues](https://github.com/google-gemini/gemini-cli/issues)** - Report bugs or request features
- **[Security Advisories](https://github.com/google-gemini/gemini-cli/security/advisories)** - Security updates

### Uninstall

See the [Uninstall Guide](docs/Uninstall.md) for removal instructions.

## 📄 Legal

- **License**: [Apache License 2.0](LICENSE)
- **Terms of Service**: [Terms & Privacy](./docs/tos-privacy.md)
- **Security**: [Security Policy](SECURITY.md)

---

<p align="center">
  Built with ❤️ by Google and the open source community
</p>
