# 实时噪声雷达 / shut_up

帮助在共享安静空间中自我约束音量、尊重他人、提升学习效率的浏览器端应用。主要面向自习室、图书馆等学生与学习者使用。

## 项目概览 | Overview

- 中文名：实时噪声雷达
- 英文名：shut_up
- 目标价值：提醒注意自己的音量，尊重他人，营造安静自习环境
- 主要受众：自习室、图书馆等共享安静空间的学生与学习者
- 项目状态：Beta（活跃迭代中，计划公开发布）
- 技术栈：React + TypeScript + Vite + Tailwind CSS（SPA，前端本地处理）
- 主要模式：Solo 模式（面向个人自用），后续可拓展为 Room 模式

## 核心特性 | Key Features

- 实时噪声雷达：采集麦克风输入并进行可视化与分贝阈值监测
- 噪声分类与阈值：围绕常见声音类别（人声、键盘、脚步、电话铃声、开关门等）设置独立阈值与开关
- 会话统计与历史记录：记录检测历史、超阈次数、平均音量、主导噪声类型等，并支持报告生成与数据导出/导入
- 语音识别与回应：可选语音识别，触发后生成轻松幽默的“讽刺回复”（带强度级别）
- 可视化组件：波形可视化与基础雷达视图，辅助自主调节
- 本地偏好与隐私：设置与历史全部存储在浏览器 `localStorage`，不上传数据

## 主要页面 | Main Pages

- `Dashboard`：实时监控、快速查看会话统计与最近记录
- `Settings`：音源选择、灵敏度、采样率、刷新频率、FFT、阈值、冷却时间、语言等配置
- `Sound Management`：按类别启用/停用、查看与筛选历史记录、导出/导入数据

## 运行与构建 | Run & Build

- 先决条件：Node.js >= 16（建议 >= 18），现代桌面浏览器（建议 Chrome / Edge 最新版）
- 本地开发：
  - `npm install`
  - `npm run dev`
- 生产构建与本地预览：
  - `npm run build`
  - `npm run preview`
- 代码检查：
  - `npm run lint`
- 环境变量：当前版本不需要配置任何后端或 API Key

## 部署 | Deployment

- 单页应用（SPA）部署，适配 Vercel：
  - `vercel.json` 使用重写规则 `{"rewrites":[{"source":"/(.*)","destination":"/index.html"}]}` 以确保路由正常
  - 可直接将 `dist/` 作为静态资源部署
- 其他静态托管（如 Netlify、GitHub Pages）同样适用，需配置 SPA 路由回退到 `index.html`

## 隐私与伦理 | Privacy & Ethics

- 所有数据均存储于本地浏览器 `localStorage`，不上传至服务器
- 需要麦克风权限，仅用于实时分析与本地可视化
- “讽刺回复”仅用于幽默与自我调节，请理性使用，避免人身攻击或冲突升级
- 项目旨在倡导自我约束与相互尊重，不鼓励对他人进行公开指责

## 使用指引 | Usage Tips

- 启动应用并允许麦克风权限
- 在 `Settings` 中调整：
  - `sensitivity`（灵敏度）、`globalVolumeThreshold`（总体音量阈值）
  - 每类声音的 `threshold` 与是否启用
  - `cooldownPeriod`（冷却期）以避免过度提醒
  - `responseIntensity`（回复强度）与 `language`
- 在 `Dashboard` 查看实时波形与检测状态；需要时，在 `Sound Management` 查看与筛选历史记录、导出/导入数据

## 架构与目录 | Architecture & Structure

- 前端 SPA，基于 `React + TypeScript + Vite`
- 样式采用 `Tailwind CSS`
- 路由：`react-router-dom`
- 关键源码：
  - `src/pages/Dashboard.tsx`、`Settings.tsx`、`SoundManagement.tsx`
  - `src/components/WaveformVisualizer.tsx`（波形可视化）
  - `src/utils/audioProcessor.ts`（音频处理）
  - `src/utils/speechRecognition.ts`（语音识别集成）
  - `src/utils/sarcasticResponses.ts`（讽刺回复文案）
  - `src/utils/storage.ts`（本地存储、会话统计与历史记录管理）

## 已知限制 | Known Limitations

- 浏览器兼容以桌面 Chrome/Edge 为主，Safari 需较新版本且可能存在 Web Audio 接口差异
- 声音分类为启发式与规则驱动，准确率随设备与环境变化
- 移动端支持有限；长时间运行可能受设备功耗与浏览器策略影响

## 路线图 | Roadmap

- Room 模式（公共空间协作提醒与统计）
- 更丰富的噪声类型识别与机器学习增强
- PWA 支持与移动端优化
- 更细化的隐私控制（如选择性持久化、匿名化导出）
- 多语言完善与文案本地化

## 常见问题 | FAQ

- 麦克风无法使用？
  - 确认浏览器已授权麦克风；在系统设置中允许访问；若在企业/校园设备上可能有额外限制
- 检测不稳定或延迟高？
  - 降低 `updateFrequency` 与 `fftSize`；调整 `sensitivity`；使用有线麦克风或更安静环境
- 数据会上传吗？
  - 不会。当前版本所有数据仅存储在本地 `localStorage`
- 可以导出/导入数据吗？
  - 可以。进入 `Sound Management` 执行数据导出与导入

## 贡献 | Contributing

- 欢迎提交 Issue 与 Pull Request
- 代码规范：TypeScript + ESLint（可运行 `npm run lint`）
- 建议遵循简洁的分支策略（`feature/*` / `fix/*`）与清晰的提交说明

## 许可协议 | License

- MIT License

---

## English Overview

- Name: shut_up (Chinese: 实时噪声雷达)
- Purpose: Help people self-regulate volume and respect others
- Audience: Students in shared quiet spaces (study rooms, libraries)
- Status: Beta (actively evolving, planned public release)
- Stack: React + TypeScript + Vite + Tailwind CSS (SPA, browser-only processing)
- Primary Mode: Solo mode (personal use), room mode planned

## Features

- Real-time noise radar: monitor microphone input, visualize waveform, and check against thresholds
- Category thresholds: per-sound-type toggles and limits (voice, keyboard, footsteps, phone rings, door slam)
- Session stats & history: detection logs, exceedance counts, average dB, dominant type, reports, import/export
- Speech recognition & responses: optional witty/sarcastic responses with intensity levels
- Visualization: waveform/radar views for better self-regulation
- Local privacy: settings and data stored in browser `localStorage`, no uploads

## Run & Build

- Prerequisites: Node.js >= 16 (>= 18 recommended), modern desktop browsers
- Dev: `npm install` → `npm run dev`
- Build & preview: `npm run build` → `npm run preview`
- Lint: `npm run lint`
- Env: No environment variables required

## Deploy

- SPA-friendly deployment (Vercel-ready)
- `vercel.json` rewrites all routes to `index.html`
- Static hosting of `dist/` works on Netlify/GitHub Pages with SPA fallback to `index.html`

## Privacy & Ethics

- All data stays in the browser (`localStorage`), not uploaded
- Requires microphone permission
- Sarcastic responses are intended for humor and self-regulation; do not escalate conflicts
- The project advocates respect and self-restraint, not public shaming

## Structure

- Pages: `Dashboard`, `Settings`, `SoundManagement`
- Components: `WaveformVisualizer`
- Utils: `audioProcessor`, `speechRecognition`, `sarcasticResponses`, `storage`

## Known Limitations

- Best on Chrome/Edge desktop; Safari support depends on modern Web Audio APIs
- Classification is heuristic; accuracy varies by device and environment
- Mobile support limited; long sessions may be affected by device power policies

## Roadmap

- Room mode, improved classification/ML, PWA/mobile, granular privacy, i18n

## FAQ

- Microphone issues: grant browser/system permission; consider device restrictions
- Instability/latency: tune `updateFrequency`, `fftSize`, `sensitivity`; prefer wired mics
- Data uploads: none; browser-only `localStorage`
- Import/export: available in `SoundManagement`

## Contributing

- PRs and issues welcome
- TypeScript + ESLint (`npm run lint`)
- Use clear branches and commit messages

## License

- MIT License