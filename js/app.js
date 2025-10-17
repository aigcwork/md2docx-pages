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
  downloadDocxBtn: null,
  copyMarkdownBtn: null,
  clearEditorBtn: null,
  statusText: null,
  charCount: null,
  themeToggle: null,
  notificationContainer: null,
  toolbar: null,
  fullscreenModal: null,
  fullscreenPreviewContent: null,
  closeFullscreenBtn: null
};

// Markdown-it 实例
let md;

/**
 * 初始化应用
 */
function initApp() {
  // 获取DOM元素引用
  Elements.markdownInput = document.getElementById('markdown-input');
  Elements.preview = document.querySelector('.preview');
  Elements.downloadDocxBtn = document.getElementById('download-docx');
  Elements.copyMarkdownBtn = document.getElementById('copy-markdown');
  Elements.clearEditorBtn = document.getElementById('clear-editor');
  Elements.statusText = document.getElementById('status-text');
  Elements.charCount = document.getElementById('char-count');
  Elements.themeToggle = document.getElementById('theme-toggle');
  Elements.notificationContainer = document.getElementById('notification-container');
  Elements.toolbar = document.querySelector('.toolbar');
  Elements.fullscreenModal = document.getElementById('fullscreen-modal');
  Elements.fullscreenPreviewContent = document.getElementById('fullscreen-preview-content');
  Elements.closeFullscreenBtn = document.getElementById('close-fullscreen');

  // 初始化Markdown-it with KaTeX support
  md = window.markdownit({ 
    html: true,
    linkify: true,
    typographer: true
  });
  
  // 添加数学公式支持（支持多种语法）
  if (window.texmath && window.katex) {
    md.use(window.texmath, { 
      engine: window.katex,
      delimiters: ['dollars', 'brackets'],  // 支持 $ 和 \[ 两种语法
      katexOptions: { 
        macros: { "\\RR": "\\mathbb{R}" },
        throwOnError: false
      }
    });
  }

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
  Elements.downloadDocxBtn.addEventListener('click', handleDownloadDocx);
  Elements.copyMarkdownBtn.addEventListener('click', handleCopyMarkdown);
  Elements.clearEditorBtn.addEventListener('click', handleClearEditor);
  
  // 主题切换事件
  Elements.themeToggle.addEventListener('click', toggleTheme);
  
  // 工具栏事件
  Elements.toolbar.addEventListener('click', handleToolbarClick);
  
  // 全屏预览事件
  Elements.preview.addEventListener('dblclick', openFullscreen);
  Elements.closeFullscreenBtn.addEventListener('click', closeFullscreen);
  Elements.fullscreenModal.addEventListener('click', handleModalBackdropClick);
  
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
 * 预处理Markdown文本，简化公式中的问题命令
 * 将 Pandoc 不识别或会导致格式问题的LaTeX命令进行替换
 */
function preprocessMarkdown(markdownText) {
  return markdownText
    // 将HTML下划线标签转换为Pandoc支持的下划线语法
    .replace(/<u>(.*?)<\/u>/g, '[$1]{.underline}')
    // 移除 \displaystyle，在行内公式中会导致换行问题
    .replace(/\\displaystyle\s*/g, '')
    // 移除其他可能导致问题的样式命令
    .replace(/\\textstyle\s*/g, '')
    .replace(/\\scriptstyle\s*/g, '')
    .replace(/\\scriptscriptstyle\s*/g, '')
    // 替换大括号命令为普通括号
    .replace(/\\Bigl\(/g, '(')
    .replace(/\\Bigr\)/g, ')')
    .replace(/\\bigl\(/g, '(')
    .replace(/\\bigr\)/g, ')')
    .replace(/\\biggl\(/g, '(')
    .replace(/\\biggr\)/g, ')')
    .replace(/\\Biggl\(/g, '(')
    .replace(/\\Biggr\)/g, ')')
    .replace(/\\left\(/g, '(')
    .replace(/\\right\)/g, ')')
    .replace(/\\left\[/g, '[')
    .replace(/\\right\]/g, ']')
    .replace(/\\left\\{/g, '{')
    .replace(/\\right\\}/g, '}');
}

/**
 * 处理下载DOCX按钮点击
 * 使用云函数API进行转换，确保公式正确转换为Word格式
 */
async function handleDownloadDocx() {
  const markdownText = Elements.markdownInput.value;
  
  if (!markdownText.trim()) {
    showNotification('请输入内容！', 'warning');
    return;
  }
  
  if (AppState.isProcessing) {
    return;
  }
  
  AppState.isProcessing = true;
  setButtonState(Elements.downloadDocxBtn, true, '转换中...');
  updateStatus('正在进行预处理并发送请求...', 'loading');
  
  try {
    // 预处理Markdown文本，简化公式（替换Pandoc不识别的"智能括号"）
    const processedMarkdown = preprocessMarkdown(markdownText);
    
    // 发送请求到云函数API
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
    
    // 处理响应，下载DOCX文件
    const blob = await response.blob();
    saveAs(blob, 'converted_document.docx');
    
    updateStatus('下载成功！');
    showNotification('文档已成功转换并下载！', 'success');
  } catch (error) {
    updateStatus(`发生错误: ${error.message}`, 'error');
    showNotification(`转换失败: ${error.message}`, 'error');
    console.error('转换错误:', error);
  } finally {
    AppState.isProcessing = false;
    setButtonState(Elements.downloadDocxBtn, false, '下载DOCX');
    
    // 3秒后恢复状态
    setTimeout(() => {
      if (!AppState.isProcessing) {
        updateStatus('准备就绪');
      }
    }, 3000);
  }
}

/**
 * 处理复制Markdown按钮点击
 */
function handleCopyMarkdown() {
  const markdownText = Elements.markdownInput.value;
  if (navigator.clipboard) {
      navigator.clipboard.writeText(markdownText)
          .then(() => showNotification('Markdown 已复制到剪贴板', 'success'))
          .catch(err => {
              console.error('无法复制 Markdown: ', err);
              showNotification('复制失败，请检查浏览器权限。', 'error');
          });
  } else {
      // 兼容旧版浏览器
      const textArea = document.createElement('textarea');
      textArea.value = markdownText;
      document.body.appendChild(textArea);
      textArea.select();
      try {
          document.execCommand('copy');
          showNotification('Markdown 已复制到剪贴板', 'success');
      } catch (err) {
          console.error('无法复制 Markdown: ', err);
          showNotification('复制失败，请手动复制。', 'error');
      }
      document.body.removeChild(textArea);
  }
}

/**
 * 处理清空编辑器按钮点击
 */
function handleClearEditor() {
  Elements.markdownInput.value = '';
  updatePreview();
  updateCharCount();
  showNotification('编辑器已清空', 'info');
}

/**
 * 处理工具栏点击
 */
function handleToolbarClick(event) {
  const button = event.target.closest('.toolbar-btn');
  if (!button) return;
  
  const command = button.dataset.command;
  if (!command) return;
  
  const editor = Elements.markdownInput;
  const start = editor.selectionStart;
  const end = editor.selectionEnd;
  const selectedText = editor.value.substring(start, end);
  
  let newText;
  let cursorPos = start;
  
  switch (command) {
      case 'bold':
          newText = `**${selectedText || '加粗文本'}**`;
          cursorPos += 2;
          break;
      case 'italic':
          newText = `*${selectedText || '斜体文本'}*`;
          cursorPos += 1;
          break;
      case 'underline':
          newText = `<u>${selectedText || '下划线文本'}</u>`;
          cursorPos += 3;
          break;
      case 'h1':
      case 'h2':
      case 'h3':
          const level = parseInt(command.charAt(1));
          newText = `${'#'.repeat(level)} ${selectedText || '标题'}`;
          cursorPos += level + 1;
          break;
      case 'ul':
          newText = `- ${selectedText || '列表项'}`;
          cursorPos += 2;
          break;
      case 'ol':
          newText = `1. ${selectedText || '列表项'}`;
          cursorPos += 3;
          break;
      case 'blockquote':
          newText = `> ${selectedText || '引用'}`;
          cursorPos += 2;
          break;
      case 'link':
          newText = `[${selectedText || '链接文本'}](https://)`;
          cursorPos += 1;
          break;
      case 'image':
          newText = `![${selectedText || '图片描述'}](https://)`;
          cursorPos += 2;
          break;
      case 'code':
          newText = `\`\`\`\n${selectedText || '代码'}\n\`\`\``;
          cursorPos += 3;
          break;
      default:
          return;
  }
  
  const editorValue = editor.value;
  const textBefore = editorValue.substring(0, start);
  const textAfter = editorValue.substring(end);
  
  editor.value = textBefore + newText + textAfter;
  
  editor.focus();
  editor.selectionStart = editor.selectionEnd = start + newText.length;
  
  updatePreview();
  updateCharCount();
}

/**
 * 打开全屏预览
 */
function openFullscreen() {
  Elements.fullscreenModal.classList.add('active');
  document.body.style.overflow = 'hidden';
}

/**
 * 关闭全屏预览
 */
function closeFullscreen() {
  Elements.fullscreenModal.classList.remove('active');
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
 * 切换主题
 */
function toggleTheme() {
  const currentTheme = document.body.classList.contains('dark-theme') ? 'dark' : 'light';
  const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
  document.body.classList.toggle('dark-theme', newTheme === 'dark');
  localStorage.setItem('theme', newTheme);
  updateThemeIcons(newTheme);
  showNotification(`已切换到${newTheme === 'dark' ? '深色' : '浅色'}模式`, 'info');
}

/**
 * 加载主题设置
 */
function loadThemeSettings() {
  const savedTheme = localStorage.getItem('theme') || 'light';
  document.body.classList.toggle('dark-theme', savedTheme === 'dark');
  updateThemeIcons(savedTheme);
}

/**
 * 更新主题图标
 */
function updateThemeIcons(theme) {
  const sunIcon = Elements.themeToggle.querySelector('.icon-sun');
  const moonIcon = Elements.themeToggle.querySelector('.icon-moon');
  if (theme === 'dark') {
      sunIcon.style.display = 'block';
      moonIcon.style.display = 'none';
  } else {
      sunIcon.style.display = 'none';
      moonIcon.style.display = 'block';
  }
}

/**
 * 设置按钮状态
 */
function setButtonState(button, isLoading, text) {
  button.disabled = isLoading;
  const originalText = button.querySelector('span');
  if (originalText) {
      originalText.textContent = text;
  }
  if (isLoading) {
      button.classList.add('loading');
  } else {
      button.classList.remove('loading');
  }
}

/**
 * 更新状态显示
 */
function updateStatus(message, type = 'info') {
  Elements.statusText.textContent = message;
  const indicator = document.getElementById('status-indicator');
  indicator.className = `status-indicator ${type}`;
}

/**
 * 显示通知
 */
function showNotification(message, type = 'info', duration = 3000) {
  const notification = document.createElement('div');
  notification.className = `notification ${type}`;
  notification.textContent = message;
  Elements.notificationContainer.appendChild(notification);

  setTimeout(() => {
      notification.classList.add('show');
  }, 10);

  setTimeout(() => {
      notification.classList.remove('show');
      setTimeout(() => {
          notification.remove();
      }, 500);
  }, duration);
}

/**
 * 初始化自动保存
 */
function initAutoSave() {
  setInterval(() => {
      localStorage.setItem('markdownContent', Elements.markdownInput.value);
  }, 5000);
}

/**
 * 加载保存的内容
 */
function loadSavedContent() {
  const savedContent = localStorage.getItem('markdownContent');
  if (savedContent) {
      Elements.markdownInput.value = savedContent;
      updatePreview();
      updateCharCount();
  }
}

// 页面完全加载后执行
window.onload = initApp;


/**
 * 处理键盘快捷键
 */
function handleKeyboardShortcuts(event) {
    // 只在编辑器聚焦时处理
    if (document.activeElement !== Elements.markdownInput) return;
    
    // Ctrl/Cmd + B for Bold
    if ((event.ctrlKey || event.metaKey) && event.key === 'b') {
        event.preventDefault();
        const boldBtn = document.querySelector('[data-command="bold"]');
        if (boldBtn) handleToolbarClick({ target: boldBtn });
    }

    // Ctrl/Cmd + I for Italic
    if ((event.ctrlKey || event.metaKey) && event.key === 'i') {
        event.preventDefault();
        const italicBtn = document.querySelector('[data-command="italic"]');
        if (italicBtn) handleToolbarClick({ target: italicBtn });
    }

    // Ctrl/Cmd + S for Save
    if ((event.ctrlKey || event.metaKey) && event.key === 's') {
        event.preventDefault();
        localStorage.setItem('markdownContent', Elements.markdownInput.value);
        showNotification('内容已保存！', 'success');
    }
}

/**
 * 处理窗口大小变化
 */
function handleWindowResize() {
    // 可以在这里添加响应式布局调整的逻辑
    // 例如，如果预览区域和编辑区域是并排的，当窗口宽度小于某个值时，可以切换为上下布局
    // 目前，我们只是确保更新预览和字符计数，以防布局变化影响显示
    updatePreview();
    updateCharCount();
}

/**
 * 初始化工具提示
 */
function initTooltips() {
    let tooltipElement;

    document.body.addEventListener('mouseover', (event) => {
        const target = event.target.closest('[data-tooltip]');
        if (!target) return;

        const tooltipText = target.dataset.tooltip;
        if (!tooltipText) return;

        tooltipElement = document.createElement('div');
        tooltipElement.className = 'tooltip';
        tooltipElement.textContent = tooltipText;
        document.body.appendChild(tooltipElement);

        const targetRect = target.getBoundingClientRect();
        const tooltipRect = tooltipElement.getBoundingClientRect();

        tooltipElement.style.left = `${targetRect.left + (targetRect.width / 2) - (tooltipRect.width / 2)}px`;
        tooltipElement.style.top = `${targetRect.bottom + 8}px`;
    });

    document.body.addEventListener('mouseout', (event) => {
        if (tooltipElement) {
            tooltipElement.remove();
            tooltipElement = null;
        }
    });
}

/**
 * 初始化拖放功能
 */
function initDragAndDrop() {
    const editor = Elements.markdownInput;

    editor.addEventListener('dragover', (event) => {
        event.preventDefault();
        editor.classList.add('drag-over');
    });

    editor.addEventListener('dragleave', () => {
        editor.classList.remove('drag-over');
    });

    editor.addEventListener('drop', (event) => {
        event.preventDefault();
        editor.classList.remove('drag-over');

        const files = event.dataTransfer.files;
        if (files.length === 0) return;

        const file = files[0];
        if (file.type.startsWith('image/')) {
            const reader = new FileReader();
            reader.onload = (e) => {
                const imageUrl = e.target.result;
                const imageMarkdown = `![${file.name}](${imageUrl})`;
                insertText(imageMarkdown);
            };
            reader.readAsDataURL(file);
        } else if (file.type === 'text/markdown' || file.name.endsWith('.md')) {
            const reader = new FileReader();
            reader.onload = (e) => {
                const text = e.target.result;
                if (confirm('您想用此文件的内容替换当前编辑器中的内容吗？')) {
                    editor.value = text;
                } else {
                    insertText(text);
                }
                updatePreview();
                updateCharCount();
            };
            reader.readAsText(file);
        }
    });
}

/**
 * 插入文本到编辑器
 */
function insertText(text) {
    const editor = Elements.markdownInput;
    const start = editor.selectionStart;
    const end = editor.selectionEnd;
    const editorValue = editor.value;
    const textBefore = editorValue.substring(0, start);
    const textAfter = editorValue.substring(end);
    
    editor.value = textBefore + text + textAfter;
    
    editor.focus();
    editor.selectionStart = editor.selectionEnd = start + text.length;
    
    updatePreview();
    updateCharCount();
}