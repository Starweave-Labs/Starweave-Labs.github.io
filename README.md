# 星织实验室 · Starweave Labs

**汇聚灵感，共织作品。**

星织实验室的独立组织官网：<https://starweave-labs.github.io/>。

A collaborative lab weaving ideas into meaningful projects.

## 网站内容

- **共创理念**：伙伴平等、过程开放、认真完成。
- **探索方向**：产品界面、开发工具与 AI 协作；这些是探索方向，不是已完成的项目清单。
- **作品与实践**：Worknote（活跃）与 ZUVI（已归档）的公开入口。
- **参与共创**：从描述问题、Issue 讨论到小步提交与评审。

## 技术与结构

Vite + TypeScript + Three.js。首页是暗色、滚动驱动的五站 3D 空间；所有正文、导航、链接和 SEO 内容仍直接存在于 HTML 中，不依赖 JavaScript。3D 是渐进增强，支持完整文本模式、减少动效、Save-Data 和 WebGL 不可用回退。

没有运行时外部字体、统计脚本或第三方 CDN。模型、贴图和解码器均从本站发布。

```text
.
├── index.html                  # 官网首页与完整语义化内容
├── 404.html                    # 找不到页面时的导航
├── src/
│   ├── main.ts                 # 模式、项目、滚动与键盘交互
│   ├── styles/                 # 设计令牌与响应式样式
│   ├── data/interactions.ts    # 站点、项目节点与模型配置
│   └── experience/             # Three.js 场景、镜头、星场与模型
├── public/
│   ├── assets/                 # 品牌图标、星图、分享图、项目截图
│   ├── models/                 # 本地 GLB 与素材记录
│   ├── textures/               # 本地贴图
│   ├── robots.txt
│   └── sitemap.xml
├── scripts/check_site.py       # 发布产物静态校验
├── tests/site.spec.ts          # 浏览器与无障碍回归
└── .github/workflows/
    ├── validate.yml            # PR 构建、静态与浏览器校验
    └── pages.yml               # GitHub Pages 构建与部署
```

## 本地开发

要求 Node.js 20.19+、npm 和 Python 3.10+。

```sh
npm ci
npm run dev
```

打开 <http://127.0.0.1:5173/>。

## 校验

```sh
npm run build
npm run check
npm run test:e2e
```

- `npm run check` 对 `dist/` 执行静态校验：HTML 结构、唯一 ID、SEO 元数据、本地资源、锚点、无障碍引用、图片尺寸和 1200 × 630 分享图。
- 浏览器回归覆盖文本模式、3D 初始化、项目切换、无 JavaScript、无 WebGL、减少动效、移动端、404 和控制台错误。
- 发布前仍需人工检查桌面/窄屏视觉、真实模型交互、键盘焦点和减少动画偏好。

## 模型与素材

见 [public/models/README.md](public/models/README.md)。正式模型尚未绑定时，页面使用程序化星核占位；实际素材接入后必须在 `src/data/interactions.ts` 中登记，并重新执行全部门禁。

## 部署

仓库名必须保留为 `Starweave-Labs.github.io`，GitHub Pages 使用 **GitHub Actions** 作为部署源。站点发布在组织域名根路径 `/`，不是 `/zuvi/`。

合并到 `main` 会自动运行 `.github/workflows/pages.yml`：

1. 检出源码并配置 Pages。
2. 安装依赖并构建 `dist/`。
3. 对实际 `dist/` 产物执行静态校验。
4. 通过后上传并在 `github-pages` 环境部署。

GitHub 官方 Actions 固定到核验过的提交 SHA；部署任务只获得 `pages: write` 和 `id-token: write` 等必要权限。产物不包含 `.git/`、工作流、README 或其他仓库管理文件。

## 如何参与

欢迎带着真实问题与具体建议来共创，代码、文档、设计和测试都很重要。

- 实验室官网、定位与方向的建议：使用[本仓库 Issues](https://github.com/Starweave-Labs/Starweave-Labs.github.io/issues)。
- 较大的改动先讨论范围，再在独立分支提交 PR；说明改动目的、截图与验证方式。

发布前检查中文内容、外链、桌面与窄屏布局、键盘导航，以及项目仓库与文档地址。每个项目的许可与贡献规则，以其各自仓库为准。
