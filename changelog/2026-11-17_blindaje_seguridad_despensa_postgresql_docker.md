# Registro de Cambios: Blindaje de Seguridad, Persistencia Relacional de Despensa, Exportación Omnicanal y Dockerización

**Fecha:** 17 de Noviembre de 2026  
**Rama:** `master`  
**Hito Asociado:** `H-12 (Blindaje y Escalabilidad de Producción)`

---

## 1. Resumen de Implementación

En esta sesión se ejecutó el **Plan de Implementación Final y Blindaje Técnico**, estructurado en 5 módulos operativos:

1. **Seguridad y Confidencialidad Crítica:**
   - **Purgado de Secretos:** Neutralización inmediata de la clave privada de Groq Cloud en `GrokAiService.java#L24` (`storedApiKey = ""`), restringiendo su carga a variables de entorno del sistema (`GROQ_API_KEY`), archivo `.env` o `grok.key` (ambos protegidos en `.gitignore`).
   - **Cabeceras HTTP de Protección:** Inyección en `StaticFileHandler.java` y `ApiHandler.java` de:
     - `X-Content-Type-Options: nosniff` (previene ataques MIME-sniffing).
     - `X-Frame-Options: SAMEORIGIN` (protección estricta anti-Clickjacking).
     - `Referrer-Policy: strict-origin-when-cross-origin`.
     - `X-XSS-Protection: 1; mode=block`.

2. **Persistencia Relacional de Despensa en PostgreSQL:**
   - Creación de las tablas `app_user` y `app_user_pantry` en PostgreSQL 18.
   - Sincronización transparente de la despensa de familiarización del usuario autenticado contra la base de datos relacional vía `AuthService.java` y el endpoint `/api/auth/save-inventory`.
   - Preservación íntegra de la base de datos: descartado el descuento transaccional destructivo de inventario para garantizar que los ingredientes familiares se mantengan activos como referencia de ahorro y cocina.

3. **Exportación Omnicanal de Ingredientes Seleccionados:**
   - Incorporación del botón interactivo **`[Compartir lista]`** en `despensa.html`.
   - Despliegue de modal con tres canales de despacho:
     - **WhatsApp:** Generación automática de enlace preformateado (`https://api.whatsapp.com/send?text=...`) con viñetas limpias para consulta móvil en la feria o el supermercado.
     - **Correo Electrónico:** Generación de hipervínculo nativo `mailto:` con asunto y cuerpo ordenado.
     - **Portapapeles:** Copia instantánea de la lista al portapapeles del dispositivo.

4. **Suite de Pruebas Automatizadas (QA & Robustez):**
   - Implementación de `IdoCalculator.java` (cálculo canónico MCDA/SAW con pesos 40/35/25 y límites acotados $[1.0, 10.0]$).
   - Creación de suites de prueba unitarias:
     - `IdoMathematicalTest.java`: verificación de límites, monotonicidad y los 4 tiers de dificultad.
     - `AuthSecurityTest.java`: verificación de Salt criptográfico, hashing SHA-256, roles RBAC y resistencia a inyección SQL.
     - `TestRunner.java`: ejecutor consolidado de pruebas unitarias.
   - Script de ejecución en un clic para Windows: `test.bat`.

5. **Contenerización Docker y Docker Compose:**
   - `Dockerfile` multi-stage (compilación en JDK 21/25 y runtime liviano Alpine JRE).
   - `docker-compose.yml` orquestando el contenedor de PostgreSQL 18 (`smartcook_db`) y la aplicación Java (`smartcook_app`) en red interna con healthchecks.
   - Archivo `.env.example` documentando todas las variables requeridas.
