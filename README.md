# Markdown 公式编辑器 & Word 转换器

一个功能强大的Markdown编辑器，支持LaTeX数学公式，实时预览，并可一键转换为Word文档。

## 功能特点

- 🎨 **现代化界面** - 美观的用户界面，支持深色模式
- 📱 **响应式设计** - 移动端优先，适配各种屏幕尺寸
- ⚡ **实时预览** - 输入即预览，支持LaTeX数学公式渲染
- 🛠️ **丰富的工具栏** - 快速插入常用Markdown元素和数学公式
- 🔄 **一键转换** - 将Markdown内容转换为Word文档并下载
- ⌨️ **键盘快捷键** - 提高编辑效率
- 📋 **一键复制** - 快速复制Markdown内容到剪贴板
- 🖼️ **全屏预览** - 沉浸式预览体验
- 🔔 **友好通知** - 优雅的通知提示系统

## 使用方法

1. 在左侧编辑器中输入Markdown内容
2. 右侧实时预览渲染效果
3. 使用工具栏快速插入格式化元素
4. 点击"转换并下载 DOCX"按钮生成Word文档

## 键盘快捷键

- `Ctrl/Cmd + S` - 转换并下载DOCX
- `Ctrl/Cmd + Shift + C` - 复制Markdown内容
- `Ctrl/Cmd + Shift + F` - 全屏预览
- `Esc` - 退出全屏预览

## 支持的Markdown语法

### 标题
```markdown
# 一级标题
## 二级标题
### 三级标题
```

### 文本格式
```markdown
**粗体文本**
*斜体文本*
~~删除线~~
```

### 列表
```markdown
- 无序列表项1
- 无序列表项2

1. 有序列表项1
2. 有序列表项2
```

### 链接和图片
```markdown
[链接文本](https://example.com)
![图片描述](https://example.com/image.jpg)
```

### 引用
```markdown
> 引用文本
```

### 代码
```markdown
`行内代码`

```javascript
// 代码块
function hello() {
  console.log('Hello, world!');
}
```
```

### 表格
```markdown
| 列1 | 列2 | 列3 |
|-----|-----|-----|
| 数据1 | 数据2 | 数据3 |
```

### 数学公式
```markdown
行内公式：$E = mc^2$

块级公式：
$$\int_{-\infty}^{\infty} e^{-x^2} dx = \sqrt{\pi}$$

\[
\nabla f(x,y,z) = \left( \frac{\partial f}{\partial x}, \frac{\partial f}{\partial y}, \frac{\partial f}{\partial z} \right)
\]

```

## 技术栈

- HTML5 - 语义化标签
- CSS3 - 现代样式和响应式设计
- JavaScript ES6+ - 应用逻辑
- [markdown-it](https://github.com/markdown-it/markdown-it) - Markdown解析器
- [KaTeX](https://katex.org/) - 数学公式渲染引擎
- [texmath](https://github.com/goessner/markdown-it-texmath) - Markdown数学公式插件

## 项目结构

```
md2docx-page/
├── index.html          # 主页面
├── css/
│   └── style.css       # 样式文件
├── js/
│   └── app.js          # 应用逻辑
└── assets/
    └── lib/            # 第三方库
        ├── markdown-it.min.js
        ├── katex.min.js
        ├── texmath.min.js
        └── texmath.min.css
```

## 开发说明

本项目采用移动端优先的响应式设计，支持深色模式，并注重可访问性。代码结构清晰，易于维护和扩展。

### 浏览器兼容性

- Chrome (最新版)
- Firefox (最新版)
- Safari (最新版)
- Edge (最新版)

## 许可证

MIT License