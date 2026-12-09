# SmartCook AI — Aplicación Web y Motor de Datos (Rama `Smartcook`)

## Descripción

Esta rama contiene la implementación principal y consolidada de **SmartCook AI**, aplicación web de búsqueda, filtrado y caracterización de recetas desarrollada como proyecto de título de Ingeniería Civil Informática (Universidad de Playa Ancha).

El sistema integra un servidor HTTP multihilo en Java 25, una base de datos relacional en PostgreSQL 18 en Tercera Forma Normal (9 tablas, 64.773 recetas), un modelo determinista de complejidad operativa basado en Análisis de Decisión Multicriterio (MCDA/SAW), gestión persistente de despensa por usuario con normalización Unicode NFD, un asistente conversacional acotado mediante *System Prompt Guardrails* y control de acceso basado en roles (RBAC).

## Estructura de ramas del repositorio

| Rama | Contenido y propósito técnico |
| :--- | :--- |
| `Smartcook` | Aplicación completa en producción local y Docker (backend Java 25, frontend Vanilla ES6, esquema PostgreSQL 18, 23 pruebas unitarias y scripts ETL integrados en `etl/`). |
| `Web-scrapping` | Pipeline de extracción automatizada con Scrapy (spiders de los 8 portales, scripts de ejecución, conversión JSON/CSV y datasets extraídos). |
| `Normalizacion` | Módulo NLP `Norm_App` para normalización léxica, detección de idioma, n-gramas, lematización y pruebas unitarias sobre ingredientes. |
| `main` | Prototipo histórico inicial del repositorio (primer spider de prueba y maqueta estática previa a Java y PostgreSQL). |

## Arquitectura y estructura del proyecto

```text
.
├── src/
│   ├── main/
│   │   ├── java/com/smartcookia/
│   │   │   ├── Main.java                 # Punto de entrada del servidor HTTP
│   │   │   ├── auth/                     # AuthService, PasswordHasher (SHA-256 + Salt), User
│   │   │   ├── model/                    # Entidades de dominio (Recipe, Ingredient, Category)
│   │   │   ├── optimizer/                # IdoCalculator (MCDA/SAW), RecipeOptimizer
│   │   │   ├── repository/               # RecipeRepository (acceso SQL vía PostgreSQL)
│   │   │   ├── server/                   # SmartCookServer, ApiHandler, StaticFileHandler, JsonUtil
│   │   │   └── service/                  # DatabaseService, RecipeService, GrokAiService, IngredientCatalog
│   │   └── resources/static/             # Frontend HTML/CSS/JS (7 vistas, 8 módulos JS)
│   └── test/java/com/smartcookia/test/   # TestRunner, IdoMathematicalTest, AuthSecurityTest
├── etl/
│   ├── scraping_recetas/                 # Spiders y pipelines de validación en Scrapy
│   └── Norm_App/                         # Pipeline NLP de normalización léxica en 7 etapas
├── lib/postgresql-42.7.4.jar             # Driver JDBC de PostgreSQL
├── DB_SMARTCOOKIA.sql                    # Esquema relacional base en PostgreSQL
├── cargar_base_datos.py                  # Script de carga masiva de recetas a PostgreSQL
├── normalizar_ingredientes.py            # Script de normalización por lotes en base de datos
├── Dockerfile                            # Compilación multi-stage y runtime JRE
├── docker-compose.yml                    # Orquestación de PostgreSQL y servidor Java
├── .env.example                          # Plantilla de variables de entorno
├── db_config.ini.example                 # Plantilla de conexión para scripts ETL Python
├── run.bat                               # Compilación y arranque local en Windows
└── test.bat                              # Compilación y ejecución de 23 pruebas unitarias
```

## Componentes técnicos principales

- **Persistencia relacional (PostgreSQL 18, 3FN):** 9 tablas (`recipe`, `source`, `category`, `step`, `ingredient_raw`, `ingredient_normalized`, `term`, `app_user`, `app_user_pantry`) con persistencia dual de ingredientes e índices B-Tree sobre `ido_score`, `name`, `token` y claves foráneas.
- **Índice de Dificultad Operativa (IDO):** función aditiva SAW en `[1.0, 10.0]` con pesos `0.40` (ingredientes, saturación en 17), `0.35` (pasos, saturación en 9) y `0.25` (tiempo log-normalizado con cota en 150 min), clasificando en `Simple`, `Medio`, `Alto` y `Experto`.
- **Despensa persistente y emparejamiento:** tabla `app_user_pantry`, cruce mediante CTEs SQL y normalización Unicode NFD, con exportación de lista hacia WhatsApp, `mailto:` y portapapeles.
- **Asistente Chef IA:** inferencia HTTP/JSON contra Groq Cloud (`GROQ_API_KEY` vía `.env` o `grok.key`) controlada por *System Prompt Guardrails*, sin acoplamiento RAG en vivo y con respuesta local de respaldo.
- **Seguridad y administración:** hashing `SHA-256 + Salt` (16 bytes), roles RBAC (`ADMIN` / `USER`) validados en servidor (`401`/`403`), cabeceras HTTP defensivas (`nosniff`, `SAMEORIGIN`, `Referrer-Policy`, `X-XSS-Protection`) y consola `database.html` con explorador paginado y modelo relacional interactivo.

## Requisitos y ejecución

### Requisitos previos
- JDK 21 o superior (probado en OpenJDK 25)
- PostgreSQL 18 con la base de datos `SMARTCOOKIA` cargada
- Opcional: Docker y Docker Compose; clave `GROQ_API_KEY` en `.env` para el asistente conversacional

### Ejecución local (Windows)
```powershell
copy .env.example .env
.\run.bat
```
El servidor queda disponible en `http://localhost:8080`.

### Ejecución con Docker Compose
```bash
cp .env.example .env
docker compose up -d --build
```

### Ejecución de pruebas automatizadas (23 aserciones)
```powershell
.\test.bat
```
Ejecuta `IdoMathematicalTest` (13 pruebas sobre pesos, cotas, monotonicidad y umbrales) y `AuthSecurityTest` (10 pruebas sobre salt, SHA-256, resistencia a inyección SQL y control de roles RBAC).
