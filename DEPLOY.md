# 部署说明 · 毛球日记

## 线上地址

- 仓库：<https://github.com/rain7634/maoqiu-diary>
- 公网访问（GitHub Pages）：<https://rain7634.github.io/maoqiu-diary/>

## 架构

```
GitHub 仓库 main 分支
        │  push / 手动触发
        ▼
GitHub Actions（.github/workflows/deploy-pages.yml）
        │  1. 检出代码  2. 组装纯静态 _site  3. 上传 artifact  4. 部署 Pages
        ▼
GitHub Pages（静态前端：HTML / CSS / JS / 图片 / 视频 / 3D 场景）
        │
        └─ 浏览器 localStorage：档案、打卡、手帐、食谱反馈、订单、提醒、聊天、分身外观
           外部服务：Open-Meteo 天气（免 key）、商品图 CDN、可选 AI 接口（用户在「AI 接口设置」里自行填写）
```

- 前端是纯静态站点，无构建步骤；Pages 由 Actions 部署，子目录路径 `/maoqiu-diary/` 下的资源全部使用相对路径。
- `server.cjs` / `supplier.cjs` 是**可选的联机演示后端**（Node 24 + 内置 `node:sqlite`），提供门店邀请码、设备配对、分身同步、同店草地在线状态、供应商商品目录。GitHub Pages 不运行 Node，因此这些接口在 Pages 上不可用，前端会自动回退到「单机模式 + 本地商品快照」，不影响其它页面。
- 如需把联机后端也放到公网，仓库已准备 `Dockerfile` 与 `fly.toml`（Fly.io，需绑定支付方式，免费额度 $5/月通常可覆盖 256MB 实例 + 1GB 卷；也可用于 Render / Railway 等支持 Docker 的平台）。部署时必须挂载持久化卷并把 `PET_DB` 指向卷内路径，否则 SQLite 数据会随实例重启丢失。

## 后续更新

```bash
cd E:/ALL/coco/2026-12-29/pet-app
git add -A
git commit -m "说明这次改了什么"
git push origin main
```

推送后 Actions 会自动重新构建并发布，通常 1–3 分钟生效。

- 修改了 JS/CSS 后，如担心浏览器或 Service Worker 缓存旧文件，把 `index.html` 里的 `?v=pearl23` 递增（如 `pearl24`），并把 `offline.js` 的 `maoqiu-shell-23` 递增。
- 也可在 GitHub 仓库的 Actions 页手动运行 `Deploy to GitHub Pages`。

## 联机后端（可选）环境变量

见 `.env.example`：`PORT`、`PET_HOST`、`PET_DB`、`LM_CLUB`、`LM_COOKIE`、`LM_STORE_URL`、`LM_BINDINGS`。

- 密钥只放托管平台的环境变量面板，不要写进前端或提交到仓库。
- 本地运行：`node server.cjs`（Node 22.13+ / 24，默认只监听 `127.0.0.1:4176`）。

## 安全约定

- `.gitignore` 已排除 `garden.sqlite`、`*.sqlite`、`.env*`、日志、商户账号文档、`scripts/shots` 与 `scripts/h3_test` 等测试产物。
- 仓库内不含任何真实密钥；`refresh-products.cjs` 的账号来自仓库外的说明文档，不随仓库分发。
- 用户健康数据仅保存在各自浏览器的 localStorage，不上传服务器；「家庭与数据」可导出 JSON 备份。

## 已知未接通项

- AI 健康咨询：默认本地示例回答，需用户在「AI 接口设置」填写可信的 `POST /api/ai/chat` 代理地址后才调用真实模型。
- 健康台账 OCR：按钮预留，未接 `POST /api/ai/ocr`。
- 真实账号、云同步、真实支付：未接。
- 商城实时目录 / 门店邀请码 / 设备配对 / 同店草地：依赖 `server.cjs` 与 `LM_COOKIE` 等门店凭据，Pages 上为单机模式。

## 安卓 APP（APK）

- 最新发布（frost3）：<https://github.com/rain7634/maoqiu-diary/releases/tag/v1.3.1-frost3>
- 直接下载：<https://github.com/rain7634/maoqiu-diary/releases/download/v1.3.1-frost3/maoqiu-1.3.1-frost3-debug.apk>
- frost3 附件：`maoqiu-1.3.1-frost3-debug.apk`（61,966,319 字节，versionName 1.3.1，调试签名，内置网页资源；SHA-256 `2e539b1506bc47ca7577b665d58632b24cd3a060496e1178e8429d7bca855502`）。
- 旧版（final）：<https://github.com/rain7634/maoqiu-diary/releases/tag/v1.3.1>（`maoqiu-1.3.1-final-debug.apk`，已保留）。
- APK 不随 Pages 发布：每次发版在 GitHub 仓库 Releases 新建标签并上传新的 APK 附件即可。调试签名仅适合内测/直接安装，上架应用商店需正式签名包。
