# bgx_seasons — 四季物语 / Seasons（BGX 游戏包）

《四季物语 / Seasons》在 BGX 平台上的完整实现，作为一个**正常的 workspace 包**开发与发布：

- 包名 `@bgx/seasons`，三个入口：
  - `@bgx/seasons/server` — 规则引擎与插件（`GameEngine` / `GamePlugin`）
  - `@bgx/seasons/web` — React 牌桌插件（`GameUiPlugin`），含样式与素材
  - `@bgx/seasons/protocol` — 视图、动作、Zod 校验、卡表
- 依赖宿主框架包 `@bgx/protocol`（核心传输/对局类型）与 `@bgx/game-kit`（引擎/UI 插件接口、随机源、`api` 客户端、`useDialog`、反馈弹窗）
- 支持 **2–4 人**（2 人局可认输，3–4 人不可）
- 卡池：标准（基础 50 张，每种 2 张）、「五福季节」（空气/火焰/大地/流水/元素护符各 20 张）、「骰子季节」（100 张恶意之骰）；`pool: 'five_fortunes' | 'dice_season'`；扩展包 51–90 已按维护者裁定删除
- 轮抽 → 3/3/3 组牌库 → 3 年 × 4 季 × 3 月（36 个月）→ 计分结算
- 完整选择系统（11 种弹窗）、徽章、能量上限/重分配、特殊计分、卡牌离场规则
- 素材：175 个 webp（卡图 51 张 + 骰面 120 张 + 元素 4 张）

## 怎么跑

在 BGX 主仓（`boardgamex`）里本仓库挂载为 submodule `bgx_seasons/`，并由 `pnpm-workspace.yaml` 列为 workspace 成员，所以：

```bash
# 在 boardgamex 根目录
pnpm install
pnpm --filter @bgx/seasons build     # tsc → dist（server + protocol）
pnpm --filter @bgx/seasons test      # vitest（1419 条引擎/卡表测试）
pnpm -r build                        # 依赖顺序：protocol → game-kit → seasons → server → web
```

单独 clone 本仓库时，先装好 `@bgx/protocol` 与 `@bgx/game-kit`（它们是 workspace 依赖），再 `pnpm install && pnpm build && pnpm test`。

## 目录

```
src/protocol/   视图、动作 schema、卡表（seasons.ts / seasons-cards*.ts）
src/server/     引擎（engine.ts）、规则（rules/）、卡牌实现（cards/）、测试
src/web/        React 面板（Panel.tsx）、弹窗、样式（styles.css/table.css/tokens.css）、素材
docs/           规则、反馈台账、迁移与开发记录
```

## 同步与边界

- 四季班的改动在本仓库；框架班只改宿主 `boardgamex` 的框架代码。
- 宿主通过 `@bgx/seasons/*` 消费本包，不再持有四季源码副本；因此**不再需要镜像同步脚本**。
- 台账 `docs/games/seasons-feedback-triage.md` 是本仓库维护的唯一版本，房主进度页直接读它。
