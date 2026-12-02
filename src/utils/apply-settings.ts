import {
  THEME_PALETTES,
  type MeliorSettings,
  type ThemePalette,
} from '../types/settings';

const SPLIT_ROUTE_PREFIXES = ['/messages', '/settings', '/i/chat', '/i/keyboard_shortcuts'];

export function detectRouteMode(pathname: string): 'timeline' | 'split' {
  const normalized = pathname.toLowerCase();
  if (SPLIT_ROUTE_PREFIXES.some((prefix) => normalized.startsWith(prefix))) {
    return 'split';
  }
  return 'timeline';
}

export function resolveThemePalette(
  preset: MeliorSettings['theme']['preset'],
  prefersDark: boolean,
): ThemePalette {
  if (preset === 'auto') {
    return prefersDark ? THEME_PALETTES.charcoal : THEME_PALETTES.light;
  }
  return THEME_PALETTES[preset];
}

export function applySettingsToDocument(
  root: HTMLElement,
  settings: MeliorSettings,
  prefersDark: boolean,
  pathname: string,
): void {
  root.setAttribute('data-mx-enabled', String(settings.enabled));
  root.setAttribute('data-mx-route', detectRouteMode(pathname));

  if (!settings.enabled) {
    return;
  }

  // Layout attributes & variables
  root.setAttribute('data-mx-hide-right', String(settings.layout.hideRightSidebar));
  root.setAttribute('data-mx-center', String(settings.layout.centerTimeline));
  root.setAttribute('data-mx-compact-nav', String(settings.layout.compactLeftNav));
  root.style.setProperty('--mx-timeline-width', `${settings.layout.timelineWidth}px`);

  // Left navigation item visibility
  const nav = settings.layout.hideNavItems;
  root.setAttribute('data-mx-hide-nav-grok', String(nav.grok));
  root.setAttribute('data-mx-hide-nav-premium', String(nav.premium));
  root.setAttribute('data-mx-hide-nav-verified-orgs', String(nav.verifiedOrgs));
  root.setAttribute('data-mx-hide-nav-communities', String(nav.communities));
  root.setAttribute('data-mx-hide-nav-explore', String(nav.explore));
  root.setAttribute('data-mx-hide-nav-bookmarks', String(nav.bookmarks));
  root.setAttribute('data-mx-hide-nav-lists', String(nav.lists));
  root.setAttribute('data-mx-hide-nav-creator-studio', String(nav.creatorStudio));

  // Theme palette & typography
  const palette = resolveThemePalette(settings.theme.preset, prefersDark);
  root.setAttribute('data-mx-theme', palette.id);
  root.setAttribute('data-mx-dark', String(palette.isDark));
  root.setAttribute('data-mx-soft-borders', String(settings.theme.softBorders));
  root.setAttribute('data-mx-font-size', settings.theme.fontSize);

  root.style.setProperty('--mx-bg', palette.bg);
  root.style.setProperty('--mx-surface', palette.surface);
  root.style.setProperty('--mx-surface-hover', palette.surfaceHover);
  root.style.setProperty('--mx-elevated', palette.elevated);
  root.style.setProperty('--mx-border', palette.border);
  root.style.setProperty('--mx-border-soft', palette.borderSoft);
  root.style.setProperty('--mx-text-primary', palette.textPrimary);
  root.style.setProperty('--mx-text-secondary', palette.textSecondary);
  root.style.setProperty('--mx-header-glass', palette.headerGlass);
  root.style.setProperty('--mx-accent', settings.theme.accentColor);

  // Feed declutter attributes
  root.setAttribute('data-mx-hide-views', String(settings.feed.hideViews));
  root.setAttribute('data-mx-hide-metrics', String(settings.feed.hideMetrics));
}
