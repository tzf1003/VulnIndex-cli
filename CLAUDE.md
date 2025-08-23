# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

这是 **漏洞索隐 (VulnIndex)** 项目 (@vulnindex/vulnindex-cli)，一个开源的AI驱动自动化安全测试工具，将强大的AI技术直接带入您的终端。它为安全专家提供轻量级的AI访问，内置文件操作、Shell命令和网络检测工具。

## Architecture

该项目采用TypeScript monorepo结构，包含多个包：

- **packages/cli/** - 基于React/Ink构建的用户面向命令行界面
- **packages/core/** - API通信、工具执行和状态管理的后端逻辑
- **packages/test-utils/** - 共享测试工具
- **packages/vscode-ide-companion/** - VS Code IDE集成扩展

关键架构组件：
- **CLI包** 处理用户输入、显示渲染和UI管理
- **Core包** 协调AI API交互和安全工具执行
- **工具系统** (packages/core/src/tools/)提供可扩展的文件系统、Shell、网络操作和MCP服务器集成能力
- **沙箱系统** 使用macOS Seatbelt或Docker/Podman提供安全执行环境

## 开发命令

### 构建和运行
```bash
npm install                    # 安装所有依赖
npm run build                  # 构建所有包（TypeScript编译 + 打包）
npm run build:all              # 构建所有内容包括沙箱容器
npm start                      # 从源代码启动CLI
npm run debug                  # 以调试模式启动CLI（--inspect-brk）
```

### 测试
```bash
npm run test                   # 运行所有包的单元测试
npm run test:e2e               # 运行端到端集成测试
npm run test:integration:all   # 运行所有集成测试（none, docker, podman）
npm run preflight              # 完整质量检查：清理、格式化、代码检查、构建、类型检查、测试
```

### 代码质量
```bash
npm run lint                   # 在所有包中运行ESLint
npm run lint:fix               # 自动修复Linting问题
npm run format                 # 使用Prettier格式化代码
npm run typecheck              # TypeScript类型检查
```

### 包管理
```bash
npm run clean                  # 清理构建产物
npm run bundle                 # 创建分发包
npm run build:packages         # 构建所有工作区包
```

## Key Configuration Files

- **esbuild.config.js** - Main bundling configuration, creates bundle/gemini.js from packages/cli/index.ts
- **tsconfig.json** - Root TypeScript configuration with strict settings
- **eslint.config.js** - ESLint configuration with TypeScript, React, and import rules
- **packages/*/package.json** - Individual package configurations
- **vitest.config.ts** files - Test configuration using Vitest framework

## Testing Framework

The project uses **Vitest** for testing with the following structure:
- Unit tests alongside source files (*.test.ts, *.test.tsx)
- Integration tests in integration-tests/ directory
- Test utilities in packages/test-utils/
- React testing with @testing-library
- Snapshot testing for UI components

## Development Guidelines

### Code Style
- Strict TypeScript configuration with comprehensive type checking
- ESLint enforces import restrictions and coding patterns
- Prettier for consistent formatting
- License headers required on all files (Apache 2.0)
- No default exports enforced in CLI package
- React components use JSX runtime (React 17+)

### Import Patterns
- No relative imports between packages (enforced by ESLint)
- ES6 imports preferred over require() statements
- Internal module access restricted except for specific allowed patterns

### Testing Requirements
- All new functionality must include tests
- Integration tests validate end-to-end CLI functionality
- React components require snapshot testing where appropriate
- Tests must pass before PR submission

### Build Process
- Entry point: packages/cli/index.ts
- Bundled output: bundle/gemini.js (Node.js ESM format)
- External dependencies: node-pty variants for cross-platform terminal support
- Version injection via esbuild define for process.env.CLI_VERSION

## Security & Sandboxing

The project implements secure execution through:
- **macOS Seatbelt** profiles (permissive/restrictive, open/closed/proxied)
- **Container sandboxing** with Docker/Podman support
- **Proxied networking** for restricted network access
- Custom sandbox configurations via .gemini/ directory

## Debugging

### VS Code Integration
- Use F5 or "Launch Program" configuration
- `npm run debug` starts with --inspect-brk for Chrome DevTools
- Breakpoints work in sandbox with DEBUG=1 environment variable

### React DevTools
- Set DEV=true when starting: `DEV=true npm start`
- Use React DevTools 4.x (4.28.5 recommended) for UI debugging
- Compatible with Ink-based terminal interface

This project follows Google's open source guidelines and requires a Contributor License Agreement for contributions.