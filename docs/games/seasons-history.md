# 四季物语开发时间线（2026-11-21 → 2026-12-06）

本文把 `TO_GPT.md`、`TO_DS.md`、`seasons-migration.md`、`seasons-frontend-plan.md`、
`seasons-integration-plan.md` 与 2026-12 的一次性交接记录压成一条时间线。原始文件已从
`main` 删除（仍可在 git 历史中查到）；玩家反馈原文、规则书、卡表与审计证据仍保留在
`docs/games/seasons-feedback.md`、`docs/seasons_bga_rules_spec.md`、`docs/reference/`、
`docs/audit/`。

## 1. 2026-11-21：从旧站迁移到 BGX 插件

- 旧实现 `/home/squid/seasons_web/seasons-web` 只作只读参考；新实现做成 BGX 的
  workspace 包 `@bgx/seasons`，**不改宿主框架**。
- 关键选型：随机数用「setup 抽种子存 state + 引擎内 mulberry32 + cursor」，回放/快照不依赖
  框架 RNG；动作外壳用 Zod，规则内部返回 `{ok:false,code,message}`；状态只存 `{i,u}` 卡牌实例；
  前端 React 19 + TSX；卡图 webp 走 `import.meta.glob`（避免 `base=/bgx/` 下 404）。
- Day 1 完成骨架与 2 人前半局，之后逐日补主循环、计分、整理阶段。

## 2. 2026-11-22 → 11-24：完整流程与卡牌框架

- 36 个月主循环、季节骰、召唤/激活/晶化、结束回合、换季、终局计分跑通。
- 用户指定「卡牌框架」方向：卡表数据 + 效果处理器 + 中央状态机，而不是 50 个互不相干的
  if 分支。这个方向一直保留到今天（见 `seasons-card-architecture.md`）。
- 前端 F1–F9：视觉令牌、元素堆叠、牌桌布局、行动反馈、结算/复盘、观战。

## 3. 2026-11-25 → 11-27：前端优化与规则重做

- `seasons-frontend-plan.md` 的 F1–F10 落地：身份条、牌桌、手牌排序、骰面图例、终局结算表、
  行动提示、复盘日志、观战跟随、玩家反馈入口。
- 11-27 按用户提供的《四季中英文对照牌表 带效果（第六次修订）.xlsx》重做卡表：
  `seasons-workbook.ts` 成为 94 张牌的原始数据，`rulesVersion = seasons-90-v2`；
  当时 955 个测试通过，浏览器 QA 16 项通过；旧 smoke 有一条已知断言失败（后由新测试覆盖）。

## 4. 2026-11-28 → 11-30：玩家反馈闭环

- 游戏内反馈入口上线，反馈写入宿主数据库，再由 `sync-feedback.sh` 导出到本仓库 `main`。
- H01–H08（批量晶化、看牌带图、排序、等待提示等）与多批反馈修复完成；日志/时机、
  食肉树裁定、维护脚本逐步补齐。
- 反馈台账与 triage 成为唯一真源；不再在宿主或 `Angel-develop` 保留副本。

## 5. 2026-12-01：迁移腾讯云与联机验收

- 站点迁到 `thinktwice.top/bgx`，服务端 `/opt/bgx/app` + systemd `bgx` + 8787 端口；
  前端 `/var/www/bgx`。socket 级联机验收 23/23，通过后才对外。
- 运维加固：数据库每日备份、服务内存上限、截图工具
  `pnpm --filter @bgx/web shots`（真浏览器 UI 回归）。
- 本机只有 3.7GB 内存，构建必须带 `NODE_OPTIONS` 上限，避免与 QQ bot 抢内存。

## 6. 2026-12-02：94 卡交付与控制台

- 接收 `Angel-develop 7bb2333`：基础 50 + 魔法王国 20 + 命运之路 20 + Promo 4 = 94 张，
  卡图/详情图/骰面/元素标记齐套。
- 控制台模式合并（`702bb3f`）：房主开房时启用；玩家只能在自己回合空闲时改自己的面板或
  从游戏外添加正式卡，所有修改公开记日志。生产默认关闭，`consoleEnabled` 只由开局选项打开。
- 反馈管线切到本仓库 `main`；宿主不再有四季反馈副本。

## 7. 2026-12-03 → 12-04：回放、支付预检、规则书

- 整合 `Angel-develop 1803e06`：回放、费用预检、双禅定、结算日志/撤回优化。
- 新规则书与裁定落地；`resolution-v2` 日志结构、公开日志规则、隐藏信息过滤补测试。
- 到 12-04 22:00，94 卡 + 控制台正式上线，`bgx.service` active，测试 1460 个。

## 8. 2026-12-05：唯一真版本

- 拆除宿主 submodule / 镜像脚本，`/home/squid/DSH_workspace/bgx_seasons` 成为唯一源码；
  宿主通过 `pnpm-workspace.yaml` 的 `../bgx_seasons` 消费。
- 修复旧 iPhone Safari 白屏（日志分词器不用 lookbehind）、#112–#117、#108/#109、#106/#107；
  每次修复都部署并冒烟。

## 9. 2026-12-06：多人认输与本轮整理

- `d0b304c`：3–4 人局行动阶段允许一名玩家认输；认输者手牌/场牌进弃牌、资源清零、跳过其
  回合与换季/回合末；只剩一人时终局，最后存活者获胜；正常三年终局时认输者垫底。
- 本轮代码审查（`docs/audit/code-review-2026-12-06.md`）：删除死代码、抽离
  `PlayerIdentity`/`badges`/`summon-plan`、日志管线从 O(history) 降到 O(new)、公开日志缓存、
  修掉 `pushLog` 静默丢日志的参数；测试从 1460 增至 1466。

## 10. 仍然有效的操作事实

- 包入口：`@bgx/seasons/server`、`/protocol`、`/web`；宿主不持有四季源码。
- 构建：宿主根目录 `pnpm -r build`（顺序 protocol → game-kit → seasons → server → web）。
- 部署：`boardgamex/scripts/deploy-local.sh`；健康检查 `http://127.0.0.1:8787/healthz`；
  站点 `thinktwice.top/bgx`。
- 规则版本 `seasons-90-v2`；卡池 94 张；Replica id 222 不入轮抽；支持 2–4 人个人赛与 4 人 2v2 组队赛。
- 认输：2 人局随时；3–4 人局仅行动阶段且无待处理选择；组队赛一队全员认输即终局。
- 测试：`pnpm test` 当前 1466 个；`pnpm build`、`pnpm typecheck`、`cards:verify`。
- 文档真源：反馈原文/台账在本仓库 `main`；规则书 `docs/seasons_bga_rules_spec.md`；
  卡表工作簿 `docs/reference/四季中英文对照牌表 带效果(第六次修订).xlsx`。

## 11. 未完成 / 待裁定（截至 2026-12-06）

以下以 `docs/games/seasons-feedback-triage.md` 为准，这里只留索引：

- #80 背景放大在部分设备未复现；#87 离开状态；#100 天命所归模式未排期；
  #102/#103 与 #72 的「激活标记离场是否重置」规则冲突待裁定；#110 手牌/场牌分组。
- 多人局认输入口已由 `d0b304c` 提供引擎与 UI 支持；旧 triage 中 #37 的“入口缺失”需按新版本复核。
- 框架班负责的 T8.x 事项不在本仓库范围。

## 12. 已删除的旧文档

`TO_GPT.md`、`TO_DS.md`、`docs/games/seasons-migration.md`、
`docs/games/seasons-frontend-plan.md`、`docs/games/seasons-integration-plan.md`。
保留：`seasons-feedback.md`、`seasons-feedback-triage.md`、`seasons-card-architecture.md`、
`seasons-console.md`、`seasons-replay.md`、`seasons-rework-2026-11-27.md`、
`docs/audit/*`（规则审计证据）、`docs/seasons_bga_rules_spec.md`、`docs/reference/`。
