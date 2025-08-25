// 管理后台JavaScript功能

let currentTool = null;
let tools = [];
let categories = [];
let currentGitHubData = null;
let selectedRelease = null;
let selectedAsset = null;
let uploadedFiles = [];
let systemConfigs = [];

// 页面加载完成后初始化
document.addEventListener('DOMContentLoaded', function() {
    loadCategories();
    loadTools();
    loadStats();
    bindEvents();
});

// 绑定事件
function bindEvents() {
    // 添加工具按钮
    document.getElementById('addToolBtn').addEventListener('click', () => {
        openAddToolModal();
    });
    
    // GitHub导入按钮
    document.getElementById('importGitHubBtn').addEventListener('click', () => {
        openGitHubImportModal();
    });
    
    // 筛选器事件
    document.getElementById('categoryFilter').addEventListener('change', filterTools);
    document.getElementById('searchFilter').addEventListener('input', filterTools);
    
    // 表单事件
    document.getElementById('toolForm').addEventListener('submit', saveTool);
    document.getElementById('generateJsonBtn').addEventListener('click', generateJsonConfig);
    document.getElementById('validateJsonBtn').addEventListener('click', validateJsonConfig);
    
    // 关闭模态框
    document.querySelectorAll('.close').forEach(closeBtn => {
        closeBtn.addEventListener('click', (e) => {
            const modal = e.target.closest('.modal');
            closeModal(modal.id);
        });
    });
    
    // 点击模态框外部关闭
    window.addEventListener('click', (e) => {
        if (e.target.classList.contains('modal')) {
            closeModal(e.target.id);
        }
    });
    
    // GitHub导入相关事件（延迟绑定，因为元素可能还没有加载）
    setTimeout(() => {
        const fetchReleasesBtn = document.getElementById('fetchReleasesBtn');
        const githubToolForm = document.getElementById('githubToolForm');
        const downloadAndSaveBtn = document.getElementById('downloadAndSaveBtn');
        
        if (fetchReleasesBtn) {
            fetchReleasesBtn.addEventListener('click', fetchGitHubReleases);
        }
        if (githubToolForm) {
            githubToolForm.addEventListener('submit', (e) => e.preventDefault());
        }
        if (downloadAndSaveBtn) {
            downloadAndSaveBtn.addEventListener('click', downloadAndSaveTool);
        }
        
        // 文件上传相关事件
        const toolFiles = document.getElementById('toolFiles');
        const addSystemConfigBtn = document.getElementById('addSystemConfigBtn');
        const uploadFilesBtn = document.getElementById('uploadFilesBtn');
        
        if (toolFiles) {
            toolFiles.addEventListener('change', handleFileSelection);
        }
        if (addSystemConfigBtn) {
            addSystemConfigBtn.addEventListener('click', addSystemConfig);
        }
        if (uploadFilesBtn) {
            uploadFilesBtn.addEventListener('click', uploadFiles);
        }
    }, 100);
}

// 加载统计信息
async function loadStats() {
    try {
        const response = await fetch('/api/tools');
        const data = await response.json();
        
        if (data.success) {
            const tools = data.data;
            const totalDownloads = tools.reduce((sum, tool) => sum + (tool.downloads || 0), 0);
            
            document.getElementById('totalTools').textContent = tools.length;
            document.getElementById('totalDownloads').textContent = totalDownloads;
            document.getElementById('todayDownloads').textContent = '0'; // 需要后端支持
        }
        
        const categoriesResponse = await fetch('/api/categories');
        const categoriesData = await categoriesResponse.json();
        
        if (categoriesData.success) {
            document.getElementById('totalCategories').textContent = categoriesData.data.length;
        }
        
    } catch (error) {
        console.error('加载统计信息失败:', error);
    }
}

// 加载分类
async function loadCategories() {
    try {
        const response = await fetch('/api/categories');
        const data = await response.json();
        
        if (data.success) {
            categories = data.data;
            
            // 更新筛选器下拉框
            const categoryFilter = document.getElementById('categoryFilter');
            const toolCategory = document.getElementById('toolCategory');
            
            // 清空现有选项
            categoryFilter.innerHTML = '<option value="">所有分类</option>';
            if (toolCategory) {
                toolCategory.innerHTML = '<option value="">选择分类</option>';
            }
            
            // 添加分类选项
            categories.forEach(category => {
                const option = new Option(category.name, category.id);
                categoryFilter.add(option.cloneNode(true));
                if (toolCategory) {
                    toolCategory.add(option);
                }
            });
        }
    } catch (error) {
        console.error('加载分类失败:', error);
        showAlert('加载分类失败', 'error');
    }
}

// 加载工具列表
async function loadTools() {
    try {
        const response = await fetch('/api/tools');
        const data = await response.json();
        
        if (data.success) {
            tools = data.data;
            renderToolsTable(tools);
        }
    } catch (error) {
        console.error('加载工具列表失败:', error);
        showAlert('加载工具列表失败', 'error');
    }
}

// 渲染工具表格
function renderToolsTable(toolsData) {
    const tbody = document.querySelector('#toolsTable tbody');
    tbody.innerHTML = '';
    
    toolsData.forEach(tool => {
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${tool.id}</td>
            <td>${tool.name}</td>
            <td>${tool.version}</td>
            <td>${getCategoryName(tool.category)}</td>
            <td>${tool.downloads || 0}</td>
            <td>${formatDate(tool.updated_at)}</td>
            <td>
                <div class="action-buttons">
                    <button class="btn btn-sm btn-secondary" onclick="viewTool('${tool.id}')">查看</button>
                    <button class="btn btn-sm btn-primary" onclick="editTool('${tool.id}')">编辑</button>
                    <button class="btn btn-sm btn-danger" onclick="deleteTool('${tool.id}')">删除</button>
                </div>
            </td>
        `;
        tbody.appendChild(row);
    });
}

// 筛选工具
function filterTools() {
    const categoryFilter = document.getElementById('categoryFilter').value;
    const searchFilter = document.getElementById('searchFilter').value.toLowerCase();
    
    let filteredTools = tools;
    
    // 按分类筛选
    if (categoryFilter) {
        filteredTools = filteredTools.filter(tool => tool.category === categoryFilter);
    }
    
    // 按搜索关键词筛选
    if (searchFilter) {
        filteredTools = filteredTools.filter(tool => 
            tool.name.toLowerCase().includes(searchFilter) ||
            tool.description.toLowerCase().includes(searchFilter) ||
            tool.id.toLowerCase().includes(searchFilter)
        );
    }
    
    renderToolsTable(filteredTools);
}

// 获取分类名称
function getCategoryName(categoryId) {
    const category = categories.find(cat => cat.id === categoryId);
    return category ? category.name : categoryId;
}

// 格式化日期
function formatDate(dateStr) {
    if (!dateStr) return '-';
    const date = new Date(dateStr);
    return date.toLocaleDateString('zh-CN') + ' ' + date.toLocaleTimeString('zh-CN', {
        hour: '2-digit',
        minute: '2-digit'
    });
}

// 打开添加工具模态框
function openAddToolModal() {
    currentTool = null;
    uploadedFiles = [];
    systemConfigs = [];
    
    document.getElementById('modalTitle').textContent = '添加新工具';
    document.getElementById('toolForm').reset();
    document.getElementById('toolConfigJson').value = '';
    
    // 重置文件上传和系统配置显示
    renderUploadedFiles();
    renderSystemConfigs();
    
    openModal('toolFormModal');
}

// 查看工具详情
async function viewTool(toolId) {
    try {
        const response = await fetch(`/api/tools/${toolId}/config`);
        const data = await response.json();
        
        if (data.success) {
            const tool = data.data;
            const content = document.getElementById('viewToolContent');
            
            content.innerHTML = `
                <div class="tool-detail">
                    <h5>基本信息</h5>
                    <p><strong>ID:</strong> ${tool.tool.id}</p>
                    <p><strong>名称:</strong> ${tool.tool.name}</p>
                    <p><strong>版本:</strong> ${tool.tool.version}</p>
                    <p><strong>分类:</strong> ${getCategoryName(tool.tool.category)}</p>
                    <p><strong>描述:</strong> ${tool.tool.description}</p>
                    ${tool.tool.homepage ? `<p><strong>官网:</strong> <a href="${tool.tool.homepage}" target="_blank">${tool.tool.homepage}</a></p>` : ''}
                </div>
                
                <div class="tool-detail">
                    <h5>完整配置</h5>
                    <pre><code>${JSON.stringify(tool, null, 2)}</code></pre>
                </div>
            `;
            
            openModal('viewToolModal');
        }
    } catch (error) {
        console.error('加载工具详情失败:', error);
        showAlert('加载工具详情失败', 'error');
    }
}

// 编辑工具
async function editTool(toolId) {
    try {
        const response = await fetch(`/api/tools/${toolId}/config`);
        const data = await response.json();
        
        if (data.success) {
            currentTool = data.data;
            const tool = currentTool.tool;
            
            document.getElementById('modalTitle').textContent = '编辑工具';
            document.getElementById('toolId').value = tool.id;
            document.getElementById('toolName').value = tool.name;
            document.getElementById('toolVersion').value = tool.version;
            document.getElementById('toolCategory').value = tool.category;
            document.getElementById('toolDescription').value = tool.description;
            document.getElementById('toolHomepage').value = tool.homepage || '';
            document.getElementById('toolCommand').value = tool.command || '';
            document.getElementById('toolCheckCommand').value = tool.check_command || '';
            document.getElementById('toolConfigJson').value = JSON.stringify(currentTool, null, 2);
            
            openModal('toolFormModal');
        }
    } catch (error) {
        console.error('加载工具配置失败:', error);
        showAlert('加载工具配置失败', 'error');
    }
}

// 删除工具
async function deleteTool(toolId) {
    if (!confirm('确定要删除这个工具吗？此操作不可恢复。')) {
        return;
    }
    
    try {
        const response = await fetch(`/api/tools/${toolId}`, {
            method: 'DELETE',
            headers: {
                'Authorization': 'Basic ' + btoa('vulnindex:VulnIndex2024!')
            }
        });
        
        const data = await response.json();
        
        if (data.success) {
            showAlert('工具删除成功', 'success');
            loadTools();
            loadStats();
        } else {
            showAlert(data.error || '删除工具失败', 'error');
        }
    } catch (error) {
        console.error('删除工具失败:', error);
        showAlert('删除工具失败', 'error');
    }
}

// 生成JSON配置
function generateJsonConfig() {
    const toolId = document.getElementById('toolId').value;
    const toolName = document.getElementById('toolName').value;
    const toolVersion = document.getElementById('toolVersion').value;
    const toolCategory = document.getElementById('toolCategory').value;
    const toolDescription = document.getElementById('toolDescription').value;
    const toolHomepage = document.getElementById('toolHomepage').value;
    const toolCommand = document.getElementById('toolCommand').value;
    const toolCheckCommand = document.getElementById('toolCheckCommand').value;
    
    if (!toolId || !toolName || !toolVersion || !toolCategory) {
        showAlert('请填写基本信息字段', 'error');
        return;
    }
    
    // 构建安装方法
    const installationMethods = [];
    
    // 添加上传文件的安装方法
    if (uploadedFiles.length > 0) {
        uploadedFiles.forEach(file => {
            installationMethods.push({
                type: "local_file",
                name: "本地文件",
                filename: file.filename,
                file_type: file.file_type,
                file_size: file.file_size,
                system_types: file.system_types,
                extracted_files: file.extracted_files
            });
        });
    }
    
    // 添加包管理器安装方法（如果有默认命令）
    if (toolCommand) {
        installationMethods.push({
            type: "package_manager",
            name: "apt",
            command: `sudo apt-get update && sudo apt-get install -y ${toolCommand}`,
            supported_os: ["ubuntu", "debian"]
        });
    }
    
    const config = {
        tool: {
            id: toolId,
            name: toolName,
            version: toolVersion,
            category: toolCategory,
            description: toolDescription,
            homepage: toolHomepage || undefined,
            command: toolCommand || undefined,
            check_command: toolCheckCommand || undefined,
            installation: {
                methods: installationMethods
            },
            system_configs: systemConfigs.map(config => ({
                systems: config.systems,
                file: config.file,
                command: config.command,
                check_command: config.check_command,
                install_command: config.install_command
            })),
            uploaded_files: uploadedFiles,
            parameters: [],
            templates: [
                {
                    id: "default",
                    name: "默认扫描",
                    description: `使用${toolName}进行默认扫描`,
                    command_template: `${toolCommand || toolId} {{target}}`
                }
            ]
        }
    };
    
    // 清理undefined值
    const cleanConfig = JSON.parse(JSON.stringify(config));
    
    document.getElementById('toolConfigJson').value = JSON.stringify(cleanConfig, null, 2);
}

// 验证JSON配置
function validateJsonConfig() {
    const jsonText = document.getElementById('toolConfigJson').value;
    
    if (!jsonText.trim()) {
        showAlert('请输入JSON配置', 'error');
        return;
    }
    
    try {
        const config = JSON.parse(jsonText);
        
        // 基本验证
        if (!config.tool) {
            throw new Error('缺少tool字段');
        }
        
        const requiredFields = ['id', 'name', 'version', 'category', 'description'];
        for (const field of requiredFields) {
            if (!config.tool[field]) {
                throw new Error(`缺少必需字段: ${field}`);
            }
        }
        
        showAlert('JSON配置验证通过', 'success');
        
    } catch (error) {
        showAlert('JSON配置验证失败: ' + error.message, 'error');
    }
}

// 保存工具
async function saveTool(e) {
    e.preventDefault();
    
    const jsonText = document.getElementById('toolConfigJson').value;
    
    if (!jsonText.trim()) {
        showAlert('请输入工具配置JSON', 'error');
        return;
    }
    
    try {
        const config = JSON.parse(jsonText);
        
        const response = await fetch('/api/tools', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': 'Basic ' + btoa('vulnindex:VulnIndex2024!')
            },
            body: JSON.stringify(config)
        });
        
        const data = await response.json();
        
        if (data.success) {
            showAlert(currentTool ? '工具更新成功' : '工具添加成功', 'success');
            closeModal('toolFormModal');
            loadTools();
            loadStats();
        } else {
            showAlert(data.error || '保存工具失败', 'error');
        }
    } catch (error) {
        console.error('保存工具失败:', error);
        showAlert('保存工具失败: ' + error.message, 'error');
    }
}

// 打开模态框
function openModal(modalId) {
    document.getElementById(modalId).style.display = 'block';
}

// 关闭模态框
function closeModal(modalId) {
    document.getElementById(modalId).style.display = 'none';
}

// 显示提示信息
function showAlert(message, type = 'info') {
    // 创建提示框
    const alert = document.createElement('div');
    alert.className = `alert alert-${type}`;
    alert.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        padding: 12px 20px;
        border-radius: 6px;
        z-index: 10000;
        max-width: 300px;
        box-shadow: 0 4px 12px rgba(0,0,0,0.15);
    `;
    
    // 设置样式和内容
    switch (type) {
        case 'success':
            alert.style.backgroundColor = '#d4edda';
            alert.style.color = '#155724';
            alert.style.border = '1px solid #c3e6cb';
            break;
        case 'error':
            alert.style.backgroundColor = '#f8d7da';
            alert.style.color = '#721c24';
            alert.style.border = '1px solid #f5c6cb';
            break;
        default:
            alert.style.backgroundColor = '#d1ecf1';
            alert.style.color = '#0c5460';
            alert.style.border = '1px solid #bee5eb';
    }
    
    alert.textContent = message;
    document.body.appendChild(alert);
    
    // 自动移除
    setTimeout(() => {
        if (alert.parentNode) {
            alert.parentNode.removeChild(alert);
        }
    }, 3000);
}

// === GitHub导入功能 ===

// 打开GitHub导入模态框
function openGitHubImportModal() {
    resetGitHubImport();
    openModal('githubImportModal');
}

// 重置GitHub导入状态
function resetGitHubImport() {
    currentGitHubData = null;
    selectedRelease = null;
    selectedAsset = null;
    
    // 重置表单
    document.getElementById('githubUrl').value = '';
    document.getElementById('releasesContainer').innerHTML = '';
    document.getElementById('assetsContainer').innerHTML = '';
    document.getElementById('githubToolForm').reset();
    
    // 显示第一步
    document.getElementById('step1').style.display = 'block';
    document.getElementById('step2').style.display = 'none';
    document.getElementById('step3').style.display = 'none';
    document.getElementById('step4').style.display = 'none';
    
    // 加载分类到GitHub表单
    const githubCategorySelect = document.getElementById('githubToolCategory');
    githubCategorySelect.innerHTML = '<option value="">选择分类</option>';
    categories.forEach(category => {
        const option = new Option(category.name, category.id);
        githubCategorySelect.add(option);
    });
}

// 获取GitHub Releases
async function fetchGitHubReleases() {
    const githubUrl = document.getElementById('githubUrl').value.trim();
    
    if (!githubUrl) {
        showAlert('请输入GitHub URL', 'error');
        return;
    }
    
    showProgress('正在获取Releases信息...');
    
    try {
        const response = await fetch('/api/github/releases', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': 'Basic ' + btoa('vulnindex:VulnIndex2024!')
            },
            body: JSON.stringify({ github_url: githubUrl })
        });
        
        const data = await response.json();
        
        if (data.success) {
            currentGitHubData = data.data;
            renderReleases(data.data.releases);
            document.getElementById('step2').style.display = 'block';
            showAlert('成功获取到 ' + data.data.releases.length + ' 个版本', 'success');
        } else {
            showAlert(data.error || '获取Releases失败', 'error');
        }
    } catch (error) {
        console.error('获取GitHub releases失败:', error);
        showAlert('获取Releases失败: ' + error.message, 'error');
    } finally {
        hideProgress();
    }
}

// 渲染Releases列表
function renderReleases(releases) {
    const container = document.getElementById('releasesContainer');
    container.innerHTML = '';
    
    if (releases.length === 0) {
        container.innerHTML = '<p class="text-muted">未找到任何Releases</p>';
        return;
    }
    
    releases.forEach(release => {
        const releaseCard = document.createElement('div');
        releaseCard.className = 'release-card';
        releaseCard.dataset.releaseId = release.id;
        
        releaseCard.innerHTML = `
            <div class="release-header">
                <div class="release-title">${release.name}</div>
                <div class="release-tag ${release.prerelease ? 'prerelease-tag' : ''}">
                    ${release.tag_name}
                </div>
            </div>
            <div class="release-meta">
                发布时间: ${formatDate(release.published_at)}
                ${release.prerelease ? ' • 预发布版本' : ''}
            </div>
            ${release.body ? `<div class="release-description">${release.body}</div>` : ''}
            <div class="assets-count">
                ${release.assets_count} 个文件可下载
            </div>
        `;
        
        releaseCard.addEventListener('click', () => selectRelease(release));
        container.appendChild(releaseCard);
    });
}

// 选择Release版本
function selectRelease(release) {
    selectedRelease = release;
    
    // 更新UI选中状态
    document.querySelectorAll('.release-card').forEach(card => {
        card.classList.remove('selected');
    });
    
    document.querySelector(`[data-release-id="${release.id}"]`).classList.add('selected');
    
    // 显示Assets
    renderAssets(release.assets);
    document.getElementById('step3').style.display = 'block';
    
    showAlert('已选择版本: ' + release.tag_name, 'success');
}

// 渲染Assets列表
function renderAssets(assets) {
    const container = document.getElementById('assetsContainer');
    container.innerHTML = '';
    
    if (assets.length === 0) {
        container.innerHTML = '<p class="text-muted">该版本没有可下载的文件</p>';
        return;
    }
    
    assets.forEach(asset => {
        const assetCard = document.createElement('div');
        assetCard.className = 'asset-card';
        assetCard.dataset.assetId = asset.id;
        
        assetCard.innerHTML = `
            <div class="asset-header">
                <div class="asset-name">${asset.name}</div>
                <div class="asset-size">${formatFileSize(asset.size)}</div>
            </div>
            <div class="system-tags">
                ${asset.system_type.map(type => `<span class="system-tag ${type}">${type}</span>`).join('')}
            </div>
            <div class="file-info">
                下载次数: ${asset.download_count} • ID: ${asset.id}
            </div>
        `;
        
        assetCard.addEventListener('click', () => selectAsset(asset));
        container.appendChild(assetCard);
    });
}

// 选择Asset文件
function selectAsset(asset) {
    selectedAsset = asset;
    
    // 更新UI选中状态
    document.querySelectorAll('.asset-card').forEach(card => {
        card.classList.remove('selected');
    });
    
    document.querySelector(`[data-asset-id="${asset.id}"]`).classList.add('selected');
    
    // 填充工具信息
    fillToolInformation();
    document.getElementById('step4').style.display = 'block';
    
    showAlert('已选择文件: ' + asset.name, 'success');
}

// 填充工具信息
function fillToolInformation() {
    if (!currentGitHubData || !selectedRelease || !selectedAsset) return;
    
    const repoName = currentGitHubData.repo;
    const toolId = repoName.toLowerCase().replace(/[^a-z0-9-]/g, '-');
    
    document.getElementById('githubToolId').value = toolId;
    document.getElementById('githubToolName').value = repoName;
    document.getElementById('githubToolVersion').value = selectedRelease.tag_name;
    document.getElementById('githubToolHomepage').value = `https://github.com/${currentGitHubData.owner}/${currentGitHubData.repo}`;
    
    // 根据仓库名称猜测描述
    let description = selectedRelease.body || `${repoName} - GitHub开源安全工具`;
    if (description.length > 200) {
        description = description.substring(0, 200) + '...';
    }
    document.getElementById('githubToolDescription').value = description;
}

// 下载并保存工具
async function downloadAndSaveTool() {
    if (!selectedAsset) {
        showAlert('请先选择要下载的文件', 'error');
        return;
    }
    
    const toolId = document.getElementById('githubToolId').value;
    const toolName = document.getElementById('githubToolName').value;
    const toolVersion = document.getElementById('githubToolVersion').value;
    const toolCategory = document.getElementById('githubToolCategory').value;
    const toolDescription = document.getElementById('githubToolDescription').value;
    const toolHomepage = document.getElementById('githubToolHomepage').value;
    
    if (!toolId || !toolName || !toolVersion || !toolCategory || !toolDescription) {
        showAlert('请填写所有必需字段', 'error');
        return;
    }
    
    showProgress('正在下载文件并保存工具...');
    
    try {
        // 步骤1: 下载文件
        const downloadResponse = await fetch('/api/github/download', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': 'Basic ' + btoa('vulnindex:VulnIndex2024!')
            },
            body: JSON.stringify({
                download_url: selectedAsset.download_url,
                filename: selectedAsset.name,
                tool_id: toolId
            })
        });
        
        const downloadData = await downloadResponse.json();
        
        if (!downloadData.success) {
            throw new Error(downloadData.error || '文件下载失败');
        }
        
        // 步骤2: 创建工具配置
        const toolConfig = {
            tool: {
                id: toolId,
                name: toolName,
                version: toolVersion,
                category: toolCategory,
                description: toolDescription,
                homepage: toolHomepage,
                command: toolId, // 默认使用工具ID作为命令
                check_command: `${toolId} --version || ${toolId} -v || ${toolId} --help`,
                installation: {
                    methods: [
                        {
                            type: "download",
                            name: "GitHub Release",
                            download_url: selectedAsset.download_url,
                            filename: selectedAsset.name,
                            system_types: selectedAsset.system_type,
                            file_size: selectedAsset.size,
                            supported_os: selectedAsset.system_type.filter(t => ['windows', 'linux', 'macos'].includes(t))
                        }
                    ]
                },
                parameters: [],
                templates: [
                    {
                        id: "default",
                        name: "默认扫描",
                        description: `使用${toolName}进行默认扫描`,
                        command_template: `${toolId} {{target}}`
                    }
                ],
                github_info: {
                    owner: currentGitHubData.owner,
                    repo: currentGitHubData.repo,
                    release_id: selectedRelease.id,
                    asset_id: selectedAsset.id,
                    download_url: selectedAsset.download_url,
                    local_file: downloadData.file_path
                }
            }
        };
        
        // 步骤3: 保存工具配置
        const saveResponse = await fetch('/api/tools', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': 'Basic ' + btoa('vulnindex:VulnIndex2024!')
            },
            body: JSON.stringify(toolConfig)
        });
        
        const saveData = await saveResponse.json();
        
        if (saveData.success) {
            showAlert('工具导入成功！', 'success');
            closeModal('githubImportModal');
            loadTools();
            loadStats();
        } else {
            throw new Error(saveData.error || '保存工具配置失败');
        }
        
    } catch (error) {
        console.error('导入GitHub工具失败:', error);
        showAlert('导入失败: ' + error.message, 'error');
    } finally {
        hideProgress();
    }
}

// 显示进度指示器
function showProgress(text = '正在处理...') {
    document.getElementById('progressText').textContent = text;
    document.getElementById('progressIndicator').style.display = 'flex';
}

// 隐藏进度指示器
function hideProgress() {
    document.getElementById('progressIndicator').style.display = 'none';
}

// 格式化文件大小
function formatFileSize(bytes) {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
}

// === 文件上传功能 ===

// 处理文件选择
function handleFileSelection() {
    const fileInput = document.getElementById('toolFiles');
    const files = fileInput.files;
    
    if (files.length === 0) return;
    
    // 显示选中的文件信息
    let fileList = '<h5>选中的文件:</h5>';
    for (let i = 0; i < files.length; i++) {
        const file = files[i];
        const fileType = getFileTypeFromName(file.name);
        fileList += `
            <div class="file-preview-item">
                <span class="file-name">${file.name}</span>
                <span class="file-type-tag ${fileType}">${fileType}</span>
                <span class="file-size">${formatFileSize(file.size)}</span>
            </div>
        `;
    }
    
    const uploadedFilesDiv = document.getElementById('uploadedFiles');
    uploadedFilesDiv.innerHTML = fileList;
}

// 上传文件
async function uploadFiles() {
    const fileInput = document.getElementById('toolFiles');
    const files = fileInput.files;
    const toolId = document.getElementById('toolId').value;
    
    if (!toolId) {
        showAlert('请先填写工具ID', 'error');
        return;
    }
    
    if (files.length === 0) {
        showAlert('请选择要上传的文件', 'error');
        return;
    }
    
    showProgress('正在上传文件...');
    
    try {
        const formData = new FormData();
        formData.append('tool_id', toolId);
        
        for (let i = 0; i < files.length; i++) {
            formData.append('files', files[i]);
        }
        
        const response = await fetch('/api/upload', {
            method: 'POST',
            headers: {
                'Authorization': 'Basic ' + btoa('vulnindex:VulnIndex2024!')
            },
            body: formData
        });
        
        const data = await response.json();
        
        if (data.success) {
            uploadedFiles = uploadedFiles.concat(data.files);
            renderUploadedFiles();
            fileInput.value = ''; // 清空文件选择
            showAlert(data.message, 'success');
        } else {
            showAlert(data.error || '文件上传失败', 'error');
        }
        
    } catch (error) {
        console.error('上传文件失败:', error);
        showAlert('文件上传失败: ' + error.message, 'error');
    } finally {
        hideProgress();
    }
}

// 渲染已上传文件列表
function renderUploadedFiles() {
    const container = document.getElementById('uploadedFiles');
    
    if (uploadedFiles.length === 0) {
        container.innerHTML = '<p class="text-muted">暂无上传文件</p>';
        return;
    }
    
    let html = '<h5>已上传文件:</h5>';
    uploadedFiles.forEach((file, index) => {
        html += `
            <div class="uploaded-file-item">
                <div class="file-info-detail">
                    <div class="file-name">${file.filename}</div>
                    <div class="file-meta">
                        大小: ${formatFileSize(file.file_size)} • 
                        类型: ${file.file_type} • 
                        系统: ${file.system_types.join(', ')}
                        ${file.extracted_files.length > 0 ? ` • 解压了 ${file.extracted_files.length} 个文件` : ''}
                    </div>
                </div>
                <div class="file-actions">
                    <button class="btn btn-sm btn-danger" onclick="removeUploadedFile(${index})">删除</button>
                </div>
            </div>
        `;
    });
    
    container.innerHTML = html;
}

// 删除已上传文件
function removeUploadedFile(index) {
    if (confirm('确定要删除这个文件吗？')) {
        uploadedFiles.splice(index, 1);
        renderUploadedFiles();
    }
}

// 获取文件类型
function getFileTypeFromName(filename) {
    const ext = filename.toLowerCase().split('.').pop();
    const typeMap = {
        'exe': 'exe',
        'msi': 'exe',
        'zip': 'zip',
        'tar': 'tar',
        'gz': 'tar',
        'tgz': 'tar',
        'deb': 'deb',
        'rpm': 'rpm',
        'dmg': 'dmg',
        '7z': 'zip',
        'rar': 'zip'
    };
    return typeMap[ext] || 'other';
}

// === 系统配置功能 ===

// 添加系统配置
function addSystemConfig() {
    const configId = Date.now();
    const config = {
        id: configId,
        systems: [],
        file: '',
        command: '',
        check_command: '',
        install_command: ''
    };
    
    systemConfigs.push(config);
    renderSystemConfigs();
}

// 渲染系统配置列表
function renderSystemConfigs() {
    const container = document.getElementById('systemConfigs');
    
    if (systemConfigs.length === 0) {
        container.innerHTML = '<p class="text-muted">暂无系统特定配置</p>';
        return;
    }
    
    let html = '';
    systemConfigs.forEach((config, index) => {
        html += `
            <div class="system-config-item" data-config-id="${config.id}">
                <div class="system-config-header">
                    <div class="system-config-title">系统配置 #${index + 1}</div>
                    <button class="btn btn-sm btn-danger" onclick="removeSystemConfig(${index})">删除</button>
                </div>
                
                <div class="form-group">
                    <label>支持的系统类型</label>
                    <div class="system-type-selector">
                        ${renderSystemTypeCheckboxes(config.id, config.systems)}
                    </div>
                </div>
                
                <div class="system-config-body">
                    <div class="form-group">
                        <label>使用文件</label>
                        <select class="file-selector" onchange="updateSystemConfig(${index}, 'file', this.value)">
                            <option value="">选择文件</option>
                            ${uploadedFiles.map(f => `<option value="${f.filename}" ${config.file === f.filename ? 'selected' : ''}>${f.filename}</option>`).join('')}
                        </select>
                    </div>
                    
                    <div class="form-group">
                        <label>执行命令</label>
                        <input type="text" value="${config.command}" 
                               onchange="updateSystemConfig(${index}, 'command', this.value)"
                               placeholder="例如: ./tool或tool.exe">
                    </div>
                    
                    <div class="form-group">
                        <label>检查命令</label>
                        <input type="text" value="${config.check_command}"
                               onchange="updateSystemConfig(${index}, 'check_command', this.value)" 
                               placeholder="例如: ./tool --version">
                    </div>
                    
                    <div class="form-group">
                        <label>安装命令</label>
                        <input type="text" value="${config.install_command}"
                               onchange="updateSystemConfig(${index}, 'install_command', this.value)"
                               placeholder="例如: chmod +x ./tool">
                    </div>
                </div>
            </div>
        `;
    });
    
    container.innerHTML = html;
}

// 渲染系统类型复选框
function renderSystemTypeCheckboxes(configId, selectedSystems) {
    const systemTypes = [
        { id: 'windows', name: 'Windows' },
        { id: 'linux', name: 'Linux' },
        { id: 'macos', name: 'macOS' },
        { id: 'x64', name: 'x64' },
        { id: 'x86', name: 'x86' },
        { id: 'arm64', name: 'ARM64' },
        { id: 'arm', name: 'ARM' }
    ];
    
    return systemTypes.map(type => `
        <div class="system-type-checkbox ${selectedSystems.includes(type.id) ? 'selected' : ''}"
             onclick="toggleSystemType('${configId}', '${type.id}')">
            <input type="checkbox" ${selectedSystems.includes(type.id) ? 'checked' : ''}
                   onchange="event.stopPropagation()">
            <span>${type.name}</span>
        </div>
    `).join('');
}

// 切换系统类型选择
function toggleSystemType(configId, systemType) {
    const config = systemConfigs.find(c => c.id == configId);
    if (!config) return;
    
    const index = config.systems.indexOf(systemType);
    if (index > -1) {
        config.systems.splice(index, 1);
    } else {
        config.systems.push(systemType);
    }
    
    renderSystemConfigs();
}

// 更新系统配置
function updateSystemConfig(index, field, value) {
    if (systemConfigs[index]) {
        systemConfigs[index][field] = value;
    }
}

// 删除系统配置
function removeSystemConfig(index) {
    if (confirm('确定要删除这个系统配置吗？')) {
        systemConfigs.splice(index, 1);
        renderSystemConfigs();
    }
}