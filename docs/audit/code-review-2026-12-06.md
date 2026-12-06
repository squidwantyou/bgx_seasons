# 四季物语代码审查与整理（2026-12-06）

范围：`/home/squid/DSH_workspace/bgx_seasons` 全部 `src/` 与开发文档。
约束：不改变现有玩法行为；不修改宿主 `boardgamex` 框架；保留 2–4 人规则、回放、撤销、
隐藏信息与控制台边界。

## 1. 结论

这是一套**功能完整、测试覆盖很厚**的实现：1460 个测试覆盖基础规则、2/3/4 人整局、
结算日志、支付预检、撤销、隐私、卡表工作簿与前端组件。运行时并不慢：
完整对局约 0.22–0.25 ms/次 reduce、0.1 ms 级/次 view（2–4 人基准），所以
“效率提高 100 倍”在运行时没有可兑现的空间；真正的债在**结构**：

- `engine.ts` 是 7.2k 行中心状态机，三条 500+ 行的选择链互相重复分派；
- 少数卡牌按 id 在 `activate` 里特判，和处理器表重叠；
- `Panel.tsx` 原本 1.4k 行，身份条与召唤费用推导混在牌桌组件里；
- 日志管线每次动作重扫整段历史，且 `pushLog` 有一个会静默丢弃日志的参数；
- 开发文档 4.7k 行、含已过期的路径与计划。

本次按“先摘低风险果实、用测试固定行为”的方式整理，不做大爆炸式拆分。

## 2. 已完成的改动

| 文件 | 改动 | 行为影响 |
|---|---|---|
| `src/server/engine.ts` | 删除未用导入/函数/类型/参数；`finishRound` 去掉未用 seat；`pushLog` 调用点不变 | 无 |
| `src/server/engine.ts` | `reduce` 不再重扫整段 log：只给本动作后追加的公开标记补 `action/actor`；`reduceAction` 已盖过章的条目原样保留 | 日志字段值不变，O(history)→O(new) |
| `src/server/engine.ts` | `view` 的公开日志过滤按不可变 log 数组用 `WeakMap` 缓存 | 同一状态多次取视图只过滤一次 |
| `src/server/rules/state.ts` | `pushLog` 删除会 `return log` 的 `seats` 参数；`SeasonsLogEntry.seats` 仍保留用于旧回放过滤 | 无（当前无调用方传该参数） |
| `src/server/cards/event-handlers.ts` | 删除未用 `hasMoreType`，未用参数改 `_def` | 无 |
| `src/server/cards/effects.ts` | 删除未用 `logCardDiscard` 导入 | 无 |
| `src/web/PlayerIdentity.tsx` | 从 `Panel.tsx` 抽出玩家身份条（127 行），删除 6 个遗留未用 props | 视觉/交互不变 |
| `src/web/badges.ts` | 抽出徽章常量与 `BadgeType` | 无 |
| `src/web/summon-plan.ts` | 抽出召唤费用纯函数：是否有选择、起始步骤、剩余费用、是否必须用卡上元素 | 与原先三处内联推导一致，新增 6 个单测 |
| `src/web/Panel.tsx` | 接入上面两个模块，删除重复 `sourceKey`、`energySlots`、`reserveSources` 等死代码 | 无；1414→1185 行 |
| `src/web/ChoiceModal.tsx` | 删除未用导入 | 无 |

## 3. 为什么可以认为行为没变

- 没有改协议类型、动作 schema、状态字段或卡表数据。
- 日志改动只调整“谁来盖 `action/actor` 章”和“扫描范围”；同一动作产生的字段值与原先一致，
  且 `resolveLog` 的 `timing/source/changes` 均保留。
- 召唤模块是把原 `summon()`、`finishSummonChoices()`、`paymentRequirement` 里的公式**原样搬出**，
  包括水晶球优先于灵活费用、冬季权杖只对剩余土元素、封印能量卡不参与垫付等细节；新增测试
  覆盖了这些分支。
- 身份条只移动 JSX 与样式类名，没有改渲染结构；删掉的 props 在原组件内也未被读取。
- 删除的函数/导入经 `tsc --noUnusedLocals --noUnusedParameters` 确认无引用。

## 4. 验证

- `npx tsc -p tsconfig.json --noEmit --noUnusedLocals --noUnusedParameters`：通过。
- `npx tsc -p tsconfig.web.json --noUnusedLocals --noUnusedParameters`：通过。
- `pnpm test`：16 个文件 / **1466 个测试**通过（5.2s）。
- `pnpm build`：通过。
- 部署后：`healthz` 返回 `{"ok":true}`；`https://thinktwice.top/bgx/` 200，加载新 bundle `index-BGm4GmDE.js`（849,714 bytes）；`/bgx/api/games` 正常返回四季条目。

## 5. 仍然存在的结构债（本次不冒险改）

1. **三条选择链**：`resolveBranch`（~594 行）、`resolveExtensionChoice`（~575 行）、
   `activate`（~582 行）都按 `pending.key` 做长 if-chain，`resolveCardPick` 还会重复进入。
   拆它需要先建立统一的 choice-handler 注册表，并补 2/3/4 人整局回归；不是本轮能安全完成的。
2. **卡 id 特判**：53/63/66/71/77/92 等效果在 `activate` 内联，和 `ACTIVATION_HANDLERS` 重叠。
   新卡不应继续复制；老卡等有专门回归时再迁。
3. **两份日志分词器**：服务端 `elementLogText` 用 lookbehind，浏览器 `splitLogMessage` 为旧
   Safari 刻意不用；规则重复。短期保留，修改时必须成对跑 `log-elements.test.ts` 与前端渲染。
4. **Panel 仍大**：`SeasonsTable` 仍承担动作编排；`summon-plan.ts` 是继续拆分的样板
   （下一步可拆 `ActionBar`/`SummonStage`，但需要浏览器回归）。
5. **`playerView` 预检**：每张可激活牌/手牌都会算 `activationPreflight`/`summonFundingError`；
   当前 view 耗时仍低，未做缓存，避免隐藏信息/状态失效问题。

## 6. 文档整理

- 重写 `docs/games/seasons-card-architecture.md`：改为当前真实路径与分层，补测试地图和结构债。
- 新增 `docs/games/seasons-history.md`：把 11 月下旬至 12 月初的交接/迁移/前端/审计日志
  压成时间线；旧的逐日流水不再单独保留。
- 保留：`docs/games/seasons-feedback.md`（玩家反馈原文/台账，唯一真源）、
  `docs/games/seasons-feedback-triage.md`（处理状态）、`docs/seasons_bga_rules_spec.md`（规则）、
  `docs/seasons-rework-2026-11-27.md`（重做验收记录）、`docs/games/seasons-console.md`、
  `docs/games/seasons-replay.md`。
- 删除：已被时间线取代的 `TO_GPT.md`、`TO_DS.md`、`docs/games/seasons-migration.md`、
  `seasons-frontend-plan.md`、`seasons-integration-plan.md`。
- 保留：`docs/audit/` 下的规则审计与交付证据（triage 仍引用它们），只在时间线里降为“历史证据”，
  不再作为当前待办。
- 新增 `docs/bgx-worklog.md` 记录本次及后续改动。

## 7. 后续建议（按价值排序）

1. 用统一的 `ChoiceHandler` 注册表收掉三条选择链；先写 2/3/4 人快照测试再迁。
2. 把 `SeasonsTable` 的动作编排拆成纯函数/子组件，补 Playwright 冒烟。
3. 若将来要在 4 人局做认输 UI，先补前端入口（引擎已支持多人局 `resignable`）。
4. 旧回放里的 `seats` 私有日志可在一个大版本后彻底移除，简化视图过滤。
