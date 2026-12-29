FROM maven:3.9.6-eclipse-temurin-17 AS builder
ARG SERVICE
WORKDIR /app
COPY . .
RUN mvn -pl ${SERVICE} -am clean package -DskipTests

FROM eclipse-temurin:17-jre-alpine
ARG SERVICE
WORKDIR /app
COPY --from=builder /app/${SERVICE}/target/*.jar app.jar
ENTRYPOINT ["java", "-jar", "app.jar"]
