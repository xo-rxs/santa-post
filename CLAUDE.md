# 산타 우편 (santa-post)

크리스마스 익명 편지 서비스. 편지함 링크를 공유하면 다른 사람이 김 서린 유리창을 손가락으로 닦아 손글씨 편지를 쓰고, 12월 25일 0시에 산타 썰매가 배달한다. 받는 사람은 쓴 과정이 그대로 재생되는 편지를 보고, 힌트 3개로 보낸 사람을 추리한다. 모바일 웹(390px), 한국어.

## 지금 상태 (2026-12-13)

- 디자인 시안 완료. 프로젝트 뼈대, 시안의 부품 다섯 개(김 서린 창문, 3D 장면, 오르골, 눈, 쪽지), 화면 12개, 백엔드 API와 DB 스키마를 만들었다.
- 화면은 백엔드 API에 연결돼 있다 (`frontend/src/api/client.ts`). 화면을 보려면 백엔드도 띄워야 한다.
- 카카오 로그인은 배포 서버에서 태균이 동작을 확인했다 (2026-12-14). 서버에 키가 없으면 로그인 버튼이 로컬 개발용 로그인(`POST /api/auth/dev-login`)으로 동작한다. 로그인 버튼은 카카오 공식 이미지다 (`frontend/src/assets/kakao/`).
- 시안이 2026-12-14에 크게 바뀌어 반영했다: 편지 쓰기 3단계, 짧은 글 쪽지(100자, 그림·글 중 하나는 필수), 카카오톡 공유 버튼, 지구본 화면의 유리 카드, 봉투 "+N통", 어두운 창밖 풍경. 바뀐 내용은 `docs/02-design-handoff.md`.
- 시안이 2026-12-16에 다시 바뀌어 반영했다: 화면의 "닉네임"을 "이름"으로, 랜딩의 "이미 편지함이 있어요 · 로그인"과 그 로그인 화면(`/login/return`), 적재 화면의 "링크 공유"(→ `/created`)와 편지 수만큼 커지는 썰매 짐·편지가 날아와 실리는 애니메이션, 오르골의 "마지막 음 하나 지우기", 지구본 확대·축소(+ − 버튼과 두 손가락), 보내기 완료 화면의 "편지를 보냈어요" 확인 팝업(보내기를 누르고 막 넘어왔을 때만 한 번 뜬다). 코드·API·DB의 이름(`nickname`)은 그대로다.
- 적재 화면의 "출발 순간 미리 보기"(→ `/flight/preview`)는 2026-12-14에 뺐다가 2026-12-16에 다시 넣었다. 출발 전에만 볼 수 있는 25초짜리 미리 보기 비행이고 실제 비행·도착과는 따로 돈다 (`Flight.tsx`의 `preview`, 시안의 `FlightPreview`). 왼쪽 위 "적재 중으로"로 언제든 돌아간다. 다 날면 시안의 "굴뚝 도착 보기" 대신 "적재 중으로 돌아가기"가 나온다: 굴뚝 도착 화면은 12월 25일 실제 비행에서만 가기로 정했다 (2026-12-16).
- 카카오톡 공유는 서버에 `KAKAO_JS_KEY`가 있을 때만 버튼이 나온다 (`frontend/src/lib/kakaoShare.ts`). 배포 서버에서 메시지가 카카오톡으로 가는 것은 태균이 확인했다 (2026-12-14). 받은 메시지의 링크는 열리지 않았는데(2026-12-16), 카카오 앱의 [제품 링크 관리] > [웹 도메인]에 서비스 주소가 없어서로 보인다 (`docs/03-open-questions.md` 37번, 태균이 등록해야 한다). 버튼 아이콘과 메시지 문구는 임시다 (같은 문서 32번).
- 화면 주소: `/` → `/login` → `/created`, `/` → `/login/return`(이미 편지함 있는 사람) → `/inbox`, `/to/:코드`(쓰기 3단계, 개발 서버에서 `?filled`를 붙이면 채워진 상태, `&step=2`·`&step=3`으로 단계 지정) → `/sent/:접수증번호`(개발 서버에서 `?confirm`을 붙이면 보냄 확인 팝업, `?confirm=loop`이면 반복), `/location` → `/loading` → `/flight` → `/arrived`, `/loading` → `/flight/preview`(출발 전 미리 보기) → `/loading`, `/inbox` → `/letters/:id` → `/letters/:id/guess`, `/privacy`(처리방침). `/inbox`·`/loading`·`/flight`·`/arrived`는 지금이 출발 전·비행 중·도착 후 중 어디인지에 따라 서로 알맞은 화면으로 보낸다. 도착한 뒤 그 기기에서 처음 오면 `/arrived`를 한 번 보여준다.
- 썰매는 12월 25일 0시에 출발하고, 편지함마다 한 번 정해 둔 시각(출발 2~5분 뒤)에 도착한다. 편지는 도착한 뒤에만 읽을 수 있다. 비행 화면은 서버 시계를 따라 실제 시간으로 난다.
- 배달 뒤 화면(편지함·읽기·추리)을 로컬에서 보려면 `SANTAPOST_DELIVERY_AT=2026-12-01T00:00:00+09:00 ./gradlew bootRun`처럼 배달 시각을 과거로 준다. 비행 화면을 보려면 1~2분 뒤의 시각을 준다.
- 위치 화면은 기기 위치나 고른 도시를 0.1도 단위로 반올림해 편지함에 저장한다. 적재·비행 화면의 지구본과 비행 총 거리가 그 위치를 쓴다 (`frontend/src/lib/home.ts`). 위치가 없으면 `/loading`이 `/location`으로 보낸다.
- 개발 서버에서 `/dev/fog`(창문 쓰기·재생·썸네일), `/dev/scenes`(3D 장면 8종, 지구본은 편지 수를 바꿔 볼 수 있다), `/dev/music`(오르골)으로 부품을 확인할 수 있다 (배포 빌드에는 빠진다).
- 편지 보내기에는 횟수 제한이 있다: 같은 주소(IP)에서 같은 편지함으로 10분에 5통, 같은 주소 전체 10분에 30통 (`LetterRateLimiter`, 값은 `santapost.letter-limit`). 서버 메모리에서만 세고, 내부 주소(로컬 개발의 127.0.0.1 등)는 세지 않는다.
- 요청 본문은 2MiB까지 받는다 (`RequestSizeFilter`). 길이를 밝히지 않은 요청(chunked)도 읽다가 넘는 순간 413 `TOO_LARGE`로 끊는다. 앞단 Caddy가 4MiB에서 한 번 더 막고, 모든 응답에 보안 헤더(HSTS 30일, `nosniff`, 틀 금지, `Referrer-Policy`)를 붙인다 (`deploy/Caddyfile`).
- 편지함 목록(`GET /api/inbox`)은 획 데이터를 읽지 않는다 (`LetterRepository.SummaryRow`). 편지를 통째로 읽는 것은 한 통씩 열 때뿐이다. 목록에 값을 더할 때 `Letter`를 통째로 읽게 바꾸지 않는다.
- 서비스는 2027-01-31까지다. 2027-02-01 0시(KST, `santapost.closes-at`)부터 모든 API가 410 `SERVICE_ENDED`로 답하고 화면은 종료 화면만 보여준다. 데이터 삭제는 자동이 아니라 서버에서 `deploy/purge.sh`를 직접 실행한다. 로컬에서 종료 화면을 보려면 `SANTAPOST_CLOSES_AT=2026-12-01T00:00:00+09:00 ./gradlew bootRun`.
- 개인정보 처리방침(`/privacy`)은 초안이고 문의처가 비어 있어 랜딩·로그인 화면에 링크하지 않는다. `frontend/src/lib/privacy.ts`의 `PRIVACY_CONTACT`를 채우면 링크가 나온다. 태균이 내용을 확인해야 한다 (`docs/03-open-questions.md` 33번).
- 운영 DB의 포트는 서버 자신(`127.0.0.1:5432`)에만 열려 있다 (2026-12-18). 노트북의 DB 도구는 SSH 터널과 읽기 전용 계정으로 붙는다 (`deploy/README.md`의 "노트북의 DB 도구로 볼 때"). `compose.yaml`의 `127.0.0.1`을 지우면 DB가 인터넷에 열린다.
- DB는 배포 서버에서 매일 04:30(KST)에 백업해 7일치를 둔다 (`deploy/compose.yaml`의 `backup` 서비스, `deploy/backup/backup.sh`).
- 시안 없이 만든 화면·문구(종료 화면, 처리방침, 횟수 제한 문구)는 임시다 (`docs/03-open-questions.md` 34번).
- 모니터링은 코드만 들어가 있고 값이 없어 꺼져 있다 (2026-12-14). 화면은 Google Analytics 4(`frontend/src/lib/analytics.ts`, GitHub Variables `GA_MEASUREMENT_ID`), 서버는 Datadog 에이전트와 추적 도구(`deploy/compose.yaml`의 `datadog`, GitHub Secrets `DD_API_KEY`). 켜는 순서와 태균이 할 일은 `deploy/README.md`의 "모니터링", `docs/03-open-questions.md` 36번.
- 모니터링으로 편지함 코드·접수증 번호·편지 번호·닉네임·편지 내용·위치·방문자 IP를 내보내지 않는다. 화면 주소를 추가하면 `analytics.ts`의 화면 목록에, `/api` 주소에 식별자를 넣으면 `compose.yaml`의 `DD_APM_REPLACE_TAGS`에 추가한다.
- 오픈 목표일은 2026-12-18(금). 배달 시각은 12월 25일 0시(KST)로 고정이다.
- 배포는 클라우드 가상 서버 한 대에 Docker Compose로 올리기로 했다 (2026-12-14). 배포 구성은 `deploy/`에 있고(`deploy/README.md`) 로컬 Docker에서만 띄워 봤다. 서비스 주소는 `https://taekyun.cloud`(카페24에서 구입), 클라우드는 Google Cloud 서울 리전. 서버(`santa-post`, 고정 IP `34.64.254.35`)와 DNS는 준비됐다. `main`에 푸시하면 GitHub Actions(`.github/workflows/deploy.yml`)가 검증 후 배포한다(문서만 바꾼 푸시는 제외). 값은 GitHub Secrets에 있다.

## 스택 (2026-12-13 결정)

- 저장소: 모노레포. `frontend/`, `backend/`, `deploy/`(배포용 Compose·Caddy·DB 백업·Datadog 에이전트·종료 뒤 삭제 스크립트), `.github/workflows/`(배포)
- 프론트엔드: React 19 + Vite + TypeScript, react-router, 린트는 oxlint
- 백엔드: Spring Boot 4.2 + Java 21 + Gradle, PostgreSQL 17, Flyway, 패키지 `com.santapost`
- 3D: three.js 0.149.0 고정 (시안이 r149 색공간 API를 씀)
- 글꼴: `@fontsource/jua`, `@fontsource/gowun-dodum` (직접 호스팅)
- 서버가 맡을 일: 카카오 로그인, 편지 저장, 12월 25일 0시 전 열람 차단, 추리 정답 판정

## 실행

- 백엔드: `cd backend && ./gradlew bootRun` — Docker가 켜져 있으면 `compose.yaml`의 PostgreSQL을 알아서 띄우고 연결한다. 상태 확인은 `/actuator/health`.
- 프론트엔드: `cd frontend && npm run dev` — `/api`는 백엔드로 프록시된다.
- 이 맥에서는 8080을 다른 프로세스가 쓰는 경우가 있다. 그럴 땐 `SERVER_PORT=18080 ./gradlew bootRun`, `API_PORT=18080 npm run dev` (미리보기 설정 `frontend-api-18080`이 이 조합이다).
- 검증: `cd backend && ./gradlew build` (Testcontainers, Docker 필요), `cd frontend && npm run build && npm run lint`
- DB 스키마는 `backend/src/main/resources/db/migration/`에 Flyway 마이그레이션으로만 바꾼다 (`ddl-auto: validate`). 이미 적용된 마이그레이션(`V1`~`V6`)은 고치지 말고 다음 번호를 새로 만든다.

## API (백엔드, `backend/src/main/java/com/santapost/`)

로그인은 서버 세션 쿠키. 실패는 `{code, message}`로 답한다. 2027-02-01 0시부터는 모든 API가 410 `SERVICE_ENDED`.

| 주소 | 누가 | 하는 일 |
|---|---|---|
| `GET /api/me` | 누구나 | 로그인 여부, 내 편지함(`code`, `nickname`), 카카오톡 공유용 JavaScript 키(`kakaoJsKey`, 없으면 null) |
| `GET /api/auth/kakao/start?nickname=` | 누구나 | 카카오 로그인 시작(화면 이동). 끝나면 `/created`로 돌아온다. `nickname` 없이 부르면 이미 만든 편지함으로 들어가는 로그인이다: 편지함을 만들지 않고, 끝나면 `/inbox`로, 그 계정에 편지함이 없으면 `/login/return?error=no-mailbox`로 돌아온다 |
| `POST /api/auth/dev-login` `{nickname?, account?}` | 개발 프로필만 | 카카오 없이 로그인. `nickname`이 없으면 이미 만든 편지함으로만 로그인한다(없으면 400 `NICKNAME_REQUIRED`) |
| `POST /api/auth/logout` | 로그인 | 로그아웃 |
| `GET /api/mailboxes/{code}` | 누구나 | 받는 사람 닉네임, 접수 중인지 |
| `PATCH /api/mailboxes/me` `{nickname}` | 로그인 | 편지함 닉네임 바꾸기 |
| `PUT /api/mailboxes/me/location` `{lat, lon}` | 로그인 | 썰매가 올 위치 정하기. 0.1도로 반올림해 저장하고 `GET /api/me`의 `mailbox.homeLat`·`homeLon`으로만 돌려준다 |
| `POST /api/mailboxes/{code}/letters` | 누구나 | 편지 보내기 → 접수증. 창문 그림(`strokes`)과 짧은 글(`note`, 100자) 중 하나는 있어야 한다(없으면 400). 같은 주소에서 너무 자주 보내면 429 `TOO_MANY`. 25일 0시 뒤에는 403 `CLOSED` |
| `GET /api/receipts/{receiptId}` | 누구나 | 접수증 다시 보기 |
| `GET /api/inbox` | 로그인 | 내 편지함. 출발 시각(`deliveryAt`)·도착 시각(`arrivalAt`)·서버 시각(`now`). 썰매 도착 전에는 통수만 |
| `GET /api/letters/{id}` | 편지함 주인 | 편지 읽기(획, 짧은 글 `note`, 힌트, 음악). 썰매 도착 전에는 403 `NOT_DELIVERED` |
| `POST /api/letters/{id}/guesses` `{name}` | 편지함 주인 | 추리 한 번. 정답은 맞힌 뒤에만 응답에 들어간다 |

- 배달 시각은 `santapost.delivery-at`(기본 2026-12-25 0시 KST), 카카오 키는 환경 변수 `KAKAO_CLIENT_ID`·`KAKAO_REDIRECT_URI`(선택 `KAKAO_CLIENT_SECRET`). 키가 없으면 카카오 로그인은 503 `KAKAO_NOT_CONFIGURED`. 카카오톡 공유용 JavaScript 키는 `KAKAO_JS_KEY`(선택).
- `./gradlew bootRun`은 `dev` 프로필로 떠서 개발용 로그인이 켜진다. 배포에서는 `prod` 프로필을 쓴다 (`application-prod.yaml`: 로그인 쿠키 HTTPS 전용, 프록시 헤더 신뢰).
- 로그인 세션은 DB에 있다 (Spring Session JDBC, 테이블 `spring_session`). 서버를 다시 띄워도 로그인이 유지되고, 마지막 접속 뒤 30일 동안 남는다. 쿠키 이름은 `SESSION`.

## 먼저 읽을 것

1. `docs/01-brief.md` — 원문 명세와 이후 결정 사항
2. `docs/02-design-handoff.md` — 화면·부품·토큰·데이터 형태, 알려진 문제
3. `docs/03-open-questions.md` — 아직 정해지지 않은 것
4. `design/source/` — 시안 원본 (브라우저에서 바로 열리지 않음. 읽는 법은 02 문서)
5. `design/reference/` — 3D 장면과 창문 상태 참고 이미지

## 작업 방식

- 모르면 추측하지 말고 먼저 질문한다.
- 답은 간결하게, 서두 없이 결과부터.
- `03-open-questions.md`의 항목은 임의로 정하지 않는다. 정해지면 `01-brief.md` 결정 표로 옮긴다.

## 꼭 지킬 것

- 내 편지함 만들기는 카카오 로그인 필요. 편지 쓰기는 게스트도 가능.
- 색·폰트는 명세 값 그대로: 배경 `#081226`, 딥블루 `#13306B`, 텍스트 `#F6F2EA`, 빨강 `#E5484D`, 골드 `#F5C451`, 제목 Jua, 본문 Gowun Dodum. 다크 테마 하나.
- 일러스트는 전부 3D(three.js), UI 아이콘은 플랫 SVG. 이모지 아이콘 금지.
- 버튼 높이 최소 44px. 주요 버튼은 빨강, 보조 버튼은 반투명 흰 테두리.
- 실존 브랜드·로고·저작권 있는 캐릭터를 그려 넣지 않는다. 카카오 로그인 버튼만 카카오가 배포하는 공식 이미지를 쓴다.
- 순록은 빨간 코가 없는 일반 순록.
- 위치는 0.1도(약 10km) 단위로 반올림한 값만 저장하고, 썰매 경로를 그리는 데만 쓴다고 안내하고 있다. 정확한 좌표를 저장하거나 다른 사람에게 보여주지 않는다.

## 그대로 옮겨 쓸 수 있는 시안 코드

`design/source/`의 부품 다섯 개와 화면을 모두 React로 옮겼다.

- 화면 → `frontend/src/screens/` (화면마다 파일 하나. `Screen.tsx`가 390×844 틀·눈·좁은 기기 축소(`fit`을 주면 화면 높이에 맞추고 안쪽 `.frame-scroll`만 스크롤: 쓰기·읽기. `overlay`는 내용 위에 덮는 팝업 자리), `ui.tsx`·`icons.ts`가 공통 부품·아이콘, `screens.css`가 공통 스타일, `Notice.tsx`가 불러오기 실패 화면). 시안의 `LoginReturn`은 `Login.tsx`의 `returning`, `FlightPreview`는 `Flight.tsx`의 `preview`다. 시안의 상태 변형(WriteFilled·WriteSender·WriteMusic, SentHasInbox·SentConfirm, Loading10, Arrived10, ReadPlaying·ReadDone·ReadRefog, GuessCorrect·GuessFail)은 같은 화면의 상태라 따로 없다. 정해지지 않아 임시로 둔 곳은 각 파일 머리의 ⚠ 주석에 적어 두었다.
- `FogWindow.dc.html` — 옮김 → `frontend/src/components/fog/` (`FogWindow.tsx`가 React 부품, `FogEngine.ts`가 캔버스 로직, `strokes.ts`가 획 데이터 형식)
- `Scene3D.dc.html` — 8종 전부 옮김 → `frontend/src/components/scene3d/` (`Scene3D.tsx`가 React 부품, `scenes.ts`·`globe.ts`·`villageScene.ts`가 장면, `models.ts`가 산타·순록·썰매, `kit.ts`가 조립 도구). 지구본의 집 위치는 `homeLat`·`homeLon`, 크기와 기울기는 `zoom`·`tilt`, 썰매 짐 크기는 `letters`(받은 편지 수), 확대·축소 버튼의 자리는 `zoomTop`(끄려면 `zoomable={false}`) props로 받는다.
- `Music.dc.html` — 옮김 → `frontend/src/components/music/` (`MusicPicker.tsx`가 곡 고르기·건반, `MusicBar.tsx`가 읽기 화면 재생 바, `musicBox.ts`가 소리, `songs.ts`가 곡 데이터). 선택은 `MusicChoice`(`song`, `melody`)로 주고받는다.
- `Snow.dc.html` — 옮김 → `frontend/src/components/Snow.tsx`
- `Note.dc.html` — 옮김 → `frontend/src/components/Note.tsx` (`NoteInput`이 쓰기 화면의 짧은 글 입력, `NoteCard`가 읽기 화면의 쪽지)
