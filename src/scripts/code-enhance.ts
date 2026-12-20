import { buttonVariants } from '@/components/ui/button';
import { getDocumentLocale, getMessages, interpolate } from '@/i18n';
import { cn } from '@/lib/utils';

const COPY_ICON_SVG =
  '<svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect width="14" height="14" x="8" y="8" rx="2" ry="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/></svg>';

const CHECK_ICON_SVG =
  '<svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>';

const ALERT_ICON_SVG =
  '<svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><line x1="12" x2="12" y1="8" y2="12"/><line x1="12" x2="12.01" y1="16" y2="16"/></svg>';

const WRAP_ICON_SVG =
  '<svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h18"/><path d="M3 12h15a3 3 0 1 1 0 6h-4"/><path d="m16 16-2 2 2 2"/><path d="M3 18h7"/></svg>';

const HASH_ICON_SVG =
  '<svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="4" x2="20" y1="9" y2="9"/><line x1="4" x2="20" y1="15" y2="15"/><line x1="10" x2="8" y1="3" y2="21"/><line x1="16" x2="14" y1="3" y2="21"/></svg>';

const REST_COPY_CLASSES = ['text-lab-ink-muted'];
const COPIED_CLASSES = ['text-lab-accent'];
const FAILED_CLASSES = ['text-fluent-danger-fg'];

let lastCopyAnnouncement = '';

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
  'c++': 'C++',
  c: 'C',
  csharp: 'C#',
  cs: 'C#',
  hlsl: 'HLSL',
  glsl: 'GLSL',
  wgsl: 'WGSL',
  usd: 'OpenUSD',
  toml: 'TOML',
  ini: 'INI',
  cmake: 'CMake',
  diff: 'Diff',
  powershell: 'PowerShell',
  ps1: 'PowerShell',
  xml: 'XML',
  swift: 'Swift',
  java: 'Java',
  kotlin: 'Kotlin',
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
    if (!pre.hasAttribute('tabindex')) {
      pre.tabIndex = 0;
    }

    const wrapper = document.createElement('div');
    wrapper.className = 'code-block-wrapper';
    wrapper.dataset.codeEnhanced = 'true';
    wrapper.dataset.wrapped = 'false';

    const header = document.createElement('div');
    header.className = 'code-block-header';

    const metaLeft = document.createElement('span');
    metaLeft.className = 'inline-flex items-center gap-2';

    const langLabel = document.createElement('span');
    langLabel.className = 'font-sans text-xs font-medium text-lab-ink-muted';
    langLabel.textContent = detectLanguage(pre);

    const rawText = (pre.querySelector('code')?.textContent ?? pre.textContent ?? '').replace(
      /\n$/,
      '',
    );
    const lineCount = rawText.length > 0 ? rawText.split('\n').length : 0;
    const messages = getMessages(getDocumentLocale());

    metaLeft.append(langLabel);
    if (lineCount > 1) {
      const lineBadge = document.createElement('span');
      lineBadge.className =
        'rounded-full border border-lab-rule bg-lab-surface px-2 py-0.5 font-mono text-[10.5px] leading-none text-lab-ink-muted tabular-nums';
      lineBadge.textContent = interpolate(messages.code.linesCount, { count: lineCount });
      metaLeft.append(lineBadge);
    }

    const actionsGroup = document.createElement('span');
    actionsGroup.className = 'inline-flex items-center gap-1';

    const wrapButton = document.createElement('button');
    wrapButton.type = 'button';
    wrapButton.dataset.slot = 'button';
    wrapButton.setAttribute('aria-pressed', 'false');
    wrapButton.className = cn(
      buttonVariants({ variant: 'ghost', size: 'xs' }),
      'rounded-full font-sans text-xs font-normal text-lab-ink-muted hover:bg-lab-surface hover:text-lab-ink',
    );
    const wrapIconSpan = document.createElement('span');
    wrapIconSpan.className = 'inline-flex items-center';
    wrapIconSpan.innerHTML = WRAP_ICON_SVG;
    const wrapTextSpan = document.createElement('span');
    wrapTextSpan.textContent = messages.code.wrapLines;
    wrapButton.append(wrapIconSpan, wrapTextSpan);

    wrapButton.addEventListener('click', () => {
      const activeMessages = getMessages(getDocumentLocale());
      const nextWrapped = wrapper.dataset.wrapped !== 'true';
      wrapper.dataset.wrapped = nextWrapped ? 'true' : 'false';
      wrapButton.setAttribute('aria-pressed', nextWrapped ? 'true' : 'false');
      wrapTextSpan.textContent = nextWrapped
        ? activeMessages.code.unwrapLines
        : activeMessages.code.wrapLines;
      if (nextWrapped) {
        wrapButton.classList.add('bg-lab-surface', 'text-lab-ink');
      } else {
        wrapButton.classList.remove('bg-lab-surface', 'text-lab-ink');
      }
      syncOverflow();
    });

    const copyGroup = document.createElement('span');
    copyGroup.className = 'relative inline-flex items-center';

    const copyButton = document.createElement('button');
    copyButton.type = 'button';
    copyButton.dataset.slot = 'button';
    copyButton.setAttribute('aria-label', messages.code.copyCode);
    copyButton.className = cn(
      buttonVariants({ variant: 'ghost', size: 'xs' }),
      'rounded-full font-sans text-xs font-normal text-lab-ink-muted hover:bg-lab-surface hover:text-lab-ink',
    );

    const iconSpan = document.createElement('span');
    iconSpan.className = 'inline-flex items-center';
    iconSpan.innerHTML = COPY_ICON_SVG;

    const textSpan = document.createElement('span');
    textSpan.textContent = messages.code.copy;

    const statusRegion = document.createElement('span');
    statusRegion.setAttribute('role', 'status');
    statusRegion.className = 'sr-only';

    copyButton.append(iconSpan, textSpan);
    copyGroup.append(copyButton, statusRegion);
    actionsGroup.append(wrapButton, copyGroup);

    let resetTimer: number | null = null;
    copyButton.addEventListener('click', () => {
      const codeText = pre.querySelector('code')?.textContent ?? pre.textContent ?? '';
      const activeMessages = getMessages(getDocumentLocale());

      const reportOutcome = (ok: boolean) => {
        if (resetTimer !== null) {
          window.clearTimeout(resetTimer);
        }

        copyButton.classList.remove(...REST_COPY_CLASSES, ...COPIED_CLASSES, ...FAILED_CLASSES);
        const rawStatus = ok ? activeMessages.code.copied : activeMessages.code.copyFailed;
        let nextAnnouncement = rawStatus;
        if (nextAnnouncement === lastCopyAnnouncement) {
          nextAnnouncement += '\u00A0';
        }
        lastCopyAnnouncement = nextAnnouncement;
        statusRegion.textContent = '';

        if (ok) {
          iconSpan.innerHTML = CHECK_ICON_SVG;
          textSpan.textContent = activeMessages.code.copied;
          copyButton.classList.add(...COPIED_CLASSES);
        } else {
          iconSpan.innerHTML = ALERT_ICON_SVG;
          textSpan.textContent = activeMessages.code.copyFailed;
          copyButton.classList.add(...FAILED_CLASSES);
        }

        window.requestAnimationFrame(() => {
          statusRegion.textContent = nextAnnouncement;
        });

        resetTimer = window.setTimeout(() => {
          iconSpan.innerHTML = COPY_ICON_SVG;
          textSpan.textContent = activeMessages.code.copy;
          copyButton.classList.remove(...COPIED_CLASSES, ...FAILED_CLASSES);
          copyButton.classList.add(...REST_COPY_CLASSES);
          statusRegion.textContent = '';
          resetTimer = null;
        }, 1800);
      };

      void (async () => {
        try {
          await navigator.clipboard.writeText(codeText);
          reportOutcome(true);
        } catch {
          reportOutcome(false);
        }
      })();
    });

    const scrollFrame = document.createElement('div');
    scrollFrame.className = 'code-block-scroll-frame';

    const syncOverflow = () => {
      if (wrapper.dataset.wrapped === 'true') {
        scrollFrame.dataset.overflowRight = 'false';
        return;
      }
      const hasRightOverflow = pre.scrollWidth - pre.clientWidth - pre.scrollLeft > 4;
      scrollFrame.dataset.overflowRight = hasRightOverflow ? 'true' : 'false';
    };

    header.append(metaLeft, actionsGroup);
    parent.insertBefore(wrapper, pre);
    scrollFrame.append(pre);
    wrapper.append(header, scrollFrame);

    pre.addEventListener('scroll', syncOverflow, { passive: true });
    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(syncOverflow);
      ro.observe(pre);
    }
    window.requestAnimationFrame(syncOverflow);
  }
}

export function enhanceHeadingAnchors(): void {
  if (typeof document === 'undefined') return;
  const messages = getMessages(getDocumentLocale());
  const headings = document.querySelectorAll<HTMLHeadingElement>(
    '.prose-fluent h2[id], .prose-fluent h3[id]',
  );

  for (const heading of headings) {
    if (heading.dataset.anchorEnhanced === 'true' || heading.closest('.not-prose')) {
      continue;
    }
    const id = heading.id;
    if (!id) continue;

    heading.dataset.anchorEnhanced = 'true';

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'heading-anchor-btn lab-focus-ring';
    btn.setAttribute(
      'aria-label',
      `${messages.post.copySectionLink}: ${heading.textContent?.trim() ?? id}`,
    );
    btn.innerHTML = HASH_ICON_SVG;

    const status = document.createElement('span');
    status.className = 'sr-only';
    status.setAttribute('role', 'status');

    let resetTimer = 0;
    btn.addEventListener('click', (event) => {
      event.preventDefault();
      const targetUrl = `${window.location.origin}${window.location.pathname}#${id}`;
      window.history.replaceState(window.history.state, '', `#${id}`);

      void navigator.clipboard
        .writeText(targetUrl)
        .then(() => {
          if (resetTimer) window.clearTimeout(resetTimer);
          btn.dataset.copied = 'true';
          btn.innerHTML = CHECK_ICON_SVG;
          status.textContent = getMessages(getDocumentLocale()).post.linkCopied;
          resetTimer = window.setTimeout(() => {
            delete btn.dataset.copied;
            btn.innerHTML = HASH_ICON_SVG;
            status.textContent = '';
            resetTimer = 0;
          }, 1600);
        })
        .catch(() => {});
    });

    heading.append(btn, status);
  }
}

export function enhanceProseTables(): void {
  if (typeof document === 'undefined') return;

  const messages = getMessages(getDocumentLocale());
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
    wrapper.tabIndex = 0;
    wrapper.setAttribute('role', 'region');

    const captionText = table.querySelector('caption')?.textContent?.trim();
    wrapper.setAttribute('aria-label', captionText || messages.common.dataTable);

    const headerCells = Array.from(table.querySelectorAll<HTMLTableCellElement>('thead th'));
    const headerLabels = headerCells.map((th) => {
      if (!th.hasAttribute('scope')) {
        th.setAttribute('scope', 'col');
      }
      return th.textContent?.trim() ?? '';
    });

    if (headerLabels.length >= 2) {
      table.dataset.stackable = 'true';
      const rows = table.querySelectorAll<HTMLTableRowElement>('tbody tr');
      for (const row of rows) {
        const cells = Array.from(row.children).filter(
          (el): el is HTMLTableCellElement => el.tagName === 'TD' || el.tagName === 'TH',
        );
        cells.forEach((cell, index) => {
          const label = headerLabels[index];
          if (label && cell.tagName === 'TD') {
            cell.dataset.label = label;
          }
        });
      }
    }

    parent.insertBefore(wrapper, table);
    wrapper.append(table);
  }
}
