# BGX / 四季物语工作记录

> 追加式记录：每次工作时段在末尾加一节，不改旧条目。
> 格式：`- 时间 · 做了什么 · 为什么 · 结果/提交`。
> 项目自己的详细报告在 `docs/audit/`，这里只留可追溯的索引。

## 2026-12-06

- 15:00 · 跑基线：`pnpm test`（15 文件 / 1460 测试）、`pnpm build`、`pnpm typecheck`。
  为什么：先确认“整理前”的行为边界。结果：全绿；完整对局约 0.22–0.25 ms/reduce，运行时没有
  100 倍优化空间，债在结构。
- 15:01 · 删除死代码：`engine.ts` 未用导入/`continueAfterChoice`/重复 `countPlayedType`/
  `PaymentSource`/未用参数；`event-handlers.ts`、`effects.ts` 同步清理。
  为什么：长期 vibe coding 留下的无引用符号会误导后续修改。结果：tsc
  `--noUnusedLocals --noUnusedParameters` 干净。
- 15:01 · 抽离 `PlayerIdentity.tsx`、`badges.ts`，`Panel.tsx` 1414→1185 行；删除重复
  `sourceKey` 与未用状态。为什么：牌桌容器承担了身份条与徽章常量，难读也难测。
  结果：视觉/交互不变，web typecheck 通过。
- 15:02 · 新增 `summon-plan.ts`（纯函数：是否有选择、起始步骤、剩余费用、是否必须用卡上元素）
  与 6 个单测，`Panel.tsx` 三处召唤费用推导改为调用它。为什么：同一公式散在三处，改一处容易漏。
  结果：6/6 通过，覆盖水晶球、减费、冬季权杖、封印/储备元素。
- 15:02 · 日志管线：`pushLog` 删除会静默丢日志的 `seats` 参数；`reduce` 只给新追加的公开标记
  补 `action/actor`，不再重扫整段历史；`view` 的公开日志按不可变数组缓存。
  为什么：每次动作 O(history) 的重复映射纯属浪费，`seats` 是潜在陷阱。结果：字段值不变，
  O(history)→O(new)，1466 测试通过。
- 15:03 · 重写 `docs/games/seasons-card-architecture.md`（真实路径、分层、测试地图、结构债）。
  为什么：旧文档还写 `packages/protocol`、`apps/server`，会把人带错。结果：文档与当前代码一致。
- 15:03 · 压缩开发日志：新增 `docs/games/seasons-history.md`，删除 `TO_GPT.md`、`TO_DS.md`、
  `seasons-migration.md`、`seasons-frontend-plan.md`、`seasons-integration-plan.md`；保留反馈台账、
  triage、规则书、rework、console/replay 与 `docs/audit/` 证据。为什么：交接流水与过期计划占主文档
  大半，真正要留的是决策、规则与未完成项。结果：删掉约 2,100 行交接/计划流水，反馈原文未动。
- 15:04 · 新增 `docs/audit/code-review-2026-12-06.md` 与 README 文档入口；更新 triage/replay/
  rework 里指向已删文档的链接。为什么：让下一次接手的人先看结论，而不是翻流水。
- 15:05 · 验证：`pnpm test` 16 文件 / 1466 测试通过；`pnpm build`、`pnpm typecheck` 通过。
  结果：待提交与部署冒烟。
- 15:06 · 提交 `5e403ea`（refactor: audit cleanup, log pipeline, docs consolidation）：
  24 文件、+752/−2707；下一步部署与冒烟。
- 15:06 · 部署 `5e403ea` 到 `/var/www/bgx` + `/opt/bgx/app`：bundle `index-BGm4GmDE.js`，
  `healthz` ok，站点 200；`/bgx/api/games` 正常。为什么：重构必须经过真实构建与线上冒烟才算完成。
