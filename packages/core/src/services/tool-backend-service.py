#!/usr/bin/env python3
"""
漏洞索隐工具后端服务
提供工具下载、安装和管理功能
"""

import os
import sys
import json
import platform
import subprocess
import urllib.request
import urllib.error
import zipfile
import tarfile
import shutil
from pathlib import Path
from typing import Dict, List, Optional, Any
import argparse
import hashlib
import tempfile

class ToolBackendService:
    def __init__(self, config_dir: str = None):
        """初始化工具后端服务"""
        self.system = platform.system().lower()
        self.arch = platform.machine().lower()
        
        if config_dir:
            self.config_dir = Path(config_dir)
        else:
            # 默认配置目录
            self.config_dir = Path(__file__).parent.parent / "config" / "custom-tools"
        
        self.registry_file = self.config_dir / "registry.json"
        self.tools_dir = self.config_dir / "tools"
        
        # 工具安装目录
        self.install_dir = Path.home() / ".vulnindex" / "tools"
        self.install_dir.mkdir(parents=True, exist_ok=True)
        
        # 后端工具仓库URL（可配置）
        self.backend_url = os.getenv("VULNINDEX_BACKEND_URL", "https://api.vulnindex.com/tools")

    def load_registry(self) -> Dict[str, Any]:
        """加载工具注册表"""
        try:
            with open(self.registry_file, 'r', encoding='utf-8') as f:
                return json.load(f)
        except FileNotFoundError:
            print(f"警告: 找不到注册表文件 {self.registry_file}")
            return {"version": "1.0.0", "categories": [], "tools": []}
        except json.JSONDecodeError as e:
            print(f"错误: 注册表文件格式错误 - {e}")
            sys.exit(1)

    def load_tool_config(self, tool_id: str) -> Optional[Dict[str, Any]]:
        """加载工具配置"""
        registry = self.load_registry()
        tool_entry = next((t for t in registry["tools"] if t["id"] == tool_id), None)
        
        if not tool_entry:
            return None
            
        config_path = self.config_dir / tool_entry["configPath"]
        try:
            with open(config_path, 'r', encoding='utf-8') as f:
                return json.load(f)
        except (FileNotFoundError, json.JSONDecodeError) as e:
            print(f"错误: 无法加载工具配置 {tool_id} - {e}")
            return None

    def list_available_tools(self) -> List[Dict[str, Any]]:
        """列出所有可用工具"""
        registry = self.load_registry()
        tools = []
        
        for tool_entry in registry["tools"]:
            if not tool_entry["enabled"]:
                continue
                
            config = self.load_tool_config(tool_entry["id"])
            if config:
                tools.append({
                    "id": config["tool"]["id"],
                    "name": config["tool"]["name"],
                    "category": config["tool"]["category"], 
                    "description": config["tool"]["description"],
                    "version": config["tool"]["version"],
                    "installed": self.is_tool_installed(tool_entry["id"])
                })
        
        return tools

    def list_tools_by_category(self, category: str) -> List[Dict[str, Any]]:
        """按分类列出工具"""
        all_tools = self.list_available_tools()
        return [tool for tool in all_tools if tool["category"] == category]

    def is_tool_installed(self, tool_id: str) -> bool:
        """检查工具是否已安装"""
        config = self.load_tool_config(tool_id)
        if not config:
            return False
            
        executable = config["tool"]["executable"]
        check_command = executable["checkCommand"]
        
        try:
            result = subprocess.run(
                check_command,
                shell=True,
                capture_output=True,
                text=True,
                timeout=10
            )
            return result.returncode == 0
        except (subprocess.TimeoutExpired, subprocess.SubprocessError):
            return False

    def get_install_method(self, tool_config: Dict[str, Any]) -> Optional[Dict[str, Any]]:
        """获取当前系统的安装方法"""
        executable = tool_config["tool"]["executable"]
        install_methods = executable["installMethods"]
        
        # 按优先级检查系统支持
        system_mappings = {
            "windows": ["windows", "win32", "win"],
            "linux": ["linux", "ubuntu", "debian", "centos", "fedora"],
            "darwin": ["macos", "osx", "darwin"]
        }
        
        current_system = self.system
        if current_system == "darwin":
            current_system = "macos"
        elif current_system == "win32":
            current_system = "windows"
            
        for system_key in system_mappings.get(current_system, [current_system]):
            if system_key in install_methods:
                return install_methods[system_key]
                
        return None

    def download_file(self, url: str, dest_path: Path, show_progress: bool = True) -> bool:
        """下载文件"""
        try:
            print(f"正在下载: {url}")
            
            def progress_hook(block_num, block_size, total_size):
                if show_progress and total_size > 0:
                    downloaded = block_num * block_size
                    percent = min(100, (downloaded * 100) // total_size)
                    print(f"\r下载进度: {percent}%", end="", flush=True)
            
            urllib.request.urlretrieve(url, dest_path, progress_hook)
            if show_progress:
                print()  # 换行
            return True
            
        except urllib.error.URLError as e:
            print(f"下载失败: {e}")
            return False

    def extract_archive(self, archive_path: Path, extract_to: Path) -> bool:
        """解压缩文件"""
        try:
            if archive_path.suffix.lower() == '.zip':
                with zipfile.ZipFile(archive_path, 'r') as zip_ref:
                    zip_ref.extractall(extract_to)
            elif archive_path.suffix.lower() in ['.tar', '.gz', '.bz2', '.xz']:
                with tarfile.open(archive_path, 'r:*') as tar_ref:
                    tar_ref.extractall(extract_to)
            else:
                print(f"不支持的压缩格式: {archive_path.suffix}")
                return False
                
            print(f"解压完成: {extract_to}")
            return True
            
        except (zipfile.BadZipFile, tarfile.TarError) as e:
            print(f"解压失败: {e}")
            return False

    def install_tool(self, tool_id: str) -> bool:
        """安装工具"""
        config = self.load_tool_config(tool_id)
        if not config:
            print(f"错误: 找不到工具配置 {tool_id}")
            return False

        # 检查是否已安装
        if self.is_tool_installed(tool_id):
            print(f"工具 {tool_id} 已经安装")
            return True

        install_method = self.get_install_method(config)
        if not install_method:
            print(f"错误: 当前系统 {self.system} 不支持自动安装工具 {tool_id}")
            print("请参考工具文档手动安装")
            return False

        tool_name = config["tool"]["name"]
        print(f"正在安装工具: {tool_name}")

        if install_method["method"] == "package":
            return self._install_via_package(tool_id, install_method)
        elif install_method["method"] == "download":
            return self._install_via_download(tool_id, install_method)
        else:
            print(f"不支持的安装方法: {install_method['method']}")
            return False

    def _install_via_package(self, tool_id: str, install_method: Dict[str, Any]) -> bool:
        """通过包管理器安装"""
        commands = install_method.get("commands", [])
        
        for command in commands:
            print(f"执行: {command}")
            try:
                result = subprocess.run(
                    command,
                    shell=True,
                    check=False,
                    text=True
                )
                if result.returncode == 0:
                    print(f"工具 {tool_id} 安装成功")
                    return True
            except subprocess.SubprocessError as e:
                print(f"命令执行失败: {e}")
                continue
                
        print(f"所有安装命令都失败")
        return False

    def _install_via_download(self, tool_id: str, install_method: Dict[str, Any]) -> bool:
        """通过下载安装"""
        url = install_method.get("url")
        if not url:
            print("错误: 没有下载URL")
            return False

        # 创建临时目录
        with tempfile.TemporaryDirectory() as temp_dir:
            temp_path = Path(temp_dir)
            filename = Path(url).name
            download_path = temp_path / filename
            
            # 下载文件
            if not self.download_file(url, download_path):
                return False

            # 如果是安装程序
            if install_method.get("installer", False):
                if self.system == "windows":
                    print("请运行下载的安装程序完成安装")
                    subprocess.Popen([str(download_path)], shell=True)
                    # 将安装程序移动到下载目录
                    final_path = Path.home() / "Downloads" / filename
                    shutil.copy2(download_path, final_path)
                    print(f"安装程序已保存到: {final_path}")
                    return True
                else:
                    print("当前系统不支持自动运行安装程序")
                    return False
            else:
                # 解压并安装到工具目录
                tool_install_dir = self.install_dir / tool_id
                tool_install_dir.mkdir(parents=True, exist_ok=True)
                
                if not self.extract_archive(download_path, tool_install_dir):
                    return False
                    
                # 添加到PATH（可选）
                self._add_to_path(tool_install_dir)
                
                print(f"工具 {tool_id} 安装到: {tool_install_dir}")
                
                # 执行安装后操作
                post_install = install_method.get("postInstall")
                if post_install:
                    print(f"安装后注意事项: {post_install}")
                    
                return True

    def _add_to_path(self, tool_dir: Path):
        """将工具目录添加到PATH（仅提示）"""
        print(f"\n请将以下目录添加到系统PATH环境变量:")
        print(f"{tool_dir}")
        
        if self.system == "windows":
            print("在Windows中，可以通过以下步骤添加到PATH:")
            print("1. 右键 '此电脑' -> '属性'")
            print("2. 点击 '高级系统设置'")
            print("3. 点击 '环境变量'")
            print("4. 在系统变量中找到 'Path'，点击 '编辑'")
            print("5. 点击 '新建'，添加上述路径")
        else:
            print("在Unix系统中，可以将以下行添加到 ~/.bashrc 或 ~/.zshrc:")
            print(f"export PATH=\"{tool_dir}:$PATH\"")

    def uninstall_tool(self, tool_id: str) -> bool:
        """卸载工具"""
        print(f"正在卸载工具: {tool_id}")
        
        # 删除安装目录
        tool_install_dir = self.install_dir / tool_id
        if tool_install_dir.exists():
            shutil.rmtree(tool_install_dir)
            print(f"已删除工具目录: {tool_install_dir}")
            
        print(f"工具 {tool_id} 卸载完成")
        print("注意: 如果是通过包管理器安装的，请手动使用包管理器卸载")
        return True

    def search_tools(self, query: str) -> List[Dict[str, Any]]:
        """搜索工具"""
        all_tools = self.list_available_tools()
        results = []
        
        query_lower = query.lower()
        for tool in all_tools:
            if (query_lower in tool["name"].lower() or 
                query_lower in tool["description"].lower() or
                query_lower in tool["category"].lower()):
                results.append(tool)
                
        return results

    def get_tool_info(self, tool_id: str) -> Optional[Dict[str, Any]]:
        """获取工具详细信息"""
        config = self.load_tool_config(tool_id)
        if not config:
            return None
            
        tool_config = config["tool"]
        return {
            **tool_config,
            "installed": self.is_tool_installed(tool_id),
            "install_methods": list(tool_config["executable"]["installMethods"].keys()),
            "templates": tool_config["templates"]
        }


def main():
    """命令行界面"""
    parser = argparse.ArgumentParser(
        description="漏洞索隐工具后端服务",
        formatter_class=argparse.RawDescriptionHelpFormatter,
        epilog="""
使用示例:
  python tool-backend-service.py list              # 列出所有工具
  python tool-backend-service.py install nmap      # 安装nmap
  python tool-backend-service.py uninstall nmap    # 卸载nmap
  python tool-backend-service.py search web        # 搜索包含'web'的工具
  python tool-backend-service.py info nmap         # 查看nmap详细信息
        """
    )
    
    parser.add_argument(
        "--config-dir",
        type=str,
        help="配置文件目录路径"
    )
    
    subparsers = parser.add_subparsers(dest="command", help="可用命令")
    
    # list命令
    list_parser = subparsers.add_parser("list", help="列出可用工具")
    list_parser.add_argument("--category", type=str, help="按分类过滤")
    
    # install命令
    install_parser = subparsers.add_parser("install", help="安装工具")
    install_parser.add_argument("tool_id", help="要安装的工具ID")
    
    # uninstall命令
    uninstall_parser = subparsers.add_parser("uninstall", help="卸载工具")
    uninstall_parser.add_argument("tool_id", help="要卸载的工具ID")
    
    # search命令
    search_parser = subparsers.add_parser("search", help="搜索工具")
    search_parser.add_argument("query", help="搜索关键词")
    
    # info命令
    info_parser = subparsers.add_parser("info", help="查看工具信息")
    info_parser.add_argument("tool_id", help="工具ID")
    
    args = parser.parse_args()
    
    if not args.command:
        parser.print_help()
        sys.exit(1)
    
    # 创建服务实例
    service = ToolBackendService(args.config_dir)
    
    try:
        if args.command == "list":
            if args.category:
                tools = service.list_tools_by_category(args.category)
            else:
                tools = service.list_available_tools()
                
            if not tools:
                print("没有找到工具")
            else:
                print(f"{'ID':<15} {'名称':<20} {'分类':<15} {'已安装':<8} {'描述'}")
                print("-" * 80)
                for tool in tools:
                    installed = "✓" if tool["installed"] else "✗"
                    print(f"{tool['id']:<15} {tool['name']:<20} {tool['category']:<15} {installed:<8} {tool['description'][:30]}...")
                    
        elif args.command == "install":
            success = service.install_tool(args.tool_id)
            sys.exit(0 if success else 1)
            
        elif args.command == "uninstall":
            success = service.uninstall_tool(args.tool_id)
            sys.exit(0 if success else 1)
            
        elif args.command == "search":
            tools = service.search_tools(args.query)
            if not tools:
                print(f"没有找到包含 '{args.query}' 的工具")
            else:
                print(f"找到 {len(tools)} 个工具:")
                print(f"{'ID':<15} {'名称':<20} {'分类':<15} {'已安装':<8} {'描述'}")
                print("-" * 80)
                for tool in tools:
                    installed = "✓" if tool["installed"] else "✗"
                    print(f"{tool['id']:<15} {tool['name']:<20} {tool['category']:<15} {installed:<8} {tool['description'][:30]}...")
                    
        elif args.command == "info":
            info = service.get_tool_info(args.tool_id)
            if not info:
                print(f"找不到工具: {args.tool_id}")
                sys.exit(1)
            else:
                print(f"工具信息: {info['name']}")
                print(f"ID: {info['id']}")
                print(f"版本: {info['version']}")
                print(f"分类: {info['category']}")
                print(f"描述: {info['description']}")
                print(f"主页: {info.get('homepage', 'N/A')}")
                print(f"已安装: {'是' if info['installed'] else '否'}")
                print(f"支持的系统: {', '.join(info['install_methods'])}")
                print(f"模板数量: {len(info['templates'])}")
                
    except KeyboardInterrupt:
        print("\n操作已取消")
        sys.exit(1)
    except Exception as e:
        print(f"错误: {e}")
        sys.exit(1)


if __name__ == "__main__":
    main()