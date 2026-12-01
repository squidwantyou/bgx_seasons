#!/usr/bin/env bash
# 把线上玩家反馈导出到仓库并推送给远程协作者（GPT）。
# 导出两份：四季物语（对局内反馈）与 BGX（网站/框架反馈）。
# 只提交反馈文件；没有内容变化就安静退出。数据库仅 root 可读，所以用 sudo -n。
# 设计为 cron 每 10 分钟跑一次：导出很轻，只有新反馈才会产生提交。
set -euo pipefail
export PATH="/home/squid/.nvm/versions/node/v22.23.5/bin:$PATH"
ROOT="/home/squid/DSH_workspace/bgx"
cd "$ROOT"

# 防止上一轮还没跑完就重入。
exec 9>/tmp/seasons-feedback-sync.lock
flock -n 9 || exit 0

SEASONS_FILE="docs/games/seasons-feedback.md"
BGX_FILE="docs/bgx-feedback.md"

norm() { grep -v '^- 导出时间' "$1" 2>/dev/null || true; }

# 导出一种反馈；内容（除导出时间外）没变就把文件还原，避免无意义提交。
sync_game() {
  local game="$1" file="$2" before after
  before="$(norm "$file")"
  if ! sudo -n node scripts/export-seasons-feedback.mjs --game="$game" >/tmp/seasons-feedback-export.log 2>&1; then
    echo "$(date '+%F %T') export failed ($game)"
    tail -3 /tmp/seasons-feedback-export.log
    return 0
  fi
  after="$(norm "$file")"
  if [ "$before" = "$after" ]; then
    git checkout -q -- "$file" 2>/dev/null || true
  fi
}

sync_game seasons "$SEASONS_FILE"
sync_game bgx "$BGX_FILE"

FILES=("$SEASONS_FILE" "docs/games/seasons-feedback-triage.md" "$BGX_FILE")
if [ -z "$(git status --porcelain -- "${FILES[@]}")" ]; then
  exit 0
fi

SEASONS_COUNT="$(grep -c '^## #' "$SEASONS_FILE" || true)"
BGX_COUNT="$(grep -c '^## #' "$BGX_FILE" || true)"
git add "${FILES[@]}"
git commit -q -m "docs: sync player feedback (seasons ${SEASONS_COUNT}, bgx ${BGX_COUNT}, $(date '+%F %H:%M'))"
for attempt in 1 2 3; do
  if git push -q origin main 2>/dev/null; then
    echo "$(date '+%F %T') feedback pushed (seasons ${SEASONS_COUNT}, bgx ${BGX_COUNT})"
    exit 0
  fi
  git pull --rebase -q origin main || true
  sleep $((attempt * 2))
done
echo "$(date '+%F %T') push failed after retries"
