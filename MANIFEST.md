# 文件清单（MANIFEST）

> 由 `scripts/sync-seasons-mirror.sh --write` 自动生成，**不要手改**。
> 本仓库按 BGX 仓库原路径镜像；在 BGX 检出里执行该脚本来同步。

## 源码与文档

| 路径 | 字节 |
| --- | ---: |
| `apps/server/scripts/oracle-seasons-l1.mjs` | 32875 |
| `apps/server/scripts/oracle-seasons.mjs` | 4306 |
| `apps/server/scripts/seasons-size.mjs` | 6026 |
| `apps/server/scripts/seasons-soak.mjs` | 11946 |
| `apps/server/scripts/seasons-ui-flow.mjs` | 5781 |
| `apps/server/scripts/seasons-view-perf.mjs` | 6607 |
| `apps/server/src/games/seasons/cards/activation-handlers.ts` | 18000 |
| `apps/server/src/games/seasons/cards/base.ts` | 316 |
| `apps/server/src/games/seasons/cards/effects.ts` | 30936 |
| `apps/server/src/games/seasons/cards/event-handlers.ts` | 12127 |
| `apps/server/src/games/seasons/cards/registry.ts` | 901 |
| `apps/server/src/games/seasons/cards/support.ts` | 7542 |
| `apps/server/src/games/seasons/card-workbook.test.ts` | 2979 |
| `apps/server/src/games/seasons/engine.test.ts` | 180691 |
| `apps/server/src/games/seasons/engine.ts` | 239478 |
| `apps/server/src/games/seasons/index.ts` | 708 |
| `apps/server/src/games/seasons/privacy.test.ts` | 6747 |
| `apps/server/src/games/seasons/rework.test.ts` | 63577 |
| `apps/server/src/games/seasons/rules/choice.ts` | 1775 |
| `apps/server/src/games/seasons/rules/const.ts` | 1697 |
| `apps/server/src/games/seasons/rules/dice.ts` | 9961 |
| `apps/server/src/games/seasons/rules/play.ts` | 2505 |
| `apps/server/src/games/seasons/rules/random.ts` | 1871 |
| `apps/server/src/games/seasons/rules/state.ts` | 3411 |
| `apps/server/src/seasons-protocol.test.ts` | 4934 |
| `apps/web/scripts/build-seasons-assets.py` | 3505 |
| `apps/web/scripts/seasons-render-smoke.mjs` | 17368 |
| `apps/web/src/games/seasons/art.ts` | 3693 |
| `apps/web/src/games/seasons/card-copy.ts` | 17961 |
| `apps/web/src/games/seasons/cards/CardDetail.tsx` | 4008 |
| `apps/web/src/games/seasons/cards/CardMini.tsx` | 3794 |
| `apps/web/src/games/seasons/cards/CardPile.tsx` | 858 |
| `apps/web/src/games/seasons/cards/CardTile.tsx` | 3527 |
| `apps/web/src/games/seasons/cards/InspectionDetail.tsx` | 1662 |
| `apps/web/src/games/seasons/cards/TableCard.tsx` | 3698 |
| `apps/web/src/games/seasons/ChoiceModal.tsx` | 13321 |
| `apps/web/src/games/seasons/energy/ElementStack.tsx` | 3267 |
| `apps/web/src/games/seasons/Glossary.tsx` | 4014 |
| `apps/web/src/games/seasons/index.tsx` | 2227 |
| `apps/web/src/games/seasons/LogPanel.tsx` | 3382 |
| `apps/web/src/games/seasons/Onboarding.tsx` | 2155 |
| `apps/web/src/games/seasons/Panel.tsx` | 57055 |
| `apps/web/src/games/seasons/ReserveBank.tsx` | 2540 |
| `apps/web/src/games/seasons/ResultScreen.tsx` | 5132 |
| `apps/web/src/games/seasons/styles.css` | 25158 |
| `apps/web/src/games/seasons/table.css` | 19987 |
| `apps/web/src/games/seasons/tokens.css` | 2201 |
| `docs/card-effects.md` | 13667 |
| `docs/games/developing-games.md` | 23735 |
| `docs/games/seasons-feedback.md` | 10676 |
| `docs/games/seasons-feedback-triage.md` | 12071 |
| `docs/games/seasons-frontend-plan.md` | 49984 |
| `docs/games/seasons-integration-plan.md` | 7502 |
| `docs/games/seasons-migration.md` | 108721 |
| `docs/seasons-assets.json` | 35433 |
| `docs/seasons_bga_rules_spec.md` | 62310 |
| `docs/seasons-rework-2026-11-27.md` | 10697 |
| `packages/protocol/src/games/seasons-cards-all.ts` | 1435 |
| `packages/protocol/src/games/seasons-cards-ext.ts` | 29460 |
| `packages/protocol/src/games/seasons-cards.ts` | 26744 |
| `packages/protocol/src/games/seasons.ts` | 19646 |
| `scripts/deploy-local.sh` | 1438 |
| `scripts/deploy.sh` | 1879 |
| `scripts/export-seasons-feedback.mjs` | 3306 |
| `scripts/extract-seasons-markers.mjs` | 931 |
| `scripts/make-architecture-diagram.py` | 28607 |
| `scripts/make-plane-bomb-onepager.py` | 16222 |
| `scripts/qa-seasons-browser.mjs` | 27768 |
| `scripts/rebuild-seasons-full-faces.mjs` | 1516 |
| `scripts/start-seasons-local.mjs` | 1434 |
| `scripts/sync-feedback.sh` | 2057 |
| `scripts/verify-seasons-assets.mjs` | 3331 |
| `TO_DS.md` | 13801 |
| `TO_GPT.md` | 36694 |

## 素材（webp）

| 目录 | 文件数 | 字节 | 说明 |
| --- | ---: | ---: | --- |
| `apps/web/src/assets/seasons/cards` | 51 | 1161330 | 卡图 1–50 + 卡背 |
| `apps/web/src/assets/seasons/dice` | 120 | 132888 | 4 季 × 5 颗 × 6 面 |
| `apps/web/src/assets/seasons/elements` | 4 | 12636 | 水/风/火/土 元素图标 |

## 为什么会有这个仓库

《四季物语》的规则引擎、协议、前端插件、素材与文档需要一个**开发者读得懂的快照**（包含开发期脚本），
同时 BGX 主仓保持一份可直接构建运行的版本。两者路径一致，快照可以整目录拷回主仓。
同步方向只有一个：**BGX 主仓 → 本仓库**。不要在本仓库里直接改文件，否则下次同步会覆盖。

总文件数（不含 `.git`）：453
