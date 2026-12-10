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

## 2026-12-07

- 13:11 · 评估“替换不同版本规则集”的难易度（用户提问，未改代码）：按卡池/卡牌数据/基础数值/
  基础流程/同部署并存五档，核对 `engine.ts` 卡池装配、`rules/const.ts`、效果分发表、`cards/registry.ts`
  与 web 静态卡表、宿主 loader 与 matches 表。为什么：决定做“平衡版/第二版”时走哪条路。
  结果：换卡池约半天；同 id 改数值数小时~1 天（会改变在途局与旧回放）；新卡复用 handler 1-3 天；
  新机制 0.5-2 天/个；改数值规则数小时但全局；改流程数天~2 周；同部署并存多套规则集 1-2 周起
  （state/options/web/host 均无 variant 抽象）。建议：基础 id 1-94 冻结，变体卡用新 id 并入 protocol
  union 表，state 加 variant，数值规则收敛 descriptor；仅整体替换则改数据+常量、bump rulesVersion、
  排空在途局后部署。测试基线：17 文件 / 1469 测试全绿。
- 13:36 · 追问评估：以“禁多次晶化特权（徽章 2 每回合限一次）”为例核对 option 级改动路径：
  catalog+schema（照 consoleMode 模板）、setup 把开关落进 state、`useBadge` 徽章 2 分支加守卫、
  view 透出 + Panel/PlayerIdentity 置灰、补 1-2 个引擎测试。结论约半天，不动卡表/流程/回放格式。
  另记：若语义是“+1 只对每回合第一次晶化生效”，需在 5 处 `crystalBonus()` 调用点做消费状态，
  约 1-2 天。
- 13:45 · 实现“对局设置”开关「禁用晶化特权叠加」（语义 A）：复用 `consoleMode`（label 改为「对局设置」），
  schema 允许 `enabled`/`noCrystalBadgeStack` 且去重；setup 写入 `state.noCrystalBadgeStack`；
  `useBadge` 徽章 2 第二次使用返回 `crystal_badge_once`；view 透出，Panel/PlayerIdentity 置灰按钮并提示。
  为什么：让房主按局限制徽章 2 叠加，不改基础规则。结果：`a1e4919`；1471 tests、typecheck、build 全绿。
- 13:45 · 修 `panel-hand.test.tsx` 缺 `expectedPlayers`（host MatchView 新字段），否则 typecheck 基线就红；
  `ae71cb8`。为什么：不修无法用 typecheck 验证本次改动。结果：typecheck 恢复通过。
- 13:44 · 部署 `a1e4919` 到 thinktwice.top/bgx：`deploy-local.sh` 13:44:38 完成，healthz OK，
  入口 `index-t9y0wZ_q.js`（旧 `index-C7VDw0mv.js`）；线上已验证 `/api/games` seasons 正常、
  测试房 option 往返（DB `consoleMode:["noCrystalBadgeStack"]`）、部署产物 setup/view 透出开关、
  第二次徽章 2 返回 `crystal_badge_once`。测试房均为 private 且已 abort。
- 15:25 · 按用户指定规范卡名：17 龙颈、18 魔法书、30 遗忘之瓶、42 诅咒契约、50 诅咒之魂、
  57 女神雕像、70 暗影大鼠、72 熔岩核、83 阿瑞斯的模仿；英文撇号统一为 ASCII（54/56/59/75/80/83/88/93
  及对应 descEn、复制牌 descEn），同步 workbook/引擎日志/测试 → 1471 tests 全绿、build 通过；
  提交 `7042110`。15:25:29 部署（入口 `index-BRRPGaeY.js`），线上 bundle 旧名 0 处、新名齐全、
  部署产物非 ASCII 撇号 0 处。

## 2026-12-08

- 12:39 · 勘察 bgx_seasons 与 boardgamex 的组队接口：框架目前只有静态 `meta.teamSizes`，
  会把整个游戏锁成组队；四季还需要 2–4 人个人赛，因此不能静态声明。决定给框架加
  「按本局 options 动态返回 teamSizes」的引擎钩子，四季用 `mode: 'solo' | 'team'` 接入。
- 12:44 · 框架 `boardgamex`：`GameEngine.teamSizes?(options)`；`matches.ts` 的
  `expectedPlayersOf/teamTotalOf/teamsOf/setTeams/setExpectedPlayers/startMatch/viewFromContext/summaryOf`
  改为按 `storedOptions` 计算；改选项导致队伍结构变化时清空 `matches.teams` 并广播
  `teams_cleared`；`listMatches` 补 `options` 列。新增 `apps/server/src/matches-teams-mode.test.ts`
  覆盖动态人数、分队、开局、切回个人赛清队；framework server 130 tests 全绿。
- 12:46 · 四季协议/引擎：catalog 增加 `mode` 选项；新增 `SeasonsTeamView/SeasonsTeamScore`、
  `result.teams/winnerTeam`、`view.teams`；`setup` 接收 `ctx.teams`，2v2 固定 4 人、校验两队
  各 2 人，牌库过滤 id 41「盗窃妖精」；`finishGame` 按队求和、同分平局；`rankings` 同队同 rank；
  认输时一支队伍全员退出即终局，存活队获胜。
- 12:49 · 前端：`PlayerIdentity` 显示队伍标签；`FinalScoreDialog` 显示队伍总分/胜队/队伍名次；
  `index.headline` 按 `winnerTeam` 判断「你赢了/这局输了」；新增 `src/web/team-ui.test.tsx`。
- 12:52 · 验证：`pnpm test` 187 engine tests（含 4 人 2v2 自动打满 36 个月）与 3 个 UI 测试通过；
  `pnpm typecheck`、`pnpm build`、宿主 protocol/game-kit/server/web 构建通过。
- 12:52 · 文档：新增 `docs/games/seasons-2v2.md`，更新 README 与 seasons-history；
  宿主 `docs/games/developing-games.md` 补充动态 `teamSizes(options)` 与清队规则。
- 12:54 · 部署 `e0eb6fa`（含框架 `ad1c325`）到 thinktwice.top/bgx：`deploy-local.sh` 完成，
  healthz ok，入口 `index-CQbF3vj_.js`。
- 12:55 · 线上 2v2 HTTP 冒烟：4 个匿名会话创建 `mode:'team'` 私密房 → 人数锁定 4、
  `teamSizes [2,2]` → 四人入座 → PUT 红/蓝队 → 开局 → 四个 socket 的 snapshot 均显示
  `view.teams`/`you.team`/`game.teams` 正确、`ratingChanges=null`、phase 进入轮抽 →
  abort 清理；9 项全 PASS。
- 12:55 · 发现宿主 `apps/server/src/seasons-protocol.test.ts` 仍断言 catalog 只有 3 个选项，
  改为 4 并补 `mode` 断言；framework server 130 tests 全绿。
- 12:55 · 全量验证：四季 18 文件 / 1484 tests（含 4 人 2v2 自动打满 36 个月）、
  typecheck、build 全绿。提交：framework `ad1c325`、seasons `e0eb6fa`。
- 备注：`src/web/assets/seasons/cards/222.jpg` 是本次会话开始前就存在的未提交改动
  （33KB JPEG → 4MB PNG），未纳入提交；部署构建会带上它，后续需要单独确认是否保留。
- 12:56 · 框架补一条边界修正 `c32eb94`：引擎实现 `teamSizes(options)` 并返回 null（本局个人赛）时，
  不能再回落到静态 `meta.teamSizes`；否则同时具备两种模式的游戏会被锁成组队。补跑动态组队测试通过。
- 12:57 · 用最新工作区重新部署（healthz ok，入口仍 `index-CQbF3vj_.js`）；重新跑线上 2v2 冒烟
  （建队房 → 分队 → 开局 → socket snapshot 校验 teamSizes/you.team/game.teams/Elo/phase → abort）
  全部 PASS。文档提交 `fb0b5d6`。
- 13:31 · 卡图瘦身：`cards-approved/` 统一压到 240px 宽（WebP q86），`cards-approved-full/` 压到
  320px 宽（WebP q90）；`cards/222.jpg` 实为 4MB PNG，转为 320px WebP 并改名 `cards/222.webp`，
  `back.webp` 原本已是 320px。原图 190 个文件（57MB）备份在
  `$HOME/bgx-seasons-card-art-backup-2026-12-08/`，不在 bundle 内。同步更新
  `scripts/import-card-images.cjs`、`scripts/verify-seasons-assets.mjs`（新尺寸断言）与
  `src/web/art.ts` 的 222 引用。资源总量 59MB → 约 6.1MB；`cards:verify` PASS、
  1484 tests / typecheck / build 全绿；13:31 部署完成、healthz OK，线上入口
  `index-ahjT63Ax.js`，`/var/www/bgx` 8.4MB，公开 222 WebP 34.5KB、详情 WebP 36.7KB。

## 2026-12-10

- 23:00 · 读 TO_DS.md（仓根 12-04 版，`bgx_seasons/TO_DS.md` 不存在 → 同文/无回传），§6 请回执的控制台交付 `702bb3f` 已确认在本地 `main` 历史内（`merge-base --is-ancestor`），本轮无新交付、不整合。
- 23:00 · inbox 清空 2 条（id 149、151）：#149 远古药剂应先 4 选 2 再定顺序（当前 4 选 1→3 选 1）；#151 财富之手给元素护符减免水元素实际扣土元素。两条均补入 `seasons-feedback-triage.md`，编号用 feedback.id。
- 23:08 · 修 #151（财富之手减免颜色）：`engine.ts` 灵活费用召唤有 `discountedElements` 时改按「各元素声明数 − 减免数」扣款（原先按声明顺序截取，导致减免水却扣土）；护符 `paid` 仍记全部声明元素（R05 语义，先误改成实际付款让 `rules-audit` 两条 + `payment-preflight` 一条回归，已回退）。新增 engine 测试。
- 23:14 · 修 #149（远古药剂）：请求 `pick:2` → `ChoiceModal` 多选分支（已选 x/2，选满可确认）→ 引擎弹 `potion_of_the_ancients_order`（先/后结算）→ 先选效果立即结算、后选进 `pendingQueue`（`potion_effect`）等前一个选择链结束再生效；旧 `{id}` 逐次动作兼容。新增 rework 引擎用例 + `choice-modal-potion.test.tsx` 2 例。
- 23:15 · 验证与部署：`@bgx/seasons` 1501 tests、typecheck、build；`@bgx/server` 19 文件 140 tests；`@bgx/web build`；`SSR_BUDGET_MS=8` 冒烟 1938 次均 6.341ms；一次性 Vite+Playwright 脚本走真实动作（4 选 2 → 顺序 → 得 4 能量 → 等级 +2）桌面/手机均过、无横向溢出，截图 `apps/web/shots/potion-20261210/`（临时脚本已删）。`deploy-local.sh` 23:15:08 完成、healthz OK，入口 `index-BUqqCINP.js` / CSS `index-BCHLSvRq.css`。
- 23:16 · 台账 #149/#151 改「已修复」写哈希与改法，统计 123 条（未处理 9→7，已修复 65→67）；`seasons-migration.md` 增 T9.24/T9.25、§0/§12 已更。
- 23:18 · 部署早于改台账，把 `bgx_seasons/docs/` rsync 到 `/opt/bgx/app/bgx_seasons/docs/`（与 deploy 脚本同一步），复核 `https://thinktwice.top/bgx/api/progress`：`done 129 / todo 8`，#149 已显示「已修复」。
