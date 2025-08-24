#!/usr/bin/env python3
"""
漏洞索隐工具分发后端服务
提供工具配置文件的在线分发和管理
"""

from flask import Flask, jsonify, request, send_from_directory, render_template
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

# 配置
BACKEND_USERNAME = "vulnindex"
BACKEND_PASSWORD = "VulnIndex2024!"
DATABASE_PATH = "tools_database.db"
TOOLS_DATA_DIR = "tools_data"

app = Flask(__name__)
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

# 全局数据库实例
db = ToolsDatabase(DATABASE_PATH)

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