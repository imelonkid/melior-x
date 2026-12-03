<script setup lang="ts">
import { computed, onMounted, onUnmounted, reactive, ref, watch } from 'vue';
import {
  ACCENT_PRESETS,
  DEFAULT_SETTINGS,
  LLM_PROVIDER_PRESETS,
  TARGET_LANG_OPTIONS,
  THEME_PALETTES,
  WIDTH_PRESETS,
  type DefaultHomeTab,
  type FontSizeScale,
  type HiddenNavItems,
  type MeliorSettings,
  type ThemePreset,
  type TranslateDisplayMode,
} from '../../types/settings';
import { resolveThemePalette } from '../../utils/apply-settings';
import {
  getSettings,
  getTranslateApiKey,
  resetSettings,
  saveSettings,
  saveTranslateApiKey,
} from '../../utils/storage';
import type { TranslateResponse } from '../background';

type TabKey = 'layout' | 'theme' | 'feed' | 'translate';

const activeTab = ref<TabKey>('layout');
const ready = ref(false);
const savedHint = ref('');
const navExpanded = ref(false);
const prefersDark = ref(window.matchMedia('(prefers-color-scheme: dark)').matches);
const settings = reactive<MeliorSettings>(structuredClone(DEFAULT_SETTINGS));
const apiKey = ref('');
const testingApi = ref(false);
const testResult = ref<{ ok: boolean; text: string } | null>(null);

const MIN_WIDTH = 560;
const MAX_WIDTH = 1100;

const NAV_ITEM_OPTIONS: Array<{ key: keyof HiddenNavItems; label: string }> = [
  { key: 'grok', label: 'Grok AI' },
  { key: 'premium', label: 'Premium 订阅' },
  { key: 'verifiedOrgs', label: '认证机构' },
  { key: 'creatorStudio', label: '创作者中心' },
  { key: 'communities', label: '社区' },
  { key: 'explore', label: '探索' },
  { key: 'lists', label: '列表' },
  { key: 'bookmarks', label: '书签' },
];

const THEME_CARDS: Array<{
  id: ThemePreset;
  label: string;
  sub: string;
  bg: string;
  border: string;
  barPrimary: string;
  barSecondary: string;
}> = [
  {
    id: 'auto',
    label: 'Auto',
    sub: '跟随系统深浅色',
    bg: 'linear-gradient(135deg, #ffffff 50%, #16191f 50%)',
    border: '#cbd5e1',
    barPrimary: '#1d9bf0',
    barSecondary: '#64748b',
  },
  {
    id: 'light',
    label: 'Pure Light',
    sub: '极简白',
    bg: THEME_PALETTES.light.bg,
    border: THEME_PALETTES.light.border,
    barPrimary: THEME_PALETTES.light.textPrimary,
    barSecondary: THEME_PALETTES.light.textSecondary,
  },
  {
    id: 'paper',
    label: 'Warm Paper',
    sub: '暖纸微黄',
    bg: THEME_PALETTES.paper.bg,
    border: THEME_PALETTES.paper.border,
    barPrimary: THEME_PALETTES.paper.textPrimary,
    barSecondary: THEME_PALETTES.paper.textSecondary,
  },
  {
    id: 'sage',
    label: 'Sage Green',
    sub: '清润绿护眼',
    bg: THEME_PALETTES.sage.bg,
    border: THEME_PALETTES.sage.border,
    barPrimary: THEME_PALETTES.sage.textPrimary,
    barSecondary: THEME_PALETTES.sage.textSecondary,
  },
  {
    id: 'charcoal',
    label: 'Charcoal',
    sub: '柔暗灰',
    bg: THEME_PALETTES.charcoal.bg,
    border: THEME_PALETTES.charcoal.border,
    barPrimary: THEME_PALETTES.charcoal.textPrimary,
    barSecondary: THEME_PALETTES.charcoal.textSecondary,
  },
  {
    id: 'oled',
    label: 'OLED Black',
    sub: '纯黑深色',
    bg: THEME_PALETTES.oled.bg,
    border: THEME_PALETTES.oled.border,
    barPrimary: THEME_PALETTES.oled.textPrimary,
    barSecondary: THEME_PALETTES.oled.textSecondary,
  },
];

const FONT_OPTIONS: Array<{ value: FontSizeScale; label: string }> = [
  { value: 'sm', label: '小' },
  { value: 'md', label: '标准' },
  { value: 'lg', label: '大' },
];

const HOME_TAB_OPTIONS: Array<{ value: DefaultHomeTab; label: string }> = [
  { value: 'forYou', label: 'For you' },
  { value: 'following', label: 'Following' },
  { value: 'none', label: '原生' },
];

const TRANSLATE_MODE_OPTIONS: Array<{ value: TranslateDisplayMode; label: string }> = [
  { value: 'bilingual', label: '双语对照' },
  { value: 'block', label: '底部卡片' },
  { value: 'replace', label: '仅译文' },
];

const activePalette = computed(() =>
  resolveThemePalette(settings.theme.preset, prefersDark.value),
);

const popupStyle = computed(() => {
  const p = activePalette.value;
  const isDark = p.isDark;
  const lightCard =
    p.id === 'paper' ? '#efe9dc' : p.id === 'sage' ? '#dae7de' : '#f5f7f8';
  const lightHover =
    p.id === 'paper' ? '#e7dfd0' : p.id === 'sage' ? '#cfe0d4' : '#ebeff1';
  return {
    '--u-bg': p.bg,
    '--u-card': isDark ? p.elevated : lightCard,
    '--u-card-hover': isDark ? '#2a3140' : lightHover,
    '--u-pill-active': isDark ? '#2a3140' : '#ffffff',
    '--u-divider': isDark ? 'rgba(255, 255, 255, 0.07)' : 'rgba(15, 20, 25, 0.07)',
    '--u-text': p.textPrimary,
    '--u-muted': p.textSecondary,
    '--u-track': isDark ? '#343c4a' : '#cfd6dc',
    '--u-accent': settings.theme.accentColor,
    '--u-accent-soft': `color-mix(in srgb, ${settings.theme.accentColor} 22%, transparent)`,
    '--u-checkbox-border': isDark ? '#546072' : '#7a8a99',
  };
});

const widthProgress = computed(() => {
  const ratio = (settings.layout.timelineWidth - MIN_WIDTH) / (MAX_WIDTH - MIN_WIDTH);
  return `${Math.max(0, Math.min(100, ratio * 100))}%`;
});

const hiddenNavCount = computed(
  () => Object.values(settings.layout.hideNavItems).filter(Boolean).length,
);

let persistTimer: number | undefined;
let hintTimer: number | undefined;
const darkMedia = window.matchMedia('(prefers-color-scheme: dark)');
const onDarkChange = (e: MediaQueryListEvent) => {
  prefersDark.value = e.matches;
};

function applyLoaded(loaded: MeliorSettings) {
  settings.enabled = loaded.enabled;
  Object.assign(settings.layout, loaded.layout);
  Object.assign(settings.layout.hideNavItems, loaded.layout.hideNavItems);
  Object.assign(settings.theme, loaded.theme);
  Object.assign(settings.feed, loaded.feed);
  Object.assign(settings.translate, loaded.translate);
}

function schedulePersist() {
  if (!ready.value) return;
  window.clearTimeout(persistTimer);
  persistTimer = window.setTimeout(async () => {
    const snapshot: MeliorSettings = JSON.parse(JSON.stringify(settings));
    await saveSettings(snapshot);
    savedHint.value = '已同步';
    window.clearTimeout(hintTimer);
    hintTimer = window.setTimeout(() => {
      savedHint.value = '';
    }, 1200);
  }, 80);
}

let keyTimer: number | undefined;
function schedulePersistApiKey() {
  if (!ready.value) return;
  window.clearTimeout(keyTimer);
  keyTimer = window.setTimeout(async () => {
    await saveTranslateApiKey(apiKey.value);
    savedHint.value = 'API Key 已存本机';
    window.clearTimeout(hintTimer);
    hintTimer = window.setTimeout(() => {
      savedHint.value = '';
    }, 1200);
  }, 150);
}

function applyProviderPreset(preset: (typeof LLM_PROVIDER_PRESETS)[number]) {
  settings.translate.baseUrl = preset.baseUrl;
  settings.translate.model = preset.model;
  testResult.value = null;
}

async function handleTestTranslate() {
  if (testingApi.value) return;
  testingApi.value = true;
  testResult.value = null;
  try {
    await saveTranslateApiKey(apiKey.value);
    const res = (await browser.runtime.sendMessage({
      type: 'MELIOR_TEST_TRANSLATE',
      baseUrl: settings.translate.baseUrl,
      model: settings.translate.model,
      apiKey: apiKey.value,
      targetLang: settings.translate.targetLang,
    })) as TranslateResponse | undefined;

    if (res?.ok && res.translated) {
      testResult.value = { ok: true, text: `连接成功：${res.translated}` };
    } else {
      testResult.value = { ok: false, text: res?.error || '测试失败，请检查配置' };
    }
  } catch (err) {
    testResult.value = {
      ok: false,
      text: err instanceof Error ? err.message : '无法连接后台服务',
    };
  } finally {
    testingApi.value = false;
  }
}

onMounted(async () => {
  darkMedia.addEventListener('change', onDarkChange);
  const [loaded, storedKey] = await Promise.all([getSettings(), getTranslateApiKey()]);
  applyLoaded(loaded);
  apiKey.value = storedKey;
  ready.value = true;
});

onUnmounted(() => {
  darkMedia.removeEventListener('change', onDarkChange);
});

watch(settings, schedulePersist, { deep: true });
watch(apiKey, schedulePersistApiKey);

async function handleReset() {
  const defaults = await resetSettings();
  ready.value = false;
  applyLoaded(defaults);
  ready.value = true;
  savedHint.value = '已恢复默认';
  window.clearTimeout(hintTimer);
  hintTimer = window.setTimeout(() => {
    savedHint.value = '';
  }, 1500);
}
</script>

<template>
  <div class="popup" :style="popupStyle">
    <!-- Top Bar -->
    <header class="topbar">
      <div class="brand-icon" aria-hidden="true">
        <img src="/icon/32.png" width="22" height="22" alt="Melior X" />
      </div>
      <h1 class="brand-name">Melior X</h1>
      <button class="text-action" @click="handleReset">重置</button>
    </header>

    <!-- Primary Enable Card -->
    <div class="card master-card">
      <span class="master-label">启用插件</span>
      <label class="switch">
        <input v-model="settings.enabled" type="checkbox" />
        <span class="slider" />
      </label>
    </div>

    <!-- Segmented Tabs -->
    <nav class="seg-tabs" role="tablist">
      <button
        class="seg-tab"
        :class="{ active: activeTab === 'layout' }"
        @click="activeTab = 'layout'"
      >
        布局
      </button>
      <button
        class="seg-tab"
        :class="{ active: activeTab === 'theme' }"
        @click="activeTab = 'theme'"
      >
        主题
      </button>
      <button
        class="seg-tab"
        :class="{ active: activeTab === 'feed' }"
        @click="activeTab = 'feed'"
      >
        体验
      </button>
      <button
        class="seg-tab"
        :class="{ active: activeTab === 'translate' }"
        @click="activeTab = 'translate'"
      >
        翻译
      </button>
    </nav>

    <!-- Main Panels -->
    <main class="panels" :class="{ disabled: !settings.enabled }">
      <!-- Layout Panel -->
      <section v-if="activeTab === 'layout'" class="panel">
        <div class="group-title">时间线</div>
        <div class="card">
          <!-- Tick Slider -->
          <div class="slider-row">
            <span class="slider-min">{{ MIN_WIDTH }}px</span>
            <div class="slider-wrap">
              <div class="slider-rail">
                <div class="slider-fill" :style="{ width: widthProgress }" />
              </div>
              <div class="slider-ticks">
                <button
                  v-for="preset in WIDTH_PRESETS"
                  :key="preset.value"
                  type="button"
                  class="tick-dot"
                  :class="{ filled: settings.layout.timelineWidth >= preset.value }"
                  :style="{
                    left: `${((preset.value - MIN_WIDTH) / (MAX_WIDTH - MIN_WIDTH)) * 100}%`,
                  }"
                  :title="`${preset.label} (${preset.value}px)`"
                  @click="settings.layout.timelineWidth = preset.value"
                />
              </div>
              <input
                v-model.number="settings.layout.timelineWidth"
                class="range-input"
                type="range"
                :min="MIN_WIDTH"
                :max="MAX_WIDTH"
                step="10"
              />
            </div>
            <span class="slider-value">{{ settings.layout.timelineWidth }}px</span>
          </div>

          <div class="sep" />

          <label class="row">
            <span class="row-label">主内容水平居中</span>
            <span class="switch">
              <input v-model="settings.layout.centerTimeline" type="checkbox" />
              <span class="slider" />
            </span>
          </label>

          <label class="row">
            <span class="row-label">左侧极简图标栏</span>
            <span class="switch">
              <input v-model="settings.layout.compactLeftNav" type="checkbox" />
              <span class="slider" />
            </span>
          </label>

          <div class="sep" />

          <div class="sub-title">隐藏区域</div>

          <label class="row">
            <span class="row-label">右侧边栏与趋势</span>
            <span class="xcheck">
              <input v-model="settings.layout.hideRightSidebar" type="checkbox" />
              <span class="xbox" aria-hidden="true" />
            </span>
          </label>

          <button class="row row-btn" @click="navExpanded = !navExpanded">
            <span class="row-label">
              左侧多余导航入口
              <span class="count-pill">已藏 {{ hiddenNavCount }} 项</span>
            </span>
            <span class="chevron" :class="{ open: navExpanded }">⌄</span>
          </button>

          <div v-if="navExpanded" class="sub-list">
            <label v-for="item in NAV_ITEM_OPTIONS" :key="item.key" class="row sub-row">
              <span class="row-label">{{ item.label }}</span>
              <span class="xcheck">
                <input v-model="settings.layout.hideNavItems[item.key]" type="checkbox" />
                <span class="xbox" aria-hidden="true" />
              </span>
            </label>
          </div>
        </div>
      </section>

      <!-- Theme Panel -->
      <section v-if="activeTab === 'theme'" class="panel">
        <div class="group-title">外观主题</div>
        <div class="card">
          <div class="theme-grid">
            <button
              v-for="item in THEME_CARDS"
              :key="item.id"
              class="theme-tile"
              :class="{ active: settings.theme.preset === item.id }"
              @click="settings.theme.preset = item.id"
            >
              <span
                class="tile-preview"
                :style="{
                  background: item.bg,
                  borderColor: item.border,
                }"
              >
                <span
                  class="tile-bar"
                  :style="{ background: item.barPrimary }"
                />
                <span
                  class="tile-bar short"
                  :style="{ background: item.barSecondary }"
                />
              </span>
              <span class="tile-title">{{ item.label }}</span>
              <span class="tile-sub">{{ item.sub }}</span>
            </button>
          </div>
        </div>

        <div class="group-title">细节</div>
        <div class="card">
          <div class="row">
            <span class="row-label">强调色</span>
            <div class="accent-group">
              <button
                v-for="accent in ACCENT_PRESETS"
                :key="accent.value"
                class="accent-dot"
                :class="{ active: settings.theme.accentColor.toLowerCase() === accent.value }"
                :style="{ background: accent.value }"
                :title="accent.name"
                @click="settings.theme.accentColor = accent.value"
              />
              <label class="accent-custom" title="自定义强调色">
                <input v-model="settings.theme.accentColor" type="color" />
                <span>+</span>
              </label>
            </div>
          </div>

          <div class="sep" />

          <div class="row">
            <span class="row-label">正文字号</span>
            <div class="mini-seg">
              <button
                v-for="opt in FONT_OPTIONS"
                :key="opt.value"
                class="mini-btn"
                :class="{ active: settings.theme.fontSize === opt.value }"
                @click="settings.theme.fontSize = opt.value"
              >
                {{ opt.label }}
              </button>
            </div>
          </div>

          <label class="row">
            <span class="row-label">柔和边框线</span>
            <span class="switch">
              <input v-model="settings.theme.softBorders" type="checkbox" />
              <span class="slider" />
            </span>
          </label>
        </div>
      </section>

      <!-- Feed & Experience Panel -->
      <section v-if="activeTab === 'feed'" class="panel">
        <div class="group-title">阅读体验</div>
        <div class="card">
          <div class="row">
            <span class="row-label">首页默认标签</span>
            <div class="mini-seg">
              <button
                v-for="opt in HOME_TAB_OPTIONS"
                :key="opt.value"
                class="mini-btn"
                :class="{ active: settings.feed.defaultHomeTab === opt.value }"
                @click="settings.feed.defaultHomeTab = opt.value"
              >
                {{ opt.label }}
              </button>
            </div>
          </div>

          <div class="sep" />

          <label class="row">
            <div class="row-stack">
              <span class="row-label">悬停图片高清放大</span>
              <span class="row-hint">悬停按 Space 固定 · 支持拖拽与滚轮缩放</span>
            </div>
            <span class="switch">
              <input v-model="settings.feed.hoverImageZoom" type="checkbox" />
              <span class="slider" />
            </span>
          </label>
        </div>

        <div class="group-title">移除干扰元素</div>
        <div class="card">
          <label class="row">
            <span class="row-label">浏览量统计 (Views)</span>
            <span class="xcheck">
              <input v-model="settings.feed.hideViews" type="checkbox" />
              <span class="xbox" aria-hidden="true" />
            </span>
          </label>

          <label class="row">
            <span class="row-label">点赞 / 转发 / 评论数字</span>
            <span class="xcheck">
              <input v-model="settings.feed.hideMetrics" type="checkbox" />
              <span class="xbox" aria-hidden="true" />
            </span>
          </label>

          <label class="row">
            <span class="row-label">推广与广告推文</span>
            <span class="xcheck">
              <input v-model="settings.feed.hideAds" type="checkbox" />
              <span class="xbox" aria-hidden="true" />
            </span>
          </label>
        </div>
      </section>

      <!-- Translate Panel -->
      <section v-if="activeTab === 'translate'" class="panel">
        <div class="group-title">AI 推文翻译</div>
        <div class="card">
          <label class="row">
            <div class="row-stack">
              <span class="row-label">显示推文翻译图标</span>
              <span class="row-hint">在每条帖子右上角显示翻译按钮</span>
            </div>
            <span class="switch">
              <input v-model="settings.translate.enabled" type="checkbox" />
              <span class="slider" />
            </span>
          </label>

          <div class="sep" />

          <div class="row">
            <span class="row-label">译文样式</span>
            <div class="mini-seg">
              <button
                v-for="opt in TRANSLATE_MODE_OPTIONS"
                :key="opt.value"
                class="mini-btn"
                :class="{ active: settings.translate.displayMode === opt.value }"
                @click="settings.translate.displayMode = opt.value"
              >
                {{ opt.label }}
              </button>
            </div>
          </div>

          <div class="sep" />

          <div class="row">
            <span class="row-label">目标语言</span>
            <div class="mini-seg">
              <button
                v-for="lang in TARGET_LANG_OPTIONS"
                :key="lang"
                class="mini-btn"
                :class="{ active: settings.translate.targetLang === lang }"
                @click="settings.translate.targetLang = lang"
              >
                {{ lang === '简体中文' ? '简中' : lang === '繁體中文' ? '繁中' : lang === 'English' ? 'EN' : '日文' }}
              </button>
            </div>
          </div>
        </div>

        <div class="group-title">OpenAI 兼容接口</div>
        <div class="card">
          <div class="provider-row">
            <button
              v-for="provider in LLM_PROVIDER_PRESETS"
              :key="provider.name"
              type="button"
              class="provider-pill"
              :class="{ active: settings.translate.baseUrl.startsWith(provider.baseUrl) }"
              @click="applyProviderPreset(provider)"
            >
              {{ provider.name }}
            </button>
          </div>

          <label class="field">
            <span class="field-label">Base URL</span>
            <input
              v-model="settings.translate.baseUrl"
              class="field-input"
              type="url"
              placeholder="https://api.openai.com/v1"
              spellcheck="false"
            />
          </label>

          <label class="field">
            <span class="field-label">Model</span>
            <input
              v-model="settings.translate.model"
              class="field-input"
              type="text"
              placeholder="gpt-4o-mini / deepseek-chat"
              spellcheck="false"
            />
          </label>

          <label class="field">
            <span class="field-label">API Key（仅保存在本机浏览器）</span>
            <input
              v-model="apiKey"
              class="field-input"
              type="password"
              placeholder="sk-..."
              autocomplete="off"
              spellcheck="false"
            />
          </label>

          <button
            type="button"
            class="test-btn"
            :disabled="testingApi"
            @click="handleTestTranslate"
          >
            {{ testingApi ? '正在测试连接...' : '测试模型连接' }}
          </button>

          <p
            v-if="testResult"
            class="test-feedback"
            :class="{ ok: testResult.ok, err: !testResult.ok }"
          >
            {{ testResult.text }}
          </p>
        </div>
      </section>
    </main>

    <!-- Subtle Sync Footer -->
    <footer class="footer">
      <span>{{ savedHint || '实时生效 · 跟随主题' }}</span>
    </footer>
  </div>
</template>

<style scoped>
.popup {
  display: flex;
  flex-direction: column;
  min-height: 460px;
  padding: 16px 16px 12px;
  gap: 12px;
  background: var(--u-bg);
  color: var(--u-text);
  transition: background 180ms ease, color 180ms ease;
}

/* Header */
.topbar {
  display: grid;
  grid-template-columns: 44px 1fr 44px;
  align-items: center;
}

.brand-icon {
  display: inline-flex;
  align-items: center;
  justify-content: flex-start;
  color: var(--u-accent);
}

.brand-name {
  text-align: center;
  font-size: 16.5px;
  font-weight: 700;
  letter-spacing: -0.02em;
}

.text-action {
  text-align: right;
  font-size: 12.5px;
  font-weight: 550;
  color: var(--u-accent);
  opacity: 0.9;
}

.text-action:hover {
  opacity: 1;
}

/* Cards */
.card {
  background: var(--u-card);
  border-radius: 14px;
  padding: 12px 14px;
  display: flex;
  flex-direction: column;
  gap: 11px;
}

.master-card {
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
  padding: 11px 14px;
}

.master-label {
  font-size: 14px;
  font-weight: 550;
}

/* Segmented Tabs */
.seg-tabs {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 3px;
  padding: 3px;
  background: var(--u-card);
  border-radius: 11px;
}

.seg-tab {
  padding: 6px 0;
  border-radius: 8px;
  font-size: 12.5px;
  font-weight: 600;
  color: var(--u-muted);
  transition: all 140ms ease;
}

.seg-tab.active {
  background: var(--u-pill-active);
  color: var(--u-text);
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.12);
}

/* Panels */
.panels {
  flex: 1;
  transition: opacity 160ms ease;
}

.panels.disabled {
  opacity: 0.4;
  pointer-events: none;
}

.panel {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.group-title {
  font-size: 12px;
  font-weight: 650;
  color: var(--u-muted);
  padding: 2px 4px 0;
}

.sub-title {
  font-size: 12px;
  font-weight: 650;
  color: var(--u-muted);
  margin-top: -2px;
}

.sep {
  height: 1px;
  background: var(--u-divider);
}

/* Rows */
.row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  min-height: 24px;
  cursor: pointer;
}

.row-btn {
  width: 100%;
  text-align: left;
}

.row-stack {
  display: flex;
  flex-direction: column;
  gap: 1px;
}

.row-label {
  font-size: 13.5px;
  font-weight: 500;
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.row-hint {
  font-size: 11px;
  color: var(--u-muted);
}

.count-pill {
  font-size: 11px;
  font-weight: 550;
  color: var(--u-muted);
  background: var(--u-divider);
  padding: 1px 6px;
  border-radius: 999px;
}

.chevron {
  font-size: 16px;
  color: var(--u-muted);
  line-height: 1;
  transition: transform 150ms ease;
}

.chevron.open {
  transform: rotate(180deg);
}

.sub-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding-top: 2px;
  padding-left: 8px;
}

.sub-row .row-label {
  font-size: 13px;
  color: var(--u-muted);
}

/* Minimal Twitter-inspired Tick Slider */
.slider-row {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 4px 0;
}

.slider-min {
  font-size: 11.5px;
  color: var(--u-muted);
  font-variant-numeric: tabular-nums;
  flex-shrink: 0;
}

.slider-value {
  font-size: 16px;
  font-weight: 650;
  letter-spacing: -0.02em;
  font-variant-numeric: tabular-nums;
  min-width: 54px;
  text-align: right;
  flex-shrink: 0;
}

.slider-wrap {
  position: relative;
  flex: 1;
  height: 22px;
  display: flex;
  align-items: center;
}

.slider-rail {
  position: absolute;
  left: 0;
  right: 0;
  height: 4px;
  border-radius: 999px;
  background: var(--u-track);
  overflow: hidden;
}

.slider-fill {
  height: 100%;
  background: var(--u-accent);
  border-radius: 999px;
}

.slider-ticks {
  position: absolute;
  left: 0;
  right: 0;
  height: 100%;
  pointer-events: none;
}

.tick-dot {
  position: absolute;
  top: 50%;
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--u-track);
  transform: translate(-50%, -50%);
  pointer-events: auto;
  z-index: 2;
  transition: transform 120ms ease, background 120ms ease;
}

.tick-dot.filled {
  background: var(--u-accent);
}

.tick-dot:hover {
  transform: translate(-50%, -50%) scale(1.3);
}

.range-input {
  position: relative;
  z-index: 3;
  width: 100%;
  margin: 0;
  appearance: none;
  background: transparent;
  cursor: pointer;
}

.range-input::-webkit-slider-thumb {
  appearance: none;
  width: 16px;
  height: 16px;
  border-radius: 50%;
  background: var(--u-accent);
  border: 2.5px solid #ffffff;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.28);
  transition: transform 120ms ease;
}

.range-input::-webkit-slider-thumb:hover {
  transform: scale(1.12);
}

/* Soft Toggle Switch (iOS / Minimal Twitter style) */
.switch {
  position: relative;
  display: inline-block;
  width: 38px;
  height: 22px;
  flex-shrink: 0;
}

.switch input {
  opacity: 0;
  width: 0;
  height: 0;
}

.slider {
  position: absolute;
  inset: 0;
  background: var(--u-track);
  border-radius: 999px;
  transition: background 160ms ease;
  cursor: pointer;
}

.slider::before {
  content: '';
  position: absolute;
  width: 18px;
  height: 18px;
  left: 2px;
  top: 2px;
  background: #ffffff;
  border-radius: 50%;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.24);
  transition: transform 160ms ease;
}

.switch input:checked + .slider {
  background: var(--u-accent);
}

.switch input:checked + .slider::before {
  transform: translateX(16px);
}

/* Semantic 'X' Checkbox for Remove/Hide items */
.xcheck {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 20px;
  height: 20px;
  flex-shrink: 0;
}

.xcheck input {
  position: absolute;
  opacity: 0;
  width: 0;
  height: 0;
}

.xbox {
  width: 19px;
  height: 19px;
  border-radius: 5px;
  border: 1.75px solid var(--u-checkbox-border);
  background: transparent;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  transition: all 140ms ease;
}

.xcheck input:checked + .xbox {
  background: var(--u-accent);
  border-color: var(--u-accent);
}

.xcheck input:checked + .xbox::after {
  content: '×';
  color: #ffffff;
  font-size: 15px;
  font-weight: 600;
  line-height: 1;
  transform: translateY(-0.5px);
}

/* Theme 2x2 Grid */
.theme-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 8px;
}

.theme-tile {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 4px;
  padding: 9px;
  border-radius: 11px;
  background: var(--u-pill-active);
  border: 1.5px solid transparent;
  text-align: left;
  transition: all 140ms ease;
}

.theme-tile.active {
  border-color: var(--u-accent);
  box-shadow: 0 0 0 2px var(--u-accent-soft);
}

.tile-preview {
  width: 100%;
  height: 32px;
  border-radius: 7px;
  border: 1px solid;
  padding: 7px 8px;
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 5px;
  margin-bottom: 2px;
}

.tile-bar {
  height: 4px;
  width: 68%;
  border-radius: 999px;
  opacity: 0.85;
}

.tile-bar.short {
  width: 42%;
  opacity: 0.55;
}

.tile-title {
  font-size: 12.5px;
  font-weight: 650;
}

.tile-sub {
  font-size: 11px;
  color: var(--u-muted);
}

/* Accent Dots */
.accent-group {
  display: flex;
  align-items: center;
  gap: 6px;
}

.accent-dot {
  width: 19px;
  height: 19px;
  border-radius: 50%;
  border: 2px solid transparent;
  transition: transform 120ms ease;
}

.accent-dot.active {
  transform: scale(1.16);
  box-shadow: 0 0 0 2px var(--u-card), 0 0 0 3.5px var(--u-accent);
}

.accent-custom {
  position: relative;
  width: 20px;
  height: 20px;
  border-radius: 50%;
  background: var(--u-divider);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 13px;
  color: var(--u-muted);
  cursor: pointer;
  overflow: hidden;
}

.accent-custom input {
  position: absolute;
  inset: 0;
  opacity: 0;
  cursor: pointer;
}

/* Mini Segmented Controls */
.mini-seg {
  display: inline-flex;
  gap: 2px;
  padding: 2px;
  border-radius: 8px;
  background: var(--u-divider);
}

.mini-btn {
  padding: 4px 8px;
  border-radius: 6px;
  font-size: 11.5px;
  font-weight: 550;
  color: var(--u-muted);
  transition: all 120ms ease;
}

.mini-btn.active {
  background: var(--u-accent);
  color: #ffffff;
}

/* Translate Provider & Inputs */
.provider-row {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 5px;
}

.provider-pill {
  padding: 5px 4px;
  border-radius: 8px;
  font-size: 11.5px;
  font-weight: 550;
  color: var(--u-muted);
  background: var(--u-pill-active);
  border: 1px solid transparent;
  transition: all 120ms ease;
}

.provider-pill.active {
  color: var(--u-accent);
  border-color: var(--u-accent);
}

.field {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.field-label {
  font-size: 11.5px;
  font-weight: 550;
  color: var(--u-muted);
}

.field-input {
  width: 100%;
  padding: 7px 10px;
  border-radius: 8px;
  border: 1px solid var(--u-divider);
  background: var(--u-pill-active);
  color: var(--u-text);
  font-size: 12.5px;
  outline: none;
  transition: border-color 140ms ease;
}

.field-input:focus {
  border-color: var(--u-accent);
}

.test-btn {
  width: 100%;
  padding: 7px 12px;
  border-radius: 9px;
  background: var(--u-accent);
  color: #ffffff;
  font-size: 12.5px;
  font-weight: 600;
  transition: opacity 140ms ease;
}

.test-btn:disabled {
  opacity: 0.6;
  cursor: wait;
}

.test-feedback {
  font-size: 11.5px;
  line-height: 1.4;
  word-break: break-word;
}

.test-feedback.ok {
  color: #10b981;
}

.test-feedback.err {
  color: #f43f5e;
}

/* Footer */
.footer {
  text-align: center;
  font-size: 11px;
  color: var(--u-muted);
  opacity: 0.8;
  padding-top: 2px;
}
</style>
