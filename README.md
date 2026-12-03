<div align="center">

<img src="./src/public/icon/128.png" width="88" height="88" alt="Melior X Logo" />

# Melior X

**A calmer, sharper, better X (Twitter) — custom timeline width, curated themes, hover image zoom, and OpenAI-compatible AI translation.**

[![Manifest V3](https://img.shields.io/badge/Manifest-V3-1d9bf0?style=flat-square&logo=googlechrome&logoColor=white)](https://developer.chrome.com/docs/extensions/develop/migrate/what-is-mv3)
[![WXT](https://img.shields.io/badge/Built%20with-WXT-22c55e?style=flat-square)](https://wxt.dev)
[![Vue 3](https://img.shields.io/badge/Popup-Vue%203-42b883?style=flat-square&logo=vuedotjs&logoColor=white)](https://vuejs.org)
[![TypeScript](https://img.shields.io/badge/TypeScript-Strict-3178c6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![License: MIT](https://img.shields.io/badge/License-MIT-f59e0b?style=flat-square)](./LICENSE)

English · [简体中文](./README.zh-CN.md)

<br />

<img src="./docs/assets/hero-banner.png?v=2" alt="Melior X Hero Banner" width="100%" />

</div>

---

## ✨ Why Melior X?

Existing minimalist Twitter/X extensions strip away the right sidebar — **only to leave a giant empty void on the right**, and they rarely let you customize themes, read images comfortably, or translate foreign posts with your own LLM.

**Melior X** (*Melior* = Latin for *"Better"*) rethinks the X web experience from the ground up:

- **Zero wasted space** — Removes the right sidebar completely and lets you dial in your exact timeline width (`560px – 1100px`), symmetrically centered, while automatically stepping aside on split-view pages (`/messages`, `/settings`).
- **5 curated themes + native base sync** — Switch between **Pure Light**, **Warm Paper**, **Sage Green (Eye Care)**, **Charcoal**, and **OLED Black** (plus **Auto** OS sync). Automatically aligns X's native `night_mode` foundation so every card, search bar, and modal stays consistent.
- **Zero-click hover image zoom** — Hover any tweet photo to preview the high-res image; press `Space` to **pin** it, drag anywhere, and smoothly trackpad-pinch or scroll to zoom.
- **Immersive bilingual AI translation** — One-click line-by-line bilingual translation (plus bottom-card and translation-only modes) right beside every post, supporting **OpenAI, DeepSeek, OpenRouter, Ollama**, and any OpenAI-compatible `/chat/completions` endpoint.

---

## 🎨 5 Curated Themes + Auto Sync

<div align="center">
  <img src="./docs/assets/themes-showcase.png" alt="Melior X Curated Themes" width="100%" />
</div>

| Theme | Aesthetic | Best For |
| :--- | :--- | :--- |
| **Auto (Follow System)** | Syncs with macOS / OS appearance | Seamless day-to-night switching |
| **Pure Light** | Crisp `#FFFFFF` canvas, high contrast | Bright daytime reading |
| **Warm Paper** | Low-blue-light `#F7F3EB` warm cream | Long-form reading without eye strain |
| **Sage Green** | Calm `#E6EFE8` eye-care green tint | Ultra-relaxed extended reading |
| **Charcoal** | Calm `#16191F` soft dark slate | Everyday dark mode (softer than pure black) |
| **OLED Black** | True `#000000` canvas, subtle surfaces | OLED displays & late-night browsing |

---

## ⚡ Features

<div align="center">
  <img src="./docs/assets/features-showcase.png?v=2" alt="Melior X Core Features" width="100%" />
</div>

### 📐 Layout & Space
- **Adjustable Timeline Width**: Smooth slider (`560px – 1100px`) with quick preset ticks (`620 / 760 / 920 / 1080px`).
- **True Center Alignment**: Reclaims the right-hand blank space without breaking DMs or Settings.
- **Compact Left Navigation**: Collapse the left rail to a crisp `76px` icon bar or a slim `232px` rail, and hide noisy items (Grok, Premium, Verified Orgs, Creator Studio, Communities, etc.).

### 🔍 Hover Image Zoom & Pin
- Automatically upgrades X media thumbnails to high-resolution (`name=large`).
- Smart left/right viewport placement so previews never get clipped off-screen.
- **Shortcuts when previewing**:
  - `Space` or `P` — Pin / unpin the preview on screen
  - **Drag** — Move pinned image anywhere
  - **Trackpad pinch / scroll** or `+` / `-` / `0` — Smooth cursor-anchored zoom (`50% – 300%`)
  - `Esc` or **Double-click** — Close

### 🤖 OpenAI-Compatible AI Translation
- Minimal translate icon injected next to each post's `...` menu.
- **3 switchable display modes** (live-rerendered without extra API calls):
  - **Bilingual (Default)** — Immersive line-by-line / paragraph-by-paragraph translation right beneath each original line, translated in a single batched LLM request.
  - **Bottom Card** — Clean theme-aware summary card below the post.
  - **Replace** — Displays clean translated text only, one click to restore original.
- **Privacy-first**: Your API Key is stored **strictly locally** in `chrome.storage.local` — never synced to the cloud and never sent anywhere except your configured endpoint.

| Provider Preset | Default Base URL | Example Model |
| :--- | :--- | :--- |
| **OpenAI** | `https://api.openai.com/v1` | `gpt-4o-mini` |
| **DeepSeek** | `https://api.deepseek.com/v1` | `deepseek-chat` |
| **OpenRouter** | `https://openrouter.ai/api/v1` | `openai/gpt-4o-mini` |
| **Ollama (Local)** | `http://localhost:11434/v1` | `qwen2.5:7b` |
| **Any Custom Proxy** | `https://your-endpoint/v1` | Any compatible model ID |

### 🧹 Feed Declutter
- Choose your default home tab (**For you** / **Following** / **Native**).
- Toggle off **View counts**, **Like / Retweet / Reply numbers**, and **Promoted / Ad posts** without breaking X's virtual scroll.
- One-click master switch to pause all customizations instantly.

---

## 🚀 Quick Start

### Option 1: Build & Load Unpacked (Chrome / Edge / Arc / Brave)

```bash
git clone https://github.com/imelonkid/melior-x.git
cd melior-x
pnpm install
pnpm build
```

1. Open `chrome://extensions/` in your browser.
2. Enable **Developer mode** (top-right toggle).
3. Click **Load unpacked** and select `.output/chrome-mv3`.
4. Open [x.com](https://x.com) and click the **Melior X** toolbar icon to customize live — no page refresh needed.

### Option 2: Local Development (HMR)

```bash
pnpm dev           # Chrome MV3 dev server with auto-reload
pnpm dev:firefox   # Firefox dev server
pnpm typecheck     # TypeScript strict check
pnpm zip           # Package store-ready .zip archive
```

---

## 🛠️ Tech Stack

- **Framework**: [WXT](https://wxt.dev) (Vite-native Manifest V3)
- **Popup UI**: Vue 3 + TypeScript (`strict`), adaptive CSS variable theming
- **Content Script**: Zero-framework vanilla TypeScript + `document_start` CSS engine (no FOUC, minimal footprint)
- **Background Worker**: Lightweight MV3 service worker proxying OpenAI-compatible translation requests with in-memory LRU caching

---

## 🤝 Contributing

Issues, feature ideas, and pull requests are welcome! If X ships a DOM layout update that breaks a selector, please open an issue with a screenshot and we'll patch it fast.

## 📄 License

[MIT](./LICENSE) © 2026 [imelonkid](https://github.com/imelonkid)
