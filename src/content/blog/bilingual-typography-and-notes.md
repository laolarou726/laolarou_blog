---
title: '双语技术博客的排版与架构思考：从 Markdown 到 Material 3 Expressive'
description: '探讨中英混排技术博客在字体阶梯、行高与行宽节奏、CJK 标签路由与阅读时长估算上的工程实践，以及如何借助 Material 3 Expressive 色彩角色平衡表现力与长文阅读舒适度。'
pubDate: 2026-11-15
tags: ['中文排版', 'Astro', '设计系统', 'Typography']
category: '随笔'
draft: false
featured: false
lang: 'zh'
toc: true
---

写技术博客这件事，本质上是在为自己的思考搭建一座长期可维护的阅读空间。当你同时用中文和英文写作时，许多在纯英文模板里被忽略的细节会迅速浮现出来：中文字形密度远高于拉丁字母、内联代码与正文基线容易错位、中文标签放进 URL 后可能变成一串难以阅读的乱码，甚至连“预计阅读时间”都会因为空格分词假设而严重失真。

这篇文章记录了我们在构建 **Laolarou's Blog** 时，围绕**中英双语排版**、**内容管线工程**与 **Material 3 Expressive 视觉系统**做出的一系列克制但关键的设计决策。

## 中英混排的视觉节奏与字体阶梯

中文方块字在视觉上接近“满框”填充，而拉丁字母具有升部（ascender）、降部（descender）与较大的字腔留白。如果直接套用面向纯英文设计的 `line-height: 1.5` 与紧凑字距，大段中文读起来会像密不透风的文字墙。

### 行高、行宽与字距的黄金平衡

在 `.prose-m3` 正文样式中，我们将基准字号设定在 `1.0625rem`（约 `17px`），并将行高调整为 $L = 1.85\text{em}$、轻微字距 `0.01em` 与 `max-width: 72ch` 的栏宽上限：

- **宽裕的行间呼吸感**：$1.85$ 倍行高为中文字符和行内公式（例如 $E = mc^2$ 或 $\mathcal{O}(n)$）留出充足的纵向缓冲区，避免上下行标点与公式上下标“打架”。
- **舒适的扫视行宽**：`72ch` 在英文下约 65–75 个字符，在中文下约 36–42 个汉字，恰好落在眼球单次扫视最省力的区间。
- **标题与正文的字体分工**：展示标题使用几何感更强的 `Outfit` 搭配 `Noto Sans SC`，正文采用字怀开放的 `Plus Jakarta Sans` 搭配 `Noto Sans SC` / `PingFang SC`，代码统一由 `JetBrains Mono` 承接。

> [!NOTE] 排版细节
> 在中英混排正文里，适当为内联代码（如 `astro.config.mjs` 或 `--md-sys-color-primary`）添加轻微的色调胶囊背景与 `0.86em` 字号缩放，能让等宽拉丁字符与汉字的视觉重心自然对齐，不需要刻意在每个反引号两侧手动塞入额外空格也能保持清晰边界。

### 字体栈的工程定义

我们把三套字体家族集中在 `src/styles/theme.css` 中，确保在网络字体尚未加载完成时也能平滑回退到 macOS / Windows 的原生高质量黑体：

```css
:root {
  --font-display:
    'Outfit', 'Plus Jakarta Sans', 'Noto Sans SC', 'PingFang SC', 'Hiragino Sans GB', system-ui,
    -apple-system, sans-serif;
  --font-sans:
    'Plus Jakarta Sans', 'Noto Sans SC', 'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei',
    system-ui, -apple-system, sans-serif;
  --font-mono: 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
}
```

## 面向双语内容的工程管线

好读的双语博客不只是 CSS 调优，底层的构建管线同样需要理解中文语境。下面这张流程图概括了一篇双语 Markdown 文章从源文件到最终页面的关键处理节点：

```mermaid
flowchart TD
  MD["双语内容源码（Markdown / MDX）"] --> Stats["双语阅读统计（CJK 字符 + 拉丁词数）"]
  MD --> Slug["Unicode 安全标签路由（slugifyTag）"]
  MD --> Render["KaTeX 公式 + Shiki 双主题代码 + Mermaid 图表"]
  Stats --> Meta["文章元信息栏与摘要卡片"]
  Slug --> Tags["标签聚合页（如 /tags/中文排版）"]
  Render --> Prose["Material 3 阶梯表面与 .prose-m3 排版容器"]
  Meta --> Prose
  Tags --> Prose
```

### 准确的 CJK + Latin 阅读时长估算

许多现成插件只按空格拆分 `text.split(/\s+/)` 来统计字数——这会导致一篇 3,000 字的中文长文被误判成“1 min read”。我们在 `src/plugins/remark-reading-time.mjs` 中将 CJK 字符与拉丁词组分流统计，再按经验阅读速率加权求和：

$$
T_{\text{min}} = \max\!\left(1,\; \left\lceil \frac{N_{\text{CJK}}}{380} + \frac{N_{\text{Latin}}}{220} \right\rceil \right)
$$

其中中文（及日韩表意文字）按每分钟 $380$ 字计算，英文与代码标识符按每分钟 $220$ 词计算，同时自动跳过 Mermaid 图表源码，避免把图表 DSL 当成正文读数。

### 保留中文可读性的标签 Slug 规范

如果用传统的 ASCII 正则 `/[^a-z0-9]+/g` 处理标签，像 `中文排版`、`设计系统` 这样的标签会被直接清空成空字符串，导致静态路由生成失败。借助现代 JavaScript 的 Unicode 属性转义 `\p{L}` 与 `\p{N}`，我们可以安全保留所有语言的字母与汉字：

```ts
export function slugifyTag(tag: string): string {
  return tag
    .normalize('NFKC')
    .trim()
    .toLowerCase()
    .replace(/[\s_]+/g, '-')
    .replace(/[^\p{L}\p{N}-]+/gu, '')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}
```

这样一来，`中文排版` 就会稳定映射为 `/tags/中文排版`，而 `Design Systems` 则自然生成 `/tags/design-systems`，两种语言在归档、筛选与搜索体验里完全平等。

## Material 3 Expressive 与长文专注力

提起“表现力（Expressive）”，人们常常担心鲜明色彩和大圆角会干扰严肃技术文章的阅读。但 Material 3 Expressive 的精妙之处恰恰在于**克制的层级分工**：

### 色彩角色的功能边界

1. **正文画布保持低饱和度**：`surface` 与 `surface-container-low` 仅携带极微弱的主题色倾向，确保文字对比度稳定达到 WCAG AA/AAA 级，长时间阅读不易视觉疲劳。
2. **容器角色承担结构提示**：提示框、目录高亮、标签胶囊与代码块顶栏使用 `primary-container` 与 `secondary-container`，以柔和的色调层级替代生硬的 1px 黑色边框。
3. **高饱和主色只给行动点**：真正鲜明的 `primary` 与 `tertiary` 只出现在导航激活态、核心按钮与交互演示组件上，让页面既有辨识度，又不喧宾夺主。

> [!TIP] 写作习惯
> 善用二级标题（`##`）与三级标题（`###`）组织文章脉络。右侧的悬浮目录（Table of Contents）会自动提取这两级标题，并在滚动时通过弹簧指示条实时反馈当前阅读位置，对中长篇技术随笔尤其友好。

## 结语

一套顺手的博客系统应该像一本装帧精良的笔记本：打开编辑器就能用最朴素的 Markdown 写下想法，偶尔需要推导公式、绘制架构图或演示交互细节时，工具链默默接住一切复杂性。剩下的，就交给时间与持续写作本身。
