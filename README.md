# Bittensor 中文 wiki

本仓库是一份本地技术维基，基于主网运行时源码与归档区块记录 Bittensor 的现行机制、历代规则变迁、代表性子网实现与链上历史事件。

- 从 [docs/index.md](docs/index.md) 进入。所有页面都是普通 Markdown，用任何编辑器都能读。
- 核对基准：运行时 v603 源码，主网参数与共识配置取自区块 9,829,430（2026-12-29）。案例和历史统计保留各自的取样时间。
- 引用规则和证据标签见 [来源与证据等级](docs/reference/sources.md)，改稿前先读 [写作规范](docs/reference/style-guide.md)。

## 本地阅读与检查

使用 Node.js 22.18 以上的 22.x 或 23.6 及以上版本，包管理器为 npm。在仓库根目录运行以下命令。

```bash
npm ci
npm run dev
```

站点使用 VitePress、Vue 和 TypeScript。正文保留相对 `.md` 链接，构建时生成目录式网址。新增页要登记在 [目录](docs/.vitepress/sections.ts)，全部目录和侧栏共用这份数据。搜索和预览卡片的内容随站点构建，[术语表](docs/reference/glossary.md) 第一张表的每一行都会成为正文里的术语提示，试算组件只在对应文章中加载。

```bash
npm test
npm run typecheck
npm run build
npm run preview
```

静态文件在 `docs/.vitepress/dist/`，默认从站点根路径提供。构建会检查 Markdown 页间链接。另可用 Lychee 0.24.2 离线检查生成页面的资源和锚点。

```bash
lychee --offline --include-fragments=anchor-only --root-dir "$PWD/docs/.vitepress/dist" --index-files index.html --extensions html docs/.vitepress/dist
```

## 重新读取链上参数

```bash
uv run --no-project --with 'bittensor==11.3.17' python tools/params.py
```

脚本只读取公开存储，不需要钱包。输出对应 [参数速查](docs/mechanisms/parameters.md)。
