# 🍲 SmartcookIA 2.0 - Plataforma de Optimización Culinaria y Asistente Gastronómico con IA

**SmartcookIA** es una plataforma web y motor algorítmico desarrollado en **Java 17+ / 25 nativo** y **PostgreSQL 18**, diseñado para transformar la experiencia culinaria cotidiana en el hogar. Su objetivo principal es **eliminar el desperdicio de alimentos**, maximizar el rendimiento de la despensa doméstica mediante algoritmos de optimización de inventario, clasificar objetivamente la complejidad de cada preparación mediante el **Índice de Dificultad Operativa (IDO)** y brindar asistencia personalizada en tiempo real a través de un **Asistente Culinario IA** de ultrabaja latencia.

La plataforma cuenta con un repositorio nativo de **64.773 recetas gastronómicas completas** (16.822 recetas en español y 47.951 internacionales), estructuradas con más de **610.000 ingredientes crudos**, **281.000 pasos de preparación** y un catálogo normalizado de **2.500 ingredientes**.

---

## 📑 Tabla de Contenidos
1. [Arquitectura y Stack Tecnológico](#-arquitectura-y-stack-tecnológico)
2. [Guía Paso a Paso para Arrancar el Servicio](#-guía-paso-a-paso-para-arrancar-el-servicio-en-su-completitud)
   - [Paso 1: Requisitos del Sistema](#paso-1-requisitos-del-sistema)
   - [Paso 2: Iniciar la Base de Datos PostgreSQL](#paso-2-iniciar-la-base-de-datos-postgresql)
   - [Paso 3: Verificación de `db_config.ini`](#paso-3-verificación-de-db_configini)
   - [Paso 4: Configuración de la API Key de Groq / Grok](#paso-4-configuración-de-la-api-key-de-groq--grok)
   - [Paso 5: Compilación y Ejecución del Servidor Java](#paso-5-compilación-y-ejecución-del-servidor-java)
   - [Paso 6: Apertura en Navegador y Credenciales](#paso-6-apertura-en-navegador-y-credenciales)
3. [¿Qué es la Página y Cómo Funciona Cada Apartado?](#-qué-es-la-página-y-cómo-funciona-cada-apartado)
   - [1. Portal de Bienvenida (`index.html`)](#1-portal-de-bienvenida-indexhtml)
   - [2. Cocina en Español (`filtros.html`)](#2-cocina-en-español-filtroshtml)
   - [3. Cocina Internacional (`internacional.html`)](#3-cocina-internacional-internacionalhtml)
   - [4. Mi Despensa Inteligente (`despensa.html`)](#4-mi-despensa-inteligente-despensahtml)
   - [5. Tomo de Recetas de la Despensa (`recetario.html`)](#5-tomo-de-recetas-de-la-despensa-recetariohtml)
   - [6. Asistente Culinario "Chef IA" (`chef-assistant.js`)](#6-asistente-culinario-chef-ia-chef-assistantjs)
   - [7. Mi Cuenta y Seguridad (`login.html`)](#7-mi-cuenta-y-seguridad-loginhtml)
4. [Fundamento Matemático del IDO (Índice de Dificultad Operativa)](#-fundamento-matemático-del-ido-índice-de-dificultad-operativa)
5. [Estructura del Proyecto](#-estructura-del-proyecto)

---

## 🛠️ Arquitectura y Stack Tecnológico

```mermaid
flowchart TD
    subgraph Frontend["Frontend Web (Vanilla HTML5 / CSS3 / ES6)"]
        UI_Home["index.html<br/>Portal Editorial"]
        UI_ES["filtros.html<br/>Cocina en Español"]
        UI_INT["internacional.html<br/>Cocina Internacional"]
        UI_PANTRY["despensa.html<br/>Inventario 2.500 Insumos"]
        UI_BOOK["recetario.html<br/>Tomo & Visor Modal"]
        UI_CHEF["chef-assistant.js<br/>Drawer Chatbot IA"]
    end

    subgraph Backend["Backend Servidor Nativo (Java 17+ / 25)"]
        Srv["SmartCookServer (HTTP HttpServer multihilo en :8080)"]
        ApiH["ApiHandler (REST Endpoints)"]
        Opt["RecipeOptimizer (Scoring & Algoritmo de Despensa)"]
        Grok["GrokAiService (Conector Groq Cloud HTTP/JSON)"]
        DbSrv["DatabaseService (Conector JDBC Pool)"]
        AuthSrv["AuthService (Criptografía SHA-256 + Salt)"]
    end

    subgraph Database["Base de Datos Relacional"]
        PG[(PostgreSQL 18.6<br/>BD: SMARTCOOKIA<br/>64.773 Recetas Indexadas)]
    end

    subgraph External["Servicios Externos"]
        GroqAPI["Groq Cloud API<br/>xAI / Grok Model<br/>Latencia < 100ms"]
    end

    Frontend -->|HTTP / JSON REST| Srv
    Srv --> ApiH
    ApiH --> Opt
    ApiH --> Grok
    ApiH --> DbSrv
    ApiH --> AuthSrv
    DbSrv -->|JDBC / TCP 5432| PG
    Grok -->|HTTPS POST| GroqAPI
```

- **Lenguaje Núcleo:** Java 17+ (optimizado para OpenJDK 25) sin frameworks pesados, con servidor HTTP modular integrado (`com.sun.net.httpserver.HttpServer`).
- **Base de Datos:** PostgreSQL 18.6 nativo (`SMARTCOOKIA`), normalizada en 3FN con tablas relacionales (`recipe`, `ingredient_raw`, `ingredient_normalized`, `step`, `category`, `source`).
- **Controlador JDBC:** `postgresql-42.7.2.jar` ubicado en el directorio `lib/`.
- **Inteligencia Artificial:** Asistente conversacional "Chef IA" con modelo de lenguaje servido vía Groq Cloud API, configurado con guardrails estrictos de dominio culinario y navegación web.
- **Seguridad:** Autenticación con derivación de claves mediante `SHA-256` y `Salt` criptográfico aleatorio individual por usuario.

---

## 🚀 Guía Paso a Paso para Arrancar el Servicio en su Completitud

Sigue este procedimiento ordenado para arrancar todos los servicios del ecosistema SmartcookIA:

### Paso 1: Requisitos del Sistema
Asegúrate de contar con las siguientes herramientas instaladas en tu equipo Windows:
1. **Java JDK 17 o superior** (OpenJDK 25 instalado en `C:\Users\benja\.jdks\openjdk-25` o en tu variable de entorno `PATH`).
2. **PostgreSQL 18** (instalado en `C:\Program Files\PostgreSQL\18` con puerto por defecto `5432`).
3. **Navegador web moderno** (Google Chrome, Microsoft Edge, Brave, Mozilla Firefox).

---

### Paso 2: Iniciar la Base de Datos PostgreSQL
PostgreSQL debe estar activo y escuchando en el puerto `5432` antes de iniciar el servidor Java. Puedes iniciarlo mediante cualquiera de las siguientes alternativas:

#### Alternativa A: Desde la Consola de Servicios de Windows (Recomendada)
1. Presiona `Win + R`, escribe `services.msc` y pulsa `Enter`.
2. Busca en la lista el servicio **`postgresql-x64-18`**.
3. Haz clic derecho y selecciona **Iniciar** (o verifica que su estado sea *En ejecución*).

#### Alternativa B: Desde PowerShell (Como Administrador)
```powershell
Start-Service postgresql-x64-18
# O bien utilizando el comando tradicional:
net start postgresql-x64-18
```

#### Alternativa C: Mediante el binario directo `pg_ctl`
```powershell
& "C:\Program Files\PostgreSQL\18\bin\pg_ctl.exe" -D "C:\Program Files\PostgreSQL\18\data" start
```

> [!TIP]
> **Verificación de conexión:** Puedes confirmar que la base de datos está lista ejecutando en PowerShell:
> ```powershell
> Test-NetConnection -ComputerName localhost -Port 5432
> ```
> Debe retornar: `TcpTestSucceeded : True`.

---

### Paso 3: Verificación de `db_config.ini`
En la raíz del proyecto existe el archivo [db_config.ini](file:///c:/Users/benja/OneDrive/Escritorio/SmartcookIA/db_config.ini), el cual gestiona los parámetros de conexión JDBC:
```ini
host=localhost
port=5432
dbname=SMARTCOOKIA
user=postgres
password=rapaz
```
Verifica que las credenciales coincidan con las de tu instalación de PostgreSQL local.

---

### Paso 4: Configuración de la API Key de Groq / Grok
El Asistente Chef IA requiere una clave de API válida para procesar las consultas conversacionales. El sistema detecta la clave de forma automática en el siguiente orden de precedencia:

1. **Archivo `.env` en la raíz del proyecto:**
   ```env
   GROK_API_KEY=gsk_MuAvLyPc4KOJ49**********************************DURTTH
   ```
2. **Archivo `grok.key` en la raíz del proyecto:** Contiene únicamente la clave en texto plano.
3. **Variable de entorno del sistema operativo:** `GROK_API_KEY` o `GROQ_API_KEY`.
4. **Configuración en caliente:** Desde el botón de engranaje (⚙️) en la interfaz del chat del Chef IA.

*(Los archivos `.env` y `grok.key` están incluidos en `.gitignore` para proteger tus credenciales privadas).*

---

### Paso 5: Compilación y Ejecución del Servidor Java

#### Opción A: Mediante el script automatizado (Recomendada)
Haz doble clic sobre el archivo [run.bat](file:///c:/Users/benja/OneDrive/Escritorio/SmartcookIA/run.bat) o ejecútalo desde tu terminal:
```powershell
.\run.bat
```
El script detectará automáticamente tu JDK, creará la carpeta `bin/` si no existe, compilará todas las clases con el classpath de `lib/*` y levantará el servidor web HTTP en el puerto `8080`.

#### Opción B: Ejecución manual paso a paso
Si prefieres compilar y ejecutar manualmente desde PowerShell o CMD:
```powershell
# 1. Asegurar carpeta de salida bin
if not exist "bin" mkdir bin

# 2. Compilar todas las clases con codificación UTF-8 y librerías
& "C:\Users\benja\.jdks\openjdk-25\bin\javac.exe" -encoding UTF-8 -cp ".;lib/*" -d bin src\main\java\com\smartcookia\model\*.java src\main\java\com\smartcookia\auth\*.java src\main\java\com\smartcookia\repository\*.java src\main\java\com\smartcookia\optimizer\*.java src\main\java\com\smartcookia\service\*.java src\main\java\com\smartcookia\server\*.java src\main\java\com\smartcookia\Main.java

# 3. Iniciar el servidor con 2 GB de memoria heap máxima
& "C:\Users\benja\.jdks\openjdk-25\bin\java.exe" -Dfile.encoding=UTF-8 -Xmx2G -cp "bin;lib/*" com.smartcookia.Main 8080
```

Al iniciar correctamente, la consola mostrará:
```text
✓ Catálogo de Ingredientes cargado directamente desde PostgreSQL: 2500 ingredientes.
✓ Repositorio SmartcookIA 100% PostgreSQL Activo: 64773 recetas disponibles en base de datos (16822 en español, 47951 internacionales).
===============================================================
   🍳 SMARTCOOKIA - ASISTENTE DE COCINA Y RECETAS CASERAS      
===============================================================
  - Servidor Activo: http://localhost:8080
  - Usuario Demo: chef_demo / Contraseña: cook1234
  - Base de Datos: PostgreSQL (SMARTCOOKIA en localhost:5432) - 100% Nativo
  - Presione Ctrl+C para detener el servicio.
===============================================================
```

---

### Paso 6: Apertura en Navegador y Credenciales
1. Abre tu navegador web favorito e ingresa a:
   👉 **[http://localhost:8080](http://localhost:8080)**
2. Puedes autenticarte con las credenciales demo:
   - **Usuario:** `chef_demo`
   - **Contraseña:** `cook1234`
   *(O pulsar el botón **"Continuar como Invitado"** para explorar inmediatamente sin registrarte).*

---

## 🧭 ¿Qué es la Página y Cómo Funciona Cada Apartado?

SmartcookIA está organizada como una suite culinaria integral con módulos especializados para cada necesidad del usuario:

### 1. Portal de Bienvenida (`index.html`)
- **Propósito:** Puerta de entrada interactiva y centro de navegación editorial.
- **Características:**
  - **Hero Slider:** Carrusel con recetas destacadas, fotografía de alta resolución y tiempos de cocción.
  - **Accesos Rápidos:** Tarjetas directas hacia *Cocina en Español*, *Cocina Internacional* y *Mi Despensa Inteligente*.
  - **Panel de Estadísticas en Vivo:** Muestra en tiempo real el total de recetas indexadas en PostgreSQL y el estado operativo del motor.

---

### 2. Cocina en Español (`filtros.html`)
- **Propósito:** Exploración de recetas hispanoamericanas tradicionales y caseras.
- **Colección:** **16.822 recetas** en idioma español provenientes de reconocidas fuentes culinarias (*Directo al Paladar*, *Gourmet*, *Martita Serani*, *De Reyes*, etc.).
- **Funcionalidades:**
  - **Buscador Reactivo:** Búsqueda instantánea por nombre de plato o ingrediente clave.
  - **Filtros por Categoría:** Carnes, Pescados y Mariscos, Pastas, Sopas y Cremas, Ensaladas, Guisados y Postres.
  - **Filtro por Tiempo de Preparación:** Rápido (<30 min), Medio (30-60 min), Lento (>60 min).
  - **Sorteo Gastronómico ("¿Qué cocino hoy?"):** Botón de ruleta culinaria que selecciona al azar una receta entre las opciones filtradas para resolver la indecisión a la hora de comer.

---

### 3. Cocina Internacional (`internacional.html`)
- **Propósito:** Exploración gastronómica global y recetas del mundo en idioma inglés.
- **Colección:** **47.951 recetas internacionales** procedentes de portales mundiales líderes (*BBC Good Food*, *Allrecipes*, *Serious Eats*, *Epicurious*, *Tasty*).
- **Filosofía de Diseño:** Este catálogo está **completamente liberado de las restricciones de la despensa doméstica**, permitiendo al usuario inspirarse en técnicas culinarias de autor, cocina asiática, europea, mediterránea y repostería global sin verse limitado por los ingredientes que tiene en casa.

---

### 4. Mi Despensa Inteligente (`despensa.html`)
- **Propósito:** Gestión y optimización del inventario doméstico de alimentos.
- **Catálogo:** **2.500 ingredientes normalizados** clasificados en 8 familias botánicas y culinarias (Verduras, Frutas, Carnes y Aves, Pescados, Lácteos, Granos y Legumbres, Especias y Aceites).
- **Módulos de Trabajo:**
  - **Tengo en Casa (Despensa Real):** Ingredientes inmediatamente disponibles en tu refrigerador y estantes.
  - **Podría Comprar (Insumos Potenciales):** Ingredientes secundarios o condimentos que estarías dispuesto a comprar si la receta lo amerita.
  - **Presets Rápidos:** Carga con un solo clic de plantillas habituales (*Despensa Básica Chilena*, *Estilo Mediterráneo*, *Menú Alto en Proteínas*).
  - **Botón "Ver recetas preparables":** Transfiere tus ingredientes seleccionados al motor de cálculo y te redirige al *Tomo de Recetas*.

---

### 5. Tomo de Recetas de la Despensa (`recetario.html`)
- **Propósito:** Gran libro de cocina interactivo que calcula el porcentaje de coincidencia entre tu despensa y las recetas disponibles.
- **Mecanismos Visuales y Operativos:**
  - **Tarjetas de Exhibición (`exhibition-recipe-card`):** Diseño de alta gama tipo libro de cocina, con fotografía, tiempo estimado, badge de procedencia y badge de dificultad **IDO**.
  - **Desglose de Ingredientes con Marcaje `✓`:** Los insumos que ya tienes en tu despensa se marcan claramente con un visto verde (`✓ En despensa`), mientras que los faltantes se resaltan para tu lista de compras.
  - **Filtro Estricto de Dificultad IDO:** Menú desplegable que permite filtrar recetas exactamente por el nivel deseado:
    - *Todas las Dificultades*
    - *Simple (1.0 - 3.5)*: Ideales para principiantes o preparación rápida.
    - *Medio (3.6 - 6.0)*: Cocina casera estándar con técnicas intermedias.
    - *Alto (6.1 - 8.0)*: Preparaciones elaboradas con múltiples pasos o tiempos prolongados.
    - *Experto (8.1 - 10.0)*: Alta gastronomía con técnicas avanzadas o prolongadas.
  - **Visor Modal Superpuesto en Pantalla Completa:**
    - Al hacer clic en cualquier receta, se abre un modal desplegable que se superpone sobre la página actual.
    - **Fotografía en aspecto original:** La imagen se renderiza mediante `object-fit: contain` con fondo neutro de alta fidelidad, evitando recortes forzados y respetando el encuadre fotográfico original de la receta.
    - **Ficha Técnica Completa:** Muestra el título completo, badge de dificultad IDO, tiempo de preparación, lista detallada de ingredientes crudos con sus cantidades exactas y los pasos de preparación numerados secuencialmente.
    - **Cierre Rápido (`✕`):** Botón en la esquina superior derecha o pulsación de la tecla `Esc` para volver instantáneamente a la posición previa de navegación.

---

### 6. Asistente Culinario "Chef IA" (`chef-assistant.js`)
- **Propósito:** Asistente conversacional inteligente que acompaña al usuario en toda la plataforma.
- **Componentes:**
  - **Botón Flotante Circular:** Ubicado en la esquina inferior derecha (`bottom: 28px; right: 28px`) con un avatar minimalista de chef con gorro tradicional (*toque blanche*).
  - **Panel Lateral Desplegable (Drawer):** Se desliza suavemente desde el lateral derecho sin obstruir la navegación principal.
  - **Motor de Inferencia:** Conectado mediante la API de Groq Cloud con procesamiento en streaming y respuestas generadas en menos de 100 milisegundos.
  - **Guardrails de Dominio Culinario:** La IA está estrictamente delimitada mediante un *System Prompt* gastronómico para responder únicamente dudas sobre:
    - Explicación y cálculo del **IDO** (Índice de Dificultad Operativa).
    - Diferencias entre la cocina en español e internacional.
    - Cómo gestionar la despensa y seleccionar ingredientes.
    - Consejos, sustituciones culinarias, puntos de cocción y maridajes.
    - Desvía amablemente cualquier consulta no relacionada con la cocina o la plataforma.
  - **Memoria Efímera por Sesión:** El historial de conversación se conserva durante la sesión activa en el navegador (`sessionStorage`) y se reinicia al cerrar la pestaña por privacidad.

---

### 7. Mi Cuenta y Seguridad (`login.html`)
- **Propósito:** Gestión de perfiles de usuario y persistencia de despensa personalizada en PostgreSQL.
- **Criptografía:** Almacenamiento seguro de contraseñas mediante derivación unidireccional `SHA-256` con `Salt` aleatorio de 16 bytes.
- **Sesiones:** Emisión de tokens de sesión con expiración configurable.

---

## 📐 Fundamento Matemático del IDO (Índice de Dificultad Operativa)

Para superar la arbitrariedad de las etiquetas tradicionales de dificultad ("Fácil", "Medio", "Difícil"), SmartcookIA implementa una métrica determinista basada en el método de decisión multicriterio **MCDA / SAW** (*Simple Additive Weighting*), normalizada en una escala continua de **1.0 a 10.0**.

### Formulación Matemática

$$\text{IDO} = 1.0 + 9.0 \times \left[ 0.40 \cdot \frac{\min(N_{\text{ing}}, 20)}{20} + 0.35 \cdot \frac{\min(N_{\text{pasos}}, 15)}{15} + 0.25 \cdot \frac{\min(T, 120)}{120} \right]$$

### Variables y Justificación de Ponderaciones:
1. **$N_{\text{ing}}$ (Complejidad de Mise en Place - Peso 40% / 0.40):**
   - Número de ingredientes únicos requeridos por la receta (saturado a 20).
   - Representa el esfuerzo logístico, la necesidad de compras previas, lavado, pelado, corte y pesaje.
2. **$N_{\text{pasos}}$ (Complejidad de Ejecución Técnica - Peso 35% / 0.35):**
   - Cantidad de pasos o etapas operativas en la preparación (saturado a 15).
   - Refleja el número de transiciones de calor, cambios de recipientes, técnicas combinadas y atención continua requerida.
3. **$T$ (Demanda Temporal y Gestión del Fuego - Peso 25% / 0.25):**
   - Tiempo total en minutos declarado por la receta (saturado a 120 min).
   - Mide el costo de oportunidad temporal y el riesgo de sobrecocción o monitoreo de fuegos.

### Matriz de Clasificación Operativa

| Rango de IDO | Clasificación | Perfil Operativo Culinario |
| :---: | :---: | :--- |
| **1.0 – 3.5** | **Simple** | Ensaladas frescas, batidos, pastas rápidas, sándwiches o recetas de menos de 20 minutos con 3-6 ingredientes. |
| **3.6 – 6.0** | **Medio** | Cocina casera estándar: guisados tradicionales, legumbres, carnes al horno, arroces compuestos (30-50 min, 7-12 ingredientes). |
| **6.1 – 8.0** | **Alto** | Repostería fina, fermentaciones, reducciones complejas, platos con más de 12 ingredientes y más de 8 pasos técnicos. |
| **8.1 – 10.0** | **Experto** | Alta gastronomía, cocciones lentas de varias horas, fondos oscuros de autor, técnicas de precisión o más de 15 pasos. |

---

## 📁 Estructura del Proyecto

```text
SmartcookIA/
├── pom.xml                                   # Configuración de dependencias Maven
├── run.bat                                   # Script de arranque automatizado para Windows
├── db_config.ini                             # Parámetros de conexión a PostgreSQL 18
├── .env                                      # Variables de entorno y API Keys (ignorado en git)
├── grok.key                                  # Clave de API alternativa para Groq (ignorado en git)
├── README.md                                 # Documentación técnica completa del sistema
├── lib/
│   └── postgresql-42.7.2.jar                 # Driver JDBC oficial de PostgreSQL
├── changelog/                                # Registro histórico de cambios y Carta Gantt
│   ├── 2026-11-02_asistente_chef_ia_grok...md
│   └── 2026-11-02_resumen_cronologico_hi...md
├── src/
│   ├── main/
│   │   ├── java/com/smartcookia/
│   │   │   ├── Main.java                     # Punto de entrada y bootstrap del servidor
│   │   │   ├── auth/
│   │   │   │   ├── PasswordHasher.java       # Hashing criptográfico SHA-256 + Salt
│   │   │   │   ├── User.java                 # Entidad de usuario
│   │   │   │   └── AuthService.java          # Gestión de sesiones y tokens
│   │   │   ├── model/
│   │   │   │   ├── Category.java             # Categorías gastronómicas
│   │   │   │   ├── Ingredient.java           # Modelo de ingrediente normalizado
│   │   │   │   ├── Recipe.java               # Modelo de receta con campo IDO
│   │   │   │   └── OptimizationResult.java   # Resultado de coincidencia de despensa
│   │   │   ├── repository/
│   │   │   │   └── RecipeRepository.java     # Repositorio con carga directa desde PostgreSQL
│   │   │   ├── optimizer/
│   │   │   │   └── RecipeOptimizer.java      # Algoritmo de scoring culinario y coincidencia
│   │   │   ├── service/
│   │   │   │   ├── DatabaseService.java      # Pool de conexiones JDBC y consultas SQL
│   │   │   │   ├── GrokAiService.java        # Cliente HTTP para Groq Cloud / Grok AI
│   │   │   │   ├── IngredientCatalog.java    # Catálogo normalizado de 2.500 ingredientes
│   │   │   │   └── RecipeService.java        # Orquestador del negocio culinario
│   │   │   └── server/
│   │   │       ├── JsonUtil.java             # Serializador y parser JSON nativo
│   │   │       ├── ApiHandler.java           # Enrutador de endpoints REST (/api/*)
│   │   │       ├── StaticFileHandler.java    # Servidor de archivos estáticos (HTML/CSS/JS)
│   │   │       └── SmartCookServer.java      # Servidor HTTP multihilo nativo
│   │   └── resources/
│   │       └── static/                       # Frontend Web estático
│   │           ├── index.html                # Portal principal editorial
│   │           ├── filtros.html              # Catálogo de Cocina en Español
│   │           ├── internacional.html        # Catálogo de Cocina Internacional
│   │           ├── despensa.html             # Gestor de inventario y despensa
│   │           ├── recetario.html            # Tomo de recetas, IDO y visor modal
│   │           ├── login.html                # Acceso de usuarios y modo invitado
│   │           ├── css/
│   │           │   └── styles.css            # Estilos globales, tipografía y modales
│   │           └── js/
│   │               ├── app.js                # Lógica del recetario y modal
│   │               ├── auth.js               # Control de sesión en frontend
│   │               ├── despensa.js           # Selección e inventario de insumos
│   │               ├── chef-assistant.js     # Asistente flotante y chat con IA
│   │               └── filtros.js            # Filtros dinámicos y sorteo culinario
```

---

## 👨‍🍳 Créditos y Licencia
Desarrollado como proyecto de ingeniería de software culinaria y optimización algorítmica para el hogar.
Distribuido bajo la licencia del proyecto SmartcookIA. Todos los derechos reservados.
