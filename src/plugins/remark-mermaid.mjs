import { visit } from 'unist-util-visit';

/**
 * Remark plugin converting fenced ```mermaid code blocks into an accessible
 * `<div class="mermaid-diagram" data-mermaid="...">` container using MDAST
 * `data.hName` / `data.hProperties` / `data.hChildren` (no raw HTML nodes),
 * ensuring clean compilation in both `.md` and `.mdx` without Shiki interference.
 */
export default function remarkMermaid() {
  return (tree) => {
    visit(tree, 'code', (node, index, parent) => {
      if (!parent || typeof index !== 'number') return;

      const lang = typeof node.lang === 'string' ? node.lang.trim().toLowerCase() : '';
      if (lang !== 'mermaid') return;

      const code = typeof node.value === 'string' ? node.value.trim() : '';

      parent.children[index] = {
        type: 'mermaidDiagram',
        data: {
          hName: 'div',
          hProperties: {
            className: ['mermaid-diagram', 'not-prose'],
            'data-mermaid': encodeURIComponent(code),
          },
          hChildren: [
            {
              type: 'element',
              tagName: 'pre',
              properties: {
                className: ['mermaid-fallback'],
              },
              children: [
                {
                  type: 'element',
                  tagName: 'code',
                  properties: {
                    className: ['language-mermaid'],
                  },
                  children: [
                    {
                      type: 'text',
                      value: code,
                    },
                  ],
                },
              ],
            },
          ],
        },
      };
    });
  };
}
