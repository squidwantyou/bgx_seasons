#!/usr/bin/env bash
# 把线上玩家反馈导出到仓库并推送给远程协作者（GPT）。
# 只提交两份反馈文件；没有内容变化就安静退出。数据库仅 root 可读，所以用 sudo -n。
# 设计为 cron 每 10 分钟跑一次：导出很轻，只有新反馈才会产生提交。
set -euo pipefail
export PATH="/home/squid/.nvm/versions/node/v22.23.5/bin:$PATH"
ROOT="/home/squid/DSH_workspace/bgx"
cd "$ROOT"

# 防止上一轮还没跑完就重入。
exec 9>/tmp/seasons-feedback-sync.lock
flock -n 9 || exit 0

norm() { grep -v '^- 导出时间' "$1" || true; }
BEFORE="$(norm docs/games/seasons-feedback.md)"

sudo -n node scripts/export-seasons-feedback.mjs >/tmp/seasons-feedback-export.log 2>&1 || {
  echo "$(date '+%F %T') export failed"; tail -3 /tmp/seasons-feedback-export.log; exit 0;
}

FILES=(docs/games/seasons-feedback.md docs/games/seasons-feedback-triage.md)
if [ "$BEFORE" = "$(norm docs/games/seasons-feedback.md)" ]; then
  git checkout -q -- docs/games/seasons-feedback.md 2>/dev/null || true
  exit 0
fi
if git diff --quiet -- "${FILES[@]}"; then
  exit 0
fi

COUNT="$(grep -c '^## #' docs/games/seasons-feedback.md || true)"
git add "${FILES[@]}"
git commit -q -m "docs: sync player feedback (${COUNT} entries, $(date '+%F %H:%M'))"
for attempt in 1 2 3; do
  if git push -q origin main 2>/dev/null; then
    echo "$(date '+%F %T') feedback pushed (${COUNT} entries)"
    exit 0
  fi
  git pull --rebase -q origin main || true
  sleep $((attempt * 2))
done
echo "$(date '+%F %T') push failed after retries"
