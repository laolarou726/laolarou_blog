import { getDocumentLocale, getMessages } from '@/i18n';

const COPY_ICON_SVG =
  '<svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect width="14" height="14" x="8" y="8" rx="2" ry="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/></svg>';

const CHECK_ICON_SVG =
  '<svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>';

const REST_COPY_CLASSES = ['text-fluent-fg-3'];
const COPIED_CLASSES = ['text-fluent-brand-fg-1'];

const LANGUAGE_LABELS: Record<string, string> = {
  ts: 'TypeScript',
  tsx: 'TSX',
  js: 'JavaScript',
  jsx: 'JSX',
  mjs: 'ESM',
  cjs: 'CommonJS',
  py: 'Python',
  python: 'Python',
  sh: 'Shell',
  bash: 'Bash',
  zsh: 'Zsh',
  md: 'Markdown',
  mdx: 'MDX',
  json: 'JSON',
  yaml: 'YAML',
  yml: 'YAML',
  css: 'CSS',
  html: 'HTML',
  astro: 'Astro',
  sql: 'SQL',
  rust: 'Rust',
  rs: 'Rust',
  go: 'Go',
  cpp: 'C++',
  c: 'C',
  tex: 'LaTeX',
  latex: 'LaTeX',
  plaintext: 'Text',
  text: 'Text',
};

function detectLanguage(pre: HTMLPreElement): string {
  const fromAttr = pre.dataset.language?.trim().toLowerCase();
  if (fromAttr) {
    return LANGUAGE_LABELS[fromAttr] ?? fromAttr;
  }

  const code = pre.querySelector('code');
  if (code) {
    for (const cls of code.classList) {
      if (cls.startsWith('language-')) {
        const lang = cls.slice('language-'.length).trim().toLowerCase();
        if (lang) {
          return LANGUAGE_LABELS[lang] ?? lang;
        }
      }
    }
  }

  return 'Text';
}

export function enhanceCodeBlocks(): void {
  if (typeof document === 'undefined') return;

  const codeBlocks = document.querySelectorAll<HTMLPreElement>('.prose-fluent pre.astro-code');

  for (const pre of codeBlocks) {
    if (
      pre.dataset.codeEnhanced === 'true' ||
      pre.closest('.code-block-wrapper') ||
      pre.closest('.mermaid-diagram')
    ) {
      continue;
    }

    const parent = pre.parentNode;
    if (!parent) continue;

    pre.dataset.codeEnhanced = 'true';

    const wrapper = document.createElement('div');
    wrapper.className = 'code-block-wrapper';
    wrapper.dataset.codeEnhanced = 'true';

    const header = document.createElement('div');
    header.className = 'code-block-header';

    const langLabel = document.createElement('span');
    langLabel.className =
      'font-mono text-[11px] font-medium tracking-[0.07em] text-lab-ink-3 uppercase';
    langLabel.textContent = detectLanguage(pre);

    const messages = getMessages(getDocumentLocale());

    const copyButton = document.createElement('button');
    copyButton.type = 'button';
    copyButton.setAttribute('aria-label', messages.code.copyCode);
    copyButton.className =
      'lab-focus-ring inline-flex min-h-7 items-center gap-1.5 rounded-md px-2 py-1 font-mono text-xs font-medium text-fluent-fg-3 transition-colors hover:bg-fluent-subtle-hover hover:text-fluent-fg-1 active:bg-fluent-subtle-pressed cursor-pointer';

    const iconSpan = document.createElement('span');
    iconSpan.className = 'inline-flex items-center';
    iconSpan.innerHTML = COPY_ICON_SVG;

    const textSpan = document.createElement('span');
    textSpan.textContent = messages.code.copy;

    copyButton.append(iconSpan, textSpan);

    let resetTimer: number | null = null;
    copyButton.addEventListener('click', () => {
      const codeText = pre.querySelector('code')?.textContent ?? pre.textContent ?? '';
      const activeMessages = getMessages(getDocumentLocale());
      void (async () => {
        try {
          await navigator.clipboard.writeText(codeText);
          iconSpan.innerHTML = CHECK_ICON_SVG;
          textSpan.textContent = activeMessages.code.copied;
          copyButton.classList.remove(...REST_COPY_CLASSES);
          copyButton.classList.add(...COPIED_CLASSES);

          if (resetTimer !== null) {
            window.clearTimeout(resetTimer);
          }
          resetTimer = window.setTimeout(() => {
            iconSpan.innerHTML = COPY_ICON_SVG;
            textSpan.textContent = activeMessages.code.copy;
            copyButton.classList.remove(...COPIED_CLASSES);
            copyButton.classList.add(...REST_COPY_CLASSES);
            resetTimer = null;
          }, 1800);
        } catch {
          // Ignore clipboard errors in non-secure contexts
        }
      })();
    });

    header.append(langLabel, copyButton);
    parent.insertBefore(wrapper, pre);
    wrapper.append(header, pre);
  }
}

export function enhanceProseTables(): void {
  if (typeof document === 'undefined') return;

  const tables = document.querySelectorAll<HTMLTableElement>('.prose-fluent table');
  for (const table of tables) {
    if (
      table.dataset.tableEnhanced === 'true' ||
      table.closest('.table-scroll-wrapper') ||
      table.closest('.not-prose')
    ) {
      continue;
    }

    const parent = table.parentNode;
    if (!parent) continue;

    table.dataset.tableEnhanced = 'true';
    const wrapper = document.createElement('div');
    wrapper.className = 'table-scroll-wrapper';
    parent.insertBefore(wrapper, table);
    wrapper.append(table);
  }
}
