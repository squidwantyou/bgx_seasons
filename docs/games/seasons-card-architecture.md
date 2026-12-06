# 四季物语：卡牌执行结构与扩展入口

更新时间：2026-12-06。本文只描述**当前代码**的边界与扩展点；历史方案见
`docs/games/seasons-history.md`。

## 1. 三层边界

| 层 | 路径 | 职责 |
|---|---|---|
| 协议 | `src/protocol/` | 视图/动作/Zod schema、卡表、开局选项；浏览器与服务端共用，不依赖 Node |
| 服务端 | `src/server/` | 纯函数状态机 `engine.ts`、规则工具 `rules/`、卡牌处理器 `cards/`、插件导出 `index.ts` |
| 前端 | `src/web/` | React 牌桌、选择弹窗、日志、回放；只通过协议视图与动作通信 |

宿主只从 `@bgx/seasons/server`、`@bgx/seasons/protocol`、`@bgx/seasons/web` 三个入口取用。
`src/server/index.ts` 把引擎包装成 `GamePlugin`（`meta`、`actionSchema`、`optionSchema`、
`defaultOptions`），BGX 框架不感知四季规则。

## 2. 状态机

`src/server/engine.ts` 导出 `seasons: GameEngine<...>` 与纯函数 `reduceAction`。

- 阶段：`draft`（轮抽）→ `organize`（整理 3/3/3）→ `play`（3 年 × 4 季 × 3 月）→ `ended`。
- 动作：`draft-pick`、`draft-dice`、`organize`、`summon`、`summon-otus`、`activate`、
  `transmute`、`transmute-batch`、`use-badge`、`end-turn`、`resolve-choice`、`undo`、`resign`、
  `console-*`。动作类型与校验在 `src/protocol/seasons.ts`。
- 所有随机性走 `state.rngSeed` + `rngCursor`（`rules/random.ts`），回放可复现。
- 需要玩家决策时写入 `state.pendingChoice`；连续/多人决策进入 `pendingQueue`，
  由 `promoteQueued` 逐个弹出。`resolve-choice` 是唯一应答入口。
- `reduce` 外层叠加撤销快照（`rules/undo.ts`）与公开标记日志；`reduceAction` 本身不依赖 React、
  IO 或全局变量。

## 3. 卡表与支持性校验

卡表唯一来源是 `src/protocol/seasons-cards*.ts`：

- `seasons-cards.ts`：基础 50 张（`BASE_CARDS`）。
- `seasons-cards-ext.ts`：扩展一/二各 20 张（`EXT1_CARDS` / `EXT2_CARDS`）。
- `seasons-cards-promo.ts`：由工作簿数据生成 91–94 号促销卡。
- `seasons-cards-all.ts`：合并为 `SEASONS_CARDS` / `CARD_BY_ID`，并含 222 号 Replica。
- `seasons-workbook.ts`：94 行原始工作簿数据，仅用于生成与 `card-workbook.test.ts` 的交叉校验。

`src/server/cards/base.ts` 只是把协议卡表重新导出，规则层与测试统一从 `cards/base.js` 取。

`src/server/cards/support.ts` 用**真实分发表**推导“这张卡是否可完整执行”，不再维护第二份手写
键清单：

- `effectKeyOf(def)`：`effect.typeKey ?? effect.type`。
- `declaredTriggersOf(def)`：主触发 + `triggers`。
- `cardSupportIssues(def)`：检查召唤、触发、激活、静态能力是否有处理器。
- `validateCardPool(cards)`：卡池级校验（重复 id、名称、分数/费用、未实现扩展卡等），
  由 `cards:verify` 与测试使用。

新增卡牌时，先加数据，再让 `cardSupportIssues` 归零；不要为了让校验通过而往清单里塞名字。

## 4. 处理器分层

| 文件 | 表/入口 | 用途 |
|---|---|---|
| `cards/effects.ts` | `SUMMON_EFFECTS`、`summonChoiceFor`、`runSummonEffect` | 进场效果与进场选择 |
| `cards/activation-handlers.ts` | `ACTIVATION_HANDLERS`、`activationNeedsChoice` | 齿轮/激活效果 |
| `cards/event-handlers.ts` | `TURN_END_HANDLERS`、`ROUND_END_HANDLERS`、`SEASON_CHANGE_HANDLERS`、`SCORE_HANDLERS` | 时点触发与终局计分 |
| `cards/registry.ts` | `registerCards` / `cardById` | 受信任的自定义卡注册（进程级，不是玩家上传代码的入口） |

`cards/support.ts` 还声明了两类“引擎自有”入口：

- `ENGINE_ACTIVATION_KEYS`：需要读写牌桌整体状态的激活（如 `crystal_orb`、`mirror_of_seasons`、
  `tree_of_light`），实现仍在 `engine.ts`。
- `ENGINE_TRIGGER_KEYS`：由引擎在特定时点接续的触发（如 `speedwall`、`chrono_ring`）。

这两组是**已知的结构缝**：卡牌逻辑并不全在 `cards/` 下。新增此类效果时，优先放进处理器表；
确实需要全局状态时，再登记到这两组并补测试。

## 5. 结算与日志

- `rules/state.ts:resolveLog(before, after, source, timing, summary?)` 把一次卡牌效果产生的
  多条日志合并为一条带 `resolution` 的公开记录；`resolution` 只含公开数据，不含动作载荷或隐藏牌 id。
- `pushLog(log, t, msg)` 只追加公开日志；旧回放里的 `seats` 私有标记仍会在视图层过滤。
- `reduceAction` 给本动作新增的日志盖上 `action` / `actor`；`reduce` 只给之后追加的公开标记
  （`logPublicMarks`）补章，不再重扫整段历史。
- 视图层 `publicLog()` 按不可变 log 数组缓存过滤结果；同一状态给多名玩家/回放取视图时只过滤一次。

## 6. 隐藏信息

- `playerView(state, player, viewerSeat)` 中 `self = viewerSeat === player.seat`；手牌、两年牌库、
  徽章抽牌、整理候选只对本人返回，其他人的对应字段为 `null`。
- 对手的 `pendingChoice.options` 只保留标题/数量等公开信息；`energy_swap` 的储备与
  `vampiric_crown` 的分支另行裁剪。
- 回放 `replay.project` 用 `logCount` 截断日志，并强制 `canUndo/canUseConsole/myTurn = false`。
- `privacy.test.ts` 专门验证隐藏信息不会从视图泄漏。

## 7. 撤销

`rules/undo.ts:reduceWithUndo` 在动作前用 `structuredClone` 保存快照；`undo` 恢复快照并递增
`actionSeq`。以下边界会关闭撤销窗口：换回合/阶段/月份、揭示隐藏牌、`end-turn`、摸牌数变化、
日志出现“展示手牌”、以及存在不属于当前行动者的待选。`canUndo` 只对进行中的对局为真。

## 8. 前端结构

- `web/Panel.tsx`：牌桌容器与动作编排（`SeasonsTable` 仍是最大的单组件）。
- `web/PlayerIdentity.tsx`：玩家身份条（水晶/牌面分/徽章/季节骰/年份牌库）。
- `web/summon-plan.ts`：纯函数召唤计划（是否有选择、起始步骤、剩余费用、是否必须用卡上元素），
  由 `summon-plan.test.ts` 覆盖；`Panel` 不再内联三份费用推导。
- `web/ChoiceModal.tsx`：待选应答；`web/LogPanel.tsx`：日志渲染与缓存；
  `web/ReplayControls.tsx`、`web/ResultScreen.tsx`：回放与终局。
- `web/log-elements.ts` 是浏览器端日志分词器，刻意不用 lookbehind（兼容旧 Safari）；
  服务端 `rules/state.ts:elementLogText` 是另一份实现。两者规则需同步修改。

## 9. 测试地图

| 文件 | 覆盖 |
|---|---|
| `server/engine.test.ts` | 基础规则、动作校验、视图 |
| `server/rework.test.ts` | 2/3/4 人完整对局（559 例） |
| `server/resolution-v2.test.ts` | 结算日志 v2 的结构与时机 |
| `server/feedback-log.test.ts` | 玩家反馈对应的日志回归 |
| `server/payment-preflight.test.ts` | 支付可行性预检 |
| `server/undo.test.ts` / `privacy.test.ts` | 撤销边界 / 隐藏信息 |
| `server/card-workbook.test.ts` | 94 张卡与工作簿逐项一致 |
| `server/rules-audit.test.ts` | 规则审计探针 |
| `server/diy-extension.test.ts` | 自定义卡池注册 |
| `web/summon-plan.test.ts` | 召唤费用纯函数 |
| `web/summon-discount.test.ts` | 减费交互 |
| `web/cards/TableCard.test.tsx` | 卡牌渲染 |

## 10. 已知结构债（不在本次大改）

1. `engine.ts` 仍是中心状态机（约 7.2k 行）；`resolveBranch`、`activate`、
   `resolveExtensionChoice` 是三条 500+ 行的选择链，彼此有重复分派。拆分会牵扯几十个私有
   辅助函数，风险高于收益，暂以注释和测试固定行为。
2. 少数效果在 `activate` 里按卡 id 特判（如 53/63/66/71/77/92），与处理器表重叠；
   新效果不应继续复制这种写法。
3. `Panel.tsx` 的 `SeasonsTable` 仍承担较多编排；已抽出的纯函数/身份条是后续继续拆分的样板。
4. 服务端与浏览器各有一份元素日志分词器，修改时必须成对验证。
