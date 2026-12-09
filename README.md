# Xuan's Christmas

一个用 Three.js 与摄像头手势互动的粒子圣诞树，把这一年的照片挂在星光里。

## 页面体验

- 开启页是一封给 XUAN 的信，拆信后通过「点亮圣诞树」开启摄像头。
- 开启后只保留左上角品牌、左侧 `To:` 题字与圣诞树。
- 手势识别在后台运行，不显示摄像头小窗或工具栏。
- 摄像头不可用或模型加载失败时留在信纸并提示，不进入无摄像头模式。
- 树上照片自动加载；张开手掌后捏合可随机放大照片，张开手掌归还照片，再次捏合换一张，单手比耶显示祝福；`To:` 题字可编辑并保存在当前浏览器，也可用右上角眼睛按钮隐藏或恢复。

## 本地运行

要求 Node.js 20.9+。

```bash
npm install
npm start
```

打开 <http://127.0.0.1:5173>。`npm start` 会先执行照片构建，再启动本地服务器。

摄像头只在 `localhost` 或 HTTPS 页面中可用。Three.js、MediaPipe 和手势模型均从本站加载，摄像头画面不会上传到服务器。

## 添加这一年的照片

把原始照片直接放进 `photos/`：

```text
photos/
├── 01-初见.jpg
├── 02-一起旅行.png
└── 03-圣诞.webp
```

支持 JPG、JPEG、PNG、WEBP、AVIF、GIF。文件按名称自然排序，建议用 `01-`、`02-` 等前缀控制顺序，文件名（不含扩展名）会成为照片标题。

**注意：`photos/` 中的原图会随 Git 提交，并通过 Netlify 公开访问。只放你确定要公开的照片。**

重新运行 `npm start` 或 `npm run build` 后，构建脚本会：

1. 自动生成最大 1024px 的 WebP 缩略图，供树上照片使用；
2. 保留原图，只有捏合放大时才下载；
3. 生成 `dist/photos/manifest.json`，不需要原来的 Node.js 照片扫描 API。

## 操作

| 操作 | 效果 |
| --- | --- |
| 握拳 | 粒子聚合成树 |
| 张开手掌 | 粒子散开、缩放 |
| 旋掌 | 散开后顺/逆时针旋转 |
| 张开后捏合 🤏 | 随机放大一张金框照片，张开手掌归还，再次捏合换一张 |
| 单手比耶 ✌️ | 显示一句祝福，放下手后再次比耶可换一句 |
| 鼠标拖拽 / 单指拖动 | 旋转视角 |
| 滚轮 / 触摸缩放 | 调整距离 |

`D`、`V`、`R`、`P` 等原项目调试快捷键仍保留，但常态界面不会显示调试或训练面板。

## 构建与 Netlify 部署

```bash
npm run build
```

构建结果在 `dist/`。仓库的 `netlify.toml` 已配置：

- Build command：`npm run build`
- Publish directory：`dist`
- Node.js：22

在 Netlify 导入 GitHub 仓库后即可自动识别配置并生成 `netlify.app` 链接。详细步骤见 [HOW-TO-PUBLISH.md](./HOW-TO-PUBLISH.md)。

## 目录结构

```text
.
├── index.html             页面结构
├── styles.css             视觉样式与精简界面规则
├── main.js                Three.js 场景、粒子与照片对象
├── app.js                 手势识别、照片清单与页面交互
├── gesture-learn.js       手势学习引擎
├── store.js               共享状态
├── photos/                要公开发布的原始照片
├── scripts/build.mjs      静态构建、缩略图与照片清单
├── dist/                  构建产物，不提交
├── server.js              本地静态服务器
├── netlify.toml           Netlify 构建配置
└── vendor/                本地 Three.js、MediaPipe 与 hand-gesture-kit
```

## 许可

基于 [Mzying022/christmas-tree](https://github.com/Mzying022/christmas-tree) 二次开发，沿用 MIT License。第三方归属见 [NOTICE.md](./NOTICE.md)。
