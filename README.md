# SYNTHESIS · 合成纪元

一款从零设计的有机合成网页游戏：世界失去了气味与形状，你用一条条新键把它唤醒。

[立即游玩](https://louislu010.github.io/organic-odyssey/)

## 开始

需要 Node.js 22.12+。

```sh
npm ci
npm run dev -- --port 4173
```

打开 `http://127.0.0.1:4173`。游戏纯前端运行，字体和场景素材均保存在项目中，不需要 API 密钥、账号或后端。

## 怎么玩

1. 观察左侧目标和右侧当前官能团，选一张反应卡。
2. 点击「启动反应」；光标进入绿色能量窗口时，点击「锁定能量」或按 `Space`。
3. 中央亮区给出完美成键与连击奖励。需要时开启「稳定辅助」。
4. 继续合成目标分子，唤醒场景并进入下一章。
5. 错误路线可以回退；已经发现的分子永久保留。路径回放不会改变得分或存档。

快捷键：`1`–`4` 选卡，`Space` 启动或锁定，`Esc` 取消 / 关闭 / 结束回放。
拖动分子旋转，滚轮缩放，点击原子或下方元素标签查看说明。音效默认关闭，顶部可开启。

## 内容

- 四章冒险：夏日果园、甜梦温室、冬青花园、成环的宇宙。
- 16 种完整价键分子、7 类反应、支路发现、分子搜索与图鉴。
- 独立自由实验、合成路径回放、回退、重试、最佳记录和自动存档。
- 桌面与手机布局、键盘支持、减少动态效果、无 WebGL 时的可玩结构式视图。
- 实时 Three.js 分子渲染；能量操作与结果弹窗时暂停持续渲染，降低设备负担。

化学内容是官能团层面的教学简化。能量条、速度和得分不是实验参数；3D 坐标不表示量化计算后的真实构象。Diels–Alder 章节用理想化反应说明 [4+2] 成环。气味场景为艺术想象。

## 验证

```sh
npm test
npm run test:coverage
npx playwright install chromium
npm run test:e2e
npm run build
```

核心测试覆盖全部章节、反应分支、能量边界、得分、回退、独立存档和损坏恢复；分子数据逐一检查分子式、价键和连通性。
浏览器测试验证四章连续通关、刷新持久化、键盘、计时失败与重试、回放、移动端、搜索及 WebGL 降级。

## GitHub Pages

推送到 `main` 后，`.github/workflows/deploy.yml` 自动安装依赖、检查测试覆盖率、构建并部署到 GitHub Pages。仓库的 Pages 来源需设为 **GitHub Actions**。

部署路径由 Pages 自动提供，图片、字体和脚本均支持仓库子目录。在本地验证同样的生产路径：

```sh
PAGES_BASE_PATH=/organic-odyssey/ npm run build
PAGES_BASE_PATH=/organic-odyssey/ npm run preview -- --port 4174
PLAYWRIGHT_BASE_URL=http://127.0.0.1:4174/organic-odyssey/ npm run test:e2e
```

## 目录

- `src/game/`：分子数据、纯函数反应引擎、存档和音效。
- `src/components/`：3D 场景、任务与路径面板、反应台、能量控制、结果、图鉴与记忆。
- `public/art/`：四个场景的生产素材。
- `public/fonts/`：本地字体及 OFL 许可证。
- `output/imagegen/`：概念原图、场景原图与完整提示词。
- `DESIGN.md`：设计系统、首屏文案、已记录的化学纠正与响应式差异。

视觉素材使用用户指定的 `gpt-image-2.6-sunburst`，通过指定服务生成。密钥没有保存到项目，运行时没有模型 API 调用。生成 CLI 与服务返回格式不一致时，以直接 HTTP 下载兼容 URL 响应。

技术栈：React、TypeScript、Vite、Three.js、Lucide、Vitest、Playwright。
