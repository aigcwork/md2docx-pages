/**
 * Markdown 公式编辑器 & Word 转换器
 * 支持LaTeX数学公式，实时预览，一键转换为Word文档
 */

// 应用状态管理
const AppState = {
  markdownText: '',
  isProcessing: false,
  previewUpdateTimer: null,
  apiEndpoint: "https://md-docx-mehieddhoq.cn-hongkong.fcapp.run/api/convert"
};

// DOM元素引用
const Elements = {
  markdownInput: null,
  preview: null,
  convertBtn: null,
  copyBtn: null,
  clearBtn: null,
  statusEl: null,
  charCount: null,
  fullscreenBtn: null,
  fullscreenModal: null,
  closeFullscreenBtn: null,
  fullscreenPreviewContent: null,
  notificationContainer: null,
  toolbarButtons: null
};

// Markdown-it 实例
let md;

/**
 * 初始化应用
 */
function initApp() {
  // 获取DOM元素引用
  Elements.markdownInput = document.getElementById('markdown-input');
  Elements.preview = document.getElementById('preview');
  Elements.convertBtn = document.getElementById('convert-btn');
  Elements.copyBtn = document.getElementById('copy-btn');
  Elements.clearBtn = document.getElementById('clear-btn');
  Elements.statusEl = document.getElementById('status');
  Elements.charCount = document.querySelector('.char-count');
  Elements.fullscreenBtn = document.getElementById('fullscreen-preview');
  Elements.fullscreenModal = document.getElementById('fullscreen-modal');
  Elements.closeFullscreenBtn = document.getElementById('close-fullscreen');
  Elements.fullscreenPreviewContent = document.getElementById('fullscreen-preview-content');
  Elements.notificationContainer = document.getElementById('notification-container');
  Elements.toolbarButtons = document.querySelectorAll('.toolbar-btn');
  Elements.themeToggle = document.getElementById('theme-toggle');

  // 初始化Markdown-it
  md = window.markdownit({ html: true })
    .use(window.texmath, { 
      engine: window.katex, 
      delimiters: ['dollars', 'brackets'] 
    });

  // 绑定事件监听器
  bindEventListeners();
  
  // 初始化工具提示
  initTooltips();
  
  // 初始化拖放功能
  initDragAndDrop();
  
  // 初始化自动保存
  initAutoSave();
  
  // 加载保存的内容
  loadSavedContent();
  
  // 加载主题设置
  loadThemeSettings();
  
  // 初始化预览
  updatePreview();
  
  // 更新字符计数
  updateCharCount();
  
  // 设置初始状态
  updateStatus('准备就绪');
  
  // 显示就绪通知
  showNotification('编辑器已就绪', 'success', 2000);
}

/**
 * 绑定事件监听器
 */
function bindEventListeners() {
  // 输入事件
  Elements.markdownInput.addEventListener('input', handleInputChange);
  
  // 按钮事件
  Elements.convertBtn.addEventListener('click', handleConvert);
  Elements.copyBtn.addEventListener('click', handleCopy);
  Elements.clearBtn.addEventListener('click', handleClear);
  
  // 全屏预览事件
  Elements.fullscreenBtn.addEventListener('click', openFullscreen);
  Elements.closeFullscreenBtn.addEventListener('click', closeFullscreen);
  Elements.fullscreenModal.addEventListener('click', handleModalBackdropClick);
  
  // 工具栏按钮事件
  Elements.toolbarButtons.forEach(button => {
    button.addEventListener('click', handleToolbarClick);
  });
  
  // 主题切换按钮事件
  if (Elements.themeToggle) {
    Elements.themeToggle.addEventListener('click', toggleTheme);
  }
  
  // 键盘快捷键
  document.addEventListener('keydown', handleKeyboardShortcuts);
  
  // 窗口大小变化事件
  window.addEventListener('resize', handleWindowResize);
}

/**
 * 处理输入变化
 */
function handleInputChange() {
  // 清除之前的定时器
  if (AppState.previewUpdateTimer) {
    clearTimeout(AppState.previewUpdateTimer);
  }
  
  // 设置新的定时器，延迟更新预览
  AppState.previewUpdateTimer = setTimeout(() => {
    updatePreview();
    updateCharCount();
  }, 300);
}

/**
 * 更新预览
 */
function updatePreview() {
  try {
    const markdownText = Elements.markdownInput.value;
    AppState.markdownText = markdownText;
    
    // 渲染Markdown
    const html = md.render(markdownText);
    Elements.preview.innerHTML = html;
    
    // 如果全屏模态框打开，也更新全屏预览
    if (Elements.fullscreenModal.classList.contains('active')) {
      Elements.fullscreenPreviewContent.innerHTML = html;
    }
  } catch (error) {
    Elements.preview.innerHTML = `<p style="color: var(--error-color);">预览渲染出错: ${error.message}</p>`;
    console.error('预览渲染错误:', error);
  }
}

/**
 * 更新字符计数
 */
function updateCharCount() {
  const count = Elements.markdownInput.value.length;
  Elements.charCount.textContent = `${count} 字符`;
}

/**
 * 处理转换按钮点击
 */
async function handleConvert() {
  const markdownText = Elements.markdownInput.value;
  
  if (!markdownText.trim()) {
    showNotification('请输入内容！', 'warning');
    return;
  }

  if (AppState.isProcessing) {
    return;
  }

  AppState.isProcessing = true;
  setButtonState(Elements.convertBtn, true, '转换中...');
  updateStatus('正在进行预处理并发送请求...');

  try {
    // 预处理Markdown文本，替换Pandoc不识别的"智能括号"
    const processedMarkdown = preprocessMarkdown(markdownText);
    
    // 发送请求到API
    const response = await fetch(AppState.apiEndpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ markdown: processedMarkdown })
    });
    
    if (!response.ok) {
      throw new Error(`服务器返回错误，状态: ${response.status}`);
    }
    
    // 处理响应
    const blob = await response.blob();
    downloadFile(blob, 'converted_document.docx');
    
    updateStatus('下载成功！');
    showNotification('文档已成功转换并下载！', 'success');
  } catch (error) {
    updateStatus(`发生错误: ${error.message}`);
    showNotification(`转换失败: ${error.message}`, 'error');
    console.error('转换错误:', error);
  } finally {
    AppState.isProcessing = false;
    setButtonState(Elements.convertBtn, false, '转换并下载 DOCX');
    
    // 3秒后恢复状态
    setTimeout(() => {
      if (!AppState.isProcessing) {
        updateStatus('准备就绪');
      }
    }, 3000);
  }
}

/**
 * 预处理Markdown文本
 */
function preprocessMarkdown(markdownText) {
  return markdownText
    .replace(/\\Bigl\(/g, '(')
    .replace(/\\Bigr\)/g, ')')
    .replace(/\\bigl\(/g, '(')
    .replace(/\\bigr\)/g, ')')
    .replace(/\\biggl\(/g, '(')
    .replace(/\\biggr\)/g, ')')
    .replace(/\\Biggl\(/g, '(')
    .replace(/\\Biggr\)/g, ')');
}

/**
 * 处理复制按钮点击
 */
async function handleCopy() {
  try {
    await navigator.clipboard.writeText(Elements.markdownInput.value);
    updateStatus('已复制!');
    showNotification('Markdown内容已复制到剪贴板', 'success');
    
    setTimeout(() => {
      if (!AppState.isProcessing) {
        updateStatus('准备就绪');
      }
    }, 2000);
  } catch (error) {
    console.error('复制失败:', error);
    showNotification('复制失败，请手动选择并复制', 'error');
  }
}

/**
 * 处理清空按钮点击
 */
function handleClear() {
  if (Elements.markdownInput.value.trim() && !confirm('确定要清空所有内容吗？')) {
    return;
  }
  
  Elements.markdownInput.value = '';
  updatePreview();
  updateCharCount();
  updateStatus('内容已清空');
  
  setTimeout(() => {
    updateStatus('准备就绪');
  }, 1500);
}

/**
 * 处理工具栏按钮点击
 */
function handleToolbarClick(event) {
  const button = event.currentTarget;
  const tooltip = button.getAttribute('data-tooltip');
  
  if (!tooltip) return;
  
  // 获取当前光标位置和选中文本
  const textarea = Elements.markdownInput;
  const start = textarea.selectionStart;
  const end = textarea.selectionEnd;
  const selectedText = textarea.value.substring(start, end);
  
  let insertText = '';
  let cursorOffset = 0;
  
  switch (tooltip) {
    case '粗体':
      insertText = `**${selectedText || '粗体文本'}**`;
      cursorOffset = selectedText ? 0 : -4;
      break;
      
    case '斜体':
      insertText = `*${selectedText || '斜体文本'}*`;
      cursorOffset = selectedText ? 0 : -3;
      break;
      
    case '标题':
      insertText = `## ${selectedText || '标题'}`;
      cursorOffset = selectedText ? 0 : -2;
      break;
      
    case '无序列表':
      insertText = `- ${selectedText || '列表项'}`;
      cursorOffset = selectedText ? 0 : -2;
      break;
      
    case '有序列表':
      insertText = `1. ${selectedText || '列表项'}`;
      cursorOffset = selectedText ? 0 : -3;
      break;
      
    case '链接':
      insertText = `[${selectedText || '链接文本'}](https://example.com)`;
      cursorOffset = selectedText ? -22 : -31;
      break;
      
    case '图片':
      insertText = `![${selectedText || '图片描述'}](https://example.com/image.jpg)`;
      cursorOffset = selectedText ? -29 : -41;
      break;
      
    case '行内公式':
      insertText = `$${selectedText || 'x^2 + y^2 = z^2'}$`;
      cursorOffset = selectedText ? -1 : -13;
      break;
      
    case '块级公式':
      insertText = `\n$$\n${selectedText || '\\int_{-\\infty}^{\\infty} e^{-x^2} dx = \\sqrt{\\pi}'}\n$$\n`;
      cursorOffset = selectedText ? -3 : -47;
      break;
      
    case '表格':
      insertText = `\n| 列1 | 列2 | 列3 |\n|-----|-----|-----|\n| 数据1 | 数据2 | 数据3 |\n`;
      cursorOffset = -47;
      break;
      
    case '引用':
      insertText = `> ${selectedText || '引用文本'}`;
      cursorOffset = selectedText ? 0 : -3;
      break;
      
    case '代码':
      insertText = `\`\`\`${selectedText ? '' : 'javascript'}\n${selectedText || '// 代码块'}\n\`\`\``;
      cursorOffset = selectedText ? -5 : -15;
      break;
  }
  
  // 插入文本
  insertTextAtCursor(textarea, insertText, start, end, cursorOffset);
  
  // 更新预览
  updatePreview();
}

/**
 * 在光标位置插入文本
 */
function insertTextAtCursor(textarea, text, start, end, cursorOffset) {
  const value = textarea.value;
  const newValue = value.substring(0, start) + text + value.substring(end);
  
  textarea.value = newValue;
  textarea.focus;
  
  // 设置新的光标位置
  const newCursorPos = start + text.length + cursorOffset;
  textarea.setSelectionRange(newCursorPos, newCursorPos);
  
  // 触发input事件
  const event = new Event('input', { bubbles: true });
  textarea.dispatchEvent(event);
}

/**
 * 处理键盘快捷键
 */
function handleKeyboardShortcuts(event) {
  // Ctrl/Cmd + S: 转换并下载
  if ((event.ctrlKey || event.metaKey) && event.key === 's') {
    event.preventDefault();
    handleConvert();
  }
  
  // Ctrl/Cmd + Shift + C: 复制Markdown
  if ((event.ctrlKey || event.metaKey) && event.shiftKey && event.key === 'C') {
    event.preventDefault();
    handleCopy();
  }
  
  // Ctrl/Cmd + Shift + F: 全屏预览
  if ((event.ctrlKey || event.metaKey) && event.shiftKey && event.key === 'F') {
    event.preventDefault();
    openFullscreen();
  }
  
  // Esc: 关闭全屏预览
  if (event.key === 'Escape' && Elements.fullscreenModal.classList.contains('active')) {
    closeFullscreen();
  }
}

/**
 * 处理窗口大小变化
 */
function handleWindowResize() {
  // 可以在这里添加响应式布局相关的逻辑
}

/**
 * 打开全屏预览
 */
function openFullscreen() {
  Elements.fullscreenPreviewContent.innerHTML = Elements.preview.innerHTML;
  Elements.fullscreenModal.classList.add('active');
  Elements.fullscreenModal.setAttribute('aria-hidden', 'false');
  document.body.style.overflow = 'hidden';
}

/**
 * 关闭全屏预览
 */
function closeFullscreen() {
  Elements.fullscreenModal.classList.remove('active');
  Elements.fullscreenModal.setAttribute('aria-hidden', 'true');
  document.body.style.overflow = '';
}

/**
 * 处理模态框背景点击
 */
function handleModalBackdropClick(event) {
  if (event.target === Elements.fullscreenModal) {
    closeFullscreen();
  }
}

/**
 * 下载文件
 */
function downloadFile(blob, filename) {
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  window.URL.revokeObjectURL(url);
  document.body.removeChild(a);
}

/**
 * 设置按钮状态
 */
function setButtonState(button, disabled, text) {
  button.disabled = disabled;
  if (text) {
    button.innerHTML = button.innerHTML.replace(/span>.*<\/span/, `span>${text}</span`);
  }
}

/**
 * 更新状态消息
 */
function updateStatus(message) {
  Elements.statusEl.textContent = message;
}

/**
 * 显示通知
 */
function showNotification(message, type = 'info', duration = 5000) {
  const notification = document.createElement('div');
  notification.className = `notification notification-${type}`;
  
  const title = type === 'success' ? '成功' : 
                type === 'error' ? '错误' : 
                type === 'warning' ? '警告' : '信息';
  
  notification.innerHTML = `
    <div class="notification-title">${title}</div>
    <div class="notification-message">${message}</div>
  `;
  
  Elements.notificationContainer.appendChild(notification);
  
  // 显示通知
  setTimeout(() => {
    notification.classList.add('show');
  }, 10);
  
  // 自动隐藏通知
  setTimeout(() => {
    notification.classList.remove('show');
    setTimeout(() => {
      if (notification.parentNode) {
        notification.parentNode.removeChild(notification);
      }
    }, 300);
  }, duration);
}

/**
 * 初始化工具提示
 */
function initTooltips() {
  document.querySelectorAll('[data-tooltip]').forEach(element => {
    element.addEventListener('mouseenter', function() {
      const tooltip = document.createElement('div');
      tooltip.className = 'tooltip-popup';
      tooltip.textContent = this.getAttribute('data-tooltip');
      document.body.appendChild(tooltip);
      
      const rect = this.getBoundingClientRect();
      tooltip.style.left = `${rect.left + rect.width / 2 - tooltip.offsetWidth / 2}px`;
      tooltip.style.top = `${rect.top - tooltip.offsetHeight - 10}px`;
      
      this.tooltipElement = tooltip;
    });
    
    element.addEventListener('mouseleave', function() {
      if (this.tooltipElement) {
        this.tooltipElement.remove();
        this.tooltipElement = null;
      }
    });
  });
}

/**
 * 初始化拖放功能
 */
function initDragAndDrop() {
  Elements.markdownInput.addEventListener('dragover', function(e) {
    e.preventDefault();
    this.classList.add('drag-over');
  });
  
  Elements.markdownInput.addEventListener('dragleave', function(e) {
    e.preventDefault();
    this.classList.remove('drag-over');
  });
  
  Elements.markdownInput.addEventListener('drop', function(e) {
    e.preventDefault();
    this.classList.remove('drag-over');
    
    const files = e.dataTransfer.files;
    if (files.length > 0 && files[0].type === 'text/markdown') {
      const reader = new FileReader();
      reader.onload = function(event) {
        Elements.markdownInput.value = event.target.result;
        updatePreview();
        showNotification('文件已加载', 'success');
      };
      reader.readAsText(files[0]);
    } else if (files.length > 0 && files[0].type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onload = function(event) {
        const imgMarkdown = `![图片](${event.target.result})`;
        const start = Elements.markdownInput.selectionStart;
        const end = Elements.markdownInput.selectionEnd;
        Elements.markdownInput.value = Elements.markdownInput.value.substring(0, start) + imgMarkdown + Elements.markdownInput.value.substring(end);
        Elements.markdownInput.selectionStart = Elements.markdownInput.selectionEnd = start + imgMarkdown.length;
        Elements.markdownInput.focus();
        updatePreview();
        showNotification('图片已插入', 'success');
      };
      reader.readAsDataURL(files[0]);
    }
  });
}

/**
 * 初始化自动保存
 */
function initAutoSave() {
  let autoSaveTimer;
  Elements.markdownInput.addEventListener('input', function() {
    clearTimeout(autoSaveTimer);
    autoSaveTimer = setTimeout(() => {
      localStorage.setItem('markdown-content', this.value);
      showNotification('已自动保存', 'info', 1000);
    }, 2000);
  });
}

/**
 * 加载保存的内容
 */
function loadSavedContent() {
  const savedContent = localStorage.getItem('markdown-content');
  if (savedContent) {
    Elements.markdownInput.value = savedContent;
  }
}

/**
 * 加载主题设置
 */
function loadThemeSettings() {
  const savedTheme = localStorage.getItem('theme');
  if (savedTheme === 'dark') {
    document.body.classList.add('dark-theme');
    if (Elements.themeToggle) {
      Elements.themeToggle.innerHTML = '<span class="icon icon-light"></span>';
    }
  }
}

/**
 * 切换主题
 */
function toggleTheme() {
  if (!Elements.themeToggle) return;
  
  document.body.classList.toggle('dark-theme');
  const isDark = document.body.classList.contains('dark-theme');
  localStorage.setItem('theme', isDark ? 'dark' : 'light');
  Elements.themeToggle.innerHTML = isDark ? '<span class="icon icon-light"></span>' : '<span class="icon icon-dark"></span>';
  showNotification(`已切换到${isDark ? '深色' : '浅色'}主题`, 'info');
}

// 初始化应用
document.addEventListener('DOMContentLoaded', initApp);
