import { getDocumentLocale, getMessages } from '@/i18n';

type MermaidApi = (typeof import('mermaid'))['default'];

let mermaidApi: MermaidApi | null = null;
let mermaidImportPromise: Promise<MermaidApi> | null = null;
let listenersBound = false;
let renderCounter = 0;
let renderEpoch = 0;
let lastThemeSignature = '';
let pendingTimer: number | null = null;
let diagramObserver: IntersectionObserver | null = null;
let initializedSignature = '';

function getThemeSignature(): string {
  const root = document.documentElement;
  const isDark = root.classList.contains('dark') ? 'dark' : 'light';
  const palette = root.dataset.palette ?? 'fluent-teal';
  return `${isDark}|${palette}`;
}

function readVar(styles: CSSStyleDeclaration, name: string, fallback: string): string {
  const value = styles.getPropertyValue(name).trim();
  return value || fallback;
}

function buildMermaidThemeVariables() {
  const styles = getComputedStyle(document.documentElement);
  const isDark = document.documentElement.classList.contains('dark');

  const brandBg2 = readVar(styles, '--fluent-brand-bg-2', isDark ? '#0f2942' : '#ebf3fc');
  const brandFg2 = readVar(styles, '--fluent-brand-fg-2', isDark ? '#77b7f7' : '#115ea3');
  const brandStroke1 = readVar(styles, '--fluent-brand-stroke-1', isDark ? '#479ef5' : '#0f6cbd');
  const bg1 = readVar(styles, '--fluent-bg-1', isDark ? '#292929' : '#ffffff');
  const bg2 = readVar(styles, '--fluent-bg-2', isDark ? '#1f1f1f' : '#fafafa');
  const bg3 = readVar(styles, '--fluent-bg-3', isDark ? '#141414' : '#f5f5f5');
  const fg1 = readVar(styles, '--fluent-fg-1', isDark ? '#ffffff' : '#242424');
  const fg2 = readVar(styles, '--fluent-fg-2', isDark ? '#d6d6d6' : '#424242');
  const stroke1 = readVar(styles, '--fluent-stroke-1', isDark ? '#666666' : '#d1d1d1');
  const stroke2 = readVar(styles, '--fluent-stroke-2', isDark ? '#525252' : '#e0e0e0');
  const strokeAccessible = readVar(
    styles,
    '--fluent-stroke-accessible',
    isDark ? '#adadad' : '#616161',
  );
  const importantBg = readVar(
    styles,
    '--fluent-status-important-bg',
    isDark ? '#231438' : '#f5f1fc',
  );
  const importantFg = readVar(
    styles,
    '--fluent-status-important-fg',
    isDark ? '#d5c2f2' : '#5c2e91',
  );
  const importantBorder = readVar(
    styles,
    '--fluent-status-important-border',
    isDark ? '#7719aa' : '#cfc0ec',
  );
  const fontFamily = readVar(styles, '--font-sans', 'Segoe UI, system-ui, sans-serif');

  return {
    darkMode: isDark,
    fontFamily,
    fontSize: '14px',
    background: 'transparent',
    primaryColor: brandBg2,
    primaryTextColor: brandFg2,
    primaryBorderColor: brandStroke1,
    secondaryColor: bg2,
    secondaryTextColor: fg1,
    secondaryBorderColor: stroke1,
    tertiaryColor: importantBg,
    tertiaryTextColor: importantFg,
    tertiaryBorderColor: importantBorder,
    mainBkg: brandBg2,
    nodeBkg: brandBg2,
    nodeBorder: brandStroke1,
    nodeTextColor: brandFg2,
    clusterBkg: bg2,
    clusterBorder: stroke2,
    defaultLinkColor: strokeAccessible,
    lineColor: strokeAccessible,
    textColor: fg1,
    titleColor: fg1,
    edgeLabelBackground: bg1,
    actorBkg: brandBg2,
    actorBorder: brandStroke1,
    actorTextColor: brandFg2,
    actorLineColor: strokeAccessible,
    signalColor: fg1,
    signalTextColor: fg1,
    labelBoxBkgColor: bg3,
    labelBoxBorderColor: stroke1,
    labelTextColor: fg1,
    loopTextColor: fg2,
    noteBkgColor: importantBg,
    noteTextColor: importantFg,
    noteBorderColor: importantBorder,
    activationBkgColor: bg3,
    activationBorderColor: brandStroke1,
    stateBkg: brandBg2,
    stateLabelColor: brandFg2,
    transitionColor: strokeAccessible,
    transitionLabelColor: fg1,
    cScale0: brandBg2,
    cScale1: bg3,
    cScale2: importantBg,
    cScale3: bg1,
  };
}

const COPY_ICON_SVG =
  '<svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect width="14" height="14" x="8" y="8" rx="2" ry="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/></svg>';

const CHECK_ICON_SVG =
  '<svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>';

const REST_COPY_CLASSES = ['text-lab-ink-3'];
const COPIED_CLASSES = ['text-lab-accent'];

function createMermaidHeader(source: string): HTMLDivElement {
  const header = document.createElement('div');
  header.className =
    'mermaid-diagram-header mb-4 flex w-full items-center justify-between gap-3 border-b border-lab-rule pb-2.5';

  const label = document.createElement('span');
  label.className = 'font-mono text-[11px] font-medium tracking-[0.07em] text-lab-ink-3 uppercase';
  label.textContent = 'Mermaid';

  const initialLocale = getDocumentLocale();
  const initialMessages = getMessages(initialLocale);
  const copySourceLabel = initialLocale === 'zh' ? '复制源码' : 'Copy Source';

  const copyButton = document.createElement('button');
  copyButton.type = 'button';
  copyButton.setAttribute('aria-label', `${copySourceLabel} (Mermaid)`);
  copyButton.className =
    'lab-focus-ring inline-flex min-h-7 items-center gap-1.5 rounded-md px-2 py-1 font-mono text-xs font-medium text-lab-ink-3 transition-colors hover:bg-lab-surface-alt hover:text-lab-ink cursor-pointer';

  const iconHolder = document.createElement('span');
  iconHolder.className = 'inline-flex items-center';
  iconHolder.innerHTML = COPY_ICON_SVG;

  const labelHolder = document.createElement('span');
  labelHolder.textContent = copySourceLabel;

  copyButton.append(iconHolder, labelHolder);

  let resetTimer: number | null = null;
  copyButton.addEventListener('click', () => {
    const activeLocale = getDocumentLocale();
    const activeMessages = getMessages(activeLocale);
    const activeCopyLabel = activeLocale === 'zh' ? '复制源码' : 'Copy Source';
    void (async () => {
      try {
        await navigator.clipboard.writeText(source);
        iconHolder.innerHTML = CHECK_ICON_SVG;
        labelHolder.textContent = activeMessages.code.copied;
        copyButton.classList.remove(...REST_COPY_CLASSES);
        copyButton.classList.add(...COPIED_CLASSES);

        if (resetTimer !== null) {
          window.clearTimeout(resetTimer);
        }
        resetTimer = window.setTimeout(() => {
          iconHolder.innerHTML = COPY_ICON_SVG;
          labelHolder.textContent = activeCopyLabel || initialMessages.code.copy;
          copyButton.classList.remove(...COPIED_CLASSES);
          copyButton.classList.add(...REST_COPY_CLASSES);
          resetTimer = null;
        }, 1800);
      } catch {
        // Ignore clipboard errors in unsupported contexts
      }
    })();
  });

  header.append(label, copyButton);
  return header;
}

function decodeMermaidSource(element: HTMLElement): string {
  const encoded = element.dataset.mermaid ?? '';
  if (!encoded) return '';
  try {
    return decodeURIComponent(encoded);
  } catch {
    return encoded;
  }
}

async function loadMermaid(): Promise<MermaidApi> {
  if (mermaidApi) return mermaidApi;
  if (!mermaidImportPromise) {
    mermaidImportPromise = import('mermaid').then((mod) => {
      mermaidApi = mod.default;
      return mermaidApi;
    });
  }
  return mermaidImportPromise;
}

async function yieldToMain(): Promise<void> {
  const globalScheduler = (window as Window & { scheduler?: { yield?: () => Promise<void> } })
    .scheduler;
  if (globalScheduler && typeof globalScheduler.yield === 'function') {
    await globalScheduler.yield();
    return;
  }
  await new Promise<void>((resolve) => {
    window.setTimeout(resolve, 0);
  });
}

async function renderMermaidDiagrams(targets: HTMLElement[], force = false): Promise<void> {
  if (targets.length === 0) return;

  const signature = getThemeSignature();
  const themeChanged = signature !== lastThemeSignature;
  const toRender =
    force || themeChanged
      ? targets
      : targets.filter((el) => el.dataset.mermaidRendered !== signature);

  if (toRender.length === 0) return;

  const api = await loadMermaid();

  // Wait briefly for webfonts so Mermaid measures node label widths accurately
  if (typeof document !== 'undefined' && 'fonts' in document) {
    try {
      await Promise.race([
        document.fonts.ready,
        new Promise<void>((resolve) => window.setTimeout(resolve, 1200)),
      ]);
    } catch {
      // Proceed with fallback fonts if Font Loading API fails
    }
  }

  const currentEpoch = ++renderEpoch;
  if (signature !== initializedSignature) {
    const themeVariables = buildMermaidThemeVariables();
    api.initialize({
      startOnLoad: false,
      securityLevel: 'loose',
      theme: 'base',
      themeVariables,
      flowchart: {
        htmlLabels: true,
        padding: 14,
      },
    });
    initializedSignature = signature;
  }

  for (let idx = 0; idx < toRender.length; idx += 1) {
    const container = toRender[idx];
    if (!container || currentEpoch !== renderEpoch) return;

    container.classList.add('not-prose');
    const source = decodeMermaidSource(container).trim();
    if (!source) continue;

    const diagramId = `fluent-mermaid-${++renderCounter}`;

    try {
      const { svg, bindFunctions } = await api.render(diagramId, source);
      if (currentEpoch !== renderEpoch) return;

      container.replaceChildren();
      container.append(createMermaidHeader(source));

      const canvas = document.createElement('div');
      canvas.className = 'mermaid-diagram-canvas flex w-full justify-center overflow-x-auto';
      canvas.innerHTML = svg;
      container.append(canvas);

      bindFunctions?.(canvas);
      container.dataset.mermaidRendered = signature;
    } catch {
      if (currentEpoch !== renderEpoch) return;
      document.getElementById(`d${diagramId}`)?.remove();
      container.replaceChildren();
      container.append(createMermaidHeader(source));

      const pre = document.createElement('pre');
      pre.className = 'mermaid-fallback';
      const code = document.createElement('code');
      code.className = 'language-mermaid';
      code.textContent = source;
      pre.append(code);
      container.append(pre);
    }

    if (idx < toRender.length - 1) {
      await yieldToMain();
    }
  }

  if (currentEpoch === renderEpoch) {
    lastThemeSignature = signature;
  }
}

function scheduleRerender(): void {
  if (pendingTimer !== null) {
    window.clearTimeout(pendingTimer);
  }
  pendingTimer = window.setTimeout(() => {
    pendingTimer = null;
    const signature = getThemeSignature();
    if (signature === lastThemeSignature) return;

    // Only re-render diagrams that were already rendered; offscreen diagrams
    // will pick up the active theme when scrolled into view.
    const renderedTargets = Array.from(
      document.querySelectorAll<HTMLElement>(
        '.mermaid-diagram[data-mermaid][data-mermaid-rendered]',
      ),
    ).filter((el) => el.dataset.mermaidRendered !== signature);

    if (renderedTargets.length > 0) {
      void renderMermaidDiagrams(renderedTargets, true);
    } else {
      lastThemeSignature = signature;
      initializedSignature = '';
    }
  }, 45);
}

function bindThemeListenersOnce(): void {
  if (listenersBound) return;
  listenersBound = true;

  window.addEventListener('fluent-theme-change', scheduleRerender);

  const observer = new MutationObserver((mutations) => {
    for (const mutation of mutations) {
      if (
        mutation.type === 'attributes' &&
        (mutation.attributeName === 'class' || mutation.attributeName === 'data-palette')
      ) {
        scheduleRerender();
        break;
      }
    }
  });

  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['class', 'data-palette'],
  });
}

export async function initMermaidDiagrams(): Promise<void> {
  if (typeof document === 'undefined') return;
  const containers = Array.from(
    document.querySelectorAll<HTMLElement>('.mermaid-diagram[data-mermaid]'),
  );
  if (containers.length === 0) return;

  bindThemeListenersOnce();
  lastThemeSignature = getThemeSignature();

  diagramObserver?.disconnect();
  diagramObserver = null;

  if (typeof IntersectionObserver === 'undefined') {
    await renderMermaidDiagrams(containers, false);
    return;
  }

  const vh = window.innerHeight || document.documentElement.clientHeight;
  const immediate: HTMLElement[] = [];
  const deferred: HTMLElement[] = [];

  for (const el of containers) {
    const rect = el.getBoundingClientRect();
    if (rect.top <= vh + 250 && rect.bottom >= -250) {
      immediate.push(el);
    } else {
      deferred.push(el);
    }
  }

  if (immediate.length > 0) {
    void renderMermaidDiagrams(immediate, false);
  }

  if (deferred.length > 0) {
    diagramObserver = new IntersectionObserver(
      (entries, obs) => {
        const visible: HTMLElement[] = [];
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const target = entry.target;
          if (target instanceof HTMLElement) {
            visible.push(target);
          }
          obs.unobserve(entry.target);
        }
        if (visible.length > 0) {
          void renderMermaidDiagrams(visible, false);
        }
      },
      { rootMargin: '250px 0px', threshold: 0.01 },
    );

    for (const el of deferred) {
      diagramObserver.observe(el);
    }
  }
}
