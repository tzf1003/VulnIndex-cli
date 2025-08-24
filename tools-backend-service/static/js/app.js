// 漏洞索隐工具中心前端逻辑

class ToolsApp {
    constructor() {
        this.currentCategory = null;
        this.currentSearch = null;
        this.tools = [];
        this.categories = [];
        
        this.init();
    }
    
    async init() {
        this.bindEvents();
        await this.loadCategories();
        await this.loadTools();
    }
    
    bindEvents() {
        // 搜索功能
        const searchInput = document.getElementById('searchInput');
        const searchButton = document.getElementById('searchButton');
        
        searchButton.addEventListener('click', () => this.handleSearch());
        searchInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                this.handleSearch();
            }
        });
        
        // 模态框关闭
        document.querySelectorAll('.close').forEach(closeBtn => {
            closeBtn.addEventListener('click', (e) => {
                const modal = e.target.closest('.modal');
                if (modal) {
                    modal.style.display = 'none';
                }
            });
        });
        
        // 点击模态框外部关闭
        window.addEventListener('click', (e) => {
            if (e.target.classList.contains('modal')) {
                e.target.style.display = 'none';
            }
        });
    }
    
    async loadCategories() {
        try {
            const response = await fetch('/api/categories');
            const result = await response.json();
            
            if (result.success) {
                this.categories = result.data;
                this.renderCategories();
            } else {
                console.error('加载分类失败:', result.error);
            }
        } catch (error) {
            console.error('加载分类失败:', error);
        }
    }
    
    async loadTools(category = null, search = null) {
        try {
            let url = '/api/tools';
            const params = new URLSearchParams();
            
            if (category) {
                params.append('category', category);
            }
            
            if (search) {
                params.append('search', search);
            }
            
            if (params.toString()) {
                url += '?' + params.toString();
            }
            
            const response = await fetch(url);
            const result = await response.json();
            
            if (result.success) {
                this.tools = result.data;
                this.renderTools();
                this.updateToolsCount(result.total);
            } else {
                console.error('加载工具失败:', result.error);
            }
        } catch (error) {
            console.error('加载工具失败:', error);
        }
    }
    
    renderCategories() {
        const container = document.getElementById('categoriesContainer');
        
        if (!this.categories.length) {
            container.innerHTML = '<p class="loading">加载分类中...</p>';
            return;
        }
        
        container.innerHTML = this.categories.map(category => `
            <div class="category-card" data-category="${category.id}" onclick="app.selectCategory('${category.id}')">
                <span class="category-icon">${category.icon}</span>
                <h3>${category.name}</h3>
                <p>${category.description}</p>
            </div>
        `).join('');
        
        // 添加"全部"选项
        container.insertAdjacentHTML('afterbegin', `
            <div class="category-card ${!this.currentCategory ? 'active' : ''}" onclick="app.selectCategory(null)">
                <span class="category-icon">📋</span>
                <h3>全部工具</h3>
                <p>查看所有可用的安全测试工具</p>
            </div>
        `);
    }
    
    renderTools() {
        const container = document.getElementById('toolsContainer');
        
        if (!this.tools.length) {
            container.innerHTML = '<div class="empty-state"></div>';
            return;
        }
        
        container.innerHTML = this.tools.map(tool => {
            const categoryInfo = this.categories.find(cat => cat.id === tool.category);
            const categoryName = categoryInfo ? categoryInfo.name : tool.category;
            
            return `
                <div class="tool-card" onclick="app.showToolDetails('${tool.id}')">
                    <div class="tool-header">
                        <div>
                            <div class="tool-title">${tool.name}</div>
                            <div class="tool-version">v${tool.version}</div>
                        </div>
                    </div>
                    <div class="tool-category">${categoryName}</div>
                    <div class="tool-description">${tool.description}</div>
                    <div class="tool-stats">
                        <div class="tool-downloads">
                            <span>📥</span>
                            <span>${tool.downloads} 次下载</span>
                        </div>
                        <div class="tool-updated">
                            ${new Date(tool.updated_at).toLocaleDateString('zh-CN')}
                        </div>
                    </div>
                </div>
            `;
        }).join('');
    }
    
    selectCategory(categoryId) {
        this.currentCategory = categoryId;
        
        // 更新分类卡片状态
        document.querySelectorAll('.category-card').forEach(card => {
            card.classList.remove('active');
        });
        
        const selectedCard = categoryId 
            ? document.querySelector(`[data-category="${categoryId}"]`)
            : document.querySelector('.category-card');
            
        if (selectedCard) {
            selectedCard.classList.add('active');
        }
        
        // 更新标题
        const titleElement = document.getElementById('toolsSectionTitle');
        if (categoryId) {
            const category = this.categories.find(cat => cat.id === categoryId);
            titleElement.textContent = category ? category.name : '工具列表';
        } else {
            titleElement.textContent = '所有工具';
        }
        
        // 重新加载工具
        this.loadTools(categoryId, this.currentSearch);
    }
    
    handleSearch() {
        const searchInput = document.getElementById('searchInput');
        const query = searchInput.value.trim();
        
        this.currentSearch = query || null;
        
        // 清除分类选择
        if (query) {
            this.currentCategory = null;
            document.querySelectorAll('.category-card').forEach(card => {
                card.classList.remove('active');
            });
        }
        
        // 更新标题
        const titleElement = document.getElementById('toolsSectionTitle');
        titleElement.textContent = query ? `搜索结果: "${query}"` : '所有工具';
        
        // 重新加载工具
        this.loadTools(this.currentCategory, this.currentSearch);
    }
    
    async showToolDetails(toolId) {
        try {
            const response = await fetch(`/api/tools/${toolId}/config`);
            const result = await response.json();
            
            if (result.success) {
                this.renderToolDetails(result.data);
                document.getElementById('toolModal').style.display = 'block';
            } else {
                alert('获取工具详情失败: ' + result.error);
            }
        } catch (error) {
            console.error('获取工具详情失败:', error);
            alert('获取工具详情失败');
        }
    }
    
    renderToolDetails(toolConfig) {
        const tool = toolConfig.tool;
        const categoryInfo = this.categories.find(cat => cat.id === tool.category);
        const categoryName = categoryInfo ? categoryInfo.name : tool.category;
        
        const installMethods = Object.keys(tool.executable.installMethods || {}).join(', ') || '暂无';
        const templatesCount = tool.templates ? tool.templates.length : 0;
        const parametersCount = tool.parameters ? tool.parameters.length : 0;
        
        const detailsHtml = `
            <div style="padding: 1rem 0;">
                <h2>${tool.name} <span style="font-size: 0.8em; color: #666;">v${tool.version}</span></h2>
                
                <div style="margin: 1.5rem 0;">
                    <p><strong>分类:</strong> <span style="background: linear-gradient(45deg, #667eea, #764ba2); color: white; padding: 0.25rem 0.75rem; border-radius: 15px; font-size: 0.9rem;">${categoryName}</span></p>
                    <p><strong>描述:</strong> ${tool.description}</p>
                    ${tool.homepage ? `<p><strong>官方网站:</strong> <a href="${tool.homepage}" target="_blank">${tool.homepage}</a></p>` : ''}
                </div>
                
                <div style="margin: 1.5rem 0;">
                    <h3>执行配置</h3>
                    <p><strong>命令:</strong> <code style="background: #f0f0f0; padding: 0.25rem 0.5rem; border-radius: 4px;">${tool.executable.command}</code></p>
                    <p><strong>检查命令:</strong> <code style="background: #f0f0f0; padding: 0.25rem 0.5rem; border-radius: 4px;">${tool.executable.checkCommand}</code></p>
                    <p><strong>支持平台:</strong> ${installMethods}</p>
                </div>
                
                <div style="margin: 1.5rem 0;">
                    <h3>配置统计</h3>
                    <p>📊 参数数量: ${parametersCount}</p>
                    <p>📝 模板数量: ${templatesCount}</p>
                </div>
                
                <div style="margin: 1.5rem 0;">
                    <h3>使用方法</h3>
                    <div style="background: #f8f9fa; padding: 1rem; border-radius: 8px; border-left: 4px solid #667eea;">
                        <p>1. 在VulnIndex CLI中使用 <code>/tools install ${tool.id}</code> 安装此工具</p>
                        <p>2. 安装完成后，AI助手将自动识别此工具并可在对话中调用</p>
                        <p>3. 直接向AI描述您的安全测试需求，AI会自动选择合适的工具和参数</p>
                    </div>
                </div>
                
                ${tool.templates && tool.templates.length > 0 ? `
                <div style="margin: 1.5rem 0;">
                    <h3>可用模板</h3>
                    ${tool.templates.map(template => `
                        <div style="background: #f8f9fa; padding: 1rem; margin: 0.5rem 0; border-radius: 8px;">
                            <p><strong>${template.description}</strong></p>
                            <p><code style="background: #fff; padding: 0.5rem; border-radius: 4px; display: block; margin-top: 0.5rem;">${template.command}</code></p>
                            ${template.example ? `<p><small>示例: <code>${template.example}</code></small></p>` : ''}
                        </div>
                    `).join('')}
                </div>
                ` : ''}
                
                <div style="margin: 2rem 0 0 0; padding: 1rem; background: linear-gradient(45deg, #667eea, #764ba2); color: white; border-radius: 8px; text-align: center;">
                    <p><strong>🔍 VulnIndex CLI 集成工具</strong></p>
                    <p style="margin-top: 0.5rem; opacity: 0.9;">此工具可通过VulnIndex CLI的AI助手智能调用</p>
                </div>
            </div>
        `;
        
        document.getElementById('toolDetails').innerHTML = detailsHtml;
    }
    
    updateToolsCount(count) {
        document.getElementById('toolsCount').textContent = `${count} 个工具`;
    }
}

// 初始化应用
let app;
document.addEventListener('DOMContentLoaded', () => {
    app = new ToolsApp();
});