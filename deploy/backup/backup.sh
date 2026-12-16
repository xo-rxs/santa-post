#!/bin/sh
# 매일 DB를 파일로 떠서 최근 것만 남긴다 (2026-12-14 결정: 매일 자동 백업, 7일치).
# compose.yaml의 backup 서비스가 이 파일을 계속 돌린다. 접속 정보는 PG* 환경 변수로 받는다.
#
#   sh backup.sh        매일 BACKUP_AT 시각(한국 시각)에 뜬다. 처음 뜰 때 최근 24시간 안의 백업이 없으면 바로 한 번 뜬다.
#   sh backup.sh now    지금 한 번만 뜬다.
#
# 파일은 pg_dump의 custom 형식이다. 되살리는 법은 deploy/README.md의 "DB 백업".
set -eu

DIR=${BACKUP_DIR:-/backups}
AT=${BACKUP_AT:-04:30}
KEEP_DAYS=${BACKUP_KEEP_DAYS:-7}

log() {
  echo "$(date '+%Y-%m-%d %H:%M:%S') $*"
}

dump() {
  name="santapost-$(date +%Y%m%d-%H%M%S).dump"
  part="$DIR/.$name.part"
  if pg_dump --format=custom --file="$part"; then
    mv "$part" "$DIR/$name"
    log "백업 완료: $name ($(du -h "$DIR/$name" | cut -f1))"
    # 보관 기간이 지난 것을 지운다. 백업에 실패한 날에는 지우지 않는다 (마지막 백업까지 사라지지 않게).
    # 같은 시각에 뜬 7일 전 파일이 초 단위 차이로 남지 않도록 한 시간 여유를 둔다.
    find "$DIR" -name 'santapost-*.dump' -mmin "+$((KEEP_DAYS * 1440 - 60))" | while read -r old; do
      rm -f "$old"
      log "지움: $(basename "$old")"
    done
  else
    rm -f "$part"
    log "백업 실패"
    return 1
  fi
}

mkdir -p "$DIR"

if [ "${1:-}" = now ]; then
  dump
  exit
fi

# 내릴 때(docker compose stop) 바로 끝나도록 한다.
trap 'exit 0' TERM INT

log "매일 $AT에 백업합니다 (보관 ${KEEP_DAYS}일, 위치 $DIR)"
if [ -z "$(find "$DIR" -name 'santapost-*.dump' -mmin -1440 | head -n 1)" ]; then
  dump || true
fi

while :; do
  now=$(date +%s)
  next=$(date -d "today $AT" +%s)
  if [ "$next" -le "$now" ]; then
    next=$(date -d "tomorrow $AT" +%s)
  fi
  sleep $((next - now)) &
  wait $!
  dump || true
done
