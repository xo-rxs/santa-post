# 프론트엔드 배포 이미지. 화면을 빌드해 Caddy에 담는다. Caddy가 HTTPS 인증서도 알아서 받는다.
# 저장소의 frontend/ 폴더에서 만든다 (deploy/compose.yaml이 부른다).
FROM node:24-alpine AS build
WORKDIR /src
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM caddy:2-alpine
COPY --from=build /src/dist /srv
