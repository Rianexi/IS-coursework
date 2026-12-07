FROM node:22-alpine AS ui
WORKDIR /app
COPY frontend/package*.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

FROM gradle:9.3-jdk21 AS server
WORKDIR /home/gradle/project
COPY --chown=gradle:gradle settings.gradle build.gradle ./
COPY --chown=gradle:gradle src src
COPY --from=ui --chown=gradle:gradle /app/dist frontend/dist
RUN gradle --no-daemon check bootJar

FROM eclipse-temurin:21-jre
WORKDIR /app
COPY --from=server /home/gradle/project/build/libs/paleoregistry-1.0.0.jar app.jar
USER 10001
EXPOSE 8080
ENTRYPOINT ["java", "-jar", "/app/app.jar"]
