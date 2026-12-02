import { getSettings, getTranslateApiKey } from '../utils/storage';

interface TranslateRequest {
  type: 'MELIOR_TRANSLATE';
  text: string;
}

interface TestTranslateRequest {
  type: 'MELIOR_TEST_TRANSLATE';
  baseUrl: string;
  model: string;
  apiKey: string;
  targetLang: string;
}

type RuntimeMessage = TranslateRequest | TestTranslateRequest;

export interface TranslateResponse {
  ok: boolean;
  translated?: string;
  error?: string;
}

const MAX_CACHE_ENTRIES = 200;
const translationCache = new Map<string, string>();

function normalizeChatCompletionsUrl(rawBaseUrl: string): string {
  const trimmed = rawBaseUrl.trim().replace(/\/+$/, '');
  if (!trimmed) return 'https://api.openai.com/v1/chat/completions';
  if (trimmed.endsWith('/chat/completions')) return trimmed;
  if (/\/v\d+$/i.test(trimmed)) return `${trimmed}/chat/completions`;
  return `${trimmed}/v1/chat/completions`;
}

function isLocalEndpoint(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1';
  } catch {
    return false;
  }
}

function cacheSet(key: string, value: string) {
  if (translationCache.size >= MAX_CACHE_ENTRIES) {
    const oldest = translationCache.keys().next().value;
    if (oldest !== undefined) translationCache.delete(oldest);
  }
  translationCache.set(key, value);
}

async function requestTranslation(params: {
  baseUrl: string;
  model: string;
  apiKey: string;
  targetLang: string;
  text: string;
  skipCache?: boolean;
}): Promise<TranslateResponse> {
  const endpoint = normalizeChatCompletionsUrl(params.baseUrl);
  const model = params.model.trim();
  const apiKey = params.apiKey.trim();

  if (!model) {
    return { ok: false, error: '请先在插件「翻译」页填写模型名称（Model）' };
  }

  if (!apiKey && !isLocalEndpoint(endpoint)) {
    return { ok: false, error: '请先在插件「翻译」页填写 API Key' };
  }

  const cacheKey = `${endpoint}|${model}|${params.targetLang}|${params.text}`;
  if (!params.skipCache) {
    const cached = translationCache.get(cacheKey);
    if (cached) {
      return { ok: true, translated: cached };
    }
  }

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (apiKey) {
    headers.Authorization = `Bearer ${apiKey}`;
  }

  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        model,
        temperature: 0.2,
        messages: [
          {
            role: 'system',
            content: `You are a concise, natural translator for X (Twitter) posts. Translate the user's post into ${params.targetLang}. Preserve @mentions, #hashtags, URLs, code snippets, and line breaks. Output ONLY the translated text with no commentary or quotes.`,
          },
          {
            role: 'user',
            content: params.text,
          },
        ],
      }),
    });

    if (!response.ok) {
      let detail = '';
      try {
        const errJson = (await response.json()) as { error?: { message?: string } };
        detail = errJson.error?.message ? `: ${errJson.error.message}` : '';
      } catch {
        // ignore parse failure
      }
      return {
        ok: false,
        error: `请求失败 (${response.status})${detail}`,
      };
    }

    const data = (await response.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const translated = data.choices?.[0]?.message?.content?.trim();

    if (!translated) {
      return { ok: false, error: '模型返回为空，请检查模型配置' };
    }

    if (!params.skipCache) {
      cacheSet(cacheKey, translated);
    }

    return { ok: true, translated };
  } catch (err) {
    const msg = err instanceof Error ? err.message : '网络请求异常';
    return { ok: false, error: `连接失败: ${msg}` };
  }
}

export default defineBackground(() => {
  // Force-refresh toolbar action icon on reload/update to bypass Chrome's stale icon cache
  void browser.action
    .setIcon({
      path: {
        16: 'icon/16.png',
        32: 'icon/32.png',
        48: 'icon/48.png',
        128: 'icon/128.png',
      },
    })
    .catch(() => {
      // Ignore if action icon API is unavailable
    });

  browser.runtime.onMessage.addListener((message: unknown) => {
    const msg = message as RuntimeMessage | null;
    if (!msg || typeof msg !== 'object') return undefined;

    if (msg.type === 'MELIOR_TRANSLATE') {
      return (async () => {
        const [settings, apiKey] = await Promise.all([
          getSettings(),
          getTranslateApiKey(),
        ]);
        return requestTranslation({
          baseUrl: settings.translate.baseUrl,
          model: settings.translate.model,
          apiKey,
          targetLang: settings.translate.targetLang,
          text: msg.text,
        });
      })();
    }

    if (msg.type === 'MELIOR_TEST_TRANSLATE') {
      return requestTranslation({
        baseUrl: msg.baseUrl,
        model: msg.model,
        apiKey: msg.apiKey,
        targetLang: msg.targetLang,
        text: 'Hello, world!',
        skipCache: true,
      });
    }

    return undefined;
  });
});
