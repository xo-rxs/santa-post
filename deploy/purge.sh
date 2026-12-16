#!/bin/sh
# 서비스 종료 뒤 데이터 삭제 (2026-12-14 결정: 2027-01-31까지 열고 그 뒤 편지·계정·위치를 지운다).
# 서버의 ~/santa-post/deploy 에서 직접 실행한다. 자동으로 돌지 않는다. 되돌릴 수 없다.
#
#   sh purge.sh
#
# 지우는 것: 편지, 편지함(닉네임·위치), 계정(카카오 회원번호), 로그인 세션, DB 백업 파일.
# 지우지 않는 것: 클라우드의 디스크 스냅샷(콘솔에서 직접 지운다), 서버와 도메인.
set -eu
cd "$(dirname "$0")"

# 종료 시각은 백엔드의 santapost.closes-at(기본 2027-02-01 0시 KST)과 같은 날이다.
CLOSES=20270201

# docker compose exec는 표준 입력을 가져가므로, 아래의 "삭제" 입력을 먹지 않게 막아 둔다.
sql() {
  docker compose exec -T db psql -v ON_ERROR_STOP=1 -U santapost -d santapost -At "$@" < /dev/null
}
backups() {
  docker compose run --rm --no-deps -T --entrypoint sh backup -c "$1" < /dev/null
}

if [ "$(TZ=Asia/Seoul date +%Y%m%d)" -lt "$CLOSES" ] && [ "${1:-}" != "--before-closing" ]; then
  echo "아직 서비스 종료(2027-02-01 0시) 전입니다. 아무것도 지우지 않았습니다."
  echo "그래도 지우려면: sh purge.sh --before-closing"
  exit 1
fi

count() {
  echo "  편지 $(sql -c 'select count(*) from letters')통"
  echo "  편지함 $(sql -c 'select count(*) from mailboxes')개"
  echo "  계정 $(sql -c 'select count(*) from users')개"
  echo "  로그인 세션 $(sql -c 'select count(*) from spring_session')개"
  echo "  DB 백업 파일 $(backups 'ls /backups | grep -c "^santapost-.*\.dump$" || true')개"
}

echo "지금 들어 있는 것:"
count
echo
printf '모두 지웁니다. 되돌릴 수 없습니다. 계속하려면 "삭제"라고 입력하세요: '
read -r answer
if [ "$answer" != "삭제" ]; then
  echo "아무것도 지우지 않았습니다."
  exit 1
fi

sql -c 'truncate table letters, mailboxes, users, spring_session_attributes, spring_session restart identity'
backups 'rm -f /backups/santapost-*.dump /backups/.santapost-*.part'

echo
echo "지웠습니다. 남은 것:"
count
echo
echo "더 할 일:"
echo "  - Google Cloud 콘솔에서 이 서버의 디스크 스냅샷과 스냅샷 일정을 지운다 (스냅샷에도 편지가 들어 있다)."
echo "  - 서버를 더 쓰지 않으면 콘솔에서 서버와 고정 IP를 지운다."
echo "  - 모니터링을 붙였다면 Google Analytics 속성과 Datadog에 남은 기록도 각 화면에서 지운다 (편지 내용은 들어 있지 않다)."
