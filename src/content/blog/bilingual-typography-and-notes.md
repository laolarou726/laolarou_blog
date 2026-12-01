---
title: '双语技术博客的排版与架构思考：从 Markdown 到极简编辑视觉体系'
description: '探讨中英混排技术博客在光学衬线字体阶梯、行高与行宽节奏、CJK 标签路由与阅读时长估算上的工程实践，以及如何以温润纸感与低噪色块平衡长文专注力。'
pubDate: 2026-11-15
updatedDate: 2026-12-01
tags: ['中文排版', 'Astro', '设计系统', 'Typography']
category: '随笔'
draft: false
featured: false
lang: 'zh'
toc: true
---

写技术博客这件事，本质上是在为自己的思考搭建一座长期可维护的阅读空间。当你同时用中文和英文写作时，许多在纯英文模板里被忽略的细节会迅速浮现出来：中文字形密度远高于拉丁字母、内联代码与正文基线容易错位、中文标签放进 URL 后可能变成一串难以阅读的乱码，甚至连“预计阅读时间”都会因为空格分词假设而严重失真。

这篇文章记录了我们在构建 **Laolarou's Blog** 时，围绕**中英双语排版**、**内容管线工程**与**极简编辑视觉体系（Warm Editorial Design System）**做出的一系列克制但关键的设计决策。

## 中英混排的视觉节奏与字体阶梯

中文方块字在视觉上接近“满框”填充，而拉丁字母具有升部（ascender）、降部（descender）与较大的字腔留白。如果直接套用面向纯英文设计的 `line-height: 1.5` 与紧凑字距，大段中文读起来会像密不透风的文字墙。

### 行高、行宽与字距的黄金平衡

在 `.prose-fluent` 正文样式中，我们将基准字号设定在 `1.0625rem`（约 `17px`），并将行高调整为 $L = 1.82\text{em}$、轻微字距 `0.004em` 与 `max-width: 68ch` 的栏宽上限：

- **宽裕的行间呼吸感**：$1.82$ 倍行高为中文字符和行内公式（例如 $E = mc^2$ 或 $\mathcal{O}(n)$）留出充足的纵向缓冲区，避免上下行标点与公式上下标“打架”。
- **舒适的扫视行宽**：`68ch` 在英文下约 62–72 个字符，在中文下约 34–40 个汉字，恰好落在眼球单次扫视最省力的区间。
- **标题与正文的字体分工**：标题与首页横幅选用支持光学尺寸轴（`opsz 6..72`）的 **`Newsreader`** 搭配 `Noto Serif SC` 并启用 `font-optical-sizing: auto`，长文正文采用温润易读的 **`Source Serif 4`** 混排系统无衬线字体，导航与控件使用干净的 **`Inter`**，代码与技术元信息统一由 **`JetBrains Mono`** 呈现。

> [!NOTE] 排版细节
> 在中英混排正文里，适当为内联代码（如 `astro.config.mjs` 或 `--lab-accent`）添加柔和的 `5px` 圆角暖燕麦底色芯片（`--lab-surface` 与 `1px solid var(--lab-rule)`）以及 `0.84em` 字号缩放，能让等宽拉丁字符与汉字的视觉重心自然对齐，不需要刻意在每个反引号两侧手动塞入额外空格也能保持清晰边界。

### 字体栈的工程定义

我们把四组排版变量集中在 `src/styles/theme.css` 中，确保大字号横幅标题与长文段落各自拥有合适的视觉重量，并在无本地字库时平滑回退到高品质衬线与无衬线族：

```css
:root {
  --font-display:
    'Newsreader', 'Source Serif 4', 'Noto Serif SC', 'Source Han Serif SC', 'Songti SC', Georgia,
    serif;
  --font-prose:
    'Source Serif 4', 'Inter', 'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei UI',
    'Noto Sans SC', Georgia, serif;
  --font-sans:
    'Inter', 'Segoe UI Variable', 'SF Pro Text', system-ui, -apple-system, BlinkMacSystemFont,
    'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei UI', 'Noto Sans SC', sans-serif;
  --font-mono:
    'JetBrains Mono', 'Cascadia Code', ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas,
    monospace;
}
```

## 面向双语内容的工程管线

好读的双语博客不只是 CSS 调优，底层的构建管线同样需要理解中文语境。下面这张流程图概括了一篇双语 Markdown 文章从源文件到最终页面的关键处理节点：

```mermaid
flowchart TD
  MD["双语内容源码（Markdown / MDX）"] --> Stats["双语阅读统计（CJK 字符 + 拉丁词数）"]
  MD --> Slug["Unicode 安全标签路由（slugifyTag）"]
  MD --> Render["KaTeX 公式 + Shiki 双主题代码 + Mermaid 图表"]
  Stats --> Meta["文章元信息栏与摘要列表"]
  Slug --> Tags["标签聚合页（如 /tags/中文排版）"]
  Render --> Prose["扁平纸感编辑体系与 .prose-fluent 正文容器"]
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

## 极简编辑视觉体系与长文专注力

谈到极简博客设计，真正的难点在于如何去掉冗余卡片、徽章和阴影噪点之后，依然让页面保有清晰的秩序与温润的人文气质。

### 纸感色块与克制线条的功能边界

1. **温润象牙白与炭灰墨色作为安静基底**：浅色模式下采用象牙纸底 `--lab-canvas`（`#FAF9F5`）、暖燕麦色块 `--lab-surface`（`#F0EEE6`）与深炭墨黑 `--lab-ink`（`#141413`），深色模式切换到暖墨黑画布，放弃刺眼纯白与毛玻璃炫技，只用大面积扁平色块区分结构层级。
2. **极细分割线与学术三线表建立秩序**：文章列表、代码块、引用块（`2px` 强调色竖线）与数据表格（`booktabs` 顶底三线样式）仅依靠 `1px solid var(--lab-rule)` 与留白建立节奏，不再堆叠圆角边框卡片。
3. **克制原创的默认强调色与多主题扩展**：默认采用兼具书卷气与工程冷静感的**松青 Pine（`#236B5E` / 深色 `#6DC2AE`）**，并在头部调色盘提供**普鲁士蓝 Prussian**、**橄榄绿 Olive**、**无花果紫 Fig** 与**勃艮第红 Burgundy** 四组精选配色，全部通过浅/深色 WCAG 对比度校验。

> [!TIP] 写作习惯
> 善用二级标题（`##`）与三级标题（`###`）组织文章脉络。右侧无边框的粘性目录导轨（Table of Contents）会自动提取这两级标题，并在滚动时通过一道 `2px` 强调色竖条实时标注当前阅读位置，对中长篇技术随笔尤其友好。

## 结语

一套顺手的博客系统应该像一本装帧精良的学术专刊或笔记本：打开编辑器就能用最朴素的 Markdown 写下想法，偶尔需要推导公式、绘制架构图或演示交互细节时，工具链默默接住一切复杂性；而在阅读侧，只留下干净的文字、明确的层次与安静呼吸的版面。
