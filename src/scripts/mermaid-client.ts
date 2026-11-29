type MermaidApi = (typeof import('mermaid'))['default'];

let mermaidApi: MermaidApi | null = null;
let listenersBound = false;
let renderCounter = 0;
let renderEpoch = 0;
let lastThemeSignature = '';
let pendingTimer: number | null = null;

function getThemeSignature(): string {
  const root = document.documentElement;
  const isDark = root.classList.contains('dark') ? 'dark' : 'light';
  const palette = root.dataset.palette ?? 'expressive-indigo';
  return `${isDark}|${palette}`;
}

function readVar(styles: CSSStyleDeclaration, name: string, fallback: string): string {
  const value = styles.getPropertyValue(name).trim();
  return value || fallback;
}

function buildMermaidThemeVariables() {
  const styles = getComputedStyle(document.documentElement);
  const isDark = document.documentElement.classList.contains('dark');

  const primary = readVar(styles, '--md-sys-color-primary', isDark ? '#c3bfff' : '#4f46c5');
  const primaryContainer = readVar(
    styles,
    '--md-sys-color-primary-container',
    isDark ? '#362ca9' : '#e3dfff',
  );
  const onPrimaryContainer = readVar(
    styles,
    '--md-sys-color-on-primary-container',
    isDark ? '#e3dfff' : '#140866',
  );
  const secondaryContainer = readVar(
    styles,
    '--md-sys-color-secondary-container',
    isDark ? '#46405a' : '#e3dbfa',
  );
  const onSecondaryContainer = readVar(
    styles,
    '--md-sys-color-on-secondary-container',
    isDark ? '#e3dbfa' : '#1a152d',
  );
  const tertiaryContainer = readVar(
    styles,
    '--md-sys-color-tertiary-container',
    isDark ? '#792348' : '#ffd9e5',
  );
  const onTertiaryContainer = readVar(
    styles,
    '--md-sys-color-on-tertiary-container',
    isDark ? '#ffd9e5' : '#3d031e',
  );
  const surface = readVar(styles, '--md-sys-color-surface', isDark ? '#13121a' : '#fcf8ff');
  const surfaceContainer = readVar(
    styles,
    '--md-sys-color-surface-container',
    isDark ? '#201e28' : '#f0ecf5',
  );
  const surfaceContainerLow = readVar(
    styles,
    '--md-sys-color-surface-container-low',
    isDark ? '#1b1a23' : '#f6f2fa',
  );
  const onSurface = readVar(styles, '--md-sys-color-on-surface', isDark ? '#e6e1ed' : '#1b1b23');
  const onSurfaceVariant = readVar(
    styles,
    '--md-sys-color-on-surface-variant',
    isDark ? '#c8c4d4' : '#474554',
  );
  const outline = readVar(styles, '--md-sys-color-outline', isDark ? '#928e9e' : '#787585');
  const outlineVariant = readVar(
    styles,
    '--md-sys-color-outline-variant',
    isDark ? '#474554' : '#c8c4d4',
  );
  const fontFamily = readVar(styles, '--font-sans', 'system-ui, sans-serif');

  return {
    darkMode: isDark,
    fontFamily,
    fontSize: '14px',
    background: 'transparent',
    primaryColor: primaryContainer,
    primaryTextColor: onPrimaryContainer,
    primaryBorderColor: primary,
    secondaryColor: secondaryContainer,
    secondaryTextColor: onSecondaryContainer,
    secondaryBorderColor: outline,
    tertiaryColor: tertiaryContainer,
    tertiaryTextColor: onTertiaryContainer,
    tertiaryBorderColor: outlineVariant,
    mainBkg: primaryContainer,
    nodeBkg: primaryContainer,
    nodeBorder: primary,
    nodeTextColor: onPrimaryContainer,
    clusterBkg: surfaceContainer,
    clusterBorder: outlineVariant,
    defaultLinkColor: outline,
    lineColor: outline,
    textColor: onSurface,
    titleColor: onSurface,
    edgeLabelBackground: surfaceContainerLow,
    actorBkg: primaryContainer,
    actorBorder: primary,
    actorTextColor: onPrimaryContainer,
    actorLineColor: outline,
    signalColor: onSurface,
    signalTextColor: onSurface,
    labelBoxBkgColor: secondaryContainer,
    labelBoxBorderColor: outline,
    labelTextColor: onSecondaryContainer,
    loopTextColor: onSurfaceVariant,
    noteBkgColor: tertiaryContainer,
    noteTextColor: onTertiaryContainer,
    noteBorderColor: outlineVariant,
    activationBkgColor: secondaryContainer,
    activationBorderColor: primary,
    stateBkg: primaryContainer,
    stateLabelColor: onPrimaryContainer,
    transitionColor: outline,
    transitionLabelColor: onSurface,
    cScale0: primaryContainer,
    cScale1: secondaryContainer,
    cScale2: tertiaryContainer,
    cScale3: surface,
  };
}

const COPY_ICON_SVG =
  '<svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect width="14" height="14" x="8" y="8" rx="2" ry="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/></svg>';

const CHECK_ICON_SVG =
  '<svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>';

function createMermaidHeader(source: string): HTMLDivElement {
  const header = document.createElement('div');
  header.className =
    'mermaid-diagram-header mb-4 flex w-full items-center justify-between gap-3 border-b border-outline-variant/60 pb-3';

  const badge = document.createElement('span');
  badge.className =
    'inline-flex items-center gap-1.5 rounded-full bg-secondary-container px-2.5 py-0.5 font-mono text-[11px] font-semibold tracking-wide text-on-secondary-container';
  badge.textContent = 'Mermaid';

  const copyButton = document.createElement('button');
  copyButton.type = 'button';
  copyButton.setAttribute('aria-label', 'Copy Mermaid source');
  copyButton.className =
    'inline-flex items-center gap-1.5 rounded-full border border-outline-variant/70 bg-surface-container px-2.5 py-1 font-mono text-[11px] font-medium text-on-surface-variant transition-colors hover:bg-surface-container-high hover:text-on-surface cursor-pointer';

  const iconHolder = document.createElement('span');
  iconHolder.className = 'inline-flex items-center';
  iconHolder.innerHTML = COPY_ICON_SVG;

  const labelHolder = document.createElement('span');
  labelHolder.textContent = 'Copy Source';

  copyButton.append(iconHolder, labelHolder);

  let resetTimer: number | null = null;
  copyButton.addEventListener('click', () => {
    void (async () => {
      try {
        await navigator.clipboard.writeText(source);
        iconHolder.innerHTML = CHECK_ICON_SVG;
        labelHolder.textContent = 'Copied';
        copyButton.classList.add(
          'bg-primary-container',
          'text-on-primary-container',
          'border-primary/40',
        );

        if (resetTimer !== null) {
          window.clearTimeout(resetTimer);
        }
        resetTimer = window.setTimeout(() => {
          iconHolder.innerHTML = COPY_ICON_SVG;
          labelHolder.textContent = 'Copy Source';
          copyButton.classList.remove(
            'bg-primary-container',
            'text-on-primary-container',
            'border-primary/40',
          );
          resetTimer = null;
        }, 1800);
      } catch {
        // Ignore clipboard errors in unsupported contexts
      }
    })();
  });

  header.append(badge, copyButton);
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

async function renderAllMermaidDiagrams(force = false): Promise<void> {
  const containers = Array.from(
    document.querySelectorAll<HTMLElement>('.mermaid-diagram[data-mermaid]'),
  );
  if (containers.length === 0) return;

  const signature = getThemeSignature();
  const themeChanged = signature !== lastThemeSignature;
  const targets =
    force || themeChanged
      ? containers
      : containers.filter((el) => el.dataset.mermaidRendered !== signature);

  if (targets.length === 0) return;

  if (!mermaidApi) {
    const mod = await import('mermaid');
    mermaidApi = mod.default;
  }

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
  const themeVariables = buildMermaidThemeVariables();

  mermaidApi.initialize({
    startOnLoad: false,
    securityLevel: 'loose',
    theme: 'base',
    themeVariables,
    flowchart: {
      htmlLabels: true,
      padding: 14,
    },
  });

  for (const container of targets) {
    if (currentEpoch !== renderEpoch) return;

    container.classList.add('not-prose');
    const source = decodeMermaidSource(container).trim();
    if (!source) continue;

    const diagramId = `m3-mermaid-${++renderCounter}`;

    try {
      const { svg, bindFunctions } = await mermaidApi.render(diagramId, source);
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
    const hasUnrendered = Array.from(
      document.querySelectorAll<HTMLElement>('.mermaid-diagram[data-mermaid]'),
    ).some((el) => el.dataset.mermaidRendered !== signature);

    if (signature !== lastThemeSignature || hasUnrendered) {
      void renderAllMermaidDiagrams(signature !== lastThemeSignature);
    }
  }, 45);
}

function bindThemeListenersOnce(): void {
  if (listenersBound) return;
  listenersBound = true;

  window.addEventListener('m3-theme-change', scheduleRerender);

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
  const containers = document.querySelectorAll<HTMLElement>('.mermaid-diagram[data-mermaid]');
  if (containers.length === 0) return;

  bindThemeListenersOnce();
  await renderAllMermaidDiagrams(false);
}
