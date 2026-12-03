import type { TranslateResponse } from '../entrypoints/background';
import type { TranslateDisplayMode } from '../types/settings';

const TRANSLATE_BTN_CLASS = 'mx-translate-btn';
const TRANSLATION_BOX_CLASS = 'mx-translation-box';
const SOURCE_HIDDEN_CLASS = 'mx-source-hidden';

const TRANSLATE_ICON_SVG = `
<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
  <path d="m5 8 6 6"/>
  <path d="m4 14 6-6 2-3"/>
  <path d="M2 5h12"/>
  <path d="M7 2h1"/>
  <path d="m22 22-5-10-5 10"/>
  <path d="M14 18h6"/>
</svg>
`.trim();

const SPINNER_ICON_SVG = `
<svg class="mx-spin" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true">
  <path d="M21 12a9 9 0 1 1-6.219-8.56"/>
</svg>
`.trim();

type LineToken =
  | { type: 'blank' }
  | { type: 'text'; source: string; segIndex: number };

interface ParsedTweetStructure {
  fullText: string;
  segments: string[];
  tokens: LineToken[];
}

interface ActiveInstance {
  tweetTextEl: HTMLElement;
  box: HTMLDivElement;
  btn: HTMLButtonElement;
  parsed: ParsedTweetStructure;
  fullTranslated: string;
  translatedSegments?: string[];
  collapsed: boolean;
}

const activeInstances = new Set<ActiveInstance>();
let currentDisplayMode: TranslateDisplayMode = 'bilingual';

function extractTweetText(tweetTextEl: HTMLElement): string {
  let result = '';
  const walk = (node: Node) => {
    if (node.nodeType === Node.TEXT_NODE) {
      result += node.textContent ?? '';
      return;
    }
    if (node instanceof HTMLImageElement && node.alt) {
      result += node.alt;
      return;
    }
    if (node instanceof HTMLBRElement) {
      result += '\n';
      return;
    }
    node.childNodes.forEach(walk);
  };
  walk(tweetTextEl);
  return result.trim();
}

function parseTweetStructure(tweetTextEl: HTMLElement): ParsedTweetStructure {
  const fullText = extractTweetText(tweetTextEl);
  const rawLines = fullText.split('\n');
  const segments: string[] = [];
  const tokens: LineToken[] = [];

  for (const rawLine of rawLines) {
    const trimmed = rawLine.trim();
    if (!trimmed) {
      if (tokens.length > 0 && tokens[tokens.length - 1]?.type !== 'blank') {
        tokens.push({ type: 'blank' });
      }
      continue;
    }
    const segIndex = segments.length;
    segments.push(trimmed);
    tokens.push({ type: 'text', source: trimmed, segIndex });
  }

  // Trim trailing blank token if any
  if (tokens[tokens.length - 1]?.type === 'blank') {
    tokens.pop();
  }

  return { fullText, segments, tokens };
}

function getOrCreateTranslationBox(tweetTextEl: HTMLElement): HTMLDivElement {
  const existing = tweetTextEl.nextElementSibling;
  if (existing instanceof HTMLDivElement && existing.classList.contains(TRANSLATION_BOX_CLASS)) {
    return existing;
  }
  const box = document.createElement('div');
  box.className = TRANSLATION_BOX_CLASS;
  box.addEventListener('click', (e) => {
    e.stopPropagation();
  });
  tweetTextEl.insertAdjacentElement('afterend', box);
  return box;
}

function createHeaderBar(labelText: string, onCollapse: () => void): HTMLDivElement {
  const header = document.createElement('div');
  header.className = 'mx-translation-header';

  const label = document.createElement('span');
  label.className = 'mx-translation-badge';
  label.textContent = labelText;

  const closeBtn = document.createElement('button');
  closeBtn.type = 'button';
  closeBtn.className = 'mx-translation-close';
  closeBtn.textContent = '还原原文';
  closeBtn.addEventListener('click', (e) => {
    e.preventDefault();
    e.stopPropagation();
    onCollapse();
  });

  header.append(label, closeBtn);
  return header;
}

function renderSuccessInstance(inst: ActiveInstance) {
  const { tweetTextEl, box, parsed, fullTranslated, translatedSegments } = inst;
  box.replaceChildren();
  box.classList.remove('is-hidden', 'is-error', 'mode-bilingual', 'mode-block', 'mode-replace');

  if (inst.collapsed || !document.contains(tweetTextEl)) {
    tweetTextEl.classList.remove(SOURCE_HIDDEN_CLASS);
    box.classList.add('is-hidden');
    return;
  }

  const collapse = () => {
    inst.collapsed = true;
    inst.btn.classList.remove('is-active');
    tweetTextEl.classList.remove(SOURCE_HIDDEN_CLASS);
    box.classList.add('is-hidden');
  };

  const canAlignSegments =
    Boolean(translatedSegments) && translatedSegments!.length === parsed.segments.length;

  // 1. Bilingual line-by-line / paragraph-by-paragraph interleaved mode
  if (currentDisplayMode === 'bilingual' && canAlignSegments) {
    tweetTextEl.classList.add(SOURCE_HIDDEN_CLASS);
    box.classList.add('mode-bilingual');

    const list = document.createElement('div');
    list.className = 'mx-bi-list';

    for (const token of parsed.tokens) {
      if (token.type === 'blank') {
        const gap = document.createElement('div');
        gap.className = 'mx-bi-gap';
        list.appendChild(gap);
        continue;
      }

      const pair = document.createElement('div');
      pair.className = 'mx-bi-pair';

      const srcEl = document.createElement('div');
      srcEl.className = 'mx-bi-src';
      srcEl.textContent = token.source;
      pair.appendChild(srcEl);

      const dstText = translatedSegments![token.segIndex] ?? '';
      if (dstText && dstText.toLowerCase() !== token.source.toLowerCase()) {
        const dstEl = document.createElement('div');
        dstEl.className = 'mx-bi-dst';
        dstEl.textContent = dstText;
        pair.appendChild(dstEl);
      }

      list.appendChild(pair);
    }

    box.append(list, createHeaderBar('AI 双语对照', collapse));
    return;
  }

  // 2. Replace mode (show clean translated text only, preserving blank line breaks)
  if (currentDisplayMode === 'replace') {
    tweetTextEl.classList.add(SOURCE_HIDDEN_CLASS);
    box.classList.add('mode-replace');

    const body = document.createElement('div');
    body.className = 'mx-replace-body';

    if (canAlignSegments) {
      const lines: string[] = [];
      for (const token of parsed.tokens) {
        if (token.type === 'blank') {
          lines.push('');
        } else {
          lines.push(translatedSegments![token.segIndex] ?? '');
        }
      }
      body.textContent = lines.join('\n');
    } else {
      body.textContent = fullTranslated;
    }

    box.append(body, createHeaderBar('AI 译文', collapse));
    return;
  }

  // 3. Bottom block card mode (or graceful fallback if segment counts differed)
  tweetTextEl.classList.remove(SOURCE_HIDDEN_CLASS);
  box.classList.add('mode-block');

  const header = createHeaderBar('AI 译文', collapse);
  header.querySelector('.mx-translation-close')!.textContent = '收起';

  const body = document.createElement('div');
  body.className = 'mx-translation-body';
  if (canAlignSegments) {
    const lines: string[] = [];
    for (const token of parsed.tokens) {
      lines.push(token.type === 'blank' ? '' : (translatedSegments![token.segIndex] ?? ''));
    }
    body.textContent = lines.join('\n');
  } else {
    body.textContent = fullTranslated;
  }

  box.append(header, body);
}

function renderErrorBox(
  tweetTextEl: HTMLElement,
  box: HTMLDivElement,
  message: string,
) {
  tweetTextEl.classList.remove(SOURCE_HIDDEN_CLASS);
  box.replaceChildren();
  box.classList.remove('is-hidden', 'mode-bilingual', 'mode-block', 'mode-replace');
  box.classList.add('mode-block', 'is-error');

  const header = createHeaderBar('翻译失败', () => {
    box.classList.add('is-hidden');
  });
  header.querySelector('.mx-translation-close')!.textContent = '关闭';

  const body = document.createElement('div');
  body.className = 'mx-translation-body';
  body.textContent = message;

  box.append(header, body);
}

export function setTranslateDisplayMode(mode: TranslateDisplayMode): void {
  if (currentDisplayMode === mode) return;
  currentDisplayMode = mode;
  for (const inst of Array.from(activeInstances)) {
    if (!document.contains(inst.tweetTextEl)) {
      activeInstances.delete(inst);
      continue;
    }
    if (!inst.collapsed) {
      renderSuccessInstance(inst);
    }
  }
}

export function injectTranslateButtons(
  enabled: boolean,
  displayMode: TranslateDisplayMode = currentDisplayMode,
): void {
  setTranslateDisplayMode(displayMode);

  if (!enabled) {
    document.querySelectorAll(`.${TRANSLATE_BTN_CLASS}`).forEach((el) => el.remove());
    for (const inst of activeInstances) {
      inst.tweetTextEl.classList.remove(SOURCE_HIDDEN_CLASS);
      inst.box.classList.add('is-hidden');
    }
    activeInstances.clear();
    return;
  }

  const articles = document.querySelectorAll<HTMLElement>('article[data-testid="tweet"]');

  for (const article of articles) {
    if (article.querySelector(`.${TRANSLATE_BTN_CLASS}`)) continue;

    const tweetTextEl = article.querySelector<HTMLElement>('[data-testid="tweetText"]');
    if (!tweetTextEl) continue;

    const caretBtn = article.querySelector<HTMLElement>('[data-testid="caret"]');
    const actionHost = caretBtn?.parentElement;
    if (!caretBtn || !actionHost) continue;

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = TRANSLATE_BTN_CLASS;
    btn.title = 'AI 翻译此推文';
    btn.setAttribute('aria-label', 'AI 翻译此推文');
    btn.innerHTML = TRANSLATE_ICON_SVG;

    let loading = false;
    let instance: ActiveInstance | null = null;

    btn.addEventListener('click', async (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (loading) return;

      if (instance) {
        instance.collapsed = !instance.collapsed;
        btn.classList.toggle('is-active', !instance.collapsed);
        renderSuccessInstance(instance);
        return;
      }

      const parsed = parseTweetStructure(tweetTextEl);
      if (!parsed.fullText) return;

      loading = true;
      btn.classList.add('is-loading');
      btn.innerHTML = SPINNER_ICON_SVG;

      try {
        const res = (await browser.runtime.sendMessage({
          type: 'MELIOR_TRANSLATE',
          text: parsed.fullText,
          segments: parsed.segments,
        })) as TranslateResponse | undefined;

        const box = getOrCreateTranslationBox(tweetTextEl);

        if (res?.ok && res.translated) {
          instance = {
            tweetTextEl,
            box,
            btn,
            parsed,
            fullTranslated: res.translated,
            translatedSegments: res.translatedSegments,
            collapsed: false,
          };
          activeInstances.add(instance);
          btn.classList.add('is-active');
          renderSuccessInstance(instance);
        } else {
          btn.classList.remove('is-active');
          renderErrorBox(
            tweetTextEl,
            box,
            res?.error || '翻译服务未响应，请检查插件配置',
          );
        }
      } catch (err) {
        const box = getOrCreateTranslationBox(tweetTextEl);
        const message = err instanceof Error ? err.message : '扩展通信失败，请刷新页面重试';
        renderErrorBox(tweetTextEl, box, message);
      } finally {
        loading = false;
        btn.classList.remove('is-loading');
        btn.innerHTML = TRANSLATE_ICON_SVG;
      }
    });

    actionHost.insertBefore(btn, caretBtn);
  }
}
