import {
  formatViewportLabel,
  type CapturedContextScreenshot,
  type FeedbackContextMeta,
  type FeedbackTarget,
} from './feedback-types';

export interface CaptureContextOptions {
  targetElement: Element | null;
  target: FeedbackTarget;
  clickCoords?: { clientX: number; clientY: number };
  contextMeta: FeedbackContextMeta;
}

const CONTEXT_FOOTER_HEIGHT = 48;
const MAX_CAPTURE_WIDTH = 960;

export function dataUrlToBlob(dataUrl: string): Blob | null {
  try {
    const commaIdx = dataUrl.indexOf(',');
    if (commaIdx === -1) return null;
    const header = dataUrl.slice(0, commaIdx);
    const body = dataUrl.slice(commaIdx + 1);
    const mimeMatch = /data:([^;]+)/.exec(header);
    const mime = mimeMatch?.[1] ?? 'image/png';

    if (header.includes(';base64')) {
      const binary = atob(body);
      const len = binary.length;
      const bytes = new Uint8Array(len);
      for (let i = 0; i < len; i += 1) {
        bytes[i] = binary.charCodeAt(i);
      }
      return new Blob([bytes], { type: mime });
    }
    return new Blob([decodeURIComponent(body)], { type: mime });
  } catch {
    return null;
  }
}

function collectSafeDocumentCss(): string {
  const chunks: string[] = [];
  for (const sheet of Array.from(document.styleSheets)) {
    try {
      const rules = sheet.cssRules;
      for (const rule of Array.from(rules)) {
        const text = rule.cssText;
        if (!text) continue;
        // Skip @font-face / @import with external url() references inside SVG data URLs
        const trimmed = text.trimStart();
        if (
          (trimmed.startsWith('@font-face') || trimmed.startsWith('@import')) &&
          trimmed.includes('url(')
        ) {
          continue;
        }
        chunks.push(text);
      }
    } catch {
      // Cross-origin stylesheets are skipped silently
    }
  }
  const baseCss = chunks.join('\n').replace(/:root\b/g, ':root, .myrte-capture-root');
  return `${baseCss}\n*, *::before, *::after { animation: none !important; transition: none !important; }`;
}

function inlineSameOriginImage(srcEl: Element): string | null {
  if (typeof HTMLImageElement === 'undefined' || !(srcEl instanceof HTMLImageElement)) {
    return null;
  }
  if (!srcEl.complete || srcEl.naturalWidth <= 0 || srcEl.naturalHeight <= 0) {
    return null;
  }
  try {
    const resolved = new URL(srcEl.src, window.location.href);
    if (resolved.origin !== window.location.origin && resolved.protocol !== 'data:') {
      return null;
    }
    const size = 96;
    const miniCanvas = document.createElement('canvas');
    miniCanvas.width = size;
    miniCanvas.height = size;
    const ctx = miniCanvas.getContext('2d');
    if (!ctx) return null;
    const side = Math.min(srcEl.naturalWidth, srcEl.naturalHeight);
    const sx = (srcEl.naturalWidth - side) / 2;
    const sy = (srcEl.naturalHeight - side) / 2;
    ctx.drawImage(srcEl, sx, sy, side, side, 0, 0, size, size);
    return miniCanvas.toDataURL('image/jpeg', 0.84);
  } catch {
    return null;
  }
}

function sanitizeAndMirrorClone(sourceRoot: Element, cloneRoot: Element): void {
  const srcElements = [sourceRoot, ...Array.from(sourceRoot.querySelectorAll('*'))];
  const dstElements = [cloneRoot, ...Array.from(cloneRoot.querySelectorAll('*'))];

  const count = Math.min(srcElements.length, dstElements.length);
  const scrolledPairs: Array<{ dst: HTMLElement; scrollTop: number; scrollLeft: number }> = [];

  for (let i = 0; i < count; i += 1) {
    const src = srcElements[i]!;
    const dst = dstElements[i]!;

    const tag = dst.tagName.toLowerCase();
    if (tag === 'input') {
      const srcInput = src as HTMLInputElement;
      const dstInput = dst as HTMLInputElement;
      dstInput.removeAttribute('value');
      dstInput.value = '';
      if (
        srcInput.value.trim().length > 0 &&
        srcInput.type !== 'checkbox' &&
        srcInput.type !== 'radio'
      ) {
        dstInput.setAttribute('placeholder', '••••••');
      }
      if (srcInput.checked) {
        dstInput.setAttribute('checked', 'checked');
      } else {
        dstInput.removeAttribute('checked');
      }
    } else if (tag === 'textarea') {
      const srcArea = src as HTMLTextAreaElement;
      const dstArea = dst as HTMLTextAreaElement;
      dstArea.textContent = '';
      if (srcArea.value.trim().length > 0) {
        dstArea.setAttribute('placeholder', '••••••');
      }
    } else if (tag === 'img') {
      const srcAttr = dst.getAttribute('src') ?? '';
      if (srcAttr && !srcAttr.startsWith('data:')) {
        const inlined = inlineSameOriginImage(src);
        if (inlined) {
          dst.setAttribute('src', inlined);
        } else {
          dst.removeAttribute('src');
          dst.setAttribute('alt', '');
        }
      }
    }

    if (
      src instanceof HTMLElement &&
      dst instanceof HTMLElement &&
      (src.scrollTop > 0 || src.scrollLeft > 0)
    ) {
      scrolledPairs.push({ dst, scrollTop: src.scrollTop, scrollLeft: src.scrollLeft });
    }
  }

  for (const removable of Array.from(
    cloneRoot.querySelectorAll(
      '.proto-picker-highlight, .proto-picker-banner, .proto-modal-backdrop, dialog.proto-survey-dialog, script, iframe',
    ),
  )) {
    removable.remove();
  }

  for (const { dst, scrollTop, scrollLeft } of scrolledPairs) {
    if (!dst.isConnected && dst !== cloneRoot) continue;
    const inner = document.createElement('div');
    inner.style.transform = `translate(${-scrollLeft}px, ${-scrollTop}px)`;
    while (dst.firstChild) {
      inner.appendChild(dst.firstChild);
    }
    dst.style.overflow = 'hidden';
    dst.appendChild(inner);
  }
}

interface CaptureRegion {
  rootEl: Element;
  isMobileFrame: boolean;
  left: number;
  top: number;
  width: number;
  height: number;
  frameOffsetX: number;
  frameOffsetY: number;
}

function resolveCaptureRegion(
  targetElement: Element | null,
  contextMeta: FeedbackContextMeta,
): CaptureRegion {
  if (contextMeta.viewportMode === 'mobile') {
    const phoneFrame = document.querySelector('.proto-phone-frame');
    if (phoneFrame && (!targetElement || phoneFrame.contains(targetElement))) {
      const r = phoneFrame.getBoundingClientRect();
      if (r.width >= 200 && r.height >= 200) {
        const pad = 12;
        return {
          rootEl: phoneFrame,
          isMobileFrame: true,
          left: r.left - pad,
          top: r.top - pad,
          width: Math.round(r.width + pad * 2),
          height: Math.round(r.height + pad * 2),
          frameOffsetX: pad,
          frameOffsetY: pad,
        };
      }
    }
  }

  const vw = Math.max(320, window.innerWidth);
  const vh = Math.max(240, window.innerHeight);
  const rootEl = document.querySelector('.proto-root') ?? document.body;
  return {
    rootEl,
    isMobileFrame: false,
    left: 0,
    top: 0,
    width: vw,
    height: vh,
    frameOffsetX: -window.scrollX,
    frameOffsetY: -window.scrollY,
  };
}

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  const radius = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function truncateTextToWidth(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
): string {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let trimmed = text;
  while (trimmed.length > 4 && ctx.measureText(`${trimmed}…`).width > maxWidth) {
    trimmed = trimmed.slice(0, -1);
  }
  return `${trimmed.trimEnd()}…`;
}

async function renderDomSvgIntoCanvas(
  region: CaptureRegion,
  drawW: number,
  drawH: number,
  theme: 'light' | 'dark',
): Promise<HTMLCanvasElement | null> {
  const clone = region.rootEl.cloneNode(true) as Element;
  sanitizeAndMirrorClone(region.rootEl, clone);

  const wrapper = document.createElement('div');
  wrapper.setAttribute('xmlns', 'http://www.w3.org/1999/xhtml');
  wrapper.setAttribute('data-theme', theme);
  wrapper.className = 'myrte-capture-root';

  const bodyStyles = getComputedStyle(document.body);
  const bgColor = theme === 'dark' ? '#12101a' : bodyStyles.backgroundColor || '#faf8fc';
  const textColor = bodyStyles.color || (theme === 'dark' ? '#f4f1ff' : '#181424');

  wrapper.style.width = `${region.width}px`;
  wrapper.style.height = `${region.height}px`;
  wrapper.style.overflow = 'hidden';
  wrapper.style.position = 'relative';
  wrapper.style.background = bgColor;
  wrapper.style.color = textColor;
  wrapper.style.fontFamily =
    "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";

  if (region.isMobileFrame && clone instanceof HTMLElement) {
    clone.style.position = 'absolute';
    clone.style.left = `${region.frameOffsetX}px`;
    clone.style.top = `${region.frameOffsetY}px`;
    clone.style.margin = '0';
  } else if (
    clone instanceof HTMLElement &&
    (region.frameOffsetX !== 0 || region.frameOffsetY !== 0)
  ) {
    clone.style.transform = `translate(${region.frameOffsetX}px, ${region.frameOffsetY}px)`;
  }

  wrapper.appendChild(clone);

  const safeCss = collectSafeDocumentCss();
  const safeStyleContent = safeCss.replaceAll(']]>', ']] >');
  const serialized = new XMLSerializer().serializeToString(wrapper);

  const svgMarkup =
    `<svg xmlns="http://www.w3.org/2000/svg" width="${region.width}" height="${region.height}">` +
    `<style><![CDATA[${safeStyleContent}]]></style>` +
    `<foreignObject width="100%" height="100%">${serialized}</foreignObject>` +
    `</svg>`;

  const svgUrl = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgMarkup)}`;

  const loadedImg = await new Promise<HTMLImageElement | null>((resolve) => {
    const img = new Image();
    let settled = false;
    const finish = (result: HTMLImageElement | null): void => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      resolve(result);
    };
    const timer = window.setTimeout(() => finish(null), 1500);
    img.onload = () => finish(img);
    img.onerror = () => finish(null);
    img.src = svgUrl;
  });

  if (!loadedImg) return null;

  const canvas = document.createElement('canvas');
  canvas.width = drawW;
  canvas.height = drawH + CONTEXT_FOOTER_HEIGHT;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.drawImage(loadedImg, 0, 0, drawW, drawH);

  // Verify canvas remains untainted before accepting DOM render
  try {
    canvas.toDataURL('image/png');
    return canvas;
  } catch {
    return null;
  }
}

function paintStructuralContextCanvas(
  region: CaptureRegion,
  drawW: number,
  drawH: number,
  theme: 'light' | 'dark',
): HTMLCanvasElement | null {
  const canvas = document.createElement('canvas');
  canvas.width = drawW;
  canvas.height = drawH + CONTEXT_FOOTER_HEIGHT;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const scaleX = drawW / region.width;
  const scaleY = drawH / region.height;

  ctx.fillStyle = theme === 'dark' ? '#13111c' : '#f8f6fb';
  ctx.fillRect(0, 0, drawW, drawH);

  const selector = [
    '.proto-phone-frame',
    '.proto-toolbar',
    '.proto-sidebar',
    '.myrte-card',
    '.proto-today-week__card',
    '.myrte-btn',
    '.proto-planb-btn',
    '.proto-day-node',
    '.proto-bottom-tabs',
    'h1',
    'h2',
    'h3',
  ].join(', ');

  for (const el of Array.from(document.querySelectorAll(selector))) {
    if (el.closest('[data-myrte-feedback-ui="true"]')) continue;
    const r = el.getBoundingClientRect();
    if (r.width < 8 || r.height < 8) continue;
    const x = (r.left - region.left) * scaleX;
    const y = (r.top - region.top) * scaleY;
    const w = r.width * scaleX;
    const h = r.height * scaleY;
    if (x + w < 0 || y + h < 0 || x > drawW || y > drawH) continue;

    const tag = el.tagName.toLowerCase();
    if (tag === 'h1' || tag === 'h2' || tag === 'h3') {
      ctx.fillStyle = theme === 'dark' ? 'rgba(244, 241, 255, 0.22)' : 'rgba(24, 20, 36, 0.14)';
      drawRoundedRectPath(ctx, x, y, Math.min(w, 160 * scaleX), Math.max(8, h * 0.55), 4);
      ctx.fill();
      continue;
    }

    const styles = getComputedStyle(el);
    ctx.fillStyle =
      styles.backgroundColor && styles.backgroundColor !== 'rgba(0, 0, 0, 0)'
        ? styles.backgroundColor
        : theme === 'dark'
          ? '#1d192b'
          : '#ffffff';
    ctx.strokeStyle = theme === 'dark' ? 'rgba(255,255,255,0.12)' : 'rgba(24,20,36,0.12)';
    ctx.lineWidth = 1;
    drawRoundedRectPath(ctx, x, y, w, h, 8 * scaleX);
    ctx.fill();
    ctx.stroke();
  }

  return canvas;
}

function drawContextAnnotations(
  canvas: HTMLCanvasElement,
  region: CaptureRegion,
  drawW: number,
  drawH: number,
  options: CaptureContextOptions,
): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const scaleX = drawW / region.width;
  const scaleY = drawH / region.height;
  const { target, clickCoords, contextMeta } = options;

  if (target.rect && target.type !== 'general') {
    const rawX = (target.rect.x - region.left) * scaleX;
    const rawY = (target.rect.y - region.top) * scaleY;
    const boxW = Math.max(16, Math.min(drawW - 8, target.rect.width * scaleX));
    const boxH = Math.max(16, Math.min(drawH - 8, target.rect.height * scaleY));
    const boxX = Math.max(4, Math.min(drawW - boxW - 4, rawX));
    const boxY = Math.max(4, Math.min(drawH - boxH - 4, rawY));

    // Spotlight mask isolating the targeted UI control in screen context
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, drawW, drawH);
    const pad = 4;
    const cutX = Math.max(0, boxX - pad);
    const cutY = Math.max(0, boxY - pad);
    const cutW = Math.min(drawW - cutX, boxW + pad * 2);
    const cutH = Math.min(drawH - cutY, boxH + pad * 2);
    const radius = Math.min(10, cutW / 2, cutH / 2);
    ctx.moveTo(cutX + radius, cutY);
    ctx.arcTo(cutX + cutW, cutY, cutX + cutW, cutY + cutH, radius);
    ctx.arcTo(cutX + cutW, cutY + cutH, cutX, cutY + cutH, radius);
    ctx.arcTo(cutX, cutY + cutH, cutX, cutY, radius);
    ctx.arcTo(cutX, cutY, cutX + cutW, cutY, radius);
    ctx.closePath();
    ctx.fillStyle = 'rgba(15, 13, 24, 0.24)';
    ctx.fill('evenodd');
    ctx.restore();

    // High-contrast double ring around target element
    ctx.save();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 4;
    drawRoundedRectPath(ctx, cutX, cutY, cutW, cutH, radius);
    ctx.stroke();

    ctx.strokeStyle = '#4b2bb8';
    ctx.lineWidth = 2.5;
    drawRoundedRectPath(ctx, cutX, cutY, cutW, cutH, radius);
    ctx.stroke();
    ctx.restore();

    // Precision crosshair pin at clicked spot
    if (clickCoords) {
      const pinX = Math.max(8, Math.min(drawW - 8, (clickCoords.clientX - region.left) * scaleX));
      const pinY = Math.max(8, Math.min(drawH - 8, (clickCoords.clientY - region.top) * scaleY));
      ctx.save();
      ctx.beginPath();
      ctx.arc(pinX, pinY, 7, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(75, 43, 184, 0.35)';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#ffffff';
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(pinX, pinY, 3, 0, Math.PI * 2);
      ctx.fillStyle = '#c0372b';
      ctx.fill();
      ctx.restore();
    }

    // Callout pill clamped inside captured canvas
    ctx.save();
    ctx.font = '600 12px system-ui, -apple-system, sans-serif';
    const rawPill = `${target.label} · ${target.rect.width}×${target.rect.height}px`;
    const pillText = truncateTextToWidth(ctx, rawPill, drawW - 28);
    const pillW = Math.min(drawW - 12, ctx.measureText(pillText).width + 18);
    const pillH = 24;
    const pillX = Math.max(6, Math.min(drawW - pillW - 6, boxX));
    const pillY = boxY >= 34 ? boxY - pillH - 8 : Math.min(drawH - pillH - 6, boxY + boxH + 8);

    ctx.fillStyle = '#1b1630';
    drawRoundedRectPath(ctx, pillX, pillY, pillW, pillH, 999);
    ctx.fill();
    ctx.strokeStyle = '#8b76e2';
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.fillStyle = '#f8f6ff';
    ctx.textBaseline = 'middle';
    ctx.fillText(pillText, pillX + 9, pillY + pillH / 2 + 0.5);
    ctx.restore();
  }

  // Contextual metadata footer bar anchored at bottom of capture
  ctx.save();
  ctx.fillStyle = '#141122';
  ctx.fillRect(0, drawH, drawW, CONTEXT_FOOTER_HEIGHT);
  ctx.fillStyle = 'rgba(139, 118, 226, 0.32)';
  ctx.fillRect(0, drawH, drawW, 1);

  ctx.beginPath();
  ctx.arc(16, drawH + 17, 4, 0, Math.PI * 2);
  ctx.fillStyle = '#8b76e2';
  ctx.fill();

  ctx.font = '600 12px system-ui, -apple-system, sans-serif';
  ctx.fillStyle = '#f4f1ff';
  ctx.textBaseline = 'middle';
  const titleLine = truncateTextToWidth(ctx, target.breadcrumb, drawW - 40);
  ctx.fillText(titleLine, 28, drawH + 17);

  ctx.font = '500 11px system-ui, -apple-system, sans-serif';
  ctx.fillStyle = '#b9b1d4';
  const rectMeta = target.rect ? ` · ${target.rect.width}×${target.rect.height} px` : '';
  const pointMeta = target.clickPoint
    ? ` · Clic (${target.clickPoint.relXPercent}%, ${target.clickPoint.relYPercent}%)`
    : '';
  const metaLine = truncateTextToWidth(
    ctx,
    `${formatViewportLabel(contextMeta.viewportMode)} · ${contextMeta.theme === 'dark' ? 'Sombre' : 'Clair'} · ${contextMeta.persona}${rectMeta}${pointMeta}`,
    drawW - 24,
  );
  ctx.fillText(metaLine, 12, drawH + 35);
  ctx.restore();
}

export async function captureContextScreenshot(
  options: CaptureContextOptions,
): Promise<CapturedContextScreenshot | null> {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return null;
  }

  const region = resolveCaptureRegion(options.targetElement, options.contextMeta);
  const scale = Math.min(1.25, MAX_CAPTURE_WIDTH / region.width);
  const drawW = Math.max(280, Math.round(region.width * scale));
  const drawH = Math.max(200, Math.round(region.height * scale));

  let mode: 'dom' | 'schematic' = 'dom';
  let canvas = await renderDomSvgIntoCanvas(region, drawW, drawH, options.contextMeta.theme);

  if (!canvas) {
    mode = 'schematic';
    canvas = paintStructuralContextCanvas(region, drawW, drawH, options.contextMeta.theme);
  }

  if (!canvas) {
    return null;
  }

  drawContextAnnotations(canvas, region, drawW, drawH, options);

  try {
    let dataUrl = canvas.toDataURL('image/webp', 0.8);
    if (!dataUrl.startsWith('data:image/webp')) {
      dataUrl = canvas.toDataURL('image/png');
    }
    return {
      dataUrl,
      width: canvas.width,
      height: canvas.height,
      mode,
      capturedAt: new Date().toISOString(),
    };
  } catch {
    return null;
  }
}
