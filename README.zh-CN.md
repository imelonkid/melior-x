<div align="center">

<img src="./src/public/icon/128.png" width="88" height="88" alt="Melior X Logo" />

# Melior X

**更克制、更清晰、更好用的 X (Twitter) 浏览器扩展 —— 自定义时间线宽度、多套护眼主题、悬停高清大图缩放与 OpenAI 兼容大模型一键翻译。**

[![Manifest V3](https://img.shields.io/badge/Manifest-V3-1d9bf0?style=flat-square&logo=googlechrome&logoColor=white)](https://developer.chrome.com/docs/extensions/develop/migrate/what-is-mv3)
[![WXT](https://img.shields.io/badge/Built%20with-WXT-22c55e?style=flat-square)](https://wxt.dev)
[![Vue 3](https://img.shields.io/badge/Popup-Vue%203-42b883?style=flat-square&logo=vuedotjs&logoColor=white)](https://vuejs.org)
[![TypeScript](https://img.shields.io/badge/TypeScript-Strict-3178c6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![License: MIT](https://img.shields.io/badge/License-MIT-f59e0b?style=flat-square)](./LICENSE)

[English](./README.md) · 简体中文

<br />

<img src="./docs/assets/hero-banner.png?v=2" alt="Melior X 主宣传图" width="100%" />

</div>

---

## ✨ 为什么做 Melior X？

市面上常见的极简 Twitter/X 插件虽然能隐藏右侧趋势栏，但**往往会在右侧留出一大片空白浪费屏幕**，而且缺乏真正好用的深色/护眼主题、看图体验与 AI 翻译能力。

**Melior X**（*Melior* 在拉丁语中意为「更好」）专注于把刷 X 的每一处高频体验打磨到极致：

- **彻底告别右侧大留白** —— 移除右侧栏占位，主内容区宽度支持 `560px – 1100px` 自由调节并真正水平居中，同时自动避让私信（`/messages`）与设置页（`/settings`）。
- **5 套精调护眼主题 + 原生底座同步** —— 支持 **Pure Light（极简白）**、**Warm Paper（暖纸微黄）**、**Sage Green（清润豆沙绿护眼）**、**Charcoal（柔暗灰）**、**OLED Black（纯黑）** 及 **跟随系统**，自动同步 X 原生 `night_mode` 底座确保全局无漏色，插件弹窗 UI 同步跟随变色。
- **悬停图片高清放大 & 固定缩放** —— 鼠标悬停推文图片自动预览高清大图，按 `Space` 即可钉在屏幕上随意拖拽、触控板双指/滚轮丝滑缩放。
- **沉浸式双语对照大模型翻译** —— 每条推文右上角极简翻译按钮，支持 **逐行双语对照 / 底部卡片 / 仅看译文** 三种排版实时切换，兼容 **OpenAI / DeepSeek / OpenRouter / 本地 Ollama** 及任意 `/chat/completions` 接口。

---

## 🎨 5 套内置主题 + 跟随系统

<div align="center">
  <img src="./docs/assets/themes-showcase.png" alt="Melior X 多主题展示" width="100%" />
</div>

| 主题 | 视觉风格 | 适用场景 |
| :--- | :--- | :--- |
| **跟随系统 (Auto)** | 自动同步 macOS / 系统深浅色 | 白天夜晚无感切换 |
| **Pure Light** | 纯净 `#FFFFFF` 高对比浅色 | 日间明亮环境阅读 |
| **Warm Paper** | 低蓝光 `#F7F3EB` 温润暖纸底 | 长时间深度阅读更护眼 |
| **Sage Green** | 清润 `#E6EFE8` 豆沙绿护眼底 | 长时间刷帖舒缓视觉疲劳 |
| **Charcoal** | 柔和 `#16191F` 现代暗灰 | 比纯黑更舒适的日常暗黑 |
| **OLED Black** | 极致 `#000000` 纯黑深色 | OLED 屏幕与夜间专注浏览 |

---

## ⚡ 核心功能

<div align="center">
  <img src="./docs/assets/features-showcase.png?v=2" alt="Melior X 核心功能" width="100%" />
</div>

### 📐 布局与空间重构
- **主内容宽度调节**：带快捷刻度的丝滑滑块（`560px – 1100px`），一键切换 `620 / 760 / 920 / 1080px`。
- **左侧导航精简**：支持收窄为 `76px` 纯图标窄栏或 `232px` 紧凑展开栏，按需隐藏 Grok、Premium、认证机构、创作者中心、社区等入口。
- **智能页面避让**：宽屏规则仅作用于时间线和详情页，不破坏原生双栏页面。

### 🔍 悬停高清看图与固定缩放
- 自动将 X 缩略图升级为高清原图（`name=large`），并智能计算左右可用空间防止出屏截断。
- **快捷交互**：
  - `Space` / `P` — 将预览大图固定（Pin）在屏幕上
  - **左键拖拽** — 随意移动固定大图位置
  - **触控板双指捏合 / 滚轮** 或 `+` / `-` / `0` — 以鼠标位置为锚点平滑缩放（`50% – 300%`）
  - `Esc` 或 **双击图片** — 快速关闭

### 🤖 OpenAI 兼容大模型推文翻译
- 每条推文右上角 `...` 旁注入轻量翻译图标，单次请求完成整贴分段对齐翻译。
- **支持 3 种译文样式实时切换**（已翻译推文切换样式无需重复请求）：
  - **双语对照（默认）** —— 在每一行/段原文正下方紧跟对应译文，长推阅读一目了然
  - **底部卡片** —— 在推文末尾展示圆角浅底译文卡片
  - **仅译文** —— 直接替换为纯净译文，点按钮随时还原原文
- 内置 200 条内存缓存，同一推文反复展开/收起不重复消耗 Token。
- **隐私安全**：API Key **仅保存在本机浏览器 `chrome.storage.local`**，不跨设备同步，只直连你配置的模型接口。

| 内置服务商预设 | 默认 Base URL | 推荐模型示例 |
| :--- | :--- | :--- |
| **OpenAI** | `https://api.openai.com/v1` | `gpt-4o-mini` |
| **DeepSeek** | `https://api.deepseek.com/v1` | `deepseek-chat` |
| **OpenRouter** | `https://openrouter.ai/api/v1` | `openai/gpt-4o-mini` |
| **Ollama（本地）** | `http://localhost:11434/v1` | `qwen2.5:7b` |
| **自定义兼容接口** | `https://your-endpoint/v1` | 任意 OpenAI 兼容模型 |

### 🧹 信息流降噪
- 自定义首页默认标签页：**For you** / **Following** / **原生**。
- 独立开关隐藏 **浏览量 (Views)**、**互动计数**、**推广与广告推文**。
- 顶部一键总开关，随时暂停或恢复所有改动。

---

## 🚀 快速安装与本地开发

### 源码构建并在 Chrome / Edge / Arc 中加载

```bash
git clone https://github.com/imelonkid/melior-x.git
cd melior-x
pnpm install
pnpm build
```

1. 浏览器地址栏打开 `chrome://extensions/`
2. 开启右上角 **开发者模式**
3. 点击 **加载已解压的扩展程序**，选择 `.output/chrome-mv3` 目录
4. 打开 [x.com](https://x.com)，点击工具栏上的 **Melior X** 图标即可实时调节，无需刷新页面

### 开发与打包命令

```bash
pnpm dev           # 启动 Chrome 热更新开发模式
pnpm dev:firefox   # 启动 Firefox 开发模式
pnpm typecheck     # TypeScript 严格类型检查
pnpm zip           # 生成可上传插件商店的 .zip 压缩包
```

---

## 📄 开源协议

[MIT](./LICENSE) © 2026 [imelonkid](https://github.com/imelonkid)
