import { visit } from 'unist-util-visit';

const CALLOUT_TITLES = {
  note: 'Note',
  tip: 'Tip',
  important: 'Important',
  warning: 'Warning',
  caution: 'Caution',
};

const CALLOUT_MARKER_REGEX = /^\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\](?=$|\r?\n|[ \t])/i;

/**
 * Splits the first paragraph's inline children into:
 * - titleNodes: inline nodes on the first line after `[!TYPE]`
 * - bodyNodes: inline nodes remaining after the first line break
 */
function splitFirstParagraph(paragraphChildren, markerLength) {
  const titleNodes = [];
  const bodyNodes = [];
  let inBody = false;

  for (let i = 0; i < paragraphChildren.length; i++) {
    const child = paragraphChildren[i];

    if (inBody) {
      bodyNodes.push(child);
      continue;
    }

    if (child.type === 'break') {
      inBody = true;
      continue;
    }

    if (child.type === 'text') {
      const value = i === 0 ? child.value.slice(markerLength) : child.value;
      const newlineMatch = value.match(/\r?\n/);

      if (newlineMatch && newlineMatch.index !== undefined) {
        const before = value.slice(0, newlineMatch.index);
        const after = value.slice(newlineMatch.index + newlineMatch[0].length);

        const cleanedBefore = i === 0 ? before.replace(/^[ \t]+/, '') : before;
        if (cleanedBefore.length > 0) {
          titleNodes.push({ type: 'text', value: cleanedBefore });
        }
        if (after.length > 0) {
          bodyNodes.push({ type: 'text', value: after });
        }
        inBody = true;
      } else {
        const cleaned = i === 0 ? value.replace(/^[ \t]+/, '') : value;
        if (cleaned.length > 0) {
          titleNodes.push({ type: 'text', value: cleaned });
        }
      }
      continue;
    }

    // Other inline nodes (strong, emphasis, inlineCode, link, etc.) on the title line
    titleNodes.push(child);
  }

  // Trim trailing whitespace on the final title text node
  if (titleNodes.length > 0) {
    const last = titleNodes[titleNodes.length - 1];
    if (last.type === 'text') {
      last.value = last.value.replace(/[ \t]+$/, '');
      if (last.value.length === 0) {
        titleNodes.pop();
      }
    }
  }

  return { titleNodes, bodyNodes };
}

/**
 * Remark plugin converting GitHub-style alert blockquotes:
 *   > [!NOTE], > [!TIP], > [!IMPORTANT], > [!WARNING], > [!CAUTION]
 * (with optional custom title on the first line) into Microsoft Fluent Design 2
 * MessageBar callouts using MDAST `data.hName` / `data.hProperties` so it works
 * cleanly in both `.md` and `.mdx`.
 */
export default function remarkCallouts() {
  return (tree) => {
    visit(tree, 'blockquote', (node, index, parent) => {
      if (!parent || typeof index !== 'number') return;
      if (!Array.isArray(node.children) || node.children.length === 0) return;

      const firstChild = node.children[0];
      if (
        !firstChild ||
        firstChild.type !== 'paragraph' ||
        !Array.isArray(firstChild.children) ||
        firstChild.children.length === 0
      ) {
        return;
      }

      const firstInline = firstChild.children[0];
      if (!firstInline || firstInline.type !== 'text') return;

      const match = firstInline.value.match(CALLOUT_MARKER_REGEX);
      if (!match) return;

      const calloutType = match[1].toLowerCase();
      const { titleNodes, bodyNodes } = splitFirstParagraph(firstChild.children, match[0].length);

      const resolvedTitleNodes =
        titleNodes.length > 0 ? titleNodes : [{ type: 'text', value: CALLOUT_TITLES[calloutType] }];

      const restBlocks = node.children.slice(1);
      const bodyChildren = [];

      if (bodyNodes.length > 0) {
        bodyChildren.push({
          type: 'paragraph',
          children: bodyNodes,
        });
      }
      bodyChildren.push(...restBlocks);

      const calloutChildren = [
        {
          type: 'calloutTitle',
          data: {
            hName: 'div',
            hProperties: {
              className: ['md-callout-title'],
            },
          },
          children: [
            {
              type: 'calloutIcon',
              data: {
                hName: 'span',
                hProperties: {
                  className: ['md-callout-icon'],
                  'aria-hidden': 'true',
                },
              },
              children: [],
            },
            {
              type: 'calloutTitleText',
              data: {
                hName: 'span',
                hProperties: {
                  className: ['md-callout-title-text'],
                },
              },
              children: resolvedTitleNodes,
            },
          ],
        },
      ];

      if (bodyChildren.length > 0) {
        calloutChildren.push({
          type: 'calloutBody',
          data: {
            hName: 'div',
            hProperties: {
              className: ['md-callout-body'],
            },
          },
          children: bodyChildren,
        });
      }

      parent.children[index] = {
        type: 'callout',
        data: {
          hName: 'aside',
          hProperties: {
            className: ['md-callout', `md-callout-${calloutType}`],
            'data-callout': calloutType,
            role: 'note',
          },
        },
        children: calloutChildren,
      };
    });
  };
}
