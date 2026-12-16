# 백엔드 배포 이미지. 저장소의 backend/ 폴더에서 만든다 (deploy/compose.yaml이 부른다).
FROM eclipse-temurin:21-jdk AS build
WORKDIR /src
# Gradle 자체와 의존성을 먼저 받아 두어, 소스만 바뀌었을 때 다시 받지 않게 한다.
COPY gradlew settings.gradle build.gradle ./
COPY gradle gradle
RUN ./gradlew --no-daemon dependencies > /dev/null
COPY src src
# 테스트는 Docker(Testcontainers)가 필요해 이미지 안에서는 돌리지 않는다. 배포 전에 `./gradlew build`로 따로 돌린다.
RUN ./gradlew --no-daemon bootJar datadogAgentJar -x test \
    && cp build/libs/*-SNAPSHOT.jar /app.jar \
    && cp build/datadog/dd-java-agent.jar /dd-java-agent.jar

FROM eclipse-temurin:21-jre
RUN useradd --system --no-create-home santapost
USER santapost
COPY --from=build /app.jar /app.jar
# Datadog APM 추적 도구. 들어 있기만 하고, JAVA_TOOL_OPTIONS=-javaagent:/dd-java-agent.jar를 줄 때만 붙는다 (deploy/compose.yaml).
COPY --from=build /dd-java-agent.jar /dd-java-agent.jar
ENV TZ=Asia/Seoul
EXPOSE 8080
ENTRYPOINT ["java", "-XX:MaxRAMPercentage=70", "-jar", "/app.jar"]
