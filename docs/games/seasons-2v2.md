# 四季物语 2v2 组队赛

## 规则

- 对局设置里把「对局模式」选为 **2v2 组队赛（4 人）**；固定 4 名玩家，等待页由房主分队。
- 每人仍然独立轮抽、组牌、行动；队友之间不共享手牌/能量/水晶，规则与个人赛相同。
- 终局把**同队两人的个人分相加**得到队伍总分，总分高的队伍获胜；两队总分相同即平局。
  - 队伍平局不适用个人赛「同分比场上牌数」的破平规则。
  - 个人分的算法不变：水晶 + 卡面分 + 终局效果 − 手牌惩罚 − 徽章惩罚。
- 组队赛的牌库**移除「盗窃妖精」**（id 41，`thieving_fairies`）。这是组队赛唯一的规则改动。
- 认输仍按个人处理：认输者退出，队友可以继续；当只剩一支队伍有未认输玩家时立即终局，
  该队获胜（即使此时总分落后），并输出两队的完整总分。

## 实现要点

- 协议：`seasonsCatalog.options` 增加 `mode: 'solo' | 'team'`（默认 `solo`）；
  `SeasonsGameView.teams`、`SeasonsResultView.teams` 与 `winnerTeam` 只在组队赛出现。
- 框架：`boardgamex` 的 `GameEngine.teamSizes(options)` 按本局选项动态返回 `[2, 2]`，
  因此同一个游戏 id 仍支持 2–4 人个人赛。等待页改模式会清空已保存的分队。
- 引擎：`setup(playerCount, options, rng, ctx)` 接收框架分好的 `ctx.teams`，校验恰好两队、
  每队两人、覆盖全部座位，并写入 `SeasonsState.teams`；`finishGame` 按队求和；
  `rankings` 给同队成员相同名次、`score` 为队伍总分。
- 前端：牌桌玩家名旁显示队伍标签；终局结算弹窗显示队伍总分与胜队；
  页面标题按 `winnerTeam` 而不是个人座位判断「你赢了/这局输了」。
- 测试：`src/server/engine.test.ts` 的「seasons 2v2 组队赛」覆盖分队校验、去牌、按队求和、
  平局、认输终局；`src/web/team-ui.test.tsx` 覆盖组队 headline 与终局弹窗。

## 兼容性

- 个人赛的 `state.teams` 为 `undefined`，旧存档与旧回放不受影响；`view` 始终给出
  `teams: null`，客户端可安全判断。
- 组队赛不结算 Elo（框架在 `matches.teams` 非空时跳过），`ratingChanges` 为 `null`。
