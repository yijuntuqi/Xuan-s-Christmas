# 发布到 GitHub 与 Netlify

## 1. 准备照片

把确定要公开的照片放进 `photos/`。不要只用 Git 仓库是否私有的判断隐私：Netlify 部署后，任何拿到网站链接的人都能访问这些原图。

本地检查：

```bash
npm install
npm run build
npm start
```

打开 <http://127.0.0.1:5173>，确认照片、摄像头授权和漫游回退都符合预期。

## 2. 推送 GitHub

目标仓库：`git@github.com:yijuntuqi/Xuan-s-Christmas.git`。

```bash
git status
git add .
git commit -m "feat: 更新圣诞照片与页面"
git push origin main
```

推送前检查 `git status`：`dist/`、`node_modules/` 和临时截图不应出现；`photos/` 中只应保留确定公开的原图。

## 3. 用 Netlify 导入仓库

1. 登录 <https://app.netlify.com/>。
2. 选择 **Add new site → Import an existing project**。
3. 连接 GitHub，选择 `yijuntuqi/Xuan-s-Christmas`。
4. Netlify 会读取 `netlify.toml`：Build command 为 `npm run build`，Publish directory 为 `dist`。
5. 点击部署，等待构建完成。
6. 在 **Site configuration → Site details → Change site name** 设置便于分享的名称，得到 `https://站点名.netlify.app`。

每次向默认分支推送代码或新照片，Netlify 都会自动重新构建。

## 使用 CLI 发布（可选）

不需要全局安装：

```bash
npx netlify-cli login
npx netlify-cli init
npx netlify-cli deploy --prod --build
```

`login` 会打开浏览器授权；`init` 可创建新站点或关联已有站点。

## 公开链接验收

用未登录的浏览器或手机访问公开链接，确认：

- 首屏显示给 XUAN 的信封，拆信后显示两种进入方式。
- 允许摄像头后手势可用；拒绝后仍能拖拽、缩放和触摸浏览。
- 树上照片加载的是 `photos/thumbnails/` 中的缩略图。
- 点击照片后才加载 `photos/original/` 中的原图。
- 中文照片名、手机布局和 `To:` 题字正常。

摄像头需要 HTTPS，Netlify 默认域名已满足。若网站在国内网络打开较慢，可再绑定自有域名并选择合适的访问加速方案。
