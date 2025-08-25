#!/usr/bin/env python3
"""
漏洞索隐工具分发后端服务
提供工具配置文件的在线分发和管理
"""

from flask import Flask, jsonify, request, send_from_directory, render_template
from werkzeug.utils import secure_filename
from flask_cors import CORS
from flask_httpauth import HTTPBasicAuth
import os
import json
import sqlite3
import uuid
from datetime import datetime
import logging
from typing import Dict, List, Optional, Any
import hashlib
import requests
import re
from urllib.parse import urlparse
import zipfile
import tarfile
import shutil
from pathlib import Path

# 配置
BACKEND_USERNAME = "vulnindex"
BACKEND_PASSWORD = "VulnIndex2024!"
DATABASE_PATH = "tools_database.db"
TOOLS_DATA_DIR = "tools_data"
UPLOAD_FOLDER = "uploads"
MAX_CONTENT_LENGTH = 500 * 1024 * 1024  # 500MB 上传限制

# 允许的文件类型
ALLOWED_EXTENSIONS = {
    'exe', 'zip', 'tar', 'gz', 'tgz', 'tar.gz', 'deb', 'rpm', 
    'dmg', 'pkg', 'msi', '7z', 'rar', 'bin', 'run', 'sh', 'bat'
}

app = Flask(__name__)
app.config['MAX_CONTENT_LENGTH'] = MAX_CONTENT_LENGTH
CORS(app)
auth = HTTPBasicAuth()

# 配置日志
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

@auth.verify_password
def verify_password(username, password):
    """验证用户名和密码"""
    return username == BACKEND_USERNAME and password == BACKEND_PASSWORD

class ToolsDatabase:
    def __init__(self, db_path: str):
        self.db_path = db_path
        self.init_database()
        
    def init_database(self):
        """初始化数据库"""
        conn = sqlite3.connect(self.db_path)
        cursor = conn.cursor()
        
        # 创建工具表
        cursor.execute('''
        CREATE TABLE IF NOT EXISTS tools (
            id TEXT PRIMARY KEY,
            name TEXT NOT NULL,
            version TEXT NOT NULL,
            category TEXT NOT NULL,
            description TEXT NOT NULL,
            homepage TEXT,
            config_data TEXT NOT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            downloads INTEGER DEFAULT 0
        )
        ''')
        
        # 创建分类表
        cursor.execute('''
        CREATE TABLE IF NOT EXISTS categories (
            id TEXT PRIMARY KEY,
            name TEXT NOT NULL,
            description TEXT NOT NULL,
            icon TEXT,
            priority INTEGER DEFAULT 0,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
        ''')
        
        # 创建下载统计表
        cursor.execute('''
        CREATE TABLE IF NOT EXISTS download_stats (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            tool_id TEXT NOT NULL,
            client_ip TEXT,
            user_agent TEXT,
            downloaded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (tool_id) REFERENCES tools (id)
        )
        ''')
        
        conn.commit()
        conn.close()
        
        # 初始化默认分类
        self.init_default_categories()
        
    def init_default_categories(self):
        """初始化默认分类"""
        default_categories = [
            {
                "id": "network-security",
                "name": "网络安全工具",
                "description": "网络扫描、端口扫描、漏洞检测工具",
                "icon": "🔍",
                "priority": 1
            },
            {
                "id": "web-application",
                "name": "Web应用工具",
                "description": "Web应用安全测试、漏洞扫描工具",
                "icon": "🌐",
                "priority": 2
            },
            {
                "id": "cloud-security",
                "name": "云安全工具",
                "description": "云环境安全评估、配置检查工具",
                "icon": "☁️",
                "priority": 3
            },
            {
                "id": "binary-analysis",
                "name": "二进制分析工具",
                "description": "逆向工程、恶意软件分析工具",
                "icon": "🔧",
                "priority": 4
            },
            {
                "id": "api-testing",
                "name": "API测试工具",
                "description": "API安全测试、接口扫描工具",
                "icon": "🔌",
                "priority": 5
            },
            {
                "id": "ctf-tools",
                "name": "CTF专用工具",
                "description": "CTF竞赛专用安全工具",
                "icon": "🏆",
                "priority": 6
            },
            {
                "id": "information-gathering",
                "name": "信息收集工具",
                "description": "OSINT、信息搜集、侦察工具",
                "icon": "🔎",
                "priority": 7
            },
            {
                "id": "other-tools",
                "name": "其他工具",
                "description": "其他安全测试相关工具",
                "icon": "🛠️",
                "priority": 8
            }
        ]
        
        conn = sqlite3.connect(self.db_path)
        cursor = conn.cursor()
        
        for category in default_categories:
            cursor.execute('''
            INSERT OR REPLACE INTO categories 
            (id, name, description, icon, priority)
            VALUES (?, ?, ?, ?, ?)
            ''', (
                category["id"],
                category["name"], 
                category["description"],
                category["icon"],
                category["priority"]
            ))
            
        conn.commit()
        conn.close()
        
    def get_all_tools(self) -> List[Dict]:
        """获取所有工具"""
        conn = sqlite3.connect(self.db_path)
        cursor = conn.cursor()
        
        cursor.execute('''
        SELECT id, name, version, category, description, homepage, 
               created_at, updated_at, downloads
        FROM tools 
        ORDER BY name
        ''')
        
        tools = []
        for row in cursor.fetchall():
            tools.append({
                "id": row[0],
                "name": row[1],
                "version": row[2],
                "category": row[3],
                "description": row[4],
                "homepage": row[5],
                "created_at": row[6],
                "updated_at": row[7],
                "downloads": row[8]
            })
            
        conn.close()
        return tools
        
    def get_tools_by_category(self, category_id: str) -> List[Dict]:
        """根据分类获取工具"""
        conn = sqlite3.connect(self.db_path)
        cursor = conn.cursor()
        
        cursor.execute('''
        SELECT id, name, version, category, description, homepage,
               created_at, updated_at, downloads
        FROM tools 
        WHERE category = ?
        ORDER BY name
        ''', (category_id,))
        
        tools = []
        for row in cursor.fetchall():
            tools.append({
                "id": row[0],
                "name": row[1],
                "version": row[2],
                "category": row[3],
                "description": row[4],
                "homepage": row[5],
                "created_at": row[6],
                "updated_at": row[7],
                "downloads": row[8]
            })
            
        conn.close()
        return tools
        
    def get_tool_config(self, tool_id: str) -> Optional[Dict]:
        """获取工具配置"""
        conn = sqlite3.connect(self.db_path)
        cursor = conn.cursor()
        
        cursor.execute('''
        SELECT config_data FROM tools WHERE id = ?
        ''', (tool_id,))
        
        row = cursor.fetchone()
        conn.close()
        
        if row:
            return json.loads(row[0])
        return None
        
    def add_tool(self, tool_config: Dict) -> bool:
        """添加工具"""
        try:
            conn = sqlite3.connect(self.db_path)
            cursor = conn.cursor()
            
            tool = tool_config["tool"]
            cursor.execute('''
            INSERT OR REPLACE INTO tools 
            (id, name, version, category, description, homepage, config_data, updated_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            ''', (
                tool["id"],
                tool["name"],
                tool["version"],
                tool["category"],
                tool["description"],
                tool.get("homepage"),
                json.dumps(tool_config, ensure_ascii=False, indent=2),
                datetime.now().isoformat()
            ))
            
            conn.commit()
            conn.close()
            return True
            
        except Exception as e:
            logger.error(f"添加工具失败: {e}")
            return False
            
    def delete_tool(self, tool_id: str) -> bool:
        """删除工具"""
        try:
            conn = sqlite3.connect(self.db_path)
            cursor = conn.cursor()
            
            cursor.execute('DELETE FROM tools WHERE id = ?', (tool_id,))
            
            conn.commit()
            conn.close()
            return True
            
        except Exception as e:
            logger.error(f"删除工具失败: {e}")
            return False
            
    def get_all_categories(self) -> List[Dict]:
        """获取所有分类"""
        conn = sqlite3.connect(self.db_path)
        cursor = conn.cursor()
        
        cursor.execute('''
        SELECT id, name, description, icon, priority
        FROM categories 
        ORDER BY priority, name
        ''')
        
        categories = []
        for row in cursor.fetchall():
            categories.append({
                "id": row[0],
                "name": row[1],
                "description": row[2],
                "icon": row[3],
                "priority": row[4]
            })
            
        conn.close()
        return categories
        
    def search_tools(self, query: str) -> List[Dict]:
        """搜索工具"""
        conn = sqlite3.connect(self.db_path)
        cursor = conn.cursor()
        
        cursor.execute('''
        SELECT id, name, version, category, description, homepage,
               created_at, updated_at, downloads
        FROM tools 
        WHERE name LIKE ? OR description LIKE ? OR category LIKE ?
        ORDER BY name
        ''', (f"%{query}%", f"%{query}%", f"%{query}%"))
        
        tools = []
        for row in cursor.fetchall():
            tools.append({
                "id": row[0],
                "name": row[1],
                "version": row[2], 
                "category": row[3],
                "description": row[4],
                "homepage": row[5],
                "created_at": row[6],
                "updated_at": row[7],
                "downloads": row[8]
            })
            
        conn.close()
        return tools
        
    def record_download(self, tool_id: str, client_ip: str, user_agent: str):
        """记录下载统计"""
        try:
            conn = sqlite3.connect(self.db_path)
            cursor = conn.cursor()
            
            # 记录下载
            cursor.execute('''
            INSERT INTO download_stats (tool_id, client_ip, user_agent)
            VALUES (?, ?, ?)
            ''', (tool_id, client_ip, user_agent))
            
            # 更新工具下载计数
            cursor.execute('''
            UPDATE tools SET downloads = downloads + 1 
            WHERE id = ?
            ''', (tool_id,))
            
            conn.commit()
            conn.close()
            
        except Exception as e:
            logger.error(f"记录下载统计失败: {e}")

# GitHub API工具类
class GitHubReleaseManager:
    def __init__(self):
        self.api_base = "https://api.github.com"
        
    def parse_github_url(self, url: str) -> Optional[tuple]:
        """解析GitHub URL，返回(owner, repo)"""
        try:
            # 支持多种GitHub URL格式
            patterns = [
                r'github\.com/([^/]+)/([^/]+)/?(?:\.git)?$',
                r'github\.com/([^/]+)/([^/]+)/releases/?',
                r'github\.com/([^/]+)/([^/]+)/tree/.*',
                r'github\.com/([^/]+)/([^/]+)/blob/.*'
            ]
            
            for pattern in patterns:
                match = re.search(pattern, url)
                if match:
                    owner, repo = match.groups()
                    # 移除.git后缀
                    if repo.endswith('.git'):
                        repo = repo[:-4]
                    return owner, repo
            return None
        except Exception as e:
            logger.error(f"解析GitHub URL失败: {e}")
            return None
    
    def get_releases(self, owner: str, repo: str, limit: int = 10) -> List[Dict]:
        """获取GitHub仓库的releases列表"""
        try:
            url = f"{self.api_base}/repos/{owner}/{repo}/releases"
            params = {'per_page': limit}
            
            response = requests.get(url, params=params, timeout=30)
            response.raise_for_status()
            
            releases = response.json()
            result = []
            
            for release in releases:
                assets = []
                for asset in release.get('assets', []):
                    # 检测系统类型
                    system_type = self.detect_system_type(asset['name'])
                    assets.append({
                        'id': asset['id'],
                        'name': asset['name'],
                        'size': asset['size'],
                        'download_count': asset['download_count'],
                        'download_url': asset['browser_download_url'],
                        'system_type': system_type
                    })
                
                result.append({
                    'id': release['id'],
                    'tag_name': release['tag_name'],
                    'name': release['name'] or release['tag_name'],
                    'body': release['body'][:500] + '...' if len(release['body'] or '') > 500 else release['body'],
                    'prerelease': release['prerelease'],
                    'published_at': release['published_at'],
                    'assets': assets,
                    'assets_count': len(assets)
                })
            
            return result
            
        except Exception as e:
            logger.error(f"获取GitHub releases失败: {e}")
            return []
    
    def detect_system_type(self, filename: str) -> List[str]:
        """根据文件名检测系统类型"""
        filename_lower = filename.lower()
        systems = []
        
        # 操作系统检测
        if any(x in filename_lower for x in ['windows', 'win', 'win32', 'win64', '.exe', '.msi']):
            systems.append('windows')
        if any(x in filename_lower for x in ['linux', 'ubuntu', 'debian', 'centos', 'rhel']):
            systems.append('linux')
        if any(x in filename_lower for x in ['darwin', 'macos', 'mac', 'osx']):
            systems.append('macos')
        
        # 架构检测
        if any(x in filename_lower for x in ['x64', 'x86_64', 'amd64']):
            systems.append('x64')
        if any(x in filename_lower for x in ['x86', 'i386', '386']):
            systems.append('x86')
        if any(x in filename_lower for x in ['arm64', 'aarch64']):
            systems.append('arm64')
        if 'arm' in filename_lower and 'arm64' not in filename_lower:
            systems.append('arm')
        
        # 如果没有检测到系统类型，返回通用
        if not systems:
            systems.append('universal')
            
        return systems
    
    def download_asset(self, download_url: str, save_path: str) -> bool:
        """下载GitHub release资源"""
        try:
            response = requests.get(download_url, stream=True, timeout=300)
            response.raise_for_status()
            
            os.makedirs(os.path.dirname(save_path), exist_ok=True)
            
            with open(save_path, 'wb') as f:
                for chunk in response.iter_content(chunk_size=8192):
                    if chunk:
                        f.write(chunk)
            
            return True
            
        except Exception as e:
            logger.error(f"下载文件失败: {e}")
            return False

# 全局数据库实例
db = ToolsDatabase(DATABASE_PATH)
github_manager = GitHubReleaseManager()

# API路由
@app.route('/api/tools', methods=['GET'])
def get_tools():
    """获取工具列表"""
    category = request.args.get('category')
    search = request.args.get('search')
    
    if search:
        tools = db.search_tools(search)
    elif category:
        tools = db.get_tools_by_category(category)
    else:
        tools = db.get_all_tools()
        
    return jsonify({
        "success": True,
        "data": tools,
        "total": len(tools)
    })

@app.route('/api/tools/<tool_id>/config', methods=['GET'])
def get_tool_config(tool_id):
    """获取工具配置"""
    config = db.get_tool_config(tool_id)
    
    if config:
        # 记录下载统计
        client_ip = request.environ.get('HTTP_X_FORWARDED_FOR', request.environ['REMOTE_ADDR'])
        user_agent = request.headers.get('User-Agent', '')
        db.record_download(tool_id, client_ip, user_agent)
        
        return jsonify({
            "success": True,
            "data": config
        })
    else:
        return jsonify({
            "success": False,
            "error": "工具配置不存在"
        }), 404

@app.route('/api/categories', methods=['GET'])
def get_categories():
    """获取分类列表"""
    categories = db.get_all_categories()
    return jsonify({
        "success": True,
        "data": categories
    })

@app.route('/api/tools', methods=['POST'])
@auth.login_required
def add_tool():
    """添加工具（需要认证）"""
    try:
        tool_config = request.get_json()
        
        if not tool_config or "tool" not in tool_config:
            return jsonify({
                "success": False,
                "error": "无效的工具配置"
            }), 400
            
        success = db.add_tool(tool_config)
        
        if success:
            return jsonify({
                "success": True,
                "message": "工具添加成功"
            })
        else:
            return jsonify({
                "success": False,
                "error": "工具添加失败"
            }), 500
            
    except Exception as e:
        return jsonify({
            "success": False,
            "error": str(e)
        }), 400

@app.route('/api/tools/<tool_id>', methods=['DELETE'])
@auth.login_required
def delete_tool(tool_id):
    """删除工具（需要认证）"""
    success = db.delete_tool(tool_id)
    
    if success:
        return jsonify({
            "success": True,
            "message": "工具删除成功"
        })
    else:
        return jsonify({
            "success": False,
            "error": "工具删除失败"
        }), 500

@app.route('/api/github/releases', methods=['POST'])
@auth.login_required
def get_github_releases():
    """获取GitHub仓库的releases信息"""
    try:
        data = request.get_json()
        github_url = data.get('github_url', '').strip()
        
        if not github_url:
            return jsonify({
                "success": False,
                "error": "GitHub URL不能为空"
            }), 400
        
        # 解析GitHub URL
        parsed = github_manager.parse_github_url(github_url)
        if not parsed:
            return jsonify({
                "success": False,
                "error": "无效的GitHub URL格式"
            }), 400
        
        owner, repo = parsed
        
        # 获取releases
        releases = github_manager.get_releases(owner, repo)
        
        if not releases:
            return jsonify({
                "success": False,
                "error": "未找到任何releases或仓库不存在"
            }), 404
        
        return jsonify({
            "success": True,
            "data": {
                "owner": owner,
                "repo": repo,
                "releases": releases
            }
        })
        
    except Exception as e:
        logger.error(f"获取GitHub releases失败: {e}")
        return jsonify({
            "success": False,
            "error": str(e)
        }), 500

# 文件处理工具类
class FileManager:
    def __init__(self, upload_folder: str):
        self.upload_folder = upload_folder
        os.makedirs(upload_folder, exist_ok=True)
    
    def allowed_file(self, filename: str) -> bool:
        """检查文件类型是否允许"""
        if '.' not in filename:
            return False
        
        # 处理复合扩展名如 .tar.gz
        filename_lower = filename.lower()
        for ext in ALLOWED_EXTENSIONS:
            if filename_lower.endswith('.' + ext):
                return True
        return False
    
    def save_file(self, file, tool_id: str) -> dict:
        """保存上传的文件"""
        try:
            if not file or not file.filename:
                return {'success': False, 'error': '没有选择文件'}
            
            if not self.allowed_file(file.filename):
                return {'success': False, 'error': f'不支持的文件类型: {file.filename}'}
            
            # 创建工具目录
            tool_dir = os.path.join(TOOLS_DATA_DIR, tool_id)
            os.makedirs(tool_dir, exist_ok=True)
            
            # 保存文件
            filename = secure_filename(file.filename)
            file_path = os.path.join(tool_dir, filename)
            file.save(file_path)
            
            # 获取文件信息
            file_size = os.path.getsize(file_path)
            file_type = self.detect_file_type(filename)
            system_types = self.detect_system_types(filename)
            
            # 如果是压缩文件，尝试解压
            extracted_files = []
            if file_type in ['zip', 'tar', '7z']:
                extracted_files = self.extract_archive(file_path, tool_dir)
            
            return {
                'success': True,
                'file_path': file_path,
                'filename': filename,
                'file_size': file_size,
                'file_type': file_type,
                'system_types': system_types,
                'extracted_files': extracted_files
            }
            
        except Exception as e:
            logger.error(f"保存文件失败: {e}")
            return {'success': False, 'error': str(e)}
    
    def detect_file_type(self, filename: str) -> str:
        """检测文件类型"""
        filename_lower = filename.lower()
        
        if filename_lower.endswith('.exe') or filename_lower.endswith('.msi'):
            return 'executable'
        elif filename_lower.endswith('.zip'):
            return 'zip'
        elif filename_lower.endswith(('.tar', '.tar.gz', '.tgz')):
            return 'tar'
        elif filename_lower.endswith('.deb'):
            return 'deb'
        elif filename_lower.endswith('.rpm'):
            return 'rpm'
        elif filename_lower.endswith('.dmg'):
            return 'dmg'
        elif filename_lower.endswith(('.7z', '.rar')):
            return 'archive'
        else:
            return 'other'
    
    def detect_system_types(self, filename: str) -> list:
        """根据文件名检测系统类型"""
        filename_lower = filename.lower()
        systems = []
        
        # 操作系统检测
        if any(x in filename_lower for x in ['windows', 'win', 'win32', 'win64', '.exe', '.msi']):
            systems.append('windows')
        if any(x in filename_lower for x in ['linux', 'ubuntu', 'debian', 'centos', 'rhel', '.deb', '.rpm']):
            systems.append('linux')
        if any(x in filename_lower for x in ['darwin', 'macos', 'mac', 'osx', '.dmg']):
            systems.append('macos')
        
        # 架构检测
        if any(x in filename_lower for x in ['x64', 'x86_64', 'amd64']):
            systems.append('x64')
        if any(x in filename_lower for x in ['x86', 'i386', '386']) and 'x86_64' not in filename_lower:
            systems.append('x86')
        if any(x in filename_lower for x in ['arm64', 'aarch64']):
            systems.append('arm64')
        if 'arm' in filename_lower and 'arm64' not in filename_lower:
            systems.append('arm')
        
        # 如果没有检测到系统类型，返回通用
        if not systems:
            systems.append('universal')
            
        return systems
    
    def extract_archive(self, archive_path: str, extract_to: str) -> list:
        """解压档案文件"""
        extracted_files = []
        try:
            extract_dir = os.path.join(extract_to, 'extracted')
            os.makedirs(extract_dir, exist_ok=True)
            
            if archive_path.lower().endswith('.zip'):
                with zipfile.ZipFile(archive_path, 'r') as zip_ref:
                    zip_ref.extractall(extract_dir)
                    extracted_files = zip_ref.namelist()
            
            elif archive_path.lower().endswith(('.tar', '.tar.gz', '.tgz')):
                with tarfile.open(archive_path, 'r:*') as tar_ref:
                    tar_ref.extractall(extract_dir)
                    extracted_files = tar_ref.getnames()
            
            logger.info(f"成功解压 {len(extracted_files)} 个文件到 {extract_dir}")
            
        except Exception as e:
            logger.error(f"解压文件失败: {e}")
        
        return extracted_files

# 全局文件管理器
file_manager = FileManager(UPLOAD_FOLDER)

@app.route('/api/upload', methods=['POST'])
@auth.login_required
def upload_files():
    """上传工具文件"""
    try:
        tool_id = request.form.get('tool_id')
        if not tool_id:
            return jsonify({
                'success': False,
                'error': '缺少工具ID'
            }), 400
        
        if 'files' not in request.files:
            return jsonify({
                'success': False,
                'error': '没有上传文件'
            }), 400
        
        files = request.files.getlist('files')
        if not files or all(f.filename == '' for f in files):
            return jsonify({
                'success': False,
                'error': '没有选择文件'
            }), 400
        
        uploaded_files = []
        for file in files:
            if file.filename:
                result = file_manager.save_file(file, tool_id)
                if result['success']:
                    uploaded_files.append(result)
                else:
                    return jsonify(result), 400
        
        return jsonify({
            'success': True,
            'message': f'成功上传 {len(uploaded_files)} 个文件',
            'files': uploaded_files
        })
        
    except Exception as e:
        logger.error(f"上传文件失败: {e}")
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500

@app.route('/api/github/download', methods=['POST'])
@auth.login_required
def download_github_asset():
    """下载GitHub release资源"""
    try:
        data = request.get_json()
        download_url = data.get('download_url')
        filename = data.get('filename')
        tool_id = data.get('tool_id')
        
        if not all([download_url, filename, tool_id]):
            return jsonify({
                "success": False,
                "error": "缺少必要参数"
            }), 400
        
        # 创建保存路径
        tool_dir = os.path.join(TOOLS_DATA_DIR, tool_id)
        save_path = os.path.join(tool_dir, filename)
        
        # 下载文件
        success = github_manager.download_asset(download_url, save_path)
        
        if success:
            return jsonify({
                "success": True,
                "message": "文件下载成功",
                "file_path": save_path,
                "file_size": os.path.getsize(save_path)
            })
        else:
            return jsonify({
                "success": False,
                "error": "文件下载失败"
            }), 500
            
    except Exception as e:
        logger.error(f"下载GitHub资源失败: {e}")
        return jsonify({
            "success": False,
            "error": str(e)
        }), 500

@app.route('/api/registry', methods=['GET'])
def get_registry():
    """获取工具注册表"""
    tools = db.get_all_tools()
    categories = db.get_all_categories()
    
    registry = {
        "version": "1.0.0",
        "description": "漏洞索隐工具注册表 - 在线版本",
        "server_info": {
            "name": "VulnIndex Tools Backend",
            "version": "1.0.0",
            "updated_at": datetime.now().isoformat()
        },
        "categories": [
            {
                "id": cat["id"],
                "name": cat["name"],
                "description": cat["description"],
                "enabled": True
            }
            for cat in categories
        ],
        "tools": [
            {
                "id": tool["id"],
                "category": tool["category"],
                "enabled": True,
                "download_url": f"/api/tools/{tool['id']}/config"
            }
            for tool in tools
        ]
    }
    
    return jsonify({
        "success": True,
        "data": registry
    })

# 管理界面路由
@app.route('/')
def index():
    """管理界面首页"""
    return render_template('index.html')

@app.route('/admin')
@auth.login_required
def admin():
    """管理后台"""
    return render_template('admin.html')

# 错误处理
@app.errorhandler(404)
def not_found(error):
    return jsonify({
        "success": False,
        "error": "API endpoint not found"
    }), 404

@app.errorhandler(500)
def internal_error(error):
    return jsonify({
        "success": False,
        "error": "Internal server error"
    }), 500

if __name__ == '__main__':
    # 确保数据目录存在
    os.makedirs(TOOLS_DATA_DIR, exist_ok=True)
    
    # 启动服务
    print(f"漏洞索隐工具分发后端服务启动中...")
    print(f"管理账号: {BACKEND_USERNAME}")
    print(f"管理密码: {BACKEND_PASSWORD}")
    print(f"访问地址: http://localhost:5000")
    print(f"管理后台: http://localhost:5000/admin")
    
    app.run(debug=True, host='0.0.0.0', port=5000)