# 프론트엔드 배포 이미지. 화면을 빌드해 Caddy에 담는다. Caddy가 HTTPS 인증서도 알아서 받는다.
# 저장소의 frontend/ 폴더에서 만든다 (deploy/compose.yaml이 부른다).
FROM node:24-alpine AS build
WORKDIR /src
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
# Google Analytics 측정 ID. 비어 있으면 방문 통계 코드가 꺼진 채로 빌드된다 (src/lib/analytics.ts).
ARG VITE_GA_MEASUREMENT_ID=
ENV VITE_GA_MEASUREMENT_ID=$VITE_GA_MEASUREMENT_ID
RUN npm run build

FROM caddy:2-alpine
COPY --from=build /src/dist /srv
