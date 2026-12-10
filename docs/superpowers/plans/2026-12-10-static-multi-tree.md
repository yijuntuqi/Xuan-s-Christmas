# 静态多圣诞树 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 把单一照片圣诞树改造成通过随机链接访问、照片和文案完全独立的多棵静态圣诞树。

**Architecture:** 构建脚本从 `photos/trees/<treeId>/` 生成每棵树独立的 HTML 入口、manifest、缩略图和原图。浏览器由 `tree-loader.js` 解析 `/t/<treeId>/` 并加载单树数据，现有 Three.js 与手势代码继续负责展示；首页、404 和私人树入口均为静态文件。

**Tech Stack:** Node.js 22、原生 JavaScript、Three.js、Sharp、esbuild、Netlify 静态托管。

**Spec:** `docs/superpowers/specs/2026-12-10-static-multi-tree-design.md`

## Global Constraints

- 不引入 Supabase、数据库、账号体系、服务端上传、Netlify Functions、前端框架或新的运行时依赖。
- 树标识为 32 位小写十六进制随机字符，路由为 `/t/<treeId>/`，不提供全局作品列表。
- 首页不展示私人照片，不加载摄像头、Three.js、MediaPipe 或私人 manifest。
- 每棵树独立配置称呼、品牌题字、开启页文案和祝福语；配置只作为纯文本插入。
- 保留现有手势、捏合取放照片、比耶祝福、鼠标和触摸行为，不调整手势参数或视觉主题。
- 静态资源使用以 `/` 开头的 URL；`dist/` 不提交，私人仓库设置由用户在 GitHub 完成。
- 项目原无测试套件，不新增测试文件或测试脚手架；使用内联 Node 断言、真实构建、HTTP 请求和浏览器交互验收。
- 提交信息使用 Conventional Commits 和中文摘要；只有用户明确要求提交时才执行计划中的 commit 步骤。

## Review Focus

- 非法、带路径穿越字符或大小写不符合约定的树标识：必须拒绝且不能读取 `dist/` 外文件；由 Task 3 的 HTTP 断言覆盖。
- 缺字段、字段类型错误、空祝福列表和不支持的图片：必须指出具体树与字段并终止构建；由 Task 1 的临时坏配置断言覆盖。
- 空照片树和只有一条祝福的树：允许空相册且不能出现随机取模异常；分别由 Task 1、Task 2 覆盖。
- 同一浏览器访问多棵树：题字和欢迎状态不能串树，异步 manifest 失败不能启动摄像头；由 Task 2 覆盖。
- 深链接刷新、资源路径和部署后差异：不能只在首页跳转时正常；由 Task 3 的本地 HTTP 与 Task 4 的 Netlify 验收覆盖。

---

### Task 1: 多树目录校验与静态构建

**Files:**
- Modify: `scripts/build.mjs`
- Create: `photos/trees/<XUAN_TREE_ID>/config.json`
- Move: `photos/*.{jpg,jpeg,png,webp,avif,gif}` → `photos/trees/<XUAN_TREE_ID>/`
- Reference: `index.html`

**Interfaces:**
- Consumes: 当前 `photos/` 图片和 `app.js` 中的 20 条祝福，以及现有单页 HTML。
- Produces: 每棵树一份 `dist/trees/<treeId>/manifest.json`，结构为 `{ config, photos }`；`photos` 项为 `{ name, url, fullUrl }`，URL 全部以 `/trees/<treeId>/` 开头。每棵树入口为 `dist/t/<treeId>/index.html`。

- [ ] **Step 1: 建立会失败的构建产物断言**

先运行当前 `npm run build`，再用内联 Node 断言 `dist/trees` 和 `dist/t` 均存在。预期断言失败，因为旧构建只生成 `dist/photos/manifest.json`。

- [ ] **Step 2: 生成并记录当前树标识**

运行：

```bash
node -e "console.log(require('node:crypto').randomBytes(16).toString('hex'))"
```

将输出记为 `<XUAN_TREE_ID>`，后续路径和验收统一使用该值，不使用姓名作为目录名。

- [ ] **Step 3: 迁移当前照片和文案**

把当前图片移动到 `photos/trees/<XUAN_TREE_ID>/`，创建符合设计的 `config.json`。保留 XUAN、宝纸、2026、当前开启页文案和全部 20 条祝福，不保留旧根目录图片副本。

- [ ] **Step 4: 实现逐树校验和构建**

在 `scripts/build.mjs` 中读取 `photos/trees/` 的直接子目录：校验 `^[a-f0-9]{32}$`、必填配置、祝福结构、图片扩展名；逐树生成绝对资源 URL、WebP 缩略图、原图、manifest 和 HTML 入口。构建日志逐树输出照片数，不写全站树列表，不再生成旧的单一照片 manifest。

HTML 入口以当前 `index.html` 为模板，本任务不改它的运行时逻辑；旧首页的兼容不是本任务交付物。

- [ ] **Step 5: 验证有效树、空树和坏输入**

运行 `npm run build`，用内联 Node 断言当前 manifest 的照片数与源图片数一致、所有 URL 以当前树路径开头、对应 HTML 和缩略图存在。

再临时添加一棵空照片树，断言可构建且 `photos: []`；分别用临时无效目录名、缺少 `recipient`、空 `wishes` 和不支持文件验证构建失败信息包含树标识及具体原因。每次恢复有效状态并删除临时树。

- [ ] **Step 6: 提交本任务（需用户明确要求）**

```bash
git add -- scripts/build.mjs photos
git commit -m "feat: 支持静态多圣诞树构建"
```

### Task 2: 单树数据加载与个性化运行时

**Files:**
- Rename: `index.html` → `tree.html`
- Create: `tree-loader.js`
- Modify: `app.js`
- Modify: `scripts/build.mjs`
- Modify: `main.js:594-595`

**Interfaces:**
- Consumes: Task 1 的 `{ config, photos }` manifest 和 `dist/t/<treeId>/index.html`。
- Produces: `loadCurrentTree(): Promise<{ id: string, config: object, photos: Array<{name:string,url:string,fullUrl:string}> }>`；仅接受当前路径匹配 `^/t/([a-f0-9]{32})/?$` 的页面。

- [ ] **Step 1: 建立会失败的路由与配置断言**

用浏览器打开当前有效 `/t/<XUAN_TREE_ID>/`。预期页面仍请求旧的相对 `photos/manifest.json`，文案也还是 HTML 默认值；记录该失败作为本任务改造前基线。

- [ ] **Step 2: 实现单树加载器**

在 `tree-loader.js` 导出 `loadCurrentTree()`。严格解析并校验路径，只请求 `/trees/${id}/manifest.json`，检查返回结构和必要字段；失败时抛出带明确原因的错误，不回退到其他树。

- [ ] **Step 3: 把圣诞树模板改为可配置挂载点**

在 `tree.html` 为品牌、年份、副标题、信封称呼与封印、信纸标题正文等元素添加稳定 ID；把 JS、CSS、import map 和模型地址改为站点绝对路径。更新 `scripts/build.mjs`，改用 `tree.html` 生成每棵树入口。

- [ ] **Step 4: 在 `app.js` 启动时应用当前树**

在加载手部模型和初始化题字之前调用 `loadCurrentTree()`，用 `textContent` 和换行节点应用配置并设置 `document.title`。加载失败时显示错误状态，不调用 `loadHandModel()` 或启动摄像头。

将 `WISHES` 改为当前树配置映射出的 `[zh, en]` 列表；只有一条时直接复用，多条继续避免连续重复。`loadLocalPhotos()` 改为复用已加载的 `currentTree.photos`，不再发第二个 manifest 请求。

- [ ] **Step 5: 按树隔离浏览器状态**

把题字键改为 `xmas-dedication-v2:${treeId}`，欢迎卡键改为 `xmas-welcome-seen-v2:${treeId}`。默认值来自当前配置；本地编辑只写当前树键。更新 `main.js` 中关于照片来源的旧注释，不改场景逻辑。

- [ ] **Step 6: 验证个性化、失败路径与手势回归**

构建后在真实浏览器验证有效深链接的 XUAN 文案、20 条祝福和全部照片；模拟 manifest 404，确认出现错误且 `getUserMedia` 未被调用。临时单祝福树重复比耶无异常，两棵树分别编辑题字并刷新互不覆盖。

对 XUAN 树执行一次张开、握拳、旋掌、捏合取出、张开归还和比耶，确认行为与改造前一致。运行 JS 语法检查，预期无错误。

- [ ] **Step 7: 提交本任务（需用户明确要求）**

```bash
git add -- tree.html tree-loader.js app.js main.js scripts/build.mjs index.html
git commit -m "feat: 按路由加载独立圣诞树"
```

### Task 3: 项目首页、404 与静态路由发布

**Files:**
- Replace: `index.html`
- Create: `404.html`
- Create: `robots.txt`
- Modify: `styles.css`
- Modify: `server.js`
- Modify: `netlify.toml`
- Modify: `scripts/build.mjs`

**Interfaces:**
- Consumes: Task 2 的 `tree.html`、`loadCurrentTree()` 和静态树入口。
- Produces: `dist/index.html` 为无私人内容的项目介绍；未知路径返回 `404.html`；`/t/<treeId>/` 直接读取目录入口，无 SPA rewrite。

- [ ] **Step 1: 建立会失败的首页和深链接 HTTP 断言**

启动旧本地服务器后请求 `/t/<XUAN_TREE_ID>/`。预期返回 404，因为 `server.js` 目前只按原始文件路径读取；记录基线后停止该服务。

- [ ] **Step 2: 添加无私人内容的首页与错误页**

把 `index.html` 改为项目介绍页，只引用首页所需 CSS，不引用 `app.js` 或 `main.js`。添加项目静态视觉、五种手势说明和专属链接提示，不添加作品列表或上传入口。`404.html` 提供未找到提示和返回首页链接。

在 `styles.css` 增加首页与错误页样式，复用现有色彩、字体和响应式规则，不改圣诞树场景样式。

- [ ] **Step 3: 支持目录首页与安全 404**

调整 `server.js`：`/` 返回介绍页，`/t/<treeId>/` 返回该目录 `index.html`，未知文件返回 `404.html` 和 HTTP 404。保留路径规范化与 `ROOT` 边界检查，非法标识不能映射到任意文件。

更新构建复制列表，确保 `index.html`、`404.html`、`robots.txt` 和 `tree-loader.js` 进入 `dist/`，但不把未配置的 `tree.html` 作为公开入口复制。

- [ ] **Step 4: 配置防索引头**

在树模板加入 noindex meta；在 `robots.txt` 禁止 `/t/` 和 `/trees/`；在 `netlify.toml` 为这两类路径添加 `X-Robots-Tag: noindex, nofollow, noarchive`。保持 `npm run build` 和 `publish = dist`，不添加 rewrite。

- [ ] **Step 5: 验证真实 HTTP 与首页副作用**

运行 `npm run build` 和 `npm start`，使用 `curl` 验证（路径穿越请求使用 `curl --path-as-is`，避免客户端预先规范化路径）：

```text
/                         → 200，项目介绍
/t/<XUAN_TREE_ID>/         → 200，圣诞树
/t/<不存在的32位ID>/        → 404，未找到页
/../<任意路径>              → 不返回 dist 外内容
```

浏览器直接打开并刷新有效树，确认 JS、CSS、模型、manifest 和图片均无 404。首页不发起摄像头、MediaPipe、私人 manifest 或照片请求。完成后停止临时服务器。

- [ ] **Step 6: 提交本任务（需用户明确要求）**

```bash
git add -- index.html 404.html robots.txt styles.css server.js netlify.toml scripts/build.mjs tree.html
git commit -m "feat: 添加项目首页与私密树路由"
```

### Task 4: 双树端到端验收与维护文档

**Files:**
- Modify: `README.md`
- Modify: `HOW-TO-PUBLISH.md`
- Modify: `docs/superpowers/specs/2026-12-08-photo-christmas-tree-design.md`
- Modify: `docs/superpowers/specs/2026-12-10-static-multi-tree-design.md`（仅在实现决策有变化时）
- Temporary: 第二棵合成照片树，验收后删除

**Interfaces:**
- Consumes: 前三个任务的完整静态多树产品。
- Produces: 可由维护者独立执行的新增作品、修改文案、构建、推送和分享链接说明。

- [ ] **Step 1: 创建临时第二棵树并验证完全隔离**

生成另一个合法随机 ID，放入合成图片、不同称呼、题字、开启页文案和两条祝福。构建后使用真实浏览器分别直接打开两棵树，断言照片、标题、祝福和本地题字均不串树，且 `dist/` 中没有全局树清单。

- [ ] **Step 2: 验证未知链接和部署产物**

检查未知树返回 404，检查首页与 404 不含私人姓名和照片 URL，检查两棵树的 manifest 只含自身数据。运行 `git diff --check`、JS 语法检查和最终 `npm run build`，预期全部通过。

- [ ] **Step 3: 更新维护说明**

在 `README.md` 和 `HOW-TO-PUBLISH.md` 写明：随机 ID 生成命令、目录与配置示例、照片排序、祝福格式、专属链接格式、构建推送命令和隐私边界。明确 `dist/` 不提交、GitHub 仓库应设为 Private、Netlify 推送后自动部署。

在旧设计文档顶部标明单树 `photos/` 结构已由 2026-12-10 设计替代，保留历史记录但避免继续按旧说明维护。

- [ ] **Step 4: 清理并检查最终交付**

删除临时第二棵树、临时浏览器数据和测试输出，再运行一次有效单树构建。`git status --short` 只能显示本功能预期文件和现有照片迁移，不能包含 `dist/`、日志或临时 fixture。

- [ ] **Step 5: 提交文档与最终状态（需用户明确要求）**

```bash
git add -- README.md HOW-TO-PUBLISH.md docs/superpowers/specs docs/superpowers/plans
git commit -m "docs: 更新多圣诞树维护指南"
```

- [ ] **Step 6: 用户推送后进行线上验收**

用户确认提交并推送后，检查 Netlify 构建结果。线上验证首页、正式 XUAN 树、深链接刷新、404、照片加载、手势和 noindex 响应头；临时第二棵树只用于本地隔离验收，不推送或部署。本地通过不能替代线上验收。最终把 XUAN 的完整新链接交付给用户。
