# 배포

서버 한 대에서 화면(Caddy)·백엔드(Spring Boot)·DB(PostgreSQL)를 Docker Compose로 함께 띄운다.
어느 클라우드든 Docker가 도는 리눅스 서버면 된다.

| 서비스 | 하는 일 | 밖으로 여는 포트 |
|---|---|---|
| `web` | HTTPS 인증서 자동 발급(Let's Encrypt), 화면 파일 제공, `/api`만 백엔드로 전달 | 80, 443 |
| `backend` | API. `prod` 프로필(개발용 로그인 꺼짐, 로그인 쿠키는 HTTPS 전용) | 없음 |
| `db` | PostgreSQL 17. 데이터는 `pgdata` 볼륨 | 없음 |

## 처음 올릴 때

1. 서버를 만든다. 방화벽에서 80, 443(그리고 SSH 22)만 연다.
2. 도메인의 DNS A 레코드를 서버의 공인 IP로 돌린다. 이게 먼저 되어 있어야 인증서가 발급된다.
3. 서버에 Docker(Compose 포함)를 설치하고 이 저장소를 받는다.
4. 값을 채운다.

   ```bash
   cd deploy
   cp .env.example .env
   ```

   `.env`의 `DOMAIN`, `POSTGRES_PASSWORD`, `KAKAO_CLIENT_ID`를 채운다. `.env`는 저장소에 올라가지 않는다.
5. 카카오디벨로퍼스 앱의 Redirect URI에 `https://<도메인>/api/auth/kakao/callback`을 등록한다. 글자 하나까지 같아야 한다.
6. 띄운다.

   ```bash
   docker compose up -d --build
   ```

7. 확인한다. `https://<도메인>/api/me`가 `"kakaoLogin":true`, `"devLogin":false`로 답하면 된다.

## 새 버전을 올릴 때

```bash
git pull
```

```bash
docker compose up -d --build
```

DB 스키마는 백엔드가 뜰 때 Flyway가 알아서 올린다.

- 백엔드가 다시 뜨는 몇 초 동안 API가 끊긴다.
- 로그인 정보가 서버 메모리에 있어서 **백엔드를 다시 띄우면 모두 로그아웃된다** (`docs/03-open-questions.md` 21번). 편지와 편지함은 DB에 있어 그대로다.
- 12월 24일 밤~25일 새벽에는 올리지 않는다. 0시에 접속이 몰리고, 로그아웃되면 비행 화면을 보던 사람이 튕긴다.

## 살펴볼 때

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
- `POSTGRES_PASSWORD`는 DB를 처음 띄울 때만 적용된다. 나중에 `.env`만 바꾸면 백엔드가 접속하지 못한다.
- 배달 시각을 바꿔 시험하려면 `.env`에 `SANTAPOST_DELIVERY_AT=2026-12-17T21:00:00+09:00`처럼 적는다. 실제 서비스에서는 지운다.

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

- 자동 배포(CI). 지금은 서버에서 직접 `git pull` 후 다시 띄운다.
- 정기 DB 백업과 서버 밖 보관.
- 접속 몰림 시험. 서버 사양이 정해지지 않았고 부하를 걸어 보지 않았다.
- 모니터링·알림.
