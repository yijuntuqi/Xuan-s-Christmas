# Photo Christmas Tree Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 发布一个界面精简、保留手势互动、能静态加载全部年度照片的 Netlify 圣诞树网站。

**Architecture:** 用构建脚本把源码、本地依赖和照片复制到 `dist/`，同时生成缩略图及静态照片清单。前端继续复用现有 Three.js/MediaPipe 模块，仅精简可见 UI、调整启动回退逻辑和照片数据来源。

**Tech Stack:** 原生 HTML/CSS/JavaScript、Three.js r160、MediaPipe、Node.js、sharp、Netlify。

**Spec:** `docs/superpowers/specs/2026-12-08-photo-christmas-tree-design.md`

## Global Constraints

- 开启前仅「圣诞快乐」和「开启」；开启后常态仅左上品牌、左侧题字和树。
- 隐藏摄像头界面但保留手势识别；权限失败必须回退到鼠标/触摸。
- 原图放在 `photos/` 并提交；浏览器树上加载缩略图，大图加载原图。
- 不新增测试文件、背景音乐、时间线或照片上传界面。

## Review Focus

- 拒绝摄像头权限：仍应进入照片漫游；由 Task 2 的真实浏览器回退检查覆盖。
- 中文或同名不同扩展名照片：不得遗漏或覆盖；由 Task 1 的临时示例构建检查覆盖。
- 空 `photos/`：构建和页面应正常，不报错；由 Task 1 的空目录构建检查覆盖。
- 不支持格式：构建应指出具体文件；由 Task 1 的格式检查覆盖。
- 大量原图：不得作为树上纹理直接下载；由 Task 3 的网络资源检查覆盖。

---

### Task 1: 静态照片与缩略图构建

**Files:**
- Create: `scripts/build.mjs`, `photos/.gitkeep`, `netlify.toml`
- Modify: `package.json`, `server.js`, `.gitignore`

**Interfaces:**
- Produces: `npm run build` 生成 `dist/photos/manifest.json`，结构为 `{ photos: [{ name, url, fullUrl }] }`。
- Produces: `dist/` 包含页面源码、vendor、手势模型、缩略图和原图。
- Consumes: `photos/` 中顶层 JPG/JPEG/PNG/WEBP/AVIF/GIF 原图。

- [ ] **Step 1: 检查空照片目录的当前基线**

Run: `npm run build`
Expected: 当前没有 build 脚本而失败，确认需要新增构建入口。

- [ ] **Step 2: 实现构建和部署配置**

添加 `sharp` 开发依赖及 `build`/`prestart` 脚本。构建脚本按文件名自然排序，输出 1024px 以内的 WebP 缩略图，使用相对路径哈希避免同名覆盖；原图复制到 `dist/photos/original/`，并复制运行所需静态文件。`server.js` 改为服务 `dist/`，移除不再使用的根目录扫描 API；`netlify.toml` 使用 `npm run build` 和 `dist`；`dist/` 加入 `.gitignore`。

- [ ] **Step 3: 验证空目录、中文名和同名文件构建**

Run: `npm install && npm run build`
Expected: 空目录构建成功，清单为空。临时从 `preview.png` 生成中文名及同名不同扩展名示例，重复构建，确认每项都有独立 `url`/`fullUrl`，再删除临时示例并重新构建。

- [ ] **Step 4: 验证静态服务**

Run: `npm start`，再请求 `/`、`/photos/manifest.json`、Three.js 和手势模型。
Expected: 均返回 HTTP 200，空清单结构正确。

### Task 2: 精简界面并保留完整互动

**Files:**
- Modify: `index.html`, `styles.css`, `app.js`, `main.js`, `store.js`

**Interfaces:**
- Consumes: Task 1 的 `manifest.json` 和 `addPhoto(src, caption, fullSrc)` 数据。
- Produces: `addPhoto(src, caption, fullSrc)` 返回含 `src`、`fullSrc`、`caption` 的照片记录；大图使用 `fullSrc || src`。

- [ ] **Step 1: 确认现有真实启动基线**

Run: `npm start` 并打开 `http://127.0.0.1:5173`。
Expected: 原版仍能启动；记录开启页、摄像头授权和漫游的现有行为作为对照。

- [ ] **Step 2: 精简 HTML/CSS 和事件绑定**

从开启页移除除标题、「开启」外的可见内容；从常态页移除顶栏右侧、手势提示、底部 dock、欢迎卡和相册/训练/净屏界面。保留隐藏的视频与手势识别所需 canvas，以及题字、照片查看器、OK 心愿文案。删除失效事件绑定，隐藏训练师动态面板；保留手势主循环和鼠标/触摸 OrbitControls。

- [ ] **Step 3: 接入静态清单和摄像头回退**

`loadLocalPhotos()` 改为读取 `./photos/manifest.json`，把 `fullUrl` 传给 `addPhoto`。`addPhoto` 保持旧调用兼容，查看器优先加载原图。「开启」等待模型并请求摄像头；模型或摄像头失败时进入无摄像头漫游，不让开场页卡死。

- [ ] **Step 4: 运行语法和构建检查**

Run: `node --check app.js && node --check main.js && npm run build`
Expected: 全部通过。

- [ ] **Step 5: 验证真实页面行为**

用临时示例照片启动页面，分别验证允许和拒绝摄像头：可见元素符合规格；允许时握拳、张开、旋掌、OK 手势有效；拒绝时拖拽、缩放和触摸有效；树上请求缩略图，放大请求原图。验证后删除临时示例并重新构建。

### Task 3: 文档、完整验收与公开发布

**Files:**
- Modify: `README.md`, `HOW-TO-PUBLISH.md`, `docs/superpowers/specs/2026-12-08-photo-christmas-tree-design.md`（仅验收结果需要补充时）

**Interfaces:**
- Consumes: Task 1 的构建命令和 Task 2 的最终交互。
- Produces: GitHub 仓库和公开 Netlify 链接。

- [ ] **Step 1: 更新使用说明**

说明 `npm install`、照片放置、文件名排序、`npm run build`、本地运行、摄像头回退和 Netlify 部署；删除旧的根目录扫描、无需安装依赖及可见训练师操作说明。

- [ ] **Step 2: 做最终回归和隐私检查**

Run: `npm run build`、`node --check`、本地 HTTP 和浏览器完整流程；检查 `git status` 与待提交清单。
Expected: 页面和互动通过；`dist/`、日志和临时示例未进入提交，`photos/` 中仅有用户明确要公开的原图。

- [ ] **Step 3: 配置远程并提交推送**

将原作者仓库保留为 `upstream`，用户仓库设为 `origin`；提交本次代码及用户已放入 `photos/` 的照片并推送 `main`。推送前再次展示照片文件清单，若用户尚未添加照片则明确说明发布的是空相册版本。

- [ ] **Step 4: 部署 Netlify 并验证公开链接**

使用用户授权的 Netlify 账号创建/关联站点，执行生产部署。用公开 HTTPS 地址验证首页、静态清单、缩略图、原图、模型和摄像头权限流程，交付最终链接。

- [ ] **Step 5: 清理运行产物**

停止本地开发服务器，删除仅用于验证的临时文件；保留用户照片、源码和必要配置，确认 `git status` 只显示预期状态。
