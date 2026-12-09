# 四季物语动作 / 条件 / 时机清单

> 2026-12-09 · 候选生成器 v2 的输入规格（讨论稿）
> 目标：先把「玩家到底能做什么、什么时候能做、为什么难」列清楚，再决定候选怎么枚举、怎么剪枝。
> 依据：`src/protocol/seasons.ts:269-326`、`src/server/engine.ts:7147-7202` 及各 handler；人类动作频率来自生产库 118 场 / 15,636 条。

## 0. 一句话结论

顶层动作只有 **11 种**在真实对局中会出现，但每种动作的「合法条件」横跨阶段、轮次、资源、卡面、目标、连锁选择六层；真正的组合爆炸不在动作类型，而在 **同一动作的参数空间**（支付来源、减费声明、牺牲/弃置哪张、分支、分配）。候选生成器应按「动作类型 → 硬前置 → 参数轴 → 连锁」四层展开，而不是把动作当成固定枚举。

## 1. 时间轴与窗口

```
轮抽 9 轮（同时选，手牌左传）
  → 组牌：先选 3 张 hand（第 1 年），再选 3 张 library2（第 2 年），余 3 张 library3
  → 36 个月循环：
      月初掷骰（活跃人数 + 1 颗）
      → 选骰窗口：按 currentPicker 顺序各选 1 颗
      → 行动轮：按选骰顺序，每人行动一次（行动可多次，直到 end-turn）
      → 月推进：未被选走那颗骰的 pip（1–3）
      → 季末 / 年末结算
```

| 窗口 | 谁在决策 | 可用动作 | 备注 |
|---|---|---|---|
| W1 轮抽 | 所有未完成本轮的人（同时） | `draft-pick` | 每人 9 次，手牌逐轮左传；对手本轮选了什么公开 |
| W2 组牌 | 每个玩家 | `organize`、`organize-reset` | 两次 `organize`：3 张 hand + 3 张 library2 |
| W3 选骰 | `currentPicker` | `draft-dice`；`use-badge` 1/2/3 | 徽章可以在选骰时用（`turnOwner===null` 且 `currentPicker===seat`） |
| W4 行动 | `turnOwner` | `summon`、`summon-otus`、`activate`、`transmute`、`transmute-batch`、`use-badge` 1/2/3、`end-turn`；`use-badge` 4 仅在 `die_draw_bonus` 弹窗 | 同一回合可多次召唤/激活/晶化，直到资源或等级耗尽 |
| W5 选择 | `pendingChoice.choosingSeat` | `resolve-choice` | 可以打断别人的行动（如乌姆牢笼、多人选择）；`badge-keep` 是例外 |
| W6 回合末/月/季/年末 | 自动 | 无（内部 `pendingChoice` 自动推进） | `finish_turn`/`start_month`/`finish_round` 等不是玩家决策 |
| W7 任意 | 任意玩家 | `resign` | 2 人局可认输；训练一般不用 |

## 2. 顶层动作

| 动作 | 窗口 | 硬前置（引擎实际校验） | 候选轴 | 判断难点 |
|---|---|---|---|---|
| `draft-pick` | W1 | `phase==='draft'`；`drafted.length===draftRound`；`cardUid ∈ draftHand` | 当前 `draftHand` 的每一张（9→1） | 看不见后续包；要同时考虑三年曲线、卡间 combo、传给对手什么 |
| `organize` | W2 | `phase==='organize'`；`!organizeDone`；3 个不同 uid 均在 `drafted` 中；第一次写 `organizeYear1`，第二次写 `organizeYear2` 并把剩余放 `library3` | 第一次 `C(9,3)=84`；第二次 `C(6,3)=20`；合计 1,680 种 | 三年分配；哪些牌第 1 年就要上手、哪些留后两年；library 是隐藏信息 |
| `organize-reset` | W2 | 同上，且未 `organizeDone` | 1 | 撤销重排，本身不改变信息 |
| `draft-dice` | W3 | `phase==='play'`；无 pending；`turnOwner===null`；`currentPicker===seat`；骰未被选 | 未选走的骰（2p 3 颗 / 3p 4 颗 / 4p 5 颗） | 骰面资源 vs pip（pip 决定本月剩余时间）；先选者成为行动阶段首位；同刻还要决定是否用徽章 |
| `summon` | W4 | `phase==='play'`；无 pending；`turnOwner===seat`；`cardUid ∈ hand`；`gauge > played.length`；费用够；非 222/73；54/68/83 的进场条件；召唤效果不能是 unimplemented | 手牌每张 × 支付方案（储备/卡上来源、元素分配）× 减费声明（`discountedElements`）× 灵活费用声明（`paidElements`） | 支付来源是策略（保住卡上能量/储备）；召唤可多次；进场效果可能继续弹选择；`summonError` 只报费用，不报 54/68/83 进场条件 |
| `summon-otus` | W4 | 同 `summon`，但牌来自 `state.otusPool`；同一 `sourceUid` 本行动轮每座位只能一次；73/222 不可 | 池中每张 × 支付方案 | 猫头鹰池是公共信息；每轮一次的限制让时机很关键 |
| `activate` | W4 | `phase==='play'`；`turnOwner===seat`；牌在 `played`；未锁；可激活；本回合未用过（`activatedThisTurn`，按 `cardUid`/`cardUid:abilityKey`）；`activationPreflight` 通过（含费用、牺牲、目标、后续候选） | 每张可激活牌 × 每个 `abilityKey` × 支付方案 × 目标（牺牲/夺取/复制/选元素） | 94 张牌里激活条件高度卡面化（53/66/71/77、92、63 神盾、自牺牲、双技能…）；很多激活会开 `branch`/`card_pick`/`element_pick`；本回合一次是硬限制 |
| `transmute` | W4 | `phase==='play'`；`turnOwner===seat`；`canTransmute`，或水晶骰已结算且有 59 号转化盘；所选元素有可用能量（含卡上） | 4 种元素（每次 1 个） | 季节收益表（冬 1/1/2/3、春 2/1/3/1、夏 3/2/1/1、秋 1/3/1/2）+ 徽章 2 的 +1；**引擎当前不消耗 `canTransmute`，可重复调用**（见 §6） |
| `transmute-batch` | W4 | 同 `transmute`；`elements` 至少 1 项、同元素不重复、数量为正、总量够 | 可用元素的非空子集 × 各元素数量 | 批量省决策步数；和单次 `transmute` 的收益完全等价，但会少给对手反应/少消耗行动轮？需要规则确认 |
| `use-badge` 1/2/3 | W3 或 W4 | `phase==='play'`；`turnOwner===seat` 或（`turnOwner===null && currentPicker===seat`）；`badgesUsed<3`；无 `badgeDraw` | badge 1：`fromElements` 2 个（可重复）× `toElements` 2 个 × 支付来源；badge 2：无参数（+1 晶化）；badge 3：无参数（+1 等级） | 每人全局 3 次，徽章 2 可叠加（默认设置）；同一徽章可重复用；选骰时用徽章会改变本月资源/时间规划 |
| `use-badge` 4 | W4（仅 `die_draw_bonus` 弹窗） | 同上；`turnOwner===seat`；目标骰是自己选中的、有抽牌图标；`pendingChoice.key==='die_draw_bonus'`；本行动轮未升级过抽牌 | `dieId`（通常 1 个） | 不是普通行动，是弹窗内的中断；用后直接摸 2 选 1，不再走普通抽牌 |
| `end-turn` | W4 | `phase==='play'`；`turnOwner===seat`；无 pending | 1 | 结束前要把能做的做完；剩余骰 pip 决定本月推进；若 `die_draw` 未结算，end-turn 会放弃抽牌 |
| `resign` | W7 | 未结束、未认输 | 1 | 2 人局才有意义；训练一般屏蔽 |
| `undo` | — | 协议里有，engine dispatch 没有 case | — | 前端/回放用，bot 不用 |
| `steadfast` | — | 协议里有，engine dispatch 没有 case | — | 实际是 `branch` 的 `steadfast_die`，见 §6 |
| `badge-keep` | W5 | 仅 `player.badgeDraw` 存在（只有 console/测试会设，线上无赋值点） | 2 张中选 1 | 目前是死路径；先不进候选 |

## 3. 选择应答（`resolve-choice`）

| kind | 何时出现 | 选项语义 | 候选维度 | 备注 |
|---|---|---|---|---|
| `element_alloc` | 获得/支付/减费/复制 | `amount` 个元素分到 4 槽；`maxPerElement` 上限；`mode:'pay'` 支付；`allowPartial` 可少分；`target:'card'` 放卡上 | 4 槽的整数组合，和 = `amount`（或 ≤）；通常 4–20 种，`amount` 大时可达 120 | 支付时要带 `paidSources`（储备/卡上）；`then:'summon_cost'` 是减费链 |
| `element_pick` | 选 1 种元素（可得/可付） | 选 `element`，可带 `paidSources` | 4 种 | 需要判断哪种元素最缺/最值钱；有的效果限定同元素 |
| `element_multi` | 生命药剂/多元素转化 | `options.elements` 给出每种可转数量；必须选全部类型 | 基本只有支付来源；类型集合固定 | 生命药剂必须晶化全部储备；元素护符等可能不同 |
| `card_list` | 抽牌保留、排序、分配 | `keep` 张保留；`orderOnly` 只排序；`mandatoryKeep` 强制留；`distribute` 把其余分给对手；`after` 接弃牌 | `C(n,k)`；`orderOnly` 是 `n!`（n 常 2–5）；`die_draw` 可空（除非 mandatory） | 人类数组 404 条，长度 1 的 325 条；长度 3 的 57 条是排序/多留 |
| `card_pick` | 选 1 张牌（手牌/场上/对手/公共） | `pendingCards` 中选 `uid`；部分 key 还要 `seat`/目标 | `n` 张（通常 ≤10），特殊 key 再乘目标 | `argosian_tangleweed` 必须选目标；`urmian_psychic_cage` 是 branch/牺牲链；`naria_distribute` 逐张分配 |
| `multi_player_pick` | 多名玩家依次选择 | `options.players` 队列；每人从自己 `played` 选 1 张，`purpose:'return'` 收回魔器 / `'sacrifice'` 牺牲 | 自己场上的牌（≤7） | 依次进行，每人信息集不同；不是一个人选完 |
| `sacrifice_cards` | 巨龙骸骨/噬魂匕首/牢笼 | 选 1 张（骸骨可 3 张）；`source:'hand_or_play'` 时可弃手牌；`then:'necrotic_energy'` 限定随从 | 场上（+手牌）每张；骸骨 `C(n,3)` | 神盾可代替牺牲并得 10 水晶；牺牲税（水晶泰坦）3/张 |
| `branch` | 二选一/多选一（抽牌徽章、牺牲来源、复制、兑换…） | `options.branches[{id,label,enabled}]`，选 `id` | 启用分支数（常 2–5） | 分支可能继续开 `card_pick`/`element_pick`/支付；必须把下游候选一起算 |
| `month_advance` | 时光之靴等 | `direction:'forward'|'backward'`，`steps:1..3` | 6 种 | 季节收益、年末/游戏结束时机都在这里 |
| `energy_discard` | 储备上限下降/效果弃能 | 从 `available` 弃掉 `amount` 个 | 4 槽组合，和 = `amount` | 只能弃储备（`paidSources` 也限 reserve） |
| `energy_swap` | 骰面奖励导致储备溢出 | 在 `current+incoming` 中保留 `total` 个；或给 `discard` 溢出 | 4 槽组合，和 = `total`；上限 120 左右 | 骰面奖励结算时的隐性选择；人类不一定会意识到 |
| `round_end_order` | 回合末多张牌要结算 | 选下一张结算顺序 | 场上带回合末效果的牌 | 是 `card_pick`，不是独立 kind |

**内部 kind（不是玩家决策，`promoteQueued` 自动推进）**：`finish_turn`、`finish_round`、`finish_game`、`start_month`、`month_step`、`complete_month_move`、`season_change_seat`、`summon_entry`、`round_end_player`、`round_end_card`、`steadfast_next`。候选生成器只处理 `choosingSeat` 且非自动的 kind，其他直接放行。

## 4. 条件为什么复杂：六层

1. **阶段/窗口**：draft/organize/play；`turnOwner` vs `currentPicker` vs `choosingSeat`；pendingChoice 会阻塞除 `resolve-choice`/`resign`/`badge-keep`/badge4 之外的一切。
2. **资源/容量**：能量（储备 + 卡上 + 封印）、水晶、召唤等级（`gauge > played.length`）、手牌数、徽章次数、牌堆/弃牌堆。
3. **次数限制**：每张牌每回合激活 1 次；每个猫头鹰池每行动轮每座位 1 次；徽章全局 3 次；badge 4 每行动轮 1 次；`transmute` 当前**没有**每回合 1 次限制（见 §6）。
4. **卡面条件**：54/68/83 的进场条件；53/66/71/77/92/63 等激活前置；自牺牲/神盾替代；双技能 `abilityKey`；减费/灵活费用/冬季法杖。
5. **目标与连锁**：召唤进场效果、激活的 `request`、死亡/离场触发、回合末排序、多人依次选择；一个动作可能变成 2–4 个决策点。
6. **信息与时机**：轮抽传递、牌堆顶、对手手牌不可见；季节转化值、pip 推进、年末/游戏结束；同一动作在月初/月末价值完全不同。

**view 已经给的合法性提示**（候选生成器应优先用，避免逐候选 dry-run）：
- `hand[].summonError`：仅「自己回合、无 pending、play 阶段」时给，且只覆盖费用，不覆盖 54/68/83 进场条件。
- `played[].activationErrors`：按 `abilityKey` 给错误信息，覆盖费用/条件/目标/后续候选的 preflight；这是激活候选的主要过滤器。
- `played[].used` / `usedAbilityKeys`：本回合已激活。
- 其余（召唤进场条件、支付来源枚举、branch 下游、牺牲税）需要候选生成器自己算或调引擎。

## 5. 候选生成策略（初稿）

| 动作/选择 | 策略 | 上限 |
|---|---|---|
| `draft-pick` | 全量 `draftHand` | ≤9 |
| `organize` | 第一次 84 全量；第二次 20 全量；跨两次用 beam 32（按手牌分/费用曲线/组合分） | 32 |
| `draft-dice` | 全量未选骰 | ≤5 |
| `summon` / `summon-otus` | 每张手牌/池牌 × 支付方案（reserve-first / card-first / balanced）× 减费声明；每张牌最多 3 个支付方案 | 200 总 |
| `activate` | 每张可激活牌 × 每个 `abilityKey`（用 `activationErrors` 过滤）× 2 个支付方案 × 目标 top-k | 200 总 |
| `transmute` | 4 元素全量 | 4 |
| `transmute-batch` | 单元素全量 + 双元素组合 top-16（按季节收益） | 20 |
| `use-badge` 1 | `from` 多重集（10）× `to` 多重集（10），按净收益剪枝 top-16 | 16 |
| `use-badge` 2/3/4 | 全量（1–2） | 2 |
| `end-turn` | 1 | 1 |
| `element_alloc` | 按 `amount` 生成组合；按即时收益/支付余量排序 top-64 | 64 |
| `element_pick` | 4 种 × 支付方案 top-2 | 8 |
| `card_list` | `C(n,k)` 全量（n≤9）或 top-64；`orderOnly` 全排列（n≤3）或 beam | 64 |
| `card_pick` | 全量 `pendingCards`，特殊 key 乘目标 seat | 32 |
| `sacrifice_cards` | 全量；骸骨 `C(n,3)` top-20 | 32 |
| `branch` | 全量启用分支；下游选择递归展开 1 层 | 16 |
| `month_advance` | 6 全量 | 6 |
| `energy_discard` / `energy_swap` | 组合 top-32（按保留价值） | 32 |

全局上限仍建议 200，但**按动作类型配额**（每类至少 1–4 个），避免 `summon` 支付方案挤掉 `end-turn`/`activate`。候选 key 用 canonical JSON（元素/uid 排序、支付来源规范化），去重后再排序。

## 6. 待确认 / 已知坑

1. **`transmute` 可否一回合多次**：engine 的 `transmute`/`transmuteBatch` 只检查 `canTransmute`，不把它置 false；`transmutedThisTurn` 只记日志；`engine.test.ts:4540` 甚至期望第二次 `transmute` 成功。实体规则应是「每回合 1 次晶化」。训练前需要主人裁定：按引擎（bot 可无限晶化）还是修引擎（加每回合一次）。这直接决定候选空间和强度。
2. **`steadfast` 是死动作**：协议有 `steadfast`，dispatch 没有 case；实际流程是 `branch:steadfast_die`。候选生成器应忽略 `steadfast`，不要把它当顶层动作。
3. **`badge-keep` 是死路径**：`badgeDraw` 只在 console/测试里赋值，线上没有 setter；`badge-keep` 不应进候选。
4. **`summonError` 不覆盖进场条件**：54/68/83 的 `summonEntryError` 不在 view 里；候选生成器要么本地实现这三条，要么对候选做一次 `reduce` dry-run。
5. **`activationErrors` 只在「自己回合、无 pending」时给**；如果候选生成器在对手回合/选择链里推演激活，需要自己调 `activationPreflight`（engine 内部函数，未导出）。
6. **BGA 适配器只用于训练先验**：`draft-pick` 是 exact；dice/summon/activate 是 partial（缺支付/技能），不要用它们做「合法候选覆盖率」的分母。

## 7. 与神经网络的接口

- 一个决策点 = `(view, seat, candidates[])`；候选 = `{action, key, meta}`。
- 候选生成器只读 `view` + 卡表；不读 `state`（避免泄漏）。
- 每个候选附 16 维「规则特征」：资源差、分数差、季节收益、支付余量、协同数、节奏（pip/月）、风险（对手可响应）。
- 训练时先做覆盖率审计：人类动作必须能在候选集里找到 canonical 匹配；目标 ≥99.5%，按动作类型分别统计。
