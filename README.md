# Bittensor 中文 wiki

本仓库是一份本地 wiki，记录 Bittensor 主网现在怎么运转、规则改过哪些、出过哪些事、各方从中学到什么。

- 从 [docs/index.md](docs/index.md) 进入。所有页面都是普通 Markdown，用任何编辑器都能读。
- 核对基准：运行时 v602 源码，主网参数与共识配置取自区块 9,805,628（2026-12-26）。案例和历史统计保留各自的取样时间。
- 引用规则和证据标签见 [来源与证据等级](docs/reference/sources.md)，改稿前先读 [写作规范](docs/reference/style-guide.md)。

## 在浏览器里看

```bash
uvx zensical==0.1.7 serve        # 本地预览，带侧栏和搜索
uvx zensical==0.1.7 build --strict   # 检查断链，有问题时退出码为 1
```

## 重新读取链上参数

```bash
uv run --no-project --with 'bittensor==11.3.17' python tools/params.py
```

脚本只读取公开存储，不需要钱包。输出对应 [参数速查](docs/mechanisms/parameters.md)。
