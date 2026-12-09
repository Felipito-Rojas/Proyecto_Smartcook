# Plan de Implementación Final y Blindaje Técnico: SmartcookIA

**Fecha de Creación:** Noviembre 2026  
**Rama:** `master`  
**Estado:** Planificación Aprobada — En espera de ejecución («vamos trabajando»)

---

## 1. Resumen Ejecutivo y Alcance

En base a las definiciones estratégicas y el diagnóstico del sistema, se descartan formalmente las propuestas que no aportan a la propuesta de valor esencial (Taxonomía NOVA, descargas/PWA, y el descuento transaccional destructivo de inventario de despensa). 

Se define una hoja de ruta centrada en:
1. **Seguridad y Confidencialidad Crítica:** Purgado y ofuscación de la API Key de Groq en repositorio Git, blindaje de cabeceras HTTP y protección contra XSS/SQL Injection.
2. **Persistencia de Despensa por Usuario:** Almacenamiento relacional en PostgreSQL ligado a la cuenta del usuario autenticado.
3. **Exportación de Ingredientes Seleccionados (WhatsApp y Correo):** Generación de listas estructuradas con los insumos activos de familiarización del usuario, para consulta móvil en WhatsApp o correo electrónico.
4. **Suite de Pruebas Automatizadas (QA & JUnit):** Validación matemática determinista del IDO ($[1.0, 10.0]$), límites de clasificación por tiers y validación de seguridad de contraseñas.
5. **Contenerización Docker & Docker Compose:** Despliegue reproducible local de PostgreSQL 18 y el backend Java.

---

## 2. Desglose de Módulos Técnicos

```mermaid
flowchart TD
    subgraph S1["Módulo 1: Seguridad & Purgado"]
        K1["Eliminar Hardcoded Groq Key"] --> K2["Lectura exclusiva .env / grok.key"]
        K2 --> K3["Cabeceras HTTP de Seguridad (CSP, X-Frame-Options)"]
    end

    subgraph S2["Módulo 2: Despensa & Exportación de Insumos"]
        P1["Tabla app_user_pantry en PostgreSQL"] --> P2["Sincronización Perfil de Usuario"]
        P2 --> P3["Botón Compartir Insumos: WhatsApp & Email"]
    end

    subgraph S3["Módulo 3: Pruebas Unitarias (QA)"]
        T1["Test Matemático IDO (SAW 40/35/25)"] --> T2["Test Límites [1.0 - 10.0]"]
        T2 --> T3["Test PBKDF2 Salt/Hash"]
    end

    subgraph S4["Módulo 4: Docker & Despliegue"]
        D1["Dockerfile Multi-Stage Java 21/25"] --> D2["docker-compose.yml (PostgreSQL + App)"]
    end

    S1 --> S2 --> S3 --> S4
```

---

### Módulo 1: Seguridad Crítica & Ofuscación de Secretos

#### 1.1 Neutralización de API Key de Groq
* **Diagnóstico:** En `src/main/java/com/smartcookia/service/GrokAiService.java` (línea 24) se detectó la clave privada asignada como valor por defecto:
  ```java
  // Vulnerabilidad detectada:
  private String storedApiKey = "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";
  ```
* **Acción de Código:**
  1. Reemplazar por `private String storedApiKey = "";`.
  2. La carga se realiza exclusivamente a través de:
     - Variable de entorno de sistema: `System.getenv("GROQ_API_KEY")`
     - Archivo local `.env` (`GROQ_API_KEY=...`)
     - Archivo local `grok.key` (ambos ya registrados en `.gitignore`).
* **Protocolo de Seguridad del Repositorio:**
  - Dado que la clave quedó expuesta en el historial, la mejor práctica de ciberseguridad es **revocar la clave en el panel de Groq Cloud** y generar una nueva.

#### 1.2 Refuerzo de Cabeceras HTTP (Security Headers)
Inyección de cabeceras en `StaticFileHandler` y `ApiHandler`:
- `X-Content-Type-Options: nosniff`: Previene ataques de confusión de tipo MIME.
- `X-Frame-Options: SAMEORIGIN`: Impide que la aplicación sea embebida en iframes externos (protección anti-Clickjacking).
- `Referrer-Policy: strict-origin-when-cross-origin`: Minimiza la fuga de URLs y tokens en peticiones externas.
- `Content-Security-Policy (CSP)`: Delimita fuentes seguras de scripts, fuentes e imágenes.

---

### Módulo 2: Despensa Ligada a Usuario y Exportación de Ingredientes Seleccionados

#### 2.1 Persistencia en PostgreSQL
Actualmente `AuthService.java` almacena datos volátiles en memoria. Se crea e integra la persistencia relacional para que los ingredientes habituales del usuario queden guardados en su perfil:
```sql
CREATE TABLE IF NOT EXISTS app_user (
    id SERIAL PRIMARY KEY,
    username VARCHAR(50) UNIQUE NOT NULL,
    email VARCHAR(150) UNIQUE NOT NULL,
    password_hash VARCHAR(128) NOT NULL,
    password_salt VARCHAR(64) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS app_user_pantry (
    user_id INT REFERENCES app_user(id) ON DELETE CASCADE,
    ingredient_name VARCHAR(150) NOT NULL,
    category VARCHAR(50) DEFAULT 'Despensa',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (user_id, ingredient_name)
);
```

#### 2.2 Envío de Ingredientes Seleccionados (WhatsApp y Correo)
- **Filosofía del Portal (Autonomía del Usuario):** SmartcookIA es un portal de consulta e información inteligente, no una herramienta intrusiva que busca resolverle la vida al usuario dictándole micro-faltantes. El usuario conoce su cocina mejor que nadie.
- **Concepto Operativo:** La función de exportación envía **la totalidad de ingredientes que el usuario tiene activos/seleccionados en «Mi Despensa»** (su repertorio de familiarización).
  - Al disponer de sus ingredientes familiares organizados en su WhatsApp o correo, el usuario puede consultarlos en cualquier momento (ej. en el supermercado o la feria).
  - Si una receta requiere ingredientes adicionales, el usuario tiene la autonomía de identificarlos en el portal y conseguirlos a su propio criterio.
- **Canales de Despacho:**
  1. **Vía WhatsApp (Web / Móvil):**  
     Generación de enlace URI encode directo:  
     `https://api.whatsapp.com/send?text=...`  
     *Ejemplo de mensaje generado:*  
     ```text
     🍳 *SmartCook IA - Mis Ingredientes Seleccionados*
     Total insumos activos: 8
     
     • Arroz
     • Aceite de oliva
     • Cebolla
     • Ajo
     • Tomate
     • Huevos
     • Harina de trigo
     • Sal
     
     📋 Mi Despensa de Familiarización — SmartCook IA
     ```
  2. **Vía Correo Electrónico:**  
     - Enlace preformateado `mailto:?subject=Mis%20Ingredientes%20SmartCookIA&body=...` que abre su cliente de correo predeterminado al instante con la lista estructurada por viñetas, sin configuraciones complejas de servidores de correo.

---

### Módulo 3: Pruebas Automatizadas Unitarias (QA & Robustez)

Creación de la suite de pruebas en `src/test/java/com/smartcookia/`:
1. `IdoMathematicalTest.java`:
   - Verificación de la fórmula SAW multicriterio ($40\%$ mise en place, $35\%$ pasos, $25\%$ tiempo logarítmico).
   - Verificación estricta de límites: $1.0 \le \text{IDO} \le 10.0$ ante valores extremos ($0$ pasos, $500$ minutos, $100$ ingredientes).
   - Coherencia en la categorización de Tiers:
     - Simple: $[1.0, 3.5]$
     - Medio: $(3.5, 6.5]$
     - Alto: $(6.5, 8.5]$
     - Experto: $(8.5, 10.0]$
2. `AuthSecurityTest.java`:
   - Verificación de generación de Salt criptográfico y hashing PBKDF2/SHA-256.
   - Rechazo de contraseñas incorrectas y protección contra caracteres nulos o payloads de inyección SQL.

---

### Módulo 4: Despliegue con Docker y Docker Compose

#### 5.1 `Dockerfile` (Multi-stage)
- **Stage 1 (Build):** Contenedor con JDK 21/25 para compilar los fuentes Java y generar el paquete distribuible.
- **Stage 2 (Runtime):** Imagen ultraligera Alpine / Distroless JRE que ejecuta `com.smartcookia.Main`.

#### 5.2 `docker-compose.yml`
- Servicio `smartcook_db`: PostgreSQL 18 expuesto internamente en red Docker, inicializado con el esquema `schema.sql`.
- Servicio `smartcook_app`: Backend de SmartcookIA enlazado a la base de datos mediante variables de entorno configuradas en `.env.example`.

---

## 3. Matriz de Decisiones y Estado de Descarte

| Característica / Propuesta | Estado | Justificación Técnica y de Negocio |
| :--- | :---: | :--- |
| **Punto A: Despensa Ligada a Cuenta** | **Aprobado** | Brinda valor permanente al usuario registrado sin pérdida de datos entre sesiones. |
| **Punto A (Descuento transaccional destructivo)** | **Descartado** | El usuario acertó: borrar ingredientes por gramaje confunde las compras y arruina la experiencia de ahorro. |
| **Punto B: Taxonomía NOVA** | **Descartado** | Se mantiene PostgreSQL puro; evita sobrecarga de esquema y datos no concluyentes. |
| **Punto C: PWA / Descargas** | **Descartado** | Se preserva la web ligera y sin fricción de descarga para el usuario final. |
| **Punto D: Envío de Insumos por WhatsApp / Correo** | **Aprobado** | Alto impacto práctico; envía los ingredientes familiares seleccionados para consulta externa. |
| **Punto E: Pruebas Unitarias Automatizadas** | **Aprobado** | Asegura integridad matemática del IDO y certifica la seguridad de autenticación. |
| **Punto F: Docker Compose** | **Aprobado** | Permite clonar y levantar el entorno completo con un único comando (`docker compose up -d`). |
| **Extra: Purgar API Key de Groq en GitHub** | **Aprobado (Crítico)** | Blindaje inmediato de credenciales privadas. |
| **Extra: Refuerzo de Seguridad del Sitio** | **Aprobado** | Implementación de cabeceras de protección, sanitización y PreparedStatements. |

---

## 4. Orden de Ejecución Propuesto

1. **Paso 1 (Inmediato):** Purgado de la clave en `GrokAiService.java` y endurecimiento de cabeceras HTTP.
2. **Paso 2:** Creación de tablas de usuario y despensa en PostgreSQL + endpoints de sincronización.
3. **Paso 3:** Implementación del botón y modal interactivo "Compartir Mis Ingredientes" (WhatsApp / Correo).
4. **Paso 4:** Suite de pruebas unitarias (`IdoMathematicalTest`, `AuthSecurityTest`).
5. **Paso 5:** Creación de `Dockerfile`, `docker-compose.yml` y `.env.example`.
