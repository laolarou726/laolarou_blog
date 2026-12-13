import { getDocumentLocale, getMessages } from '@/i18n';

let dialogEl: HTMLDialogElement | null = null;
let stageEl: HTMLDivElement | null = null;
let captionEl: HTMLParagraphElement | null = null;
let closeBtnEl: HTMLButtonElement | null = null;
let lastTriggerEl: HTMLElement | null = null;
let lifecycleBound = false;

const CLOSE_ICON_SVG =
  '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>';

function ensureLightboxDialog(): {
  dialog: HTMLDialogElement;
  stage: HTMLDivElement;
  caption: HTMLParagraphElement;
  closeBtn: HTMLButtonElement;
} | null {
  if (typeof document === 'undefined') return null;

  if (dialogEl && dialogEl.isConnected && stageEl && captionEl && closeBtnEl) {
    return { dialog: dialogEl, stage: stageEl, caption: captionEl, closeBtn: closeBtnEl };
  }

  const dialog = document.createElement('dialog');
  dialog.className = 'media-lightbox';
  dialog.setAttribute('aria-modal', 'true');

  const card = document.createElement('div');
  card.className = 'media-lightbox-stage flex max-h-[90dvh] flex-col';

  const topBar = document.createElement('div');
  topBar.className =
    'flex items-center justify-between gap-4 border-b border-[var(--lab-rule)] bg-[var(--lab-surface-alt)] px-4 py-2.5';

  const caption = document.createElement('p');
  caption.className =
    'min-w-0 flex-1 truncate font-sans text-[13px] font-medium text-[var(--lab-ink-secondary)]';

  const closeBtn = document.createElement('button');
  closeBtn.type = 'button';
  closeBtn.className =
    'lab-focus-ring inline-flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-full border border-[var(--lab-rule-strong)] bg-[var(--lab-surface)] text-[var(--lab-ink-secondary)] transition-colors duration-150 hover:bg-[var(--lab-sand)] hover:text-[var(--lab-ink)]';
  closeBtn.innerHTML = CLOSE_ICON_SVG;

  topBar.append(caption, closeBtn);

  const stage = document.createElement('div');
  stage.className =
    'flex min-h-0 flex-1 items-center justify-center overflow-auto p-3 sm:p-5';

  card.append(topBar, stage);
  dialog.append(card);

  closeBtn.addEventListener('click', () => {
    dialog.close();
  });

  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) {
      dialog.close();
    }
  });

  dialog.addEventListener('close', () => {
    stage.replaceChildren();
    if (lastTriggerEl && lastTriggerEl.isConnected) {
      lastTriggerEl.focus({ preventScroll: true });
    }
    lastTriggerEl = null;
  });

  document.body.append(dialog);
  dialogEl = dialog;
  stageEl = stage;
  captionEl = caption;
  closeBtnEl = closeBtn;

  if (!lifecycleBound) {
    lifecycleBound = true;
    document.addEventListener('astro:before-swap', () => {
      if (dialogEl?.open) {
        dialogEl.close();
      }
    });
  }

  return { dialog, stage, caption, closeBtn };
}

function updateDialogLabels(captionText?: string) {
  const messages = getMessages(getDocumentLocale());
  const parts = ensureLightboxDialog();
  if (!parts) return null;

  parts.closeBtn.setAttribute('aria-label', messages.post.closeLightbox);
  parts.dialog.setAttribute('aria-label', captionText || messages.post.zoomImage);
  parts.caption.textContent = captionText || '';
  return parts;
}

function resolveTrigger(trigger?: HTMLElement | null): HTMLElement | null {
  if (trigger) return trigger;
  return document.activeElement instanceof HTMLElement ? document.activeElement : null;
}

export function openLightboxImage(
  src: string,
  alt = '',
  caption?: string,
  trigger?: HTMLElement | null,
): void {
  const resolvedCaption = caption || alt;
  const parts = updateDialogLabels(resolvedCaption);
  if (!parts) return;

  lastTriggerEl = resolveTrigger(trigger);
  parts.stage.replaceChildren();

  const isSvg = /\.svg(?:$|[?#])/i.test(src);
  const frame = document.createElement('div');
  frame.className = isSvg
    ? 'media-lightbox-svg-frame flex max-h-[76dvh] max-w-full items-center justify-center overflow-auto'
    : 'flex max-h-[76dvh] max-w-full items-center justify-center overflow-hidden rounded-lg';

  const img = document.createElement('img');
  img.src = src;
  img.alt = alt;
  img.className = 'block max-h-[73dvh] w-auto max-w-[88vw] rounded-lg object-contain';

  frame.append(img);
  parts.stage.append(frame);

  if (!parts.dialog.open) {
    parts.dialog.showModal();
  }
}

export function openLightboxSvg(
  svgElement: SVGSVGElement,
  caption = 'Mermaid',
  trigger?: HTMLElement | null,
): void {
  const parts = updateDialogLabels(caption);
  if (!parts) return;

  lastTriggerEl = resolveTrigger(trigger);
  parts.stage.replaceChildren();

  const frame = document.createElement('div');
  frame.className =
    'media-lightbox-svg-frame flex max-h-[76dvh] max-w-[88vw] items-center justify-center overflow-auto';

  const clone = svgElement.cloneNode(true);
  if (clone instanceof SVGSVGElement) {
    const vb = svgElement.viewBox?.baseVal;
    const rect = svgElement.getBoundingClientRect();
    const naturalWidth = vb && vb.width > 0 ? vb.width : rect.width || 800;
    const naturalHeight = vb && vb.height > 0 ? vb.height : rect.height || 600;
    const maxW = Math.max(320, window.innerWidth * 0.82);
    const maxH = Math.max(240, window.innerHeight * 0.72);
    const scale = Math.min(maxW / naturalWidth, maxH / naturalHeight, 1.4);
    const targetW = Math.round(naturalWidth * scale);
    const targetH = Math.round(naturalHeight * scale);

    clone.removeAttribute('width');
    clone.removeAttribute('height');
    clone.style.display = 'block';
    clone.style.width = `${targetW}px`;
    clone.style.height = `${targetH}px`;
    clone.style.maxWidth = '100%';
    clone.style.maxHeight = '72dvh';
    frame.append(clone);
  }
  parts.stage.append(frame);

  if (!parts.dialog.open) {
    parts.dialog.showModal();
  }
}

export function initMediaLightbox(): void {
  if (typeof document === 'undefined') return;
  const messages = getMessages(getDocumentLocale());

  const images = document.querySelectorAll<HTMLImageElement>(
    '.prose-fluent img:not([data-no-lightbox])',
  );

  for (const img of images) {
    if (img.dataset.lightboxBound === 'true') continue;
    if (img.closest('a') || img.closest('.not-prose') || img.closest('.mermaid-diagram')) {
      continue;
    }

    img.dataset.lightboxBound = 'true';
    img.tabIndex = 0;
    img.setAttribute('role', 'button');
    img.setAttribute('aria-label', `${messages.post.zoomImage}${img.alt ? `: ${img.alt}` : ''}`);

    const open = () => {
      const figureCaption = img
        .closest('figure')
        ?.querySelector('figcaption')
        ?.textContent?.trim();
      openLightboxImage(img.currentSrc || img.src, img.alt, figureCaption || img.alt, img);
    };

    img.addEventListener('click', open);
    img.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        open();
      }
    });
  }
}
