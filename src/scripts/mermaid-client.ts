import { buttonVariants } from '@/components/ui/button';
import { getDocumentLocale, getMessages } from '@/i18n';
import { openLightboxSvg } from '@/scripts/media-lightbox';
import { cn } from '@/lib/utils';

type MermaidApi = (typeof import('mermaid'))['default'];

let mermaidApi: MermaidApi | null = null;
let mermaidImportPromise: Promise<MermaidApi> | null = null;
let fontsReadyWaited = false;
let listenersBound = false;
let renderCounter = 0;
let sessionEpoch = 0;
let lastThemeSignature = '';
let pendingTimer: number | null = null;
let diagramObserver: IntersectionObserver | null = null;
let initializedSignature = '';
const pendingQueue = new Set<HTMLElement>();
let queueRunnerPromise: Promise<void> | null = null;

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

  const brandBg2 = readVar(styles, '--fluent-brand-bg-2', isDark ? '#26221c' : '#e9eff3');
  const brandFg2 = readVar(styles, '--fluent-brand-fg-2', isDark ? '#ebcaa0' : '#2c4555');
  const brandStroke1 = readVar(styles, '--fluent-brand-stroke-1', isDark ? '#d9a973' : '#3d5a6c');
  const bg1 = readVar(styles, '--fluent-bg-1', isDark ? '#1e1b18' : '#ffffff');
  const bg2 = readVar(styles, '--fluent-bg-2', isDark ? '#282420' : '#f4f0e9');
  const bg3 = readVar(styles, '--fluent-bg-3', isDark ? '#302820' : '#f7ecd9');
  const fg1 = readVar(styles, '--fluent-fg-1', isDark ? '#faf8f3' : '#191919');
  const fg2 = readVar(
    styles,
    '--fluent-fg-2',
    isDark ? 'rgba(250, 248, 243, 0.82)' : 'rgba(25, 25, 25, 0.8)',
  );
  const stroke1 = readVar(
    styles,
    '--fluent-stroke-2',
    isDark ? 'rgba(250, 248, 243, 0.18)' : 'rgba(25, 25, 25, 0.16)',
  );
  const stroke2 = readVar(
    styles,
    '--fluent-stroke-1',
    isDark ? 'rgba(250, 248, 243, 0.09)' : 'rgba(25, 25, 25, 0.08)',
  );
  const strokeAccessible = readVar(
    styles,
    '--fluent-stroke-accessible',
    isDark ? 'rgba(250, 248, 243, 0.6)' : 'rgba(25, 25, 25, 0.6)',
  );
  const importantBg = readVar(
    styles,
    '--fluent-status-important-bg',
    isDark ? '#251d2a' : '#f3edf6',
  );
  const importantFg = readVar(
    styles,
    '--fluent-status-important-fg',
    isDark ? '#d9bfe5' : '#543760',
  );
  const importantBorder = readVar(
    styles,
    '--fluent-status-important-border',
    isDark ? '#4a3a54' : '#d8c8df',
  );
  const fontFamily = readVar(styles, '--font-sans', 'Inter, Noto Sans SC, system-ui, sans-serif');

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
    clusterBorder: stroke1,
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
    labelBoxBorderColor: stroke2,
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

const ALERT_ICON_SVG =
  '<svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><line x1="12" x2="12" y1="8" y2="12"/><line x1="12" x2="12.01" y1="16" y2="16"/></svg>';

const EXPAND_ICON_SVG =
  '<svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="15 3 21 3 21 9"/><polyline points="9 21 3 21 3 15"/><line x1="21" x2="14" y1="3" y2="10"/><line x1="3" x2="10" y1="21" y2="14"/></svg>';

const REST_COPY_CLASSES = ['text-lab-ink-muted'];
const COPIED_CLASSES = ['text-lab-accent'];
const FAILED_CLASSES = ['text-fluent-danger-fg'];

let lastMermaidCopyAnnouncement = '';

function normalizeMermaidSource(source: string): string {
  const lines = source.split('\n');
  const firstMeaningful = lines.find((line) => {
    const trimmed = line.trim();
    return trimmed.length > 0 && !trimmed.startsWith('%%');
  });
  if (!firstMeaningful || !/^sequenceDiagram\b/i.test(firstMeaningful.trim())) {
    return source;
  }

  return lines
    .map((line) => {
      // Strip redundant surrounding quotes on sequenceDiagram participant/actor labels
      const participantStripped = line.replace(
        /^(\s*(?:participant|actor)\s+\S+\s+as\s+)"([^"\n]+)"(\s*)$/i,
        '$1$2$3',
      );
      if (participantStripped !== line) {
        return participantStripped;
      }

      // Strip redundant surrounding quotes on sequenceDiagram message labels
      return line.replace(
        /^(\s*[^:\n]+?(?:->>|-->>|->|-->|-x|--x|-\)|--\))[^:\n]+:\s*)"([^"\n]+)"(\s*)$/,
        '$1$2$3',
      );
    })
    .join('\n');
}

function createMermaidHeader(source: string, canvasEl?: HTMLDivElement): HTMLDivElement {
  const header = document.createElement('div');
  header.className =
    'mermaid-diagram-header mb-4 flex w-full items-center justify-between gap-3 border-b border-lab-rule pb-2.5';

  const label = document.createElement('span');
  label.className = 'font-sans text-xs font-medium text-lab-ink-muted';
  label.textContent = 'Mermaid';

  const initialLocale = getDocumentLocale();
  const initialMessages = getMessages(initialLocale);
  const copySourceLabel = initialLocale === 'zh' ? '复制源码' : 'Copy source';

  const actionsGroup = document.createElement('span');
  actionsGroup.className = 'inline-flex items-center gap-1';

  if (canvasEl) {
    const expandButton = document.createElement('button');
    expandButton.type = 'button';
    expandButton.dataset.slot = 'button';
    expandButton.setAttribute('aria-label', `${initialMessages.code.expandDiagram} (Mermaid)`);
    expandButton.className = cn(
      buttonVariants({ variant: 'ghost', size: 'xs' }),
      'rounded-full font-sans text-xs font-normal text-lab-ink-muted hover:bg-lab-surface-alt hover:text-lab-ink',
    );
    const expandIcon = document.createElement('span');
    expandIcon.className = 'inline-flex items-center';
    expandIcon.innerHTML = EXPAND_ICON_SVG;
    const expandText = document.createElement('span');
    expandText.textContent = initialMessages.code.expandDiagram;
    expandButton.append(expandIcon, expandText);

    expandButton.addEventListener('click', () => {
      const svg = canvasEl.querySelector('svg');
      if (svg instanceof SVGSVGElement) {
        openLightboxSvg(svg, 'Mermaid Diagram', expandButton);
      }
    });
    actionsGroup.append(expandButton);
  }

  const copyGroup = document.createElement('span');
  copyGroup.className = 'relative inline-flex items-center';

  const copyButton = document.createElement('button');
  copyButton.type = 'button';
  copyButton.dataset.slot = 'button';
  copyButton.setAttribute('aria-label', `${copySourceLabel} (Mermaid)`);
  copyButton.className = cn(
    buttonVariants({ variant: 'ghost', size: 'xs' }),
    'rounded-full font-sans text-xs font-normal text-lab-ink-muted hover:bg-lab-surface-alt hover:text-lab-ink',
  );

  const iconHolder = document.createElement('span');
  iconHolder.className = 'inline-flex items-center';
  iconHolder.innerHTML = COPY_ICON_SVG;

  const labelHolder = document.createElement('span');
  labelHolder.textContent = copySourceLabel;

  const statusRegion = document.createElement('span');
  statusRegion.setAttribute('role', 'status');
  statusRegion.className = 'sr-only';

  copyButton.append(iconHolder, labelHolder);
  copyGroup.append(copyButton, statusRegion);

  let resetTimer: number | null = null;
  copyButton.addEventListener('click', () => {
    const activeLocale = getDocumentLocale();
    const activeMessages = getMessages(activeLocale);
    const activeCopyLabel = activeLocale === 'zh' ? '复制源码' : 'Copy source';

    const reportOutcome = (ok: boolean) => {
      if (resetTimer !== null) {
        window.clearTimeout(resetTimer);
      }

      copyButton.classList.remove(...REST_COPY_CLASSES, ...COPIED_CLASSES, ...FAILED_CLASSES);
      const rawStatus = ok ? activeMessages.code.copied : activeMessages.code.copyFailed;
      let nextAnnouncement = rawStatus;
      if (nextAnnouncement === lastMermaidCopyAnnouncement) {
        nextAnnouncement += '\u00A0';
      }
      lastMermaidCopyAnnouncement = nextAnnouncement;
      statusRegion.textContent = '';

      if (ok) {
        iconHolder.innerHTML = CHECK_ICON_SVG;
        labelHolder.textContent = activeMessages.code.copied;
        copyButton.classList.add(...COPIED_CLASSES);
      } else {
        iconHolder.innerHTML = ALERT_ICON_SVG;
        labelHolder.textContent = activeMessages.code.copyFailed;
        copyButton.classList.add(...FAILED_CLASSES);
      }

      window.requestAnimationFrame(() => {
        statusRegion.textContent = nextAnnouncement;
      });

      resetTimer = window.setTimeout(() => {
        iconHolder.innerHTML = COPY_ICON_SVG;
        labelHolder.textContent = activeCopyLabel || initialMessages.code.copy;
        copyButton.classList.remove(...COPIED_CLASSES, ...FAILED_CLASSES);
        copyButton.classList.add(...REST_COPY_CLASSES);
        statusRegion.textContent = '';
        resetTimer = null;
      }, 1800);
    };

    void (async () => {
      try {
        await navigator.clipboard.writeText(source);
        reportOutcome(true);
      } catch {
        reportOutcome(false);
      }
    })();
  });

  actionsGroup.append(copyGroup);
  header.append(label, actionsGroup);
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

async function waitForFontsOnce(): Promise<void> {
  if (fontsReadyWaited) return;
  fontsReadyWaited = true;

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
}

async function drainMermaidQueue(): Promise<void> {
  const api = await loadMermaid();
  await waitForFontsOnce();

  while (pendingQueue.size > 0) {
    const nextEntry = pendingQueue.values().next();
    if (nextEntry.done) break;
    const container = nextEntry.value;
    pendingQueue.delete(container);

    if (!container.isConnected) continue;

    const signature = getThemeSignature();
    if (container.dataset.mermaidRendered === signature) continue;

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

    container.classList.add('not-prose');
    const rawSource = decodeMermaidSource(container).trim();
    if (!rawSource) continue;
    const source = normalizeMermaidSource(rawSource);

    const renderStartEpoch = sessionEpoch;
    const diagramId = `fluent-mermaid-${++renderCounter}`;

    try {
      const { svg, bindFunctions } = await api.render(diagramId, source);
      if (!container.isConnected) {
        document.getElementById(`d${diagramId}`)?.remove();
        continue;
      }

      const liveSignature = getThemeSignature();
      if (renderStartEpoch !== sessionEpoch || liveSignature !== signature) {
        if (container.dataset.mermaidRendered !== liveSignature) {
          pendingQueue.add(container);
        }
        continue;
      }

      const canvas = document.createElement('div');
      canvas.className = 'mermaid-diagram-canvas flex w-full justify-center overflow-x-auto';
      canvas.innerHTML = svg;

      container.replaceChildren();
      container.append(createMermaidHeader(rawSource, canvas));
      container.append(canvas);

      bindFunctions?.(canvas);
      container.dataset.mermaidRendered = signature;
      lastThemeSignature = signature;
    } catch {
      document.getElementById(`d${diagramId}`)?.remove();
      if (!container.isConnected) continue;

      const liveSignature = getThemeSignature();
      if (renderStartEpoch !== sessionEpoch || liveSignature !== signature) {
        if (container.dataset.mermaidRendered !== liveSignature) {
          pendingQueue.add(container);
        }
        continue;
      }

      container.replaceChildren();
      container.append(createMermaidHeader(source));

      const pre = document.createElement('pre');
      pre.className = 'mermaid-fallback';
      const code = document.createElement('code');
      code.className = 'language-mermaid';
      code.textContent = source;
      pre.append(code);
      container.append(pre);
      container.dataset.mermaidRendered = signature;
      lastThemeSignature = signature;
    }

    if (pendingQueue.size > 0) {
      await yieldToMain();
    }
  }
}

function enqueueMermaidDiagrams(targets: HTMLElement[], force = false): Promise<void> {
  if (targets.length === 0 && pendingQueue.size === 0) {
    return queueRunnerPromise ?? Promise.resolve();
  }

  const signature = getThemeSignature();

  for (const el of targets) {
    if (!el.isConnected) continue;
    el.dataset.mermaidRevealed = 'true';
    if (force || el.dataset.mermaidRendered !== signature) {
      pendingQueue.add(el);
    }
  }

  if (pendingQueue.size === 0) {
    return queueRunnerPromise ?? Promise.resolve();
  }

  if (!queueRunnerPromise) {
    const run = async () => {
      try {
        while (pendingQueue.size > 0) {
          await drainMermaidQueue();
        }
      } finally {
        queueRunnerPromise = null;
      }
      if (pendingQueue.size > 0) {
        await enqueueMermaidDiagrams([]);
      }
    };
    queueRunnerPromise = run();
  }

  return queueRunnerPromise;
}

function scheduleRerender(): void {
  if (pendingTimer !== null) {
    window.clearTimeout(pendingTimer);
  }
  pendingTimer = window.setTimeout(() => {
    pendingTimer = null;
    const signature = getThemeSignature();
    if (signature === lastThemeSignature && initializedSignature === signature) return;

    // Re-render every diagram that was already rendered OR revealed/unobserved,
    // so an in-flight batch can never be stranded across theme switches.
    const activeTargets = Array.from(
      document.querySelectorAll<HTMLElement>(
        '.mermaid-diagram[data-mermaid][data-mermaid-rendered], .mermaid-diagram[data-mermaid][data-mermaid-revealed="true"]',
      ),
    ).filter((el) => el.dataset.mermaidRendered !== signature);

    sessionEpoch += 1;
    initializedSignature = '';

    if (activeTargets.length > 0 || pendingQueue.size > 0) {
      void enqueueMermaidDiagrams(activeTargets, true);
    } else {
      lastThemeSignature = signature;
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

  sessionEpoch += 1;
  pendingQueue.clear();
  diagramObserver?.disconnect();
  diagramObserver = null;

  const containers = Array.from(
    document.querySelectorAll<HTMLElement>('.mermaid-diagram[data-mermaid]'),
  );
  if (containers.length === 0) return;

  bindThemeListenersOnce();
  lastThemeSignature = getThemeSignature();

  if (typeof IntersectionObserver === 'undefined') {
    await enqueueMermaidDiagrams(containers, false);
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
    void enqueueMermaidDiagrams(immediate, false);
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
          void enqueueMermaidDiagrams(visible, false);
        }
      },
      { rootMargin: '250px 0px', threshold: 0.01 },
    );

    for (const el of deferred) {
      diagramObserver.observe(el);
    }
  }
}
