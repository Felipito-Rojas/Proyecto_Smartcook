# 🍲 SmartcookIA 2.0 - Asistente de Cocina y Optimizador de Recetas Caseras

SmartcookIA es una aplicación en **Java 17+ / 25** diseñada para el hogar, que te ayuda a descubrir qué cocinar de manera rápida y deliciosa según los ingredientes que tienes en tu refrigerador y despensa, o con mínimas compras adicionales.

---

## 🌟 Características Principales

### 1. 🥗 Gestor de Despensa con Selección Rápida
- **Tengo en Casa (Despensa / Refri):** Ingredientes inmediatamente disponibles en tu cocina para emitir recetas **100% listas para cocinar**.
- **Podría Comprar (Ingredientes Potenciales):** Ingredientes secundarios o sustitutos que expanden las posibilidades de tu menú con pocas compras.
- **Intercambio en 1 Clic:** Transfiere ingredientes entre listas (`Mover ➡️` / `⬅️ Mover`) al instante.
- **Presets Familiares:** Despensa Básica, Estilo Mediterráneo, Menú Proteico y vaciado rápido.

### 2. 🍽️ Motor de Recomendación Culinaria Inteligente
- Algoritmo de ponderación gastronómica (`RecipeOptimizer`):
  - Calcula el `% de coincidencia en despensa` y `% con ingredientes por comprar`.
  - Desglose visual instantáneo: 🥬 **En despensa**, 🛒 **Por comprar**, ❌ **Faltantes**.
  - Insignias claras: `⭐ 100% Despensa Disponible`, `🛒 Requiere 1 Ingrediente`, `🛒 Viable con Compras`.
- **Filtros Amigables en Tiempo Real:**
  - Categorías: Rápidas (<30 min), Vegetarianas, Alta Proteína, Económicas, Gourmet, Mediterráneas, Sopas y Caldos, Desayunos.
  - Disponibilidad: *Todas*, *100% Listas*, *Viables (+70%)*.
  - Tiempo de cocina, dificultad y ordenamiento personalizado.

### 3. 📂 Integración con Scrapy y Puerto para Base de Datos
- **Almacén JSON (`data/recipes.json`):** Carga y persistencia directa de recetas en formato JSON estándar.
- **Endpoint de Importación para Scrapy (`POST /api/recipes/import`):** Puedes enviar directamente el archivo o resultado generado por tus *spiders* de Scrapy para indexar automáticamente nuevas recetas sin necesidad de reiniciar.
- **Endpoint de Recarga (`POST /api/recipes/reload`):** Recarga las recetas desde el archivo en caliente.
- **Arquitectura Preparada para Bases de Datos (`RecipeRepository`):** Puntos de extensión listos para conectar cualquier base de datos (PostgreSQL, SQLite, MySQL) mediante JDBC.

### 4. 🔐 Cuenta de Usuario y Guardado Seguro
- Guarda tu despensa personalizada para no tener que configurarla cada vez que entras.
- Hashing criptográfico `SHA-256` con `Salt` en servidor para máxima seguridad de credenciales.
- Acceso rápido con usuario demo (`chef_demo` / `cook1234`).

---

## 📁 Estructura del Proyecto

```text
SmartcookIA/
├── pom.xml                                   # Configuración de dependencias Maven
├── run.bat                                   # Script de ejecución rápida en Windows
├── README.md                                 # Documentación
├── data/
│   └── recipes.json                          # Base de datos JSON de recetas
├── src/
│   ├── main/
│   │   ├── java/com/smartcookia/
│   │   │   ├── Main.java                     # Punto de entrada de la aplicación
│   │   │   ├── auth/
│   │   │   │   ├── PasswordHasher.java       # Seguridad SHA-256 + Salt
│   │   │   │   ├── User.java                 # Modelo de usuario
│   │   │   │   └── AuthService.java          # Sesiones y autenticación
│   │   │   ├── model/
│   │   │   │   ├── Category.java             # Categorías culinarias
│   │   │   │   ├── Ingredient.java           # Modelo de ingrediente normalizado
│   │   │   │   ├── Recipe.java               # Modelo de receta
│   │   │   │   └── OptimizationResult.java   # Resultado de cálculo y coincidencia
│   │   │   ├── repository/
│   │   │   │   └── RecipeRepository.java     # Repositorio JSON / Scrapy / BD
│   │   │   ├── optimizer/
│   │   │   │   └── RecipeOptimizer.java      # Algoritmo de scoring y filtros
│   │   │   ├── service/
│   │   │   │   ├── IngredientCatalog.java    # Catálogo de 50+ ingredientes
│   │   │   │   └── RecipeService.java        # Servicio central
│   │   │   └── server/
│   │   │       ├── JsonUtil.java             # Serializador / parser JSON nativo
│   │   │       ├── ApiHandler.java           # Endpoints REST (/api/recipes/import, /api/optimize, etc.)
│   │   │       ├── StaticFileHandler.java    # Servidor de frontend
│   │   │       └── SmartCookServer.java      # Servidor HTTP embebido
│   │   └── resources/
│   │       └── static/                       # Frontend Web
│   │           ├── index.html                # Vista principal de recetas
│   │           ├── despensa.html             # Gestor de despensa
│   │           ├── css/styles.css            # Estilos familiares y redondeados
│   │           └── js/
│   │               ├── app.js                # Lógica del recetario
│   │               ├── auth.js               # Control de sesión
│   │               └── despensa.js           # Lógica de despensa
│   └── test/
│       └── java/com/smartcookia/
│           └── CoreEngineVerification.java   # Verificación integral del núcleo
```

---

## 🚀 Cómo Ejecutar

### Opción 1: Ejecutar con el Script Automatizado
Haz doble clic en `run.bat` o ejecútalo en PowerShell/CMD:
```powershell
.\run.bat
```

### Opción 2: Compilar y Ejecutar con Java 17+ / 25
```powershell
# 1. Compilar clases Java
cmd /c "C:\Users\benja\.jdks\openjdk-25\bin\javac.exe -encoding UTF-8 -d bin src\main\java\com\smartcookia\model\*.java src\main\java\com\smartcookia\auth\*.java src\main\java\com\smartcookia\repository\*.java src\main\java\com\smartcookia\optimizer\*.java src\main\java\com\smartcookia\service\*.java src\main\java\com\smartcookia\server\*.java src\main\java\com\smartcookia\Main.java"

# 2. Iniciar servidor
cmd /c "C:\Users\benja\.jdks\openjdk-25\bin\java.exe -cp bin com.smartcookia.Main 8080"
```

Abre tu navegador en:
👉 **[http://localhost:8080](http://localhost:8080)**

---

## 🔑 Credenciales de Prueba (Demo)
- **Usuario:** `chef_demo`
- **Contraseña:** `cook1234`
