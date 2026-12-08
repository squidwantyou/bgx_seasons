# bgx_seasons — 四季物语 / Seasons（BGX 游戏包）

《四季物语 / Seasons》在 BGX 平台上的完整实现，作为一个**正常的 workspace 包**开发与发布：

- 包名 `@bgx/seasons`，三个入口：
  - `@bgx/seasons/server` — 规则引擎与插件（`GameEngine` / `GamePlugin`）
  - `@bgx/seasons/web` — React 牌桌插件（`GameUiPlugin`），含样式与素材
  - `@bgx/seasons/protocol` — 视图、动作、Zod 校验、卡表
- 依赖宿主框架包 `@bgx/protocol`（核心传输/对局类型）与 `@bgx/game-kit`（引擎/UI 插件接口、随机源、`api` 客户端、`useDialog`、反馈弹窗）
- 支持 **2–4 人个人赛**（2 人局随时可认输；3–4 人局在行动阶段、无待处理选择时可认输）
- 支持 **4 人 2v2 组队赛**：等待页分队，终局同队分数相加、总分高者胜；组队赛牌库移除「盗窃妖精」
- 卡池：基础 50 种、魔法王国 20 种、命运之路 20 种与 Promo 4 种；也支持「五福季节」及「骰子季节」预设
- 轮抽 → 3/3/3 组牌库 → 3 年 × 4 季 × 3 月（36 个月）→ 计分结算
- 完整选择系统（11 种弹窗）、徽章、能量上限/重分配、特殊计分、卡牌离场规则
- 素材：94 种正式卡牌的桌面图与清晰详情图、120 个骰面、元素和规则标记
- 可选控制台：房主开房时启用，玩家仅在本人回合空闲时修改自己的面板或从游戏外添加正式卡牌，所有修改公开记入日志

## 怎么跑

本仓库就是四季物语的唯一真版本，与 BGX 主仓 `boardgamex` 并列存放（`DSH_workspace/bgx_seasons`）。宿主通过 `pnpm-workspace.yaml` 的 `../bgx_seasons` 把它作为外部 workspace 包消费；不再有 submodule、镜像或宿主内副本。所以：

```bash
# 在 boardgamex 根目录
pnpm install
pnpm --filter @bgx/seasons build     # tsc → dist（server + protocol）
pnpm --filter @bgx/seasons test      # vitest 引擎/卡表测试
pnpm -r build                        # 依赖顺序：protocol → game-kit → seasons → server → web
```

单独 clone 本仓库时，先装好 `@bgx/protocol` 与 `@bgx/game-kit`（它们是 workspace 依赖），再 `pnpm install && pnpm build && pnpm test`。

Windows 可直接运行 `Start-Local-Test.cmd`，或运行 `pnpm --filter @bgx/seasons test:local`。
脚本会定位包含本包的 BGX workspace，依次构建、验证，使用空闲端口启动本地测试。
独立目录开发时可通过 `BGX_HOST_ROOT` 指定宿主 workspace；本地数据库只写入本包的 `.local-test/`，不会提交。
素材检查运行 `pnpm --filter @bgx/seasons cards:verify`。原始 `cards.zip` 体积较大，不纳入 Git；重新导入时放入 `docs/reference/`。

## 目录

```
src/protocol/   视图、动作 schema、卡表（seasons.ts / seasons-cards*.ts）
src/server/     引擎（engine.ts）、规则（rules/）、卡牌实现（cards/）、测试
src/web/        React 面板（Panel.tsx）、弹窗、样式（styles.css/table.css/tokens.css）、素材
docs/           规则、反馈台账、架构、历史时间线与工作记录
```

## 同步与边界

- 四季班的改动在本仓库；框架班只改宿主 `boardgamex` 的框架代码。
- 宿主通过 `@bgx/seasons/*` 消费本包，不再持有四季源码副本；因此**不再需要镜像同步脚本**。
- 反馈原文/台账仅在本仓库 `main` 维护；代码与资源交付到 `Angel-develop`，不在宿主或交付分支另建反馈副本。

## 文档入口

- `docs/games/seasons-card-architecture.md` — 当前分层、卡牌扩展点、测试地图
- `docs/games/seasons-history.md` — 2026-11 至 2026-12 的开发时间线（压缩后的交接记录）
- `docs/games/seasons-2v2.md` — 2v2 组队赛规则、实现与兼容性
- `docs/games/seasons-feedback.md` / `seasons-feedback-triage.md` — 玩家反馈原文与处理状态
- `docs/audit/code-review-2026-12-06.md` — 本轮代码审查与整理报告
- `docs/bgx-worklog.md` — 每个工作时段改了什么、为什么
