# Guion de Presentación y Defensa de Proyecto: SmartCook AI

**Tiempo estimado de exposición:** 12 a 15 minutos (9 min presentación + 4 min demostración en vivo) + ronda de preguntas.  
**Autores:** Felipe Andrés Rojas Sepúlveda & Benjamín Marcelo Fuentes Vergara  
**Carrera:** Ingeniería Civil Informática — Universidad de Playa Ancha (UPLA)

---

## Recomendaciones Previas a la Demo (Checklist de Arranque)

1. Verificar que **PostgreSQL** (`localhost:5432`, base `SMARTCOOKIA`) esté encendido antes de iniciar.
2. Arrancar la aplicación mediante `run.bat` (o `docker compose up -d`) y comprobar acceso en `http://localhost:8080`.
3. Tener dos pestañas o sesiones preparadas:
   - Una sesión limpia o de **usuario normal** para demostrar el flujo de cocina, despensa y restricciones RBAC.
   - Credenciales del **Administrador** (`chef_demo` / `cook1234`) para mostrar el cambio dinámico del menú hacia `DATA BASE`.
4. Si vas a mostrar el **Chef IA** en vivo, verificar que `GROQ_API_KEY` esté configurada en `.env` o en `grok.key`.

---

## Estructura del Guion por Bloques

### Bloque 1: Introducción y Problemática (Minutos 0:00 – 2:00)

> **Idea central:** No partan mostrando pantallas; partan planteando el problema de ingeniería, salud pública y economía doméstica.

**Qué decir (guion sugerido):**
> *"Buenos días comisión. Hoy presentamos **SmartCook AI**, un optimizador y caracterizador gastronómico web desarrollado desde Ingeniería Civil Informática.*
>
> *En Chile, los hogares destinan en promedio un **21,2 %** de su presupuesto a alimentos (INE, 2023) y el **86 %** cambia su compra en el supermercado por falta de planificación. Al mismo tiempo, la literatura muestra que quienes no desarrollan habilidades culinarias tienden a reemplazar la comida casera por productos ultraprocesados NOVA-4 (Monteiro et al., 2019; Crovetto et al., 2015).*
>
> *¿Por qué fallan los recetarios web tradicionales? Por tres razones técnicas: primero, generan **parálisis por análisis** al devolver listados masivos con unidades incompatibles o ingredientes que no tenemos; segundo, usan etiquetas subjetivas de dificultad ('fácil', 'difícil') sin respaldo matemático; y tercero, no vinculan la web con el inventario real que ya existe en la casa."*

---

### Bloque 2: Ingeniería de Datos — Scraping y el Dilema de Normalización (Minutos 2:00 – 4:30)

> **Idea central:** Mostrar que el valor del sistema nace antes de la web, en cómo se recolectaron y curaron **64.773 recetas reales**.

**Qué decir:**
> *"Para no trabajar con datasets sintéticos ni pequeños, construimos un pipeline completo de ingeniería de datos en dos fases previas al servidor web:*
>
> 1. ***Seguidilla de Web Scraping (`scraping_recetas` / Scrapy):** Extraemos recetas desde 8 portales heterogéneos —4 en español (Directo al Paladar, Martita Serani, Gourmet Chile, De Reyes) y 4 internacionales (Allrecipes, BBC Good Food, Serious Eats, Tasty)— sumando **64.773 recetas**. Cada sitio tenía estructuras DOM y formatos de tiempo distintos ('1 hr 20 min', '35 mins'), por lo que implementamos un `ValidationPipeline` que auditó campos obligatorios y `extract_minutes()` para estandarizar todos los tiempos.*
> 2. ***El Dilema de Normalización (`Norm_App`):** Aquí enfrentamos un dilema clave. Teníamos **610.103 líneas de ingredientes crudos** como `'2 cebollas moradas medianas picadas en cubitos'`. Si dejábamos solo el texto crudo, el buscador por despensa no podía cruzar dinámicamente `'cebolla'`. Pero si reemplazábamos el texto por el término normalizado, el cocinero perdía las cantidades y cortes necesarios para cocinar.*
>
> *¿Cómo lo resolvimos? Mediante **`Norm_App`**, un pipeline NLP en Python de 7 etapas (limpieza, remoción de unidades, extracción de contexto/adjetivos, separación compuesta y validación) acoplado a un **almacenamiento dual en PostgreSQL en Tercera Forma Normal (3FN)**: la tabla `ingredient_raw` conserva la instrucción humana exacta para cocinar, mientras `ingredient_normalized` (608.374 filas) y `term` (42.340 tokens) alimentan el motor de búsqueda instantánea."*

---

### Bloque 3: El Modelo Matemático IDO (Minutos 4:30 – 6:30)

> **Idea central:** Explicar la ecuación matemática con propiedad de ingeniero, no como un "puntaje cualquiera".

**Qué decir:**
> *"Para eliminar la subjetividad de 'fácil o difícil', formulamos el **Índice de Dificultad Operativa (IDO)** en escala continua de **1.0 a 10.0**, basado en Análisis de Decisión Multicriterio mediante Suma Ponderada Simple (**MCDA/SAW**; Triantaphyllou, 2000).*
>
> *Elegimos SAW por sobre AHP o TOPSIS porque su linealidad aditiva permite pre-calcular e indexar el puntaje en PostgreSQL con árboles B-Tree en tiempo $\mathcal{O}(1)$ por fila (Zavadskas et al., 2014).*
>
> *Ponderamos tres variables normalizadas respecto al percentil 95 de las 64.773 recetas:*
> - ***40 % Carga de mise en place ($w_I$):** cantidad de ingredientes (satura en 17).*
> - ***35 % Complejidad procedural ($w_P$):** cantidad de pasos técnicos en `step` (satura en 9).*
> - ***25 % Demanda temporal ($w_T$):** tiempo en escala logarítmica con cota en 150 min, evitando que una cocción lenta en horno infle artificialmente la dificultad.*
>
> *Esto clasifica todo el universo en cuatro niveles estrictos: Simple, Medio, Alto y Experto, filtrables en menos de 5 milisegundos."*

---

### Bloque 4: Arquitectura, Seguridad y Gobernanza (Minutos 6:30 – 8:30)

**Qué decir:**
> *"El backend corre sobre **Java 25 nativo** con servidor HTTP multihilo embebido y conexión directa por JDBC a **PostgreSQL 18**. Tomamos decisiones clave de diseño:*
> - ***Despensa de Familiarización y Exportación Omnicanal:** Decidimos NO descontar gramos automáticamente tras cocinar porque confunde al usuario; en su lugar, la despensa se sincroniza en PostgreSQL (`app_user_pantry`) y se puede exportar por **WhatsApp, Correo o Portapapeles** para ir a comprar.*
> - ***Asistente Chef IA con Guardrails:** Conectado vía HTTP/JSON a **Groq Cloud** (`openai/gpt-oss-20b`), acotado estrictamente al dominio culinario y del IDO mediante *System Prompt Guardrails* (sin inventar capacidades RAG en vivo).*
> - ***Seguridad y RBAC:** Contraseñas cifradas con **SHA-256 + Salt de 16 bytes**, cabeceras HTTP defensivas (`nosniff`, `SAMEORIGIN`), secretos fuera del repositorio (`.env.example`), **control de acceso por roles (RBAC)** separando `USER` de `ADMIN`, consola administrativa **`Data Base Explorer`** con diagrama del Modelo Relacional interactivo, contenerización en **Docker Compose** y **23 pruebas unitarias automatizadas** (`test.bat`)."*

---

### Bloque 5: Demostración en Vivo Paso a Paso (Minutos 8:30 – 12:30)

Sigue exactamente este orden para que la demo sea fluida y cuente una historia:

1. **Portada y Separación de Catálogos (`index.html`, `filtros.html`, `internacional.html`):**
   - Mostrar la interfaz editorial limpia (sin ruido de monitoreo técnico en portada).
   - Mostrar que el catálogo en español (16.822) está separado del internacional (47.951) y filtrar rápidamente por nivel **IDO** (ej. *Simple* vs *Experto*).
2. **Mi Despensa y Exportación (`despensa.html`):**
   - Seleccionar 4 o 5 ingredientes comunes (ej. *huevos, cebolla, tomate, arroz, pollo*).
   - Mostrar el botón **`Compartir lista`** (WhatsApp / Correo / Portapapeles).
   - Pulsar **`Abrir Recetario en Español`** (`recetario.html`): mostrar las recetas **100 % preparables** vs **falta 1 ingrediente**, abrir un modal y señalar los vistos verdes (`✓ En despensa`) producto del *String Matching NFD* y de la dualidad de `Norm_App`.
3. **Chef IA (`chef-assistant.js`):**
   - Abrir el botón lateral del Chef IA.
   - Hacer **1 pregunta válida** (ej. *"¿Cómo calculas el IDO?"* o *"¿Qué reemplazo tengo para crema?"*) y **1 pregunta fuera de dominio** (ej. *"¿Quién ganó el partido ayer?"*) para demostrar en vivo los **Guardrails**.
4. **Roles RBAC y Data Base Explorer (`chef_demo`):**
   - Mostrar que un usuario normal **no ve** `DATA BASE` en el menú.
   - Iniciar sesión con `chef_demo` / `cook1234`: mostrar el avatar minimalista a la derecha y cómo aparece dinámicamente **`DATA BASE [ADMIN]`**.
   - Entrar a **`database.html`**: mostrar métricas reales de PostgreSQL (latencia JDBC, 322 MB en disco), hacer clic en `recipe`, `ingredient_normalized` y `app_user` (destacando cómo `password_hash` y `password_salt` están enmascarados), bajar por el panel para enseñar el **Modelo Relacional interactivo (9 tablas)** y mencionar `test.bat` (23/23 pruebas exitosas).

---

### Bloque 6: Cierre y Respuestas a Preguntas Frecuentes de Comisión

| Pregunta probable de la comisión | Cómo responder con rigor técnico |
| :--- | :--- |
| **"¿Por qué usaron SAW para el IDO y no AHP, TOPSIS o Machine Learning?"** | Porque SAW (Triantaphyllou, 2000; Zavadskas et al., 2014) es lineal, transparente para el usuario y tiene complejidad $\mathcal{O}(1)$ por fila, permitiendo indexar las 64.773 recetas en B-Tree dentro de PostgreSQL y filtrar en $<5\text{ ms}$. Un modelo ML supervisado habría requerido etiquetado manual previo subjetivo. |
| **"¿Cómo resolvieron que las recetas tienen textos distintos para los ingredientes?"** | Con el pipeline NLP de 7 etapas en `Norm_App` y un almacenamiento dual en 3FN: `ingredient_raw` conserva las cantidades/cortes para cocinar, mientras `ingredient_normalized` + `term` y el cruce NFD en Java/JS resuelven el emparejamiento dinámico sin falsos negativos por tildes o adjetivos. |
| **"¿Por qué no descuentan ingredientes de la despensa cada vez que alguien cocina?"** | Porque trabajar por gramos/unidades exactas en un portal doméstico genera inconsistencias cuando el usuario compra formatos comerciales (ej. 1 kg de harina y usa 300 g). El enfoque de **despensa de familiarización** (`app_user_pantry`) evita falsos vacíos de stock y prioriza la utilidad real junto a la lista exportable por WhatsApp/Correo. |
| **"¿El Chef IA utiliza RAG?"** | No en esta versión, y lo transparentamos metodológicamente: actualmente usa *System Prompt Engineering con Guardrails* deterministas contra Groq Cloud (`openai/gpt-oss-20b`), lo que garantiza latencia $<100\text{ ms}$ y control estricto de dominio. El acoplamiento con RAG vectorial (Lewis et al., 2020) sobre PostgreSQL queda planteado como trabajo futuro. |
| **"¿Qué medidas de seguridad y calidad implementaron?"** | Hashing `SHA-256 + Salt` de 16 bytes, roles RBAC (`ADMIN`/`USER`), lista blanca SQL en el visor de tablas, enmascaramiento de hashes, variables de entorno fuera de Git (`.env.example`), cabeceras HTTP (`nosniff`, `SAMEORIGIN`) y 23 pruebas unitarias automatizadas (`test.bat`). |
