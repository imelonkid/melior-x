const HOVER_DELAY_MS = 160;
const VIEWPORT_PADDING = 16;
const CURSOR_GAP = 18;
const MIN_ZOOM = 0.5;
const MAX_ZOOM = 3;

/**
 * Upgrade Twitter/X media URLs (e.g. name=small / name=360x360) to high-res `name=large`.
 */
function toHighResUrl(rawSrc: string): string {
  try {
    const url = new URL(rawSrc);
    if (url.hostname === 'pbs.twimg.com' && url.pathname.startsWith('/media/')) {
      url.searchParams.set('name', 'large');
      return url.toString();
    }
  } catch {
    // Fallback to original src
  }
  return rawSrc;
}

function findTweetMediaImage(target: EventTarget | null): HTMLImageElement | null {
  if (!(target instanceof Element)) return null;

  const photoContainer = target.closest(
    '[data-testid="tweetPhoto"], [data-testid="card.layoutLarge.media"]',
  );
  if (!photoContainer) return null;

  const img =
    target instanceof HTMLImageElement
      ? target
      : photoContainer.querySelector<HTMLImageElement>('img[src*="pbs.twimg.com/media/"]');

  if (!img || !img.src || !img.src.includes('pbs.twimg.com/media/')) return null;
  return img;
}

function isEditableElement(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return (
    target.tagName === 'INPUT' ||
    target.tagName === 'TEXTAREA' ||
    target.isContentEditable
  );
}

export interface HoverZoomController {
  setEnabled(enabled: boolean): void;
  destroy(): void;
}

export function createHoverZoomController(): HoverZoomController {
  let enabled = false;
  let activeImg: HTMLImageElement | null = null;
  let delayTimer: number | undefined;
  let lastPointerX = 0;
  let lastPointerY = 0;

  // Pinned state
  let isPinned = false;
  let zoomScale = 1;
  let baseWidth = 0;
  let baseHeight = 0;
  let dragging = false;
  let dragStartX = 0;
  let dragStartY = 0;
  let dragOriginLeft = 0;
  let dragOriginTop = 0;

  let overlay: HTMLDivElement | null = null;
  let previewImg: HTMLImageElement | null = null;
  let hintBar: HTMLDivElement | null = null;
  let toolbar: HTMLDivElement | null = null;
  let zoomLabel: HTMLSpanElement | null = null;

  function ensureOverlay() {
    if (overlay && previewImg && hintBar && toolbar && zoomLabel) return;

    overlay = document.createElement('div');
    overlay.id = 'mx-hover-zoom-overlay';
    overlay.setAttribute('aria-hidden', 'true');

    // Pinned toolbar (visible only when pinned)
    toolbar = document.createElement('div');
    toolbar.id = 'mx-hover-zoom-toolbar';

    zoomLabel = document.createElement('span');
    zoomLabel.className = 'mx-zoom-badge';
    zoomLabel.textContent = '100%';

    const zoomOutBtn = document.createElement('button');
    zoomOutBtn.type = 'button';
    zoomOutBtn.className = 'mx-zoom-btn';
    zoomOutBtn.textContent = '−';
    zoomOutBtn.title = '缩小 (-)';
    zoomOutBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      applyZoom(zoomScale - 0.2);
    });

    const zoomInBtn = document.createElement('button');
    zoomInBtn.type = 'button';
    zoomInBtn.className = 'mx-zoom-btn';
    zoomInBtn.textContent = '+';
    zoomInBtn.title = '放大 (+)';
    zoomInBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      applyZoom(zoomScale + 0.2);
    });

    const resetBtn = document.createElement('button');
    resetBtn.type = 'button';
    resetBtn.className = 'mx-zoom-btn';
    resetBtn.textContent = '1:1';
    resetBtn.title = '重置缩放 (0)';
    resetBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      applyZoom(1);
    });

    const openBtn = document.createElement('button');
    openBtn.type = 'button';
    openBtn.className = 'mx-zoom-btn';
    openBtn.textContent = '原图';
    openBtn.title = '在新标签页打开高清原图';
    openBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      if (previewImg?.src) {
        window.open(previewImg.src, '_blank', 'noopener,noreferrer');
      }
    });

    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'mx-zoom-btn mx-zoom-close';
    closeBtn.textContent = '×';
    closeBtn.title = '关闭 (Esc)';
    closeBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      hidePreview(true);
    });

    toolbar.append(zoomOutBtn, zoomLabel, zoomInBtn, resetBtn, openBtn, closeBtn);

    previewImg = document.createElement('img');
    previewImg.id = 'mx-hover-zoom-img';
    previewImg.decoding = 'async';
    previewImg.draggable = false;
    previewImg.addEventListener('load', () => {
      if (activeImg && overlay?.classList.contains('is-visible') && !isPinned) {
        positionOverlay();
      }
    });

    hintBar = document.createElement('div');
    hintBar.id = 'mx-hover-zoom-hint';
    hintBar.textContent = '按 Space 固定 · Esc 关闭';

    // Drag to move when pinned
    overlay.addEventListener('mousedown', (e) => {
      if (!isPinned || e.button !== 0) return;
      if ((e.target as HTMLElement).closest('#mx-hover-zoom-toolbar')) return;
      e.preventDefault();
      dragging = true;
      dragStartX = e.clientX;
      dragStartY = e.clientY;
      const rect = overlay!.getBoundingClientRect();
      dragOriginLeft = rect.left;
      dragOriginTop = rect.top;
      overlay!.classList.add('is-dragging');
    });

    // Smooth trackpad / wheel zoom anchored at cursor position
    overlay.addEventListener(
      'wheel',
      (e) => {
        if (!isPinned) return;
        e.preventDefault();
        e.stopPropagation();

        // Normalize delta across mouse wheel & high-frequency macOS trackpad events
        const normalizedDelta =
          e.deltaMode === 1 ? e.deltaY * 16 : e.deltaMode === 2 ? e.deltaY * 120 : e.deltaY;
        const clamped = Math.max(-45, Math.min(45, normalizedDelta));
        // Trackpad pinch sets ctrlKey=true with smaller deltas; regular scroll uses gentler sensitivity
        const sensitivity = e.ctrlKey ? 0.008 : 0.0022;
        const factor = Math.exp(-clamped * sensitivity);

        applyZoom(zoomScale * factor, e.clientX, e.clientY);
      },
      { passive: false },
    );

    // Double click to unpin & close
    overlay.addEventListener('dblclick', (e) => {
      if (!isPinned) return;
      e.stopPropagation();
      hidePreview(true);
    });

    overlay.append(toolbar, previewImg, hintBar);
    (document.body ?? document.documentElement).appendChild(overlay);
  }

  function applyZoom(nextScale: number, anchorX?: number, anchorY?: number) {
    if (!overlay || !previewImg || !zoomLabel) return;
    const prevScale = zoomScale;
    const clampedScale = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, nextScale));
    if (Math.abs(clampedScale - prevScale) < 0.001) return;

    const rect = overlay.getBoundingClientRect();
    const originX = anchorX ?? rect.left + rect.width / 2;
    const originY = anchorY ?? rect.top + rect.height / 2;
    const relX = (originX - rect.left) / (rect.width || 1);
    const relY = (originY - rect.top) / (rect.height || 1);

    zoomScale = clampedScale;
    zoomLabel.textContent = `${Math.round(zoomScale * 100)}%`;

    if (baseWidth > 0 && baseHeight > 0) {
      const nextW = Math.round(baseWidth * zoomScale);
      const nextH = Math.round(baseHeight * zoomScale);
      previewImg.style.maxWidth = 'none';
      previewImg.style.maxHeight = 'none';
      previewImg.style.width = `${nextW}px`;
      previewImg.style.height = `${nextH}px`;

      const nextLeft = Math.round(originX - relX * nextW);
      const nextTop = Math.round(originY - relY * nextH);
      overlay.style.left = `${nextLeft}px`;
      overlay.style.top = `${nextTop}px`;
    }
  }

  function positionOverlay() {
    if (!overlay || !previewImg || !activeImg || isPinned) return;

    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const maxHeight = vh - VIEWPORT_PADDING * 2;

    const spaceRight = vw - lastPointerX - CURSOR_GAP - VIEWPORT_PADDING;
    const spaceLeft = lastPointerX - CURSOR_GAP - VIEWPORT_PADDING;
    const placeRight = spaceRight >= spaceLeft;
    const availableWidth = Math.max(240, placeRight ? spaceRight : spaceLeft);
    const maxWidth = Math.min(availableWidth, vw - VIEWPORT_PADDING * 2);

    previewImg.style.width = '';
    previewImg.style.height = '';
    previewImg.style.maxWidth = `${maxWidth}px`;
    previewImg.style.maxHeight = `${maxHeight}px`;

    const natW = previewImg.naturalWidth || activeImg.naturalWidth || 800;
    const natH = previewImg.naturalHeight || activeImg.naturalHeight || 800;
    const scale = Math.min(1, maxWidth / natW, maxHeight / natH);
    const boxW = Math.round(natW * scale);
    const boxH = Math.round(natH * scale);

    let left = placeRight
      ? lastPointerX + CURSOR_GAP
      : lastPointerX - CURSOR_GAP - boxW;
    left = Math.max(VIEWPORT_PADDING, Math.min(left, vw - VIEWPORT_PADDING - boxW));

    let top = lastPointerY - boxH / 2;
    top = Math.max(VIEWPORT_PADDING, Math.min(top, vh - VIEWPORT_PADDING - boxH));

    overlay.style.left = `${left}px`;
    overlay.style.top = `${top}px`;
  }

  function pinOverlay() {
    if (!overlay || !previewImg || !hintBar || !overlay.classList.contains('is-visible')) return;
    isPinned = true;
    zoomScale = 1;
    const imgRect = previewImg.getBoundingClientRect();
    baseWidth = Math.round(imgRect.width);
    baseHeight = Math.round(imgRect.height);
    if (zoomLabel) zoomLabel.textContent = '100%';
    hintBar.textContent = '拖拽移动 · 滚轮缩放 · 双击或 Esc 关闭';
    overlay.classList.add('is-pinned');
  }

  function showPreview(img: HTMLImageElement) {
    if (!enabled || isPinned) return;
    ensureOverlay();
    if (!overlay || !previewImg || !hintBar) return;

    const highRes = toHighResUrl(img.src);
    if (previewImg.src !== highRes) {
      previewImg.src = highRes;
    }

    hintBar.textContent = '按 Space 固定 · Esc 关闭';
    overlay.classList.remove('is-pinned', 'is-dragging');
    overlay.classList.add('is-visible');
    positionOverlay();
  }

  function hidePreview(force = false) {
    if (isPinned && !force) return;
    window.clearTimeout(delayTimer);
    delayTimer = undefined;
    activeImg = null;
    isPinned = false;
    dragging = false;
    zoomScale = 1;
    baseWidth = 0;
    baseHeight = 0;
    if (overlay) {
      overlay.classList.remove('is-visible', 'is-pinned', 'is-dragging');
    }
    if (previewImg) {
      previewImg.style.width = '';
      previewImg.style.height = '';
    }
  }

  const onMouseOver = (e: MouseEvent) => {
    if (!enabled || isPinned) return;
    const img = findTweetMediaImage(e.target);
    if (!img) return;
    if (img === activeImg) return;

    window.clearTimeout(delayTimer);
    activeImg = img;
    lastPointerX = e.clientX;
    lastPointerY = e.clientY;

    delayTimer = window.setTimeout(() => {
      if (activeImg === img && enabled && !isPinned) {
        showPreview(img);
      }
    }, HOVER_DELAY_MS);
  };

  const onMouseMove = (e: MouseEvent) => {
    if (dragging && overlay) {
      const nextLeft = dragOriginLeft + (e.clientX - dragStartX);
      const nextTop = dragOriginTop + (e.clientY - dragStartY);
      overlay.style.left = `${nextLeft}px`;
      overlay.style.top = `${nextTop}px`;
      return;
    }

    if (!enabled || !activeImg || isPinned) return;
    const stillInside = findTweetMediaImage(e.target) === activeImg;
    if (!stillInside) {
      hidePreview();
      return;
    }
    lastPointerX = e.clientX;
    lastPointerY = e.clientY;
    if (overlay?.classList.contains('is-visible')) {
      positionOverlay();
    }
  };

  const onMouseUp = () => {
    if (!dragging) return;
    dragging = false;
    overlay?.classList.remove('is-dragging');
  };

  const onMouseOut = (e: MouseEvent) => {
    if (!activeImg || isPinned) return;
    const nextImg = findTweetMediaImage(e.relatedTarget);
    if (nextImg !== activeImg) {
      hidePreview();
    }
  };

  const onKeyDown = (e: KeyboardEvent) => {
    if (!overlay?.classList.contains('is-visible')) return;
    if (isEditableElement(e.target)) return;

    if (e.key === 'Escape') {
      e.preventDefault();
      hidePreview(true);
      return;
    }

    if (e.code === 'Space' || e.key.toLowerCase() === 'p') {
      e.preventDefault();
      e.stopPropagation();
      if (isPinned) {
        hidePreview(true);
      } else {
        pinOverlay();
      }
      return;
    }

    if (isPinned) {
      if (e.key === '+' || e.key === '=') {
        e.preventDefault();
        applyZoom(zoomScale + 0.2);
      } else if (e.key === '-' || e.key === '_') {
        e.preventDefault();
        applyZoom(zoomScale - 0.2);
      } else if (e.key === '0') {
        e.preventDefault();
        applyZoom(1);
      }
    }
  };

  const onScroll = () => {
    if (!isPinned) {
      hidePreview();
    }
  };

  const onBlur = () => {
    if (!isPinned) {
      hidePreview();
    }
  };

  document.addEventListener('mouseover', onMouseOver, true);
  document.addEventListener('mousemove', onMouseMove, true);
  document.addEventListener('mouseup', onMouseUp, true);
  document.addEventListener('mouseout', onMouseOut, true);
  window.addEventListener('scroll', onScroll, true);
  window.addEventListener('keydown', onKeyDown, true);
  window.addEventListener('blur', onBlur);

  return {
    setEnabled(next: boolean) {
      enabled = next;
      if (!enabled) {
        hidePreview(true);
      }
    },
    destroy() {
      hidePreview(true);
      document.removeEventListener('mouseover', onMouseOver, true);
      document.removeEventListener('mousemove', onMouseMove, true);
      document.removeEventListener('mouseup', onMouseUp, true);
      document.removeEventListener('mouseout', onMouseOut, true);
      window.removeEventListener('scroll', onScroll, true);
      window.removeEventListener('keydown', onKeyDown, true);
      window.removeEventListener('blur', onBlur);
      overlay?.remove();
      overlay = null;
      previewImg = null;
      hintBar = null;
      toolbar = null;
      zoomLabel = null;
    },
  };
}
