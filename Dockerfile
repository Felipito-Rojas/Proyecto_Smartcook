# =========================================================================
# SMARTCOOKIA 2.0 - DOCKERFILE MULTI-STAGE
# =========================================================================

# STAGE 1: Compilación de código fuente Java
FROM eclipse-temurin:21-jdk-alpine AS builder
WORKDIR /app

# Copiar bibliotecas y código fuente
COPY lib/ ./lib/
COPY src/ ./src/

# Crear directorio de binarios y compilar
RUN mkdir -p bin && \
    javac -encoding UTF-8 -cp ".:lib/*" -d bin \
    src/main/java/com/smartcookia/model/*.java \
    src/main/java/com/smartcookia/auth/*.java \
    src/main/java/com/smartcookia/repository/*.java \
    src/main/java/com/smartcookia/optimizer/*.java \
    src/main/java/com/smartcookia/service/*.java \
    src/main/java/com/smartcookia/server/*.java \
    src/main/java/com/smartcookia/Main.java

# STAGE 2: Imagen final de ejecución ultraligera (JRE)
FROM eclipse-temurin:21-jre-alpine AS runner
WORKDIR /app

# Metadatos del proyecto
LABEL maintainer="SmartcookIA Team"
LABEL description="SmartcookIA: Plataforma Gastronómica Inteligente con IDO y Despensa"

# Copiar dependencias y binarios compilados
COPY --from=builder /app/bin ./bin
COPY --from=builder /app/lib ./lib
COPY src/main/resources/ ./src/main/resources/

# Variables de entorno por defecto (sobrescribibles en docker-compose)
ENV PORT=8080
ENV DB_HOST=db
ENV DB_PORT=5432
ENV DB_NAME=SMARTCOOKIA
ENV DB_USER=postgres
ENV DB_PASSWORD=rapaz

EXPOSE 8080

# Punto de entrada de la aplicación
ENTRYPOINT ["java", "-Xmx1G", "-cp", "bin:lib/*", "com.smartcookia.Main", "8080"]
