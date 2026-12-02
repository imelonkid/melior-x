import { DEFAULT_SETTINGS, type MeliorSettings } from '../types/settings';

const STORAGE_KEY = 'melior_x_settings_v1';
const API_KEY_STORAGE_KEY = 'melior_x_translate_api_key_v1';

/**
 * Deep-merge stored partial settings with defaults so newly added fields
 * always receive safe fallback values.
 */
export function mergeSettings(partial?: Partial<MeliorSettings> | null): MeliorSettings {
  if (!partial) return structuredClone(DEFAULT_SETTINGS);
  return {
    enabled: partial.enabled ?? DEFAULT_SETTINGS.enabled,
    layout: {
      ...DEFAULT_SETTINGS.layout,
      ...(partial.layout ?? {}),
      hideNavItems: {
        ...DEFAULT_SETTINGS.layout.hideNavItems,
        ...(partial.layout?.hideNavItems ?? {}),
      },
    },
    theme: {
      ...DEFAULT_SETTINGS.theme,
      ...(partial.theme ?? {}),
    },
    feed: {
      ...DEFAULT_SETTINGS.feed,
      ...(partial.feed ?? {}),
    },
    translate: {
      ...DEFAULT_SETTINGS.translate,
      ...(partial.translate ?? {}),
    },
  };
}

export async function getTranslateApiKey(): Promise<string> {
  try {
    const result = await browser.storage.local.get(API_KEY_STORAGE_KEY);
    return typeof result[API_KEY_STORAGE_KEY] === 'string'
      ? result[API_KEY_STORAGE_KEY]
      : '';
  } catch {
    return '';
  }
}

export async function saveTranslateApiKey(apiKey: string): Promise<void> {
  await browser.storage.local.set({
    [API_KEY_STORAGE_KEY]: apiKey.trim(),
  });
}

export async function getSettings(): Promise<MeliorSettings> {
  try {
    const result = await browser.storage.sync.get(STORAGE_KEY);
    const stored = result[STORAGE_KEY] as Partial<MeliorSettings> | undefined;
    return mergeSettings(stored);
  } catch {
    return structuredClone(DEFAULT_SETTINGS);
  }
}

export async function saveSettings(settings: MeliorSettings): Promise<void> {
  await browser.storage.sync.set({
    [STORAGE_KEY]: settings,
  });
}

export async function resetSettings(): Promise<MeliorSettings> {
  const defaults = structuredClone(DEFAULT_SETTINGS);
  await saveSettings(defaults);
  return defaults;
}

export function onSettingsChange(callback: (settings: MeliorSettings) => void): () => void {
  const listener = (
    changes: Record<string, { newValue?: unknown }>,
    areaName: string,
  ) => {
    if (areaName !== 'sync' || !(STORAGE_KEY in changes)) return;
    const next = mergeSettings(changes[STORAGE_KEY]?.newValue as Partial<MeliorSettings> | undefined);
    callback(next);
  };
  browser.storage.onChanged.addListener(listener);
  return () => browser.storage.onChanged.removeListener(listener);
}
