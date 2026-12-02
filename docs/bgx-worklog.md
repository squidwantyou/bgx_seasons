# BGX 工作日志（append-only）

> 用户 2026-12-01 17:33：「以后工作的每一步都要记录下来，这样以后就可以知道我们都做了什么。」
> **规则**：只追加，不改旧条目；一条一行到一小段；时间用 Asia/Shanghai；失败的尝试也记（连同原因）。
> 新条目加在文件**末尾**。跨班记忆 = 这个文件的末尾几条 + 各计划文档的 §0。

格式：`- YYYY-MM-DD HH:MM · 做了什么 · 为什么 · 结果/提交`

---

- 2026-12-01 16:17 · 接续 broken session `session-59f1f678`（cwd `/home/squid/seasons_web`，最后 5 次 `TRANSPORT` 失败，15:40 断）· 用户要求先找回工作方式 · 确认断线发生在迁移完成之后（`bgx.service` 14:56:59 起），工作未丢失；提炼 65 条真人消息存 `/tmp/broken-human.txt`
- 2026-12-01 16:20 · 线上 socket 级验收脚本 `/tmp/accept-bgx.mjs` 迭代到 v5，23/23 全过（静态资源/游客双会话/建房开局/隐私/轮抽 18 次/组牌/选骰/行动/聊天/认输）· 只验收不改代码 · 发现 #21 聊天面板被 `fullBleed` 挡掉、#20 卡池文案过时；测试房已 abort，真实活跃房未动
- 2026-12-01 16:30 · 更新 `TO_GPT.md`（§16 迁移完成、新增 §17 会话接续）与 `docs/games/seasons-migration.md`（§0 Phase 7、§9 T7.1–T7.5、§12 四条）· 让下一个我/GPT 能从文档接手 · 提交 `3995c99`（bgx_seasons `6aae7f4`/`552737d`）
- 2026-12-01 16:34 · 恢复四季夜间班：`schedule-93e1ea80` 改为 active，23:00 / 04:00 两段 · 原四段（00/03/05/07）迁机后被暂停且与 QQ bot 班次抢内存 · prompt 重写为「读文档→补台账→修一条→验证→部署→写文档→推两仓→私聊」
- 2026-12-01 16:40 · 新增 `scripts/backup-db.sh` + `/etc/cron.d/bgx-backup`（每天 04:30，保留 14 天）· 迁移后生产/开发/机器人同机，单点风险 · 首份 `/var/backups/bgx/bgx-20261201.db`（928K）核对 206 users / 49 matches / 27 feedback
- 2026-12-01 16:43 · `bgx.service` 加 cgroup 内存上限（`MemoryHigh=512M` / `MemoryMax=1G` / `MemorySwapMax=256M`）· 内存吃紧时先限 BGX 而不是拖垮 MariaDB 与 QQ bot · 未重启服务，RSS ~44MB，healthz ok
- 2026-12-01 16:47 · 评估 Playwright：装 `playwright@1.49.1`（headless chromium 131，~/.cache 860MB）· 旧机 11-23「不装」是 1.97G 内存所迫，新机 3.7G 可行 · 线上首页双视口 5.2s、无 pageerror、峰值 RSS 614MB
- 2026-12-01 16:52 · 落地截图工具 `apps/web/scripts/shots.mjs`（`pnpm --filter @bgx/web shots`）：自建 2 人局截 lobby/draft/organize/play × 桌面+手机，收尾 abort · SSR 冒烟看不见布局 · 首跑抓到首页 3 处布局 bug（记入 migration §9 T7.6，留给四季班修）；提交 `2631ea5` / `fdab1e6`
- 2026-12-01 16:56 · 用户授予完整决定权（「以后都由你来做决定吧，小触手」）· 写进 `TO_GPT.md` §0.1、`~/.dsh/AGENTS.md`、两份夜间班 prompt · 提交 `c9481cc` / `b561f75`
- 2026-12-01 17:40 · 新增 06:00 框架改进班（`schedule-4af54630`，首次 2026-12-02 06:00）+ `docs/bgx-framework-plan.md`（B1 主页反馈按钮 / B2 四季物语调最前）+ 本 worklog · 用户要求「每一步都记录」· 框架班与四季班分工写进 plan §2
- 2026-12-01 23:00–23:15 · 四季夜班：修 `apps/web/scripts/shots.mjs` 视口 bug（Playwright 只认 `viewport:{width,height}`，此前手机图全是 1280×720）→ 补反馈台账 #20–#40 + 自查 A1 → 修 #20 卡池标签、#22/#33 我的回合提示、#23「战况」出框、#32 弃牌数、#40 同分比场上牌数（含单测）、A1 手机牌桌季节轮压字 · 为什么：T7.6 三处布局是截图查出、SSR 冒烟看不见的；同分规则查了 cunlema.cn 官方速览「场上能力卡数量多者胜」才动手 · 结果：971 tests / smoke 1889 / 8 张真视口截图 36.7s·526MB / 部署 `index-C_G5t7Dw.js`（23:07）· 提交见 `boardgamex` 与 `bgx_seasons` 同轮
- 2026-12-02 04:03 · 四季夜班：修反馈 #29/#34/#38（伊斯塔卷轴/精灵捕捉网第二次寻牌自动进手无日志，补「获得『牌名』」）、#35/#39（冥界狱犬弃牌，新增 `SeasonsLogEntry.seats` 私密日志：本人见牌名、对手/观战只写张数）、#27（魔环/雕像改用 `crystalsAfterGain()` 实收，爪牙抑制时写「获得 0 水晶」）· 为什么：上一班交接指定这批「日志看不到牌名」，且弃牌属背面隐藏信息不能全公开 · 结果：974 tests（新增 3 条）、三包构建、部署 `index-CAtynEpF.js`（04:03，healthz OK）；文档 §0/§9 T7.8/§12、triage、TO_GPT §5/§19 已更新
- 2026-12-02 06:02 · 框架班 B1 实现：`FeedbackDialog` 与 `useDialog` 从 `apps/web/src/games/seasons/` 移到框架层 `apps/web/src/components/` + `apps/web/src/hooks/`，`gameId='bgx'` 时换用「网站反馈」文案（明确规则/卡牌问题请在对局内提）；大厅加入口「网站不好用，或想给框架提建议？告诉开发者」；`scripts/export-seasons-feedback.mjs` 支持 `--game=bgx` → `docs/bgx-feedback.md`；`scripts/sync-feedback.sh` 一次导出 seasons+bgx 并提交推送 · 为什么：反馈管线是框架资产，放在 seasons 插件下会让大厅依赖插件，也让反馈入口只能在对局里出现 · 结果：974 tests、web build、smoke 1889 次渲染全过
- 2026-12-02 06:03 · B1 部署与线上验收：`deploy-local.sh` 06:02:35 完成，入口 `index-1yDhhDPl.js` / `index-B-HM5jhr.css`；Playwright 在线上大厅点入口→填表→提交，收到「收到，谢谢！」，随后删除自检记录（feedback id 41，bgx 0 条）；截图 `apps/web/shots/202612020602/`（lobby 桌面/手机、feedback-dialog-desktop）；`sync-feedback.sh` 跑一次生成并提交 `docs/bgx-feedback.md`（提交 `f233652`，已推送）

- 2026-12-02 · GPT 指定反馈修复收尾 · 完成 #35/#39/#57 的受限公开/无限制私密弃牌，#48/#51 妖精逐张来源，#49/#52 实际收入与爪牙原因，#53 王座，#65 新表王冠，#56/#59 阿瑞斯来源和候选分区，#68 空年份入口；按用户要求关闭 #13/#62/#66/#64/#30，不开发其旧建议。并复核保留/转交/溢出/重骰/复制/换季等日志，新增 61 项回归；其余部分与未处理项保持不动。结果：14 文件 / 1243 项测试、三包构建、双视口浏览器、1937 次 SSR 通过；SSR 首次 8.02ms 超预算，复测 5.398ms、最终 5.911ms，未改 6ms 阈值。唯一台账 36 完成 + 17 已修复 + 6 部分 + 4 未处理；两仓 TO_DS 同文。重启本地服务且保留测试数据库，HTTP 检查通过；未提交、推送或部署。详见 `docs/audit/log-followup-2026-12-02.md`。
- 2026-12-03 · GPT 按用户本轮指令完成财富之手逐次减费、卡上来源/冬杖组合支付、撤回日志及弃牌堆信息屏障、完整结束局回放和全局激活/费用链预检 · 回放需要事务快照、API 与核心协议，必要跨界文件登记 T8.4，由 DS 框架班复核整合；不改账号/聊天/MatchPage/B2/#42，不要求另造第二套回放。17 文件 / 1326 测试、三包构建、素材、5 项归属测试通过；SSR 曾超预算，隔离复测 1937 次均值 3.751ms（门槛 6ms 未改）。两仓主分支交接改为当前事实，反馈沿用真实导出 68 条并补 #69-#73 待处理，H03 搁置。本轮按用户授权直接交付，合并及部署待 DS 回执；上一批 94 卡与 T8.3 已由 DS 完成，不再列为待办。
