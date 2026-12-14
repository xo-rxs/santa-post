# 배포

서버 한 대에서 화면(Caddy)·백엔드(Spring Boot)·DB(PostgreSQL)를 Docker Compose로 함께 띄운다.
어느 클라우드든 Docker가 도는 리눅스 서버면 된다. 이 서비스는 Google Cloud(서울 리전)에 올리고, 주소는 `https://taekyun.cloud`다.

| 서비스 | 하는 일 | 밖으로 여는 포트 |
|---|---|---|
| `web` | HTTPS 인증서 자동 발급(Let's Encrypt), 화면 파일 제공, `/api`만 백엔드로 전달 | 80, 443 |
| `backend` | API. `prod` 프로필(개발용 로그인 꺼짐, 로그인 쿠키는 HTTPS 전용) | 없음 |
| `db` | PostgreSQL 17. 데이터는 `pgdata` 볼륨 | 없음 |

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
| `KAKAO_JS_KEY` | Secret | 카카오 앱의 JavaScript 키. 편지함 생성 완료 화면의 "카카오톡으로 공유" 버튼이 쓴다(화면에 그대로 내려가는 공개용 키). 없으면 버튼이 나오지 않는다. 카카오 앱의 JavaScript SDK 도메인에 서비스 주소도 등록해야 한다 | 직접 |
| `POSTGRES_PASSWORD` | Secret | DB 비밀번호. 2026-12-14에 무작위 값으로 넣었다. **바꾸지 않는다** (DB를 처음 띄울 때만 적용돼서, 바꾸면 백엔드가 접속하지 못한다) | 넣어 둠 |
| `DEPLOY_SSH_KEY` | Secret | 서버의 `deploy` 계정으로 들어가는 개인 키. 짝이 되는 공개 키는 서버의 `/home/deploy/.ssh/authorized_keys`에 있다 | 넣어 둠 |
| `DEPLOY_KNOWN_HOSTS` | Variable | 서버의 SSH 호스트 키. 서버를 새로 만들면 바뀐다 | 넣어 둠 |
| `SANTAPOST_DELIVERY_AT` | Variable | 배달 시각을 바꿔 시험할 때만. 실제 서비스에서는 지운다 | 선택 |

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

DB 백업(파일 하나로 받기):

```bash
docker compose exec db pg_dump -U santapost santapost > backup.sql
```

## 조심할 것

- `docker compose down -v`는 **편지가 든 DB와 인증서를 지운다.** 내릴 때는 `-v` 없이 `docker compose down`만 쓴다.
- 인증서는 `caddy_data` 볼륨에 있다. 지우고 다시 받기를 반복하면 Let's Encrypt가 한동안 발급을 막는다.
- `POSTGRES_PASSWORD`는 DB를 처음 띄울 때만 적용된다. GitHub의 값을 나중에 바꾸면 백엔드가 접속하지 못한다.
- 서버의 `deploy/.env`는 배포할 때마다 GitHub의 값으로 덮어쓴다. 서버에서 직접 고친 것은 다음 배포에 사라진다.
- 배달 시각을 바꿔 시험하려면 GitHub Variables에 `SANTAPOST_DELIVERY_AT=2026-12-17T21:00:00+09:00`처럼 넣고 다시 배포한다. 실제 서비스에서는 지운다.

## 로컬에서 이 구성을 시험할 때

80·443을 쓰지 않도록 포트를 바꾸고, 진짜 데이터와 섞이지 않게 프로젝트 이름을 따로 준다. `localhost`는 Caddy가 자체 인증서를 써서 브라우저가 경고를 띄운다.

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

- 정기 DB 백업과 서버 밖 보관.
- 접속 몰림 시험. 부하를 걸어 보지 않았다.
- 모니터링·알림.
