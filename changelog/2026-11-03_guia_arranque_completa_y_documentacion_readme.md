# Registro de Cambios - 03 de Noviembre de 2026

## Guía Integral de Arranque de Servicios y Actualización Exhaustiva del README

### 1. Contexto y Objetivos
- **Fecha:** 03 de Noviembre de 2026.
- **Solicitud del Usuario:**
  1. Diseñar y documentar una guía paso a paso infalible para arrancar la totalidad de la plataforma SmartcookIA (PostgreSQL 18, Servidor nativo Java 25, Configuración de API Groq/Grok y apertura en navegador).
  2. Explicar en profundidad qué es la plataforma SmartcookIA, su propósito culinario y anti-desperdicio, y detallar el funcionamiento de cada uno de sus módulos y vistas.
  3. Reestructurar por completo el archivo principal `README.md` con esta información técnica y pedagógica, protegiendo las credenciales privadas.
  4. Sincronizar todos los cambios en el repositorio remoto GitHub en la rama `master`.

---

### 2. Acciones y Procedimiento Técnico

#### A. Diagnóstico y Estabilización de Servicios
- **PostgreSQL 18:**
  - Se identificó la necesidad de iniciar el demonio de PostgreSQL previo al servidor backend Java para evitar excepciones de socket `Connection refused` en el puerto `5432`.
  - Se documentaron las 3 alternativas de inicio en Windows: consola de servicios (`services.msc`), comando administrativo PowerShell (`Start-Service postgresql-x64-18` o `net start postgresql-x64-18`) y binario directo (`pg_ctl.exe -D "..." start`).
  - Se incorporó la prueba de conectividad de red con `Test-NetConnection -ComputerName localhost -Port 5432` como verificación de salud (health-check).
- **Servidor Web Java (OpenJDK 25):**
  - Se verificó la orquestación a través del script [`run.bat`](file:///c:/Users/benja/OneDrive/Escritorio/SmartcookIA/run.bat), el cual compila automáticamente los módulos en `bin/` con el classpath `lib/*` (`postgresql-42.7.2.jar`) y ejecuta `com.smartcookia.Main 8080` con 2 GB de memoria heap (`-Xmx2G`).
  - Confirmación de arranque exitoso con carga directa de 2.500 ingredientes normalizados y 64.773 recetas indexadas desde la base de datos `SMARTCOOKIA`.

#### B. Reescritura Completa del `README.md`
Se reemplazó la documentación obsoleta (que hacía referencia a archivos JSON primarios) por una especificación técnica de nivel profesional y académico:
1. **Descripción General:** Qué es SmartcookIA, problema del desperdicio alimentario, motor algorítmico y catálogo bilingüe.
2. **Diagrama de Arquitectura Mermaid:** Flujo desacoplado entre Frontend Vanilla ES6, Servidor HTTP multihilo en Java, PostgreSQL 18 y Groq Cloud API.
3. **Guía Paso a Paso de Arranque:**
   - Requisitos del entorno (Java 17+, PostgreSQL 18, navegadores modernos).
   - Arranque y comprobación de PostgreSQL (puerto 5432).
   - Configuración de `db_config.ini`.
   - Detección y orden de precedencia de la API Key de Groq/Grok (`.env`, `grok.key`, variables de entorno, configuración dinámica en caliente) con ofuscación de credenciales en el markdown.
   - Compilación y ejecución de Java mediante `run.bat` o comandos CLI.
   - Apertura en `http://localhost:8080` y credenciales demo (`chef_demo` / `cook1234` o modo invitado).
4. **Análisis Exhaustivo de Cada Apartado:**
   - **`index.html`:** Portal editorial con hero slider y métricas del sistema.
   - **`filtros.html`:** Cocina en Español con 16.822 recetas hispanas y Sorteo Gastronómico ("¿Qué cocino hoy?").
   - **`internacional.html`:** Cocina Internacional con 47.951 recetas globales en inglés independientes de la despensa.
   - **`despensa.html`:** Mi Despensa Inteligente con catálogo de 2.500 insumos, listas dinámicas y presets.
   - **`recetario.html`:** Tomo de Recetas con cálculo de coincidencia, marcaje `✓` de despensa, filtro estricto por tier de dificultad IDO y visor modal de alta definición con imagen en aspecto original (`object-fit: contain`).
   - **`chef-assistant.js`:** Asistente conversacional "Chef IA" con botón flotante derecho, drawer lateral, streaming de ultrabaja latencia (<100 ms), guardrails culinarios estrictos y memoria efímera de sesión.
   - **`login.html`:** Seguridad criptográfica SHA-256 + Salt y persistencia de despensa por usuario.
5. **Fundamentación Formal del IDO:** Ecuación MCDA/SAW calibrada empíricamente y tabla de rangos operativos.

---

### 3. Registro de Commits y Sincronización Git

- **Archivos Modificados:**
  - `README.md`: Reescritura total y enriquecimiento técnico.
  - `changelog/2026-11-02_asistente_chef_ia_grok_groq_panel_derecho.md`: Normalización de saltos de línea.
  - `changelog/2026-11-02_resumen_cronologico_hitos_caracteristicos_smartcookia.md`: Normalización de saltos de línea.
- **Commit:** `b0c112a` - *"docs: actualizar README con guia completa de arranque y explicacion exhaustiva de la plataforma"*.
- **Push:** Rama `master` sincronizada exitosamente con `origin/master`.

