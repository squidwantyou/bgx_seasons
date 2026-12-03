# 当前规则与素材来源

- `卡牌基本数据与效果内容.xlsx` 为当前权威卡表，“建议修改为”优先；旧第六次修订表不再参与生成。
- 自 2026-12-04 起，后续开发只使用以下三份新版规则书：基础 `SEASONS_RULES_EN_NEW.pdf`、一扩 `SEASONS_EXT1_RULES_EN_NEW.pdf`、二扩 `SEASONS_EXT2_RULES_US_NEW.pdf`。
- 旧版三份 PDF 已完成历史比对，清理后不再保留工作副本；需要追溯时用 Git 历史，不再作为开发依据。新版与旧版的 48 页逐页正文比对、差异页图像复核及指纹见 `../audit/new-rulebooks-and-log-plan-2026-12-04.md`。
- `费用预检.txt` 为用户本轮详细说明；实现对照和固定对象自动结算边界见 `../audit/seasons-resolution-coverage-2026-12-04.md`，与卡表/此前明确裁定一起使用。
- 用户最新明确裁定和已批准卡表修订继续有效；新版内部存在卡图/正文矛盾时先报告，不自行改卡。天秤的新版卡图写 3 换 12，同页正文及已批准卡表写 3 换 9；用户于 2026-12-04 明确确认继续按 3 个同类元素换 9 水晶执行，另叠合法晶化加成，不改为 12。
- `ui-score-references/`、`ui-rule-markers/` 保存仍用于标记重建的输入。
- `陷阱.jpg` 为用户提供的牢笼陷阱标记原图；`scripts/build-rule-markers.cjs` 将其原样接入 `markers/user-trap.jpeg`，卡面显示及响应完成后移除均由真实规则状态驱动。
- 正式卡图已按新表简写逐一匹配，共 94 张，生成到 `apps/web/src/assets/seasons/cards-approved/` 和 `cards-approved-full/`；卡背及复制牌单独保留在 `cards/`。
- 原始 `cards.zip` 是本地导入输入，不是运行依赖，也不提交到 Git。源码检出已包含完整运行卡图；只有重新导入时才需把原 ZIP 放到此目录，运行 `pnpm cards:audit`、`pnpm cards:images`，之后 `pnpm cards:verify`。
- 极客和异画风灵仍只作为原 ZIP 中的备用素材，不加入正式卡池。

清理已删除旧 `cards-labelled/`、`cards-bga/` 及旧图集生成入口，避免新旧卡图混用。当前资源校验入口为 `pnpm cards:verify`。
