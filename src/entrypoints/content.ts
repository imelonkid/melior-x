import '../styles/melior.css';
import { DEFAULT_SETTINGS, type MeliorSettings } from '../types/settings';
import { applySettingsToDocument, detectRouteMode } from '../utils/apply-settings';
import { createHoverZoomController } from '../utils/hover-zoom';
import {
  applyCachedNightModeAtStart,
  syncNativeNightMode,
} from '../utils/native-night-mode';
import { getSettings, onSettingsChange } from '../utils/storage';
import {
  injectTranslateButtons,
  setTranslateDisplayMode,
} from '../utils/tweet-translator';

const AD_LABELS = new Set(['Ad', 'Promoted', '广告', 'プロモーション', 'Anuncio']);
const FOR_YOU_LABELS = ['For you', '为你推荐', 'おすすめ', 'Para ti'];
const FOLLOWING_LABELS = ['Following', '正在关注', 'フォロー中', 'Siguiendo'];

export default defineContentScript({
  matches: ['https://x.com/*', 'https://twitter.com/*'],
  runAt: 'document_start',

  main() {
    const root = document.documentElement;
    const darkMedia = window.matchMedia('(prefers-color-scheme: dark)');

    // Pre-align X's native `night_mode` cookie synchronously before X scripts boot
    const bootNightMode = applyCachedNightModeAtStart(darkMedia.matches);

    let currentSettings: MeliorSettings = structuredClone(DEFAULT_SETTINGS);
    let lastPath = window.location.pathname;
    let switchedFollowingForPath = '';
    let rafScheduled = false;
    const hoverZoom = createHoverZoomController();

    const refreshDocument = () => {
      applySettingsToDocument(
        root,
        currentSettings,
        darkMedia.matches,
        window.location.pathname,
      );
      hoverZoom.setEnabled(currentSettings.enabled && currentSettings.feed.hoverImageZoom);
    };

    // Apply defaults immediately at document_start to minimize FOUC
    refreshDocument();

    // Load persisted settings from chrome.storage.sync
    void getSettings().then((loaded) => {
      currentSettings = loaded;
      refreshDocument();
      syncNativeNightMode(currentSettings, darkMedia.matches, bootNightMode);
      scheduleDomPass();
    });

    // Live updates from Popup or other tabs
    onSettingsChange((next) => {
      currentSettings = next;
      refreshDocument();
      syncNativeNightMode(currentSettings, darkMedia.matches, bootNightMode);
      setTranslateDisplayMode(next.translate.displayMode);
      if (!next.enabled || !next.feed.hideAds) {
        clearHiddenAds();
      }
      if (!next.enabled || !next.translate.enabled) {
        injectTranslateButtons(false, next.translate.displayMode);
      }
      scheduleDomPass();
    });

    // Live updates when macOS / browser color scheme changes
    darkMedia.addEventListener('change', () => {
      if (currentSettings.theme.preset === 'auto') {
        refreshDocument();
        syncNativeNightMode(currentSettings, darkMedia.matches, bootNightMode);
      }
    });

    function clearHiddenAds() {
      document.querySelectorAll('[data-mx-hidden-ad="true"]').forEach((el) => {
        el.removeAttribute('data-mx-hidden-ad');
      });
    }

    function hidePromotedTweets() {
      if (!currentSettings.enabled || !currentSettings.feed.hideAds) return;

      const cells = document.querySelectorAll<HTMLElement>(
        '[data-testid="cellInnerDiv"]:not([data-mx-checked-ad="true"])',
      );

      for (const cell of cells) {
        // Fast check: X wraps promoted tweets with placementTracking
        if (cell.querySelector('[data-testid="placementTracking"]')) {
          cell.setAttribute('data-mx-hidden-ad', 'true');
          cell.setAttribute('data-mx-checked-ad', 'true');
          continue;
        }

        const article = cell.querySelector('article[data-testid="tweet"]');
        if (!article) continue;

        // Secondary check: exact standalone "Ad" / "Promoted" / "广告" badge span
        const spans = article.querySelectorAll('span');
        let isAd = false;
        for (const span of spans) {
          const text = span.textContent?.trim();
          if (text && AD_LABELS.has(text) && span.children.length === 0) {
            isAd = true;
            break;
          }
        }

        if (isAd) {
          cell.setAttribute('data-mx-hidden-ad', 'true');
        }
        cell.setAttribute('data-mx-checked-ad', 'true');
      }
    }

    function maybeSwitchHomeTab() {
      const targetMode = currentSettings.feed.defaultHomeTab;
      if (!currentSettings.enabled || targetMode === 'none') return;
      const path = window.location.pathname;
      if (path !== '/home' && path !== '/') return;
      if (switchedFollowingForPath === `${path}:${targetMode}`) return;

      const tabList = document.querySelector('[role="tablist"]');
      if (!tabList) return;

      const targetLabels = targetMode === 'forYou' ? FOR_YOU_LABELS : FOLLOWING_LABELS;
      const tabs = Array.from(tabList.querySelectorAll<HTMLElement>('[role="tab"]'));
      const targetTab = tabs.find((tab) => {
        const text = tab.textContent?.trim() ?? '';
        return targetLabels.some((label) => text === label);
      });

      if (!targetTab) return;

      switchedFollowingForPath = `${path}:${targetMode}`;
      if (targetTab.getAttribute('aria-selected') !== 'true') {
        targetTab.click();
      }
    }

    function checkRouteChange() {
      const nextPath = window.location.pathname;
      if (nextPath !== lastPath) {
        lastPath = nextPath;
        root.setAttribute('data-mx-route', detectRouteMode(nextPath));
        if (nextPath !== '/home' && nextPath !== '/') {
          switchedFollowingForPath = '';
        }
      }
    }

    function runDomPass() {
      rafScheduled = false;
      checkRouteChange();
      if (!currentSettings.enabled) return;
      hidePromotedTweets();
      maybeSwitchHomeTab();
      injectTranslateButtons(
        currentSettings.translate.enabled,
        currentSettings.translate.displayMode,
      );
    }

    function scheduleDomPass() {
      if (rafScheduled) return;
      rafScheduled = true;
      window.requestAnimationFrame(runDomPass);
    }

    // Observe SPA route and feed mutations once body exists
    const startObserver = () => {
      if (!document.body) {
        window.requestAnimationFrame(startObserver);
        return;
      }

      const observer = new MutationObserver(() => {
        scheduleDomPass();
      });

      observer.observe(document.body, {
        childList: true,
        subtree: true,
      });

      window.addEventListener('popstate', scheduleDomPass);
      scheduleDomPass();
    };

    startObserver();
  },
});
