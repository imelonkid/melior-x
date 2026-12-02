import type { TranslateResponse } from '../entrypoints/background';

const TRANSLATE_BTN_CLASS = 'mx-translate-btn';
const TRANSLATION_BOX_CLASS = 'mx-translation-box';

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

function extractTweetText(tweetTextEl: HTMLElement): string {
  // Preserve emojis from img[alt] and line breaks inside tweetText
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

function getOrCreateTranslationBox(tweetTextEl: HTMLElement): HTMLDivElement {
  const existing = tweetTextEl.nextElementSibling;
  if (existing instanceof HTMLDivElement && existing.classList.contains(TRANSLATION_BOX_CLASS)) {
    return existing;
  }
  const box = document.createElement('div');
  box.className = TRANSLATION_BOX_CLASS;
  box.addEventListener('click', (e) => {
    // Allow selecting/copying translated text without triggering tweet navigation
    e.stopPropagation();
  });
  tweetTextEl.insertAdjacentElement('afterend', box);
  return box;
}

function renderTranslationBox(
  box: HTMLDivElement,
  state: { kind: 'ok'; text: string } | { kind: 'error'; message: string },
  onClose: () => void,
) {
  box.replaceChildren();
  box.classList.remove('is-hidden', 'is-error');

  const header = document.createElement('div');
  header.className = 'mx-translation-header';

  const label = document.createElement('span');
  label.textContent = state.kind === 'ok' ? 'AI 译文' : '翻译失败';

  const closeBtn = document.createElement('button');
  closeBtn.type = 'button';
  closeBtn.className = 'mx-translation-close';
  closeBtn.textContent = '收起';
  closeBtn.addEventListener('click', (e) => {
    e.preventDefault();
    e.stopPropagation();
    onClose();
  });

  header.append(label, closeBtn);

  const body = document.createElement('div');
  body.className = 'mx-translation-body';
  body.textContent = state.kind === 'ok' ? state.text : state.message;

  if (state.kind === 'error') {
    box.classList.add('is-error');
  }

  box.append(header, body);
}

export function injectTranslateButtons(enabled: boolean): void {
  if (!enabled) {
    document.querySelectorAll(`.${TRANSLATE_BTN_CLASS}`).forEach((el) => el.remove());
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
    let hasSuccess = false;

    btn.addEventListener('click', async (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (loading) return;

      const currentBox =
        tweetTextEl.nextElementSibling instanceof HTMLDivElement &&
        tweetTextEl.nextElementSibling.classList.contains(TRANSLATION_BOX_CLASS)
          ? tweetTextEl.nextElementSibling
          : null;

      // Toggle visibility if already translated
      if (hasSuccess && currentBox) {
        const willHide = !currentBox.classList.contains('is-hidden');
        currentBox.classList.toggle('is-hidden', willHide);
        btn.classList.toggle('is-active', !willHide);
        return;
      }

      const sourceText = extractTweetText(tweetTextEl);
      if (!sourceText) return;

      loading = true;
      btn.classList.add('is-loading');
      btn.innerHTML = SPINNER_ICON_SVG;

      try {
        const res = (await browser.runtime.sendMessage({
          type: 'MELIOR_TRANSLATE',
          text: sourceText,
        })) as TranslateResponse | undefined;

        const box = getOrCreateTranslationBox(tweetTextEl);
        const onClose = () => {
          box.classList.add('is-hidden');
          btn.classList.remove('is-active');
        };

        if (res?.ok && res.translated) {
          hasSuccess = true;
          btn.classList.add('is-active');
          renderTranslationBox(box, { kind: 'ok', text: res.translated }, onClose);
        } else {
          hasSuccess = false;
          btn.classList.remove('is-active');
          renderTranslationBox(
            box,
            { kind: 'error', message: res?.error || '翻译服务未响应，请检查插件配置' },
            onClose,
          );
        }
      } catch (err) {
        const box = getOrCreateTranslationBox(tweetTextEl);
        const message = err instanceof Error ? err.message : '扩展通信失败，请刷新页面重试';
        renderTranslationBox(box, { kind: 'error', message }, () => {
          box.classList.add('is-hidden');
        });
      } finally {
        loading = false;
        btn.classList.remove('is-loading');
        btn.innerHTML = TRANSLATE_ICON_SVG;
      }
    });

    actionHost.insertBefore(btn, caretBtn);
  }
}
