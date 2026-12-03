import type { MeliorSettings, ThemePalette, ThemePreset } from '../types/settings';
import { resolveThemePalette } from './apply-settings';

const LOCAL_CACHE_KEY = 'melior_x_theme_cache_v1';
const RELOAD_GUARD_KEY = 'melior_x_night_reload_guard_v1';
const RELOAD_COOLDOWN_MS = 4000;

interface CachedThemeState {
  enabled: boolean;
  preset: ThemePreset;
}

export function paletteToNightMode(palette: ThemePalette): '0' | '1' | '2' {
  switch (palette.id) {
    case 'light':
    case 'paper':
    case 'sage':
      return '0';
    case 'charcoal':
      return '1';
    case 'oled':
      return '2';
  }
}

export function readNightModeCookie(): string | null {
  const parts = document.cookie.split(';');
  for (const part of parts) {
    const [rawName, rawVal] = part.trim().split('=');
    if (rawName === 'night_mode' && rawVal) {
      return rawVal.trim();
    }
  }
  return null;
}

function writeNightModeCookie(target: '0' | '1' | '2'): boolean {
  const host = window.location.hostname;
  const rootDomain = host.endsWith('twitter.com') ? '.twitter.com' : '.x.com';
  const maxAge = 60 * 60 * 24 * 365;

  // Clear any host-only duplicate first so X always reads the canonical root-domain cookie
  document.cookie = 'night_mode=; path=/; max-age=0; secure; samesite=lax';
  document.cookie = `night_mode=${target}; domain=${rootDomain}; path=/; max-age=${maxAge}; secure; samesite=lax`;

  if (readNightModeCookie() !== target) {
    // Fallback without explicit domain attribute
    document.cookie = `night_mode=${target}; path=/; max-age=${maxAge}; secure; samesite=lax`;
  }

  return readNightModeCookie() === target;
}

/**
 * Runs synchronously at `document_start` BEFORE X's own bundles execute,
 * pre-aligning the `night_mode` cookie from cached settings to avoid reloads.
 */
export function applyCachedNightModeAtStart(prefersDark: boolean): string | null {
  try {
    const raw = window.localStorage.getItem(LOCAL_CACHE_KEY);
    if (raw) {
      const cached = JSON.parse(raw) as Partial<CachedThemeState>;
      if (cached.enabled && cached.preset) {
        const palette = resolveThemePalette(cached.preset, prefersDark);
        const target = paletteToNightMode(palette);
        if (readNightModeCookie() !== target) {
          writeNightModeCookie(target);
        }
      }
    }
  } catch {
    // Ignore storage access errors in restricted contexts
  }
  return readNightModeCookie();
}

function canTriggerReload(target: string): boolean {
  try {
    const raw = window.sessionStorage.getItem(RELOAD_GUARD_KEY);
    const now = Date.now();
    if (raw) {
      const parsed = JSON.parse(raw) as { target?: string; ts?: number };
      if (parsed.target === target && parsed.ts && now - parsed.ts < RELOAD_COOLDOWN_MS) {
        return false;
      }
    }
    window.sessionStorage.setItem(RELOAD_GUARD_KEY, JSON.stringify({ target, ts: now }));
    return true;
  } catch {
    return false;
  }
}

/**
 * Keeps X's native `night_mode` cookie aligned with Melior X's active theme,
 * reloading the page once (guarded by cooldown) if X booted in a mismatched mode.
 */
export function syncNativeNightMode(
  settings: MeliorSettings,
  prefersDark: boolean,
  bootNightMode: string | null,
): void {
  try {
    const cachePayload: CachedThemeState = {
      enabled: settings.enabled,
      preset: settings.theme.preset,
    };
    window.localStorage.setItem(LOCAL_CACHE_KEY, JSON.stringify(cachePayload));
  } catch {
    // Ignore localStorage quota/security errors
  }

  if (!settings.enabled) return;

  const palette = resolveThemePalette(settings.theme.preset, prefersDark);
  const target = paletteToNightMode(palette);
  const written = writeNightModeCookie(target);

  if (written && bootNightMode !== target && canTriggerReload(target)) {
    window.location.reload();
  }
}
