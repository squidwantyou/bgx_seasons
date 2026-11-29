#!/usr/bin/env bash
# 把线上玩家反馈导出到仓库并推送给远程协作者（GPT）。
# 只提交两份反馈文件；没有变化就安静退出。数据库仅 root 可读，所以用 sudo -n。
set -euo pipefail
export PATH="/home/squid/.nvm/versions/node/v22.23.5/bin:$PATH"
ROOT="/home/squid/DSH_workspace/bgx"
cd "$ROOT"

norm() { grep -v '^- 导出时间' "$1" || true; }
BEFORE="$(norm docs/games/seasons-feedback.md)"

sudo -n node scripts/export-seasons-feedback.mjs >/tmp/seasons-feedback-export.log 2>&1 || {
  echo "$(date '+%F %T') export failed"; tail -3 /tmp/seasons-feedback-export.log; exit 0;
}

FILES=(docs/games/seasons-feedback.md docs/games/seasons-feedback-triage.md)
if [ "$BEFORE" = "$(norm docs/games/seasons-feedback.md)" ]; then
  git checkout -q -- docs/games/seasons-feedback.md 2>/dev/null || true
  echo "$(date '+%F %T') no new feedback"
  exit 0
fi
if git diff --quiet -- "${FILES[@]}"; then
  echo "$(date '+%F %T') no new feedback"
  exit 0
fi

git add "${FILES[@]}"
git commit -q -m "docs: sync player feedback ($(date '+%F'))"
if git push -q origin main 2>/dev/null; then
  echo "$(date '+%F %T') feedback pushed"
else
  git pull --rebase -q origin main && git push -q origin main && echo "$(date '+%F %T') feedback pushed after rebase"
fi
