# Melior X

浏览器扩展（Manifest V3），用于自定义 X (Twitter) 的页面布局、主内容区域宽度、多主题配色与信息流降噪。

## 边界（强制）

- 本项目为纯客户端浏览器扩展，不包含服务端代码、主机部署脚本或任何服务器/内网坐标信息。
- 仅使用最小必要浏览器权限（`storage`），仅在 `x.com` / `twitter.com` 注入内容脚本，不采集、不上传任何用户数据。
- CSS 选择器严禁硬编码 X 的随机混淆类名（如 `.r-1ye8kvj`），优先使用 `data-testid`、`role`、`href` 及语义内联颜色匹配。

## 技术栈

- **框架**：WXT (Manifest V3, Vite)
- **Popup UI**：Vue 3 + TypeScript (`strict`)
- **Content Script**：原生 TypeScript + CSS 变量引擎（零框架运行时注入，保证首屏性能与防闪烁）

## 常用命令

```bash
pnpm install        # 安装依赖并生成 .wxt 类型
pnpm dev            # 启动 Chrome 开发模式（自动热重载）
pnpm build          # 构建 Chrome 生产包 (.output/chrome-mv3)
pnpm zip            # 打包可上传商店的压缩包
pnpm typecheck      # TypeScript 类型检查
```
