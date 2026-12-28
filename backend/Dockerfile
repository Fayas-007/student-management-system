# Stage 1: Build the Spring Boot application
FROM eclipse-temurin:21-jdk AS build
WORKDIR /app

# Copy Maven Wrapper and project configuration
COPY .mvn/ .mvn/
COPY mvnw pom.xml ./

# Copy application source code
COPY src/ src/

# Build the application JAR
RUN chmod +x mvnw && ./mvnw -DskipTests package

# Unpack it, because Java starts faster from separate files
RUN java -Djarmode=tools -jar target/*.jar extract --destination unpacked \
    && mv unpacked/backend-*.jar unpacked/app.jar

# Stage 2: Run the application
FROM eclipse-temurin:21-jre
WORKDIR /app
COPY --from=build /app/unpacked/ ./

# Settings for a small server that must start fast.
ENV JAVA_TOOL_OPTIONS="-XX:+UseSerialGC -XX:TieredStopAtLevel=1 -XX:MaxRAMPercentage=60"

# One start without a database. Java saves the loaded classes in app.jsa, so that the
# real start takes about half the time. The values here are only for this step.
RUN DB_URL=jdbc:postgresql://localhost/none DB_USERNAME=none DB_PASSWORD=none \
    JWT_SECRET=only-for-the-build-only-for-the-build \
    java -XX:ArchiveClassesAtExit=app.jsa -Dspring.context.exit=onRefresh -jar app.jar \
    --spring.flyway.enabled=false \
    --spring.jpa.hibernate.ddl-auto=none \
    --spring.jpa.database-platform=org.hibernate.dialect.PostgreSQLDialect \
    --spring.jpa.properties.hibernate.boot.allow_jdbc_metadata_access=false

EXPOSE 8080

ENTRYPOINT ["java", "-XX:SharedArchiveFile=app.jsa", "-jar", "app.jar"]
