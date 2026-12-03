export type ThemePreset = 'auto' | 'light' | 'paper' | 'sage' | 'charcoal' | 'oled';
export type FontSizeScale = 'sm' | 'md' | 'lg';
export type DefaultHomeTab = 'none' | 'forYou' | 'following';
export type TranslateDisplayMode = 'bilingual' | 'block' | 'replace';

export interface HiddenNavItems {
  grok: boolean;
  premium: boolean;
  verifiedOrgs: boolean;
  communities: boolean;
  explore: boolean;
  bookmarks: boolean;
  lists: boolean;
  creatorStudio: boolean;
}

export interface MeliorSettings {
  enabled: boolean;
  layout: {
    hideRightSidebar: boolean;
    timelineWidth: number;
    centerTimeline: boolean;
    compactLeftNav: boolean;
    hideNavItems: HiddenNavItems;
  };
  theme: {
    preset: ThemePreset;
    accentColor: string;
    fontSize: FontSizeScale;
    softBorders: boolean;
  };
  feed: {
    hideViews: boolean;
    hideMetrics: boolean;
    defaultHomeTab: DefaultHomeTab;
    hideAds: boolean;
    hoverImageZoom: boolean;
  };
  translate: {
    enabled: boolean;
    displayMode: TranslateDisplayMode;
    baseUrl: string;
    model: string;
    targetLang: string;
  };
}

export const DEFAULT_SETTINGS: MeliorSettings = {
  enabled: true,
  layout: {
    hideRightSidebar: true,
    timelineWidth: 760,
    centerTimeline: true,
    compactLeftNav: true,
    hideNavItems: {
      grok: true,
      premium: true,
      verifiedOrgs: true,
      communities: false,
      explore: false,
      bookmarks: false,
      lists: false,
      creatorStudio: true,
    },
  },
  theme: {
    preset: 'auto',
    accentColor: '#1d9bf0',
    fontSize: 'md',
    softBorders: true,
  },
  feed: {
    hideViews: true,
    hideMetrics: false,
    defaultHomeTab: 'forYou',
    hideAds: true,
    hoverImageZoom: true,
  },
  translate: {
    enabled: true,
    displayMode: 'bilingual',
    baseUrl: 'https://api.openai.com/v1',
    model: 'gpt-4o-mini',
    targetLang: '简体中文',
  },
};

export const LLM_PROVIDER_PRESETS = [
  {
    name: 'OpenAI',
    baseUrl: 'https://api.openai.com/v1',
    model: 'gpt-4o-mini',
  },
  {
    name: 'DeepSeek',
    baseUrl: 'https://api.deepseek.com/v1',
    model: 'deepseek-chat',
  },
  {
    name: 'OpenRouter',
    baseUrl: 'https://openrouter.ai/api/v1',
    model: 'openai/gpt-4o-mini',
  },
  {
    name: 'Ollama',
    baseUrl: 'http://localhost:11434/v1',
    model: 'qwen2.5:7b',
  },
] as const;

export const TARGET_LANG_OPTIONS = [
  '简体中文',
  '繁體中文',
  'English',
  '日本語',
] as const;

export interface ThemePalette {
  id: Exclude<ThemePreset, 'auto'>;
  label: string;
  description: string;
  isDark: boolean;
  bg: string;
  surface: string;
  surfaceHover: string;
  elevated: string;
  border: string;
  borderSoft: string;
  textPrimary: string;
  textSecondary: string;
  headerGlass: string;
}

export const THEME_PALETTES: Record<Exclude<ThemePreset, 'auto'>, ThemePalette> = {
  light: {
    id: 'light',
    label: 'Pure Light',
    description: '纯净高对比浅色',
    isDark: false,
    bg: '#ffffff',
    surface: '#ffffff',
    surfaceHover: '#f7f9f9',
    elevated: '#f7f9f9',
    border: '#eff3f4',
    borderSoft: '#f2f5f6',
    textPrimary: '#0f1419',
    textSecondary: '#536471',
    headerGlass: 'rgba(255, 255, 255, 0.85)',
  },
  paper: {
    id: 'paper',
    label: 'Warm Paper',
    description: '低蓝光暖纸护眼',
    isDark: false,
    bg: '#f7f3eb',
    surface: '#fbf8f2',
    surfaceHover: '#efe9dc',
    elevated: '#efe9dc',
    border: '#e5dfd1',
    borderSoft: '#ece6da',
    textPrimary: '#24201a',
    textSecondary: '#6b6255',
    headerGlass: 'rgba(247, 243, 235, 0.88)',
  },
  sage: {
    id: 'sage',
    label: 'Sage Green',
    description: '清润豆沙绿护眼',
    isDark: false,
    bg: '#e6efe8',
    surface: '#ecf3ee',
    surfaceHover: '#dce8df',
    elevated: '#dde9e0',
    border: '#ccdcd0',
    borderSoft: '#d6e4da',
    textPrimary: '#18261d',
    textSecondary: '#4e6355',
    headerGlass: 'rgba(230, 239, 232, 0.88)',
  },
  charcoal: {
    id: 'charcoal',
    label: 'Charcoal',
    description: '柔和暗灰更护眼',
    isDark: true,
    bg: '#16191f',
    surface: '#1b1f27',
    surfaceHover: '#222732',
    elevated: '#242a36',
    border: '#2c3340',
    borderSoft: '#232934',
    textPrimary: '#e6eaf0',
    textSecondary: '#8e99a8',
    headerGlass: 'rgba(22, 25, 31, 0.86)',
  },
  oled: {
    id: 'oled',
    label: 'OLED Black',
    description: '极简纯黑深色',
    isDark: true,
    bg: '#000000',
    surface: '#0a0a0c',
    surfaceHover: '#141519',
    elevated: '#16181c',
    border: '#24272c',
    borderSoft: '#191b1f',
    textPrimary: '#e7e9ea',
    textSecondary: '#71767b',
    headerGlass: 'rgba(0, 0, 0, 0.82)',
  },
};

export const ACCENT_PRESETS = [
  { name: 'X Blue', value: '#1d9bf0' },
  { name: 'Emerald', value: '#10b981' },
  { name: 'Amber', value: '#f59e0b' },
  { name: 'Violet', value: '#8b5cf6' },
  { name: 'Rose', value: '#f43f5e' },
  { name: 'Monochrome', value: '#71767b' },
] as const;

export const WIDTH_PRESETS = [
  { label: '紧凑', value: 620 },
  { label: '舒适', value: 760 },
  { label: '宽屏', value: 920 },
  { label: '超宽', value: 1080 },
] as const;
