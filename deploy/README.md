# 배포

서버 한 대에서 화면(Caddy)·백엔드(Spring Boot)·DB(PostgreSQL)를 Docker Compose로 함께 띄운다.
어느 클라우드든 Docker가 도는 리눅스 서버면 된다. 이 서비스는 Google Cloud(서울 리전)에 올리고, 주소는 `https://taekyun.cloud`다.

| 서비스 | 하는 일 | 밖으로 여는 포트 |
|---|---|---|
| `web` | HTTPS 인증서 자동 발급(Let's Encrypt), 화면 파일 제공, `/api`만 백엔드로 전달 | 80, 443 |
| `backend` | API. `prod` 프로필(개발용 로그인 꺼짐, 로그인 쿠키는 HTTPS 전용) | 없음 |
| `db` | PostgreSQL 17. 데이터는 `pgdata` 볼륨 | 없음 |
| `backup` | 매일 04:30(한국 시각)에 DB를 파일로 떠서 7일치를 `pgbackups` 볼륨에 둔다 | 없음 |
| `datadog` | Datadog 에이전트. 서버·컨테이너 지표, 백엔드 로그와 추적을 Datadog로 보낸다. `DD_API_KEY`가 있을 때만 뜬다 ("모니터링") | 없음 |

## 배포하는 법

`main`에 푸시하면 GitHub Actions(`.github/workflows/deploy.yml`)가 배포한다. 서버에 들어가서 할 일은 없다.

1. 검증: 백엔드 빌드·테스트, 프론트엔드 빌드·린트. 실패하면 배포하지 않는다.
2. `frontend/`, `backend/`, `deploy/`를 서버의 `/home/deploy/santa-post/`로 올린다.
3. GitHub에 넣어 둔 값으로 서버의 `deploy/.env`를 새로 쓴다.
4. `docker compose up -d --build`로 다시 띄우고 `https://taekyun.cloud/api/me`가 답하는지 확인한다.

- 문서만 바꾼 푸시는 배포하지 않는다 (`frontend/`, `backend/`, `deploy/`, 워크플로 파일이 바뀔 때만).
- 코드를 바꾸지 않고 다시 배포하려면 (값만 바꿨을 때 등) GitHub의 Actions → deploy → Run workflow.
- DB 스키마는 백엔드가 뜰 때 Flyway가 알아서 올린다.
- 백엔드가 다시 뜨는 몇 초 동안 API가 끊긴다. 로그인 세션은 DB에 있어서 유지된다.
- 12월 24일 밤~25일 새벽에는 푸시하지 않는다. 0시에 접속이 몰리고, API가 끊기면 비행 화면을 보던 사람에게 오류가 난다.

### GitHub에 넣어 둔 값

저장소의 Settings → Secrets and variables → Actions.

| 이름 | 종류 | 값 | 누가 넣나 |
|---|---|---|---|
| `KAKAO_CLIENT_ID` | Secret | 카카오디벨로퍼스 앱의 REST API 키. 없으면 카카오 로그인이 꺼진 채로 배포된다 | 직접 |
| `KAKAO_CLIENT_SECRET` | Secret | 카카오 앱에서 Client Secret을 켰을 때만 | 직접 |
| `KAKAO_JS_KEY` | Secret | 카카오 앱의 JavaScript 키. 편지함 생성 완료 화면의 "카카오톡으로 공유" 버튼이 쓴다(화면에 그대로 내려가는 공개용 키). 없으면 버튼이 나오지 않는다. 카카오 앱에는 서비스 주소를 두 곳에 등록해야 한다: [플랫폼 키] > [JavaScript 키] > [JavaScript SDK 도메인](버튼이 동작하게), [제품 링크 관리] > [웹 도메인](받은 메시지의 링크가 열리게) | 직접 |
| `POSTGRES_PASSWORD` | Secret | DB 비밀번호. 2026-12-14에 무작위 값으로 넣었다. **바꾸지 않는다** (DB를 처음 띄울 때만 적용돼서, 바꾸면 백엔드가 접속하지 못한다) | 넣어 둠 |
| `DEPLOY_SSH_KEY` | Secret | 서버의 `deploy` 계정으로 들어가는 개인 키. 짝이 되는 공개 키는 서버의 `/home/deploy/.ssh/authorized_keys`에 있다 | 넣어 둠 |
| `DEPLOY_KNOWN_HOSTS` | Variable | 서버의 SSH 호스트 키. 서버를 새로 만들면 바뀐다 | 넣어 둠 |
| `SANTAPOST_DELIVERY_AT` | Variable | 배달 시각을 바꿔 시험할 때만. 실제 서비스에서는 지운다 | 선택 |
| `GA_MEASUREMENT_ID` | Variable | Google Analytics 4의 측정 ID (`G-`로 시작). 없으면 방문 통계가 꺼진다 ("모니터링") | 직접 |
| `DD_API_KEY` | Secret | Datadog의 API 키. 없으면 Datadog 에이전트가 뜨지 않는다 | 직접 |
| `DD_SITE` | Variable | Datadog에 가입할 때 고른 지역의 값 (예: `ap1.datadoghq.com`). 없으면 `datadoghq.com` | 직접 |
| `DD_LOGS`, `DD_APM` | Variable | `off`로 두면 백엔드 로그 / 추적(APM)을 각각 보내지 않는다. 없으면 둘 다 보낸다 | 선택 |

카카오 앱의 Redirect URI에는 `https://taekyun.cloud/api/auth/kakao/callback`을 등록한다. 글자 하나까지 같아야 한다.

배포가 됐는지는 `https://taekyun.cloud/api/me`가 `"kakaoLogin":true`, `"devLogin":false`로 답하는지로 본다.

## Google Cloud에서 서버 만들기

콘솔의 메뉴 이름은 바뀔 수 있다. 아래는 정해야 하는 값이다.

| 항목 | 값 |
|---|---|
| 서비스 | Compute Engine → VM 인스턴스 |
| 리전 | `asia-northeast3` (서울) |
| 머신 유형 | `e2-standard-2` (vCPU 2개, 메모리 8GB)를 권한다. 근거는 아래 |
| 부팅 디스크 | Ubuntu 24.04 LTS, 30GB |
| 방화벽 | "HTTP 트래픽 허용", "HTTPS 트래픽 허용"을 둘 다 켠다 |
| 외부 IP | 임시 주소 대신 **고정(예약) 주소**로 만든다. 임시 주소는 서버를 껐다 켜면 바뀌어 DNS가 어긋난다 |
| 스냅샷 | 디스크에 매일 스냅샷 일정을 붙인다 (보관 7일) |

머신 유형의 근거: Java 백엔드와 PostgreSQL, Caddy를 한 대에 올리고 서버에서 이미지도 빌드하기 때문에 메모리 4GB는 빠듯하다. 25일 0시에 접속이 얼마나 몰릴지는 재 보지 않아서 이 사양이 충분한지는 모른다. 머신 유형은 서버를 끈 상태에서 바꿀 수 있다. 요금은 계산하지 않았으니 콘솔의 예상 요금을 확인한다.

만든 서버 (2026-12-14):

| 항목 | 값 |
|---|---|
| 이름 | `santa-post` |
| 영역 | `asia-northeast3-c` |
| 머신 유형 | `e2-standard-2` |
| 부팅 디스크 | Ubuntu 24.04 LTS, 30GB |
| 외부 IP | `34.64.254.35` (고정, 이름 `santa-post-ip`) |
| 방화벽 | HTTP·HTTPS 허용 |
| 스냅샷 | `default-schedule-1` (매일) |

## 서버 준비

서버에 SSH로 들어가서 한다 (콘솔의 SSH 버튼으로 들어갈 수 있다).

Docker 설치 (Ubuntu 패키지). 이 서버에는 2026-12-14에 설치했다 (Docker 29.1.3, Compose 2.40.3).

```bash
sudo apt-get update && sudo apt-get install -y docker.io docker-compose-v2 docker-buildx
```

```bash
sudo usermod -aG docker $USER
```

그룹이 적용되도록 SSH를 끊었다가 다시 들어온다.

배포 전용 계정 `deploy`를 만들고 GitHub Actions의 공개 키를 넣는다 (2026-12-14에 해 두었다). 이 계정은 `docker` 그룹이라 Docker를 쓸 수 있다.

```bash
sudo useradd -m -s /bin/bash -G docker deploy
```

공개 키는 `/home/deploy/.ssh/authorized_keys`에 한 줄로 넣는다(폴더 700, 파일 600, 소유자 `deploy`). 키를 새로 만들면 개인 키를 GitHub의 `DEPLOY_SSH_KEY`에, 서버의 호스트 키(`cat /etc/ssh/ssh_host_ed25519_key.pub`)를 `DEPLOY_KNOWN_HOSTS`에 `34.64.254.35 ssh-ed25519 …` 꼴로 넣는다.

서버는 SSH 비밀번호 로그인이 꺼져 있고 키로만 들어갈 수 있다.

## 살펴볼 때

콘솔의 SSH 버튼으로 서버에 들어간 뒤, 배포 계정으로 바꿔 배포 폴더로 간다.

```bash
sudo -iu deploy
```

```bash
cd ~/santa-post/deploy
```

```bash
docker compose ps
```

```bash
docker compose logs -f backend
```

DB를 직접 볼 때:

```bash
docker compose exec db psql -U santapost santapost
```

### 노트북의 DB 도구(DataGrip 등)로 볼 때

DB 포트는 서버 자신(`127.0.0.1:5432`)에만 열려 있고 인터넷에서는 닫혀 있다 (`compose.yaml`의 `db`). 노트북에서는 서버에 SSH로 들어가 그 안에서 DB에 붙는다(SSH 터널).

준비 (한 번만):

1. 노트북의 SSH 공개 키(`~/.ssh/id_ed25519.pub`의 한 줄)를 서버의 `/home/deploy/.ssh/authorized_keys`에 한 줄 더 넣는다. GitHub Actions의 키 줄은 지우지 않는다.
2. 읽기만 되는 DB 계정을 만든다. 서버의 `~/santa-post/deploy`에서 `docker compose exec db psql -U santapost santapost`로 들어가 아래를 차례로 친다. 두 번째 줄에서 비밀번호를 물어본다.

```sql
CREATE ROLE viewer LOGIN;
\password viewer
GRANT pg_read_all_data TO viewer;
```

이 계정은 모든 표를 읽을 수 있고(나중에 생기는 표 포함) 고치기·지우기·표 만들기는 못 한다. DB 도구에서 실수로 값을 바꾸는 일을 막으려고 주 계정(`santapost`) 대신 쓴다. DB 볼륨을 지우고 새로 만들면 이 계정도 사라진다.

DataGrip 설정 (PostgreSQL 데이터 소스):

| 탭 | 항목 | 값 |
|---|---|---|
| SSH/SSL | Use SSH tunnel | 켠다 |
| SSH/SSL | Host / Port / User | 서버 주소 / `22` / `deploy` |
| SSH/SSL | 인증 | Key pair, 노트북의 개인 키(`~/.ssh/id_ed25519`) |
| General | Host / Port | `localhost` / `5432` |
| General | Database | `santapost` |
| General | User / Password | `viewer` / 위에서 정한 비밀번호 |

DB에는 편지 내용과 보낸 사람 이름(추리의 정답)이 그대로 있다.

편지 횟수 제한이 제대로 걸리는지: 백엔드 로그에 "보낸 주소가 내부 주소"라는 경고가 보이면 Caddy가 보낸 사람 주소를 넘겨주지 못하는 것이고, 그동안은 제한 없이 받는다. 2026-12-14에 로컬 Docker에서 이 구성으로 띄워 Caddy를 거친 요청이 여섯 번째부터 429로 막히는 것을 확인했다.

## 모니터링

둘 다 값을 넣기 전에는 꺼져 있다. 값을 넣거나 바꾼 뒤에는 다시 배포한다 (Actions → deploy → Run workflow).

### Google Analytics (방문 통계)

화면이 구글에 보내는 것: 어느 화면을 봤는지, 그리고 아래 행동의 횟수. 코드는 `frontend/src/lib/analytics.ts`.

| 이벤트 | 뜻 | 딸린 값 |
|---|---|---|
| `page_view` | 화면 조회 | 화면 주소의 틀(`/to/:code`)과 화면 이름 |
| `login_start`, `login` | 카카오 로그인 버튼을 누름 / 로그인을 마치고 돌아옴 | `method` |
| `share` | 편지함 링크 공유 | `method`: `kakaotalk`·`copy`·`system` |
| `write_step` | 편지 쓰기에서 다음 단계로 감 | `step`: 2·3 |
| `letter_sent` | 편지를 보냄 | `kind`: `drawing`·`note`·`both` |
| `guess` | 추리 한 번 | `result`: `correct`·`wrong`·`out` |

편지함 코드, 접수증 번호, 편지 번호, 닉네임, 편지 내용, 위치는 보내지 않는다. 주소 뒤의 `?…`도 버린다. 광고용 신호(Google 신호, 광고 개인 최적화)는 꺼 두었고, 방문자를 구분하는 쿠키(`_ga`)는 60일로 줄였다. 로그인은 이벤트가 난 화면으로 나눠 볼 수 있다: 편지함을 만드는 로그인은 `/login`에서 시작해 `/created`에서 끝나고, 이미 편지함이 있는 사람의 로그인은 `/login/return`에서 시작해 `/inbox`에서 끝난다. 편지함이 이미 있는 사람이 만드는 쪽으로 로그인해도 만드는 로그인으로 잡히므로, 편지함 수는 DB에서 센다.

켜는 순서:

1. [analytics.google.com](https://analytics.google.com)에서 속성을 만들고 웹 데이터 스트림을 추가한다 (사이트 주소 `taekyun.cloud`).
2. **꼭 끈다.** 관리 → 데이터 수집 및 수정 → 데이터 스트림 → 만든 스트림 → 향상된 측정(톱니바퀴) → 페이지 조회 → 고급 설정 표시 → "Page changes based on browser history events"(브라우저 방문 기록 이벤트에 따른 페이지 변경)를 끄고 저장한다. 켜 두면 GA가 화면이 바뀔 때마다 **실제 주소(편지함 코드·접수증 번호 포함)**를 스스로 보낸다. 코드에서는 끌 수 없다. 한국어 화면의 메뉴 이름은 확인하지 못했다.
3. 스트림의 측정 ID(`G-…`)를 GitHub Variables의 `GA_MEASUREMENT_ID`에 넣고 다시 배포한다.
4. GA의 실시간 보고서에서 페이지 위치가 `…/to/:code`처럼 틀로 보이는지 확인한다. 실제 코드가 보이면 2번이 꺼지지 않은 것이다.

`method`·`kind`·`result`·`step`을 보고서에서 나눠 보려면 GA 관리 화면에서 맞춤 측정기준으로 등록해야 한다 (`method`는 기본 제공).

2026-12-14에 로컬에서 가짜 측정 ID로 확인한 것: 구글로 나가는 요청의 주소가 틀로 바뀌어 있고, 위 이벤트가 나간다. 실제 속성에서 2번 설정이 어떻게 동작하는지는 확인하지 못했다.

### Datadog (서버 상태)

`datadog` 서비스(에이전트)가 보내는 것:

| 무엇 | 내용 | 끄는 값 |
|---|---|---|
| 서버 지표 | CPU·메모리·디스크·네트워크 | (키를 빼면 전부 꺼짐) |
| 컨테이너 지표 | 컨테이너별 CPU·메모리, 재시작 | |
| 백엔드 로그 | `backend` 컨테이너의 로그만. DB·Caddy·백업 로그는 보내지 않는다 | Variables `DD_LOGS=off` |
| 백엔드 추적(APM) | API별 요청 수·응답 시간·오류, DB 질의 시간, JVM 지표(힙·GC) | Variables `DD_APM=off` |

추적은 백엔드 이미지에 들어 있는 Datadog 추적 도구(`dd-java-agent` 1.69.1, `backend/build.gradle`)가 만든다. `DD_APM=off`면 붙지 않는다.

서버 밖으로 나가지 않게 한 것 (2026-12-14에 로컬에서 에이전트가 보내는 내용을 받아 직접 찾아봤다):

- 추적의 주소에서 편지함 코드·접수증 번호·편지 번호를 `?`로 바꾼다 (`compose.yaml`의 `DD_APM_REPLACE_TAGS`). API 이름은 `/api/mailboxes/{code}` 같은 틀로 남는다.
- 주소 뒤의 `?…`(닉네임이 들어 있다), 요청 본문(편지 내용), 방문자의 접속 주소(IP)는 보내지 않는다. 브라우저 종류(User-Agent)는 나간다.
- DB 오류 메시지에 행의 내용이 딸려 나오지 않게 했다 (`logServerErrorDetail=false`).

`/api`에 새 주소를 추가하면서 주소에 식별자를 넣으면 `DD_APM_REPLACE_TAGS`의 규칙에도 추가한다.

켜는 순서:

1. Datadog에 가입한다. 가입할 때 고른 지역에 따라 `DD_SITE` 값이 정해진다. 로그인한 뒤 브라우저 주소로도 알 수 있다.

   | 지역 | Datadog 주소 | `DD_SITE` |
   |---|---|---|
   | US1 | `app.datadoghq.com` | `datadoghq.com` |
   | US3 | `us3.datadoghq.com` | `us3.datadoghq.com` |
   | US5 | `us5.datadoghq.com` | `us5.datadoghq.com` |
   | EU1 | `app.datadoghq.eu` | `datadoghq.eu` |
   | AP1 (일본) | `ap1.datadoghq.com` | `ap1.datadoghq.com` |
   | AP2 (호주) | `ap2.datadoghq.com` | `ap2.datadoghq.com` |

2. Datadog의 Organization Settings → API Keys에서 키를 만들어 GitHub Secrets의 `DD_API_KEY`에, 위 표의 값을 Variables의 `DD_SITE`에 넣는다.
3. 다시 배포한다. 마지막의 "Datadog 확인" 단계가 키를 받아들였는지 알려 준다 (틀려도 배포는 실패로 치지 않는다).
4. Datadog에서 본다: Infrastructure의 호스트 `santa-post`, APM의 서비스 `santapost-backend`, Logs의 `service:santapost-backend`.

서버에서 직접 볼 때:

```bash
docker compose exec datadog agent status
```

알림(Discord)은 Datadog 화면에서 직접 만든다. 해 보지는 않았다.

1. Discord 채널 설정 → 연동 → 웹후크에서 주소를 만든다.
2. Datadog의 Integrations → Webhooks에서 새 웹후크를 만든다. 이름 `discord`, URL에 위 주소, Payload에 `{"content": "$EVENT_TITLE\n$LINK"}`.
3. Monitors에서 모니터를 만들고 알림 메시지에 `@webhook-discord`를 적는다. 먼저 만들 만한 것: 호스트 `santa-post`가 5분 넘게 자료를 보내지 않음(서버가 죽었을 때 이것이 울린다), 디스크 사용률 85% 이상, 메모리 여유 10% 미만, `santapost-backend`의 오류율.

알아 둘 것:

- 에이전트는 Docker 소켓과 컨테이너 로그 폴더를 읽는다. 서버의 Docker 전체를 볼 수 있는 권한이다 (Datadog 공식 설치 방식).
- 에이전트 이미지는 1.2GB쯤이고 메모리는 로컬에서 160MB쯤 썼다. 추적 도구를 붙인 백엔드가 접속이 몰릴 때 얼마나 느려지는지는 재 보지 않았다.
- 요금: 무료 플랜은 서버 지표만 된다. 컨테이너·로그·APM이 GitHub Student Pack에 포함되는지는 확인하지 못했으니 Datadog의 Plan & Usage에서 확인한다. 포함되지 않으면 `DD_LOGS=off`, `DD_APM=off`로 끈다.
- Datadog 서버는 해외에 있다 (처리방침 초안에 적었다).
- 서버 안에서 도는 감시라서, 밖에서 사이트가 열리는지 보는 검사(Datadog Synthetics 등)는 넣지 않았다.

## DB 백업

`backup` 서비스가 매일 04:30(한국 시각)에 `pg_dump`로 DB 전체를 파일 하나로 뜬다. 7일이 지난 파일은 다음 백업이 성공했을 때 지운다. 서비스가 처음 뜰 때 최근 24시간 안의 백업이 없으면 바로 한 번 뜬다.

파일은 서버 안의 `pgbackups` 볼륨에 있다. 서버 디스크가 통째로 사라지는 일은 이 백업이 아니라 클라우드의 디스크 스냅샷이 막는다.

백업이 돌고 있는지, 어떤 파일이 있는지:

```bash
docker compose logs backup
```

```bash
docker compose exec backup ls -la /backups
```

지금 한 번 뜨기 (배포 전처럼 불안할 때):

```bash
docker compose exec backup sh /opt/backup/backup.sh now
```

파일을 서버 밖으로 꺼내기 (`<파일>`은 위에서 본 이름):

```bash
docker compose cp backup:/backups/<파일> .
```

되살리기. **지금 DB의 내용을 백업 시점으로 덮어쓴다.** 백엔드를 먼저 내리고, 끝나면 다시 띄운다. 2026-12-14에 로컬에서 새 DB로 복원되는 것까지만 확인했고, 쓰던 DB 위에 덮어쓰는 것은 해 보지 않았다.

```bash
docker compose stop backend
```

```bash
docker compose exec backup pg_restore --clean --if-exists --no-owner -d santapost /backups/<파일>
```

```bash
docker compose start backend
```

`backup/backup.sh`를 고친 뒤에는 `docker compose restart backup`을 해야 새 내용으로 돈다.

## 서비스 종료 뒤

2027-02-01 0시(한국 시각)부터 백엔드가 모든 API에 410으로 답하고, 화면은 종료 화면만 보여준다. 여기까지는 자동이다.

데이터는 자동으로 지워지지 않는다. 종료한 뒤 서버에서 직접 실행한다. **되돌릴 수 없다.**

```bash
sh purge.sh
```

- 지우는 것: 편지, 편지함(닉네임·위치), 계정(카카오 회원번호), 로그인 세션, DB 백업 파일.
- 지금 들어 있는 통수를 보여주고 `삭제`라고 입력해야 지운다. 종료일 전에는 실행을 거부한다.
- 그 뒤 Google Cloud 콘솔에서 디스크 스냅샷과 스냅샷 일정을 지운다. 스냅샷에도 편지가 들어 있다.
- Google Analytics 속성과 Datadog에 남은 기록도 각 화면에서 지운다. 편지 내용은 들어 있지 않다.
- 종료한 뒤에는 배포의 마지막 확인 단계(`/api/me`가 답하는지)가 410 때문에 실패한다.

## 조심할 것

- `docker compose down -v`는 **편지가 든 DB와 인증서를 지운다.** 내릴 때는 `-v` 없이 `docker compose down`만 쓴다.
- 인증서는 `caddy_data` 볼륨에 있다. 지우고 다시 받기를 반복하면 Let's Encrypt가 한동안 발급을 막는다.
- `POSTGRES_PASSWORD`는 DB를 처음 띄울 때만 적용된다. GitHub의 값을 나중에 바꾸면 백엔드가 접속하지 못한다.
- 서버의 `deploy/.env`는 배포할 때마다 GitHub의 값으로 덮어쓴다. 서버에서 직접 고친 것은 다음 배포에 사라진다.
- 배달 시각을 바꿔 시험하려면 GitHub Variables에 `SANTAPOST_DELIVERY_AT=2026-12-17T21:00:00+09:00`처럼 넣고 다시 배포한다. 실제 서비스에서는 지운다.

## 로컬에서 이 구성을 시험할 때

80·443을 쓰지 않도록 포트를 바꾸고, 진짜 데이터와 섞이지 않게 프로젝트 이름을 따로 준다. 이 컴퓨터의 5432를 다른 DB가 쓰고 있으면 `DB_PORT=15432`도 붙인다. `localhost`는 Caddy가 자체 인증서를 써서 브라우저가 경고를 띄운다.

```bash
DOMAIN=localhost POSTGRES_PASSWORD=local-test HTTP_PORT=18088 HTTPS_PORT=18443 docker compose -p santapost-deploytest up -d --build
```

```bash
curl -k https://localhost:18443/api/me
```

```bash
docker compose -p santapost-deploytest down -v --rmi local
```

## 아직 없는 것

- DB 백업의 서버 밖 보관. 백업 파일은 같은 서버에 있고, 서버 밖 사본은 디스크 스냅샷뿐이다.
- 접속 몰림 시험. 부하를 걸어 보지 않았다.
- 알림. Datadog 모니터와 Discord 연결은 화면에서 직접 만들어야 한다 ("모니터링").
- 서버 밖에서 사이트가 열리는지 보는 검사.
